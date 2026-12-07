package com.ngoplatform.security;

import com.ngoplatform.dto.AuthResponse;
import com.ngoplatform.entity.Role;
import com.ngoplatform.entity.User;
import com.ngoplatform.repository.RoleRepository;
import com.ngoplatform.repository.UserRepository;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Year;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Links and auto-provisions public.users records for authenticated Supabase Auth users.
 * Isolated from AuthService to avoid circular SecurityConfig -> JwtAuthFilter -> AuthenticationManager cycles.
 */
@Service
public class SupabaseUserSyncService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;

    public SupabaseUserSyncService(UserRepository userRepository, RoleRepository roleRepository) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
    }

    @Transactional
    public User syncOrProvisionUser(UUID supabaseAuthId,
                                    String email,
                                    String fullName,
                                    String phone,
                                    String requestedRole) {
        return syncOrProvisionUser(supabaseAuthId, email, fullName, phone, requestedRole, false);
    }

    @Transactional
    public User syncOrProvisionUser(UUID supabaseAuthId,
                                    String email,
                                    String fullName,
                                    String phone,
                                    String requestedRole,
                                    boolean emailVerified) {
        String cleanEmail = email == null ? "" : email.trim().toLowerCase();

        Optional<User> existing = supabaseAuthId != null
                ? userRepository.findBySupabaseAuthId(supabaseAuthId)
                : Optional.empty();

        if (existing.isEmpty() && emailVerified && !cleanEmail.isBlank()) {
            existing = userRepository.findByEmail(cleanEmail);
        }

        if (existing.isPresent()) {
            User user = existing.get();
            if (supabaseAuthId != null && user.getSupabaseAuthId() != null
                    && !supabaseAuthId.equals(user.getSupabaseAuthId())) {
                throw new IllegalStateException("Supabase subject mismatch for existing account.");
            }
            boolean dirty = false;
            if (supabaseAuthId != null && user.getSupabaseAuthId() == null) {
                user.setSupabaseAuthId(supabaseAuthId);
                dirty = true;
            }
            if (user.getUniqueId() == null || user.getUniqueId().isBlank()) {
                user.setUniqueId(generateUniqueId(user.getRole().getName()));
                dirty = true;
            }
            if ((user.getFullName() == null || user.getFullName().isBlank()) && fullName != null && !fullName.isBlank()) {
                user.setFullName(fullName.trim());
                dirty = true;
            }
            if ((user.getPhone() == null || user.getPhone().isBlank()) && phone != null && !phone.isBlank()) {
                user.setPhone(phone.trim());
                dirty = true;
            }
            return dirty ? userRepository.save(user) : user;
        }

        String safeRoleName = resolveSafePublicRole(requestedRole);
        Role role = roleRepository.findByName(safeRoleName).orElseGet(() -> {
            Role created = new Role();
            created.setName(safeRoleName);
            return roleRepository.save(created);
        });

        User created = new User();
        created.setSupabaseAuthId(supabaseAuthId);
        created.setUniqueId(generateUniqueId(safeRoleName));
        created.setEmail(cleanEmail);
        created.setFullName(
                fullName != null && !fullName.isBlank()
                        ? fullName.trim()
                        : (cleanEmail.contains("@") ? cleanEmail.substring(0, cleanEmail.indexOf('@')) : "Supporter")
        );
        created.setPhone(phone != null && !phone.isBlank() ? phone.trim() : null);
        created.setRole(role);
        created.setActive(true);
        return userRepository.save(created);
    }

    @Transactional(readOnly = true)
    public Optional<AuthResponse> getProfileByEmail(String email) {
        if (email == null || email.isBlank()) return Optional.empty();
        return userRepository.findByEmail(email.trim().toLowerCase())
                .map(user -> new AuthResponse(
                        null,
                        user.getUniqueId(),
                        user.getEmail(),
                        user.getFullName(),
                        user.getRole().getName(),
                        user.getPermissionList()
                ));
    }

    public UserDetails toUserDetails(User user) {
        List<GrantedAuthority> authorities = new ArrayList<>();
        authorities.add(new SimpleGrantedAuthority("ROLE_" + user.getRole().getName()));
        for (String perm : user.getPermissionList()) {
            authorities.add(new SimpleGrantedAuthority("PERM_" + perm));
        }
        String passwordHash = user.getPasswordHash();
        if (passwordHash == null || passwordHash.isBlank()) {
            passwordHash = "!SUPABASE_MANAGED!";
        }
        return new org.springframework.security.core.userdetails.User(
                user.getEmail(),
                passwordHash,
                user.isActive(),
                true, true, true,
                authorities
        );
    }

    private String resolveSafePublicRole(String requestedRole) {
        if (requestedRole == null) return "DONOR";
        String normalized = requestedRole.trim().toUpperCase();
        return "ASSISTANCE_APPLICANT".equals(normalized) ? "ASSISTANCE_APPLICANT" : "DONOR";
    }

    private String generateUniqueId(String roleName) {
        String prefix = switch (roleName) {
            case "DONOR" -> "TC-DNR";
            case "ASSISTANCE_APPLICANT" -> "TC-APP";
            case "TRUST_STAFF" -> "TC-STF";
            case "SUPER_ADMIN" -> "TC-ADM";
            default -> "TC-USR";
        };
        return prefix + "-" + Year.now() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
    }
}
