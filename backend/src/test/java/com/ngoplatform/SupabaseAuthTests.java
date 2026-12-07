package com.ngoplatform;

import com.ngoplatform.entity.Role;
import com.ngoplatform.entity.User;
import com.ngoplatform.repository.RoleRepository;
import com.ngoplatform.repository.UserRepository;
import com.ngoplatform.security.SupabaseJwtService;
import com.ngoplatform.security.SupabaseUserSyncService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SupabaseAuthTests {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RoleRepository roleRepository;

    @InjectMocks
    private SupabaseUserSyncService syncService;

    @Test
    void syncProvisionsDonorAndBlocksAdminSelfElevation() {
        UUID authId = UUID.randomUUID();
        Role donorRole = new Role();
        donorRole.setId(3L);
        donorRole.setName("DONOR");

        when(userRepository.findBySupabaseAuthId(authId)).thenReturn(Optional.empty());
        when(userRepository.findByEmail("supporter@example.org")).thenReturn(Optional.empty());
        when(roleRepository.findByName("DONOR")).thenReturn(Optional.of(donorRole));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User provisioned = syncService.syncOrProvisionUser(
                authId,
                "Supporter@Example.org",
                "Ananya",
                "9876543210",
                "SUPER_ADMIN",
                true
        );

        assertEquals("DONOR", provisioned.getRole().getName());
        assertEquals("supporter@example.org", provisioned.getEmail());
        assertEquals(authId, provisioned.getSupabaseAuthId());
        assertNotNull(provisioned.getUniqueId());
        assertTrue(provisioned.getUniqueId().startsWith("TC-DNR-"));
    }

    @Test
    void verifySupabaseHs256JwtAcceptsValidTokenAndRejectsWrongIssuer() {
        String secret = "super-secret-supabase-jwt-key-with-at-least-32-bytes";
        SupabaseJwtService jwtService = new SupabaseJwtService();
        ReflectionTestUtils.setField(jwtService, "supabaseUrl", "https://demo-ref.supabase.co");
        ReflectionTestUtils.setField(jwtService, "supabaseJwtSecret", secret);

        String validToken = Jwts.builder()
                .subject(UUID.randomUUID().toString())
                .issuer("https://demo-ref.supabase.co/auth/v1")
                .claim("email", "donor@ngoplatform.org")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8)))
                .compact();

        Optional<Claims> verified = jwtService.verifyToken(validToken);
        assertTrue(verified.isPresent());
        assertEquals("donor@ngoplatform.org", verified.get().get("email", String.class));

        String wrongIssuerToken = Jwts.builder()
                .subject(UUID.randomUUID().toString())
                .issuer("https://evil.example.com/auth/v1")
                .claim("email", "donor@ngoplatform.org")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8)))
                .compact();

        assertTrue(jwtService.verifyToken(wrongIssuerToken).isEmpty());
    }
}
