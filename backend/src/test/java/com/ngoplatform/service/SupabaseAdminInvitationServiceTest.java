package com.ngoplatform.service;

import com.ngoplatform.dto.InitialAdminBootstrapStatus;
import com.ngoplatform.entity.Role;
import com.ngoplatform.entity.User;
import com.ngoplatform.repository.RoleRepository;
import com.ngoplatform.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.server.ResponseStatusException;
import org.mockito.ArgumentCaptor;

import java.time.Duration;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SupabaseAdminInvitationServiceTest {

    @Test
    void bootstrapCannotInviteAgainAfterAnActiveSupabaseSuperAdminExists() {
        UserRepository userRepository = mock(UserRepository.class);
        RestTemplate restTemplate = mock(RestTemplate.class);
        when(userRepository.existsActiveSupabaseSuperAdmin()).thenReturn(true);

        SupabaseAdminInvitationService service = service(userRepository, restTemplate, mock(RoleRepository.class));
        InitialAdminBootstrapStatus status = service.getBootstrapStatus();

        assertFalse(status.enabled());
        assertThrows(ResponseStatusException.class, () -> service.bootstrapInitialAdmin("Initial Admin"));
        verify(restTemplate, never()).postForEntity(anyString(), any(), any());
    }

    @Test
    void bootstrapInvitesConfiguredAdminWithoutSendingOrStoringAPassword() {
        UserRepository userRepository = mock(UserRepository.class);
        RoleRepository roleRepository = mock(RoleRepository.class);
        AdminService adminService = mock(AdminService.class);
        RestTemplate restTemplate = mock(RestTemplate.class);
        UUID authId = UUID.randomUUID();

        Role superAdminRole = new Role();
        superAdminRole.setName("SUPER_ADMIN");
        when(userRepository.existsActiveSupabaseSuperAdmin()).thenReturn(false);
        when(userRepository.findByEmail("admin@example.org")).thenReturn(Optional.empty());
        when(userRepository.findBySupabaseAuthId(authId)).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(roleRepository.findByName("SUPER_ADMIN")).thenReturn(Optional.of(superAdminRole));
        when(restTemplate.postForEntity(
                anyString(),
                any(HttpEntity.class),
                eq(SupabaseAdminInvitationService.SupabaseInviteUserResponse.class)
        )).thenReturn(ResponseEntity.ok(new SupabaseAdminInvitationService.SupabaseInviteUserResponse(
                authId,
                "admin@example.org"
        )));

        SupabaseAdminInvitationService service = service(userRepository, restTemplate, roleRepository, adminService);
        var response = service.bootstrapInitialAdmin("Initial Admin");

        assertEquals("admin@example.org", response.email());
        assertEquals("SUPER_ADMIN", response.role());
        verify(userRepository).save(org.mockito.ArgumentMatchers.argThat(user ->
                authId.equals(user.getSupabaseAuthId())
                        && "admin@example.org".equals(user.getEmail())
                        && "Initial Admin".equals(user.getFullName())
                        && "SUPER_ADMIN".equals(user.getRole().getName())
                        && user.getPasswordHash() == null
        ));
        ArgumentCaptor<HttpEntity> requestCaptor = ArgumentCaptor.forClass(HttpEntity.class);
        verify(restTemplate).postForEntity(
                org.mockito.ArgumentMatchers.contains("/auth/v1/invite"),
                requestCaptor.capture(),
                eq(SupabaseAdminInvitationService.SupabaseInviteUserResponse.class)
        );
        Map<?, ?> requestBody = (Map<?, ?>) requestCaptor.getValue().getBody();
        assertFalse(requestBody.containsKey("password"));
        assertEquals("admin@example.org", requestBody.get("email"));
        assertEquals(Map.of("full_name", "Initial Admin"), requestBody.get("data"));
        assertTrue(response.message().contains("set their password"));
    }

    private SupabaseAdminInvitationService service(
            UserRepository userRepository,
            RestTemplate restTemplate,
            RoleRepository roleRepository
    ) {
        return service(userRepository, restTemplate, roleRepository, mock(AdminService.class));
    }

    private SupabaseAdminInvitationService service(
            UserRepository userRepository,
            RestTemplate restTemplate,
            RoleRepository roleRepository,
            AdminService adminService
    ) {
        RestTemplateBuilder builder = mock(RestTemplateBuilder.class);
        when(builder.setConnectTimeout(any(Duration.class))).thenReturn(builder);
        when(builder.setReadTimeout(any(Duration.class))).thenReturn(builder);
        when(builder.build()).thenReturn(restTemplate);
        return new SupabaseAdminInvitationService(
                builder,
                userRepository,
                roleRepository,
                adminService,
                "https://project.supabase.co",
                "service-role-secret",
                "http://localhost:5173",
                "admin@example.org"
        );
    }
}
