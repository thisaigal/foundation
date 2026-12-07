package com.ngoplatform.service;

import com.ngoplatform.dto.AdminInviteRequest;
import com.ngoplatform.dto.AdminInviteResponse;
import com.ngoplatform.dto.InitialAdminBootstrapStatus;
import com.ngoplatform.entity.Role;
import com.ngoplatform.entity.User;
import com.ngoplatform.repository.RoleRepository;
import com.ngoplatform.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.Duration;
import java.time.Year;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class SupabaseAdminInvitationService {

    private static final Logger log = LoggerFactory.getLogger(SupabaseAdminInvitationService.class);
    private static final Set<String> ALLOWED_ROLES = Set.of(
            "SUPER_ADMIN", "TRUST_STAFF", "CONTENT_ADMIN", "DONATION_MANAGER",
            "VOLUNTEER_MANAGER", "PARTNERSHIP_MANAGER", "DONOR", "ASSISTANCE_APPLICANT"
    );
    private static final Set<String> ALLOWED_PERMISSIONS = Set.of(
            "HELP_REQUESTS", "ASSISTANCE_INTAKE", "SUPPORTERS", "CONTRIBUTIONS",
            "DONATIONS", "CAMPAIGNS", "PROGRAMMES", "INSTITUTIONS", "VOLUNTEERS",
            "PARTNERSHIPS", "CONTENT", "ENQUIRIES", "REPORTS"
    );

    private final RestTemplate restTemplate;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final AdminService adminService;
    private final String supabaseUrl;
    private final String serviceRoleKey;
    private final String frontendUrl;
    private final String bootstrapAdminEmail;

    public SupabaseAdminInvitationService(
            RestTemplateBuilder restTemplateBuilder,
            UserRepository userRepository,
            RoleRepository roleRepository,
            AdminService adminService,
            @Value("${app.supabase.url:}") String supabaseUrl,
            @Value("${app.supabase.service-role-key:}") String serviceRoleKey,
            @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl,
            @Value("${app.auth.bootstrap-admin-email:}") String bootstrapAdminEmail
    ) {
        this.restTemplate = restTemplateBuilder
                .setConnectTimeout(Duration.ofSeconds(5))
                .setReadTimeout(Duration.ofSeconds(12))
                .build();
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.adminService = adminService;
        this.supabaseUrl = supabaseUrl == null ? "" : supabaseUrl.trim().replaceAll("/+$", "");
        this.serviceRoleKey = serviceRoleKey == null ? "" : serviceRoleKey.trim();
        this.frontendUrl = frontendUrl == null ? "" : frontendUrl.trim().replaceAll("/+$", "");
        this.bootstrapAdminEmail = bootstrapAdminEmail == null ? "" : bootstrapAdminEmail.trim().toLowerCase();
    }

    public InitialAdminBootstrapStatus getBootstrapStatus() {
        if (bootstrapAdminEmail.isBlank() || !hasAuthAdminConfiguration()) {
            return new InitialAdminBootstrapStatus(false, "", "Initial administrator setup is not configured.");
        }
        if (userRepository.existsActiveSupabaseSuperAdmin()) {
            return new InitialAdminBootstrapStatus(false, "", "Initial administrator setup has already been completed.");
        }
        return new InitialAdminBootstrapStatus(true, bootstrapAdminEmail, "An invitation can be sent to the configured administrator.");
    }

    public AdminInviteResponse bootstrapInitialAdmin(String fullName) {
        InitialAdminBootstrapStatus status = getBootstrapStatus();
        if (!status.enabled()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, status.message());
        }
        return invite(
                new AdminInviteRequest(fullName, bootstrapAdminEmail, null, "SUPER_ADMIN", List.of()),
                null,
                true
        );
    }

    public AdminInviteResponse invite(AdminInviteRequest request, String actorEmail) {
        return invite(request, actorEmail, false);
    }

    private AdminInviteResponse invite(AdminInviteRequest request, String actorEmail, boolean bootstrap) {
        if (!hasAuthAdminConfiguration()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Supabase Auth invitations are not configured on the backend."
            );
        }

        String email = request.email().trim().toLowerCase();
        String fullName = request.fullName().trim();
        String roleName = request.role().trim().toUpperCase();
        if (!ALLOWED_ROLES.contains(roleName)) {
            throw new IllegalArgumentException("Unsupported account role.");
        }
        if (bootstrap && !"SUPER_ADMIN".equals(roleName)) {
            throw new IllegalArgumentException("Initial account must be a Super Admin.");
        }

        List<String> permissions = request.permissions().stream()
                .filter(p -> p != null && !p.isBlank())
                .map(p -> p.trim().toUpperCase())
                .distinct()
                .toList();
        if (permissions.stream().anyMatch(permission -> !ALLOWED_PERMISSIONS.contains(permission))) {
            throw new IllegalArgumentException("One or more staff permissions are invalid.");
        }

        userRepository.findByEmail(email)
                .filter(existing -> existing.getSupabaseAuthId() != null)
                .ifPresent(existing -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "An Auth account already exists for this email.");
                });

        SupabaseInviteUserResponse invitedUser = sendSupabaseInvite(email, fullName, request.phone());
        if (invitedUser == null || invitedUser.id() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Supabase did not return an invited user.");
        }

        Role role = roleRepository.findByName(roleName).orElseGet(() -> {
            Role created = new Role();
            created.setName(roleName);
            return roleRepository.save(created);
        });

        User user = userRepository.findBySupabaseAuthId(invitedUser.id())
                .or(() -> userRepository.findByEmail(email))
                .orElseGet(User::new);
        user.setSupabaseAuthId(invitedUser.id());
        user.setEmail(email);
        user.setFullName(fullName);
        user.setPhone(request.phone() == null || request.phone().isBlank() ? null : request.phone().trim());
        user.setRole(role);
        user.setPermissions("TRUST_STAFF".equals(roleName) ? String.join(",", permissions) : "");
        user.setActive(true);
        if (user.getUniqueId() == null || user.getUniqueId().isBlank()) {
            user.setUniqueId(generateUniqueId(roleName));
        }
        User saved = userRepository.save(user);

        Long actorId = actorEmail == null ? null : userRepository.findByEmail(actorEmail.trim().toLowerCase())
                .map(User::getId)
                .orElse(null);
        adminService.logAction(actorId, "USER_INVITED", "User", saved.getId(), "Invited " + email + " as " + roleName);
        return new AdminInviteResponse(
                invitedUser.id(),
                email,
                fullName,
                roleName,
                "Invitation sent. The recipient must use the email link to set their password."
        );
    }

    private SupabaseInviteUserResponse sendSupabaseInvite(String email, String fullName, String phone) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));
        headers.set("apikey", serviceRoleKey);
        headers.setBearerAuth(serviceRoleKey);

        Map<String, Object> metadata = new HashMap<>();
        metadata.put("full_name", fullName);
        if (phone != null && !phone.isBlank()) {
            metadata.put("phone", phone.trim());
        }
        HttpEntity<Map<String, Object>> request = new HttpEntity<>(
                Map.of("email", email, "data", metadata),
                headers
        );

        String inviteUri = UriComponentsBuilder.fromHttpUrl(supabaseUrl)
                .path("/auth/v1/invite")
                .queryParam("redirect_to", frontendUrl + "/reset-password")
                .build()
                .encode()
                .toUriString();
        try {
            ResponseEntity<SupabaseInviteUserResponse> response = restTemplate.postForEntity(
                    inviteUri,
                    request,
                    SupabaseInviteUserResponse.class
            );
            return response.getBody();
        } catch (HttpClientErrorException ex) {
            if (ex.getStatusCode() == HttpStatus.CONFLICT || ex.getStatusCode().value() == 422) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Supabase could not invite this email; it may already be registered.");
            }
            log.warn("Supabase Auth invite rejected with HTTP {}", ex.getStatusCode().value());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Supabase could not send the invitation.");
        } catch (org.springframework.web.client.RestClientException ex) {
            log.warn("Supabase Auth invitation request failed: {}", ex.getClass().getSimpleName());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Supabase Auth invitation service is unavailable.");
        }
    }

    private boolean hasAuthAdminConfiguration() {
        boolean secureFrontend = frontendUrl.startsWith("https://");
        boolean localDevelopmentFrontend = frontendUrl.matches("^http://(localhost|127\\.0\\.0\\.1)(:\\d+)?$");
        return supabaseUrl.startsWith("https://")
                && !serviceRoleKey.isBlank()
                && (secureFrontend || localDevelopmentFrontend);
    }

    private String generateUniqueId(String roleName) {
        String prefix = switch (roleName) {
            case "SUPER_ADMIN" -> "TC-ADM";
            case "TRUST_STAFF", "CONTENT_ADMIN", "DONATION_MANAGER", "VOLUNTEER_MANAGER", "PARTNERSHIP_MANAGER" -> "TC-STF";
            case "ASSISTANCE_APPLICANT" -> "TC-APP";
            default -> "TC-DNR";
        };
        return prefix + "-" + Year.now() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
    }

    record SupabaseInviteUserResponse(UUID id, String email) {}
}
