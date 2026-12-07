package com.ngoplatform.service;

import com.ngoplatform.dto.AuthResponse;
import com.ngoplatform.dto.LoginRequest;
import com.ngoplatform.dto.RegisterRequest;
import com.ngoplatform.entity.Role;
import com.ngoplatform.entity.User;
import com.ngoplatform.repository.RoleRepository;
import com.ngoplatform.repository.UserRepository;
import com.ngoplatform.security.JwtService;
import com.ngoplatform.security.UserDetailsServiceImpl;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class AuthService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final long LOCKOUT_SECONDS = 300;
    private static final int MAX_LOCK_ENTRIES = 10_000;

    private final Map<String, AttemptRecord> failedLogins = new ConcurrentHashMap<>();

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserDetailsServiceImpl userDetailsService;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final AdminService adminService;

    public AuthService(AuthenticationManager authenticationManager,
                       UserRepository userRepository,
                       RoleRepository roleRepository,
                       UserDetailsServiceImpl userDetailsService,
                       JwtService jwtService,
                       PasswordEncoder passwordEncoder,
                       EmailService emailService,
                       AdminService adminService) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.userDetailsService = userDetailsService;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.adminService = adminService;
    }

    public AuthResponse login(LoginRequest request) {
        String identifier = request.email().trim();
        String lockKey = identifier.toLowerCase();
        checkAccountLockout(lockKey);

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(lockKey, request.password())
            );
        } catch (org.springframework.security.core.AuthenticationException ex) {
            recordFailedLogin(lockKey);
            throw ex;
        }
        failedLogins.remove(lockKey);

        User user = userRepository.findByEmail(lockKey)
                .or(() -> userRepository.findByUniqueIdIgnoreCase(identifier))
                .orElseThrow();
        if (user.getUniqueId() == null || user.getUniqueId().isBlank()) {
            user.setUniqueId(generateUniqueId(user.getRole().getName()));
            userRepository.save(user);
        }
        UserDetails details = userDetailsService.loadUserByUsername(user.getEmail());
        String token = jwtService.generateToken(details, user.getRole().getName());
        adminService.logAction(user.getId(), "USER_LOGIN", "Auth", user.getId(),
                "Logged in with role " + user.getRole().getName() + " (" + user.getUniqueId() + ")");
        return new AuthResponse(token, user.getUniqueId(), user.getEmail(), user.getFullName(), user.getRole().getName(), user.getPermissionList());
    }

    public AuthResponse registerWithRole(RegisterRequest request, String roleName) {
        String cleanEmail = request.email().trim().toLowerCase();
        validatePasswordComplexity(request.password());
        if (userRepository.findByEmail(cleanEmail).isPresent()) {
            throw new IllegalArgumentException("An account with this email already exists.");
        }
        Role role = roleRepository.findByName(roleName).orElseGet(() -> {
            Role created = new Role();
            created.setName(roleName);
            return roleRepository.save(created);
        });

        User user = new User();
        user.setUniqueId(generateUniqueId(roleName));
        user.setFullName(request.fullName().trim());
        user.setEmail(cleanEmail);
        user.setPhone(request.phone());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(role);
        user.setActive(true);
        User saved = userRepository.save(user);

        UserDetails details = userDetailsService.loadUserByUsername(saved.getEmail());
        String token = jwtService.generateToken(details, role.getName());
        adminService.logAction(saved.getId(), "USER_REGISTERED", "User", saved.getId(),
                "Registered role " + roleName + " (" + saved.getUniqueId() + ")");
        return new AuthResponse(token, saved.getUniqueId(), saved.getEmail(), saved.getFullName(), role.getName(), saved.getPermissionList());
    }

    private String generateUniqueId(String roleName) {
        String prefix = switch (roleName) {
            case "DONOR" -> "TC-DNR";
            case "ASSISTANCE_APPLICANT" -> "TC-APP";
            case "TRUST_STAFF" -> "TC-STF";
            case "SUPER_ADMIN" -> "TC-ADM";
            default -> "TC-USR";
        };
        return prefix + "-" + java.time.Year.now() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
    }

    public Map<String, String> requestPasswordReset(String email) {
        String cleanEmail = email.trim().toLowerCase();
        userRepository.findByEmail(cleanEmail).ifPresent(user -> {
            byte[] randomBytes = new byte[24];
            SECURE_RANDOM.nextBytes(randomBytes);
            String rawToken = "RST-" + HexFormat.of().withUpperCase().formatHex(randomBytes);
            user.setResetTokenHash(sha256(rawToken));
            user.setResetTokenExpiresAt(Instant.now().plusSeconds(900));
            userRepository.save(user);
            emailService.sendNotification(
                    user.getEmail(),
                    "TrustConnect Password Reset",
                    "Use this reset token within 15 minutes: " + rawToken
            );
            adminService.logAction(user.getId(), "PASSWORD_RESET_REQUESTED", "User", user.getId(), "Password reset token issued");
        });
        return Map.of("message", "If an account exists for that email, reset instructions have been sent.");
    }

    public Map<String, String> resetPassword(String rawToken, String newPassword) {
        validatePasswordComplexity(newPassword);
        User user = userRepository.findByResetTokenHash(sha256(rawToken.trim().toUpperCase()))
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired password reset token."));
        if (user.getResetTokenExpiresAt() == null || user.getResetTokenExpiresAt().isBefore(Instant.now())) {
            throw new IllegalArgumentException("Password reset token has expired.");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setResetTokenHash(null);
        user.setResetTokenExpiresAt(null);
        userRepository.save(user);
        failedLogins.remove(user.getEmail().toLowerCase());
        adminService.logAction(user.getId(), "PASSWORD_RESET_COMPLETED", "User", user.getId(), "Password updated securely");
        return Map.of("message", "Password has been reset securely. You may now sign in.");
    }

    private void checkAccountLockout(String lockKey) {
        AttemptRecord record = failedLogins.get(lockKey);
        if (record != null && record.lockedUntilEpochSec > Instant.now().getEpochSecond()) {
            long waitSec = record.lockedUntilEpochSec - Instant.now().getEpochSecond();
            throw new IllegalArgumentException("Account temporarily locked due to repeated failed attempts. Retry in " + waitSec + " seconds.");
        }
    }

    private void recordFailedLogin(String lockKey) {
        long now = Instant.now().getEpochSecond();
        if (failedLogins.size() >= MAX_LOCK_ENTRIES) {
            failedLogins.entrySet().removeIf(e -> e.getValue().lockedUntilEpochSec < now && now - e.getValue().windowStartSec > LOCKOUT_SECONDS);
        }
        failedLogins.compute(lockKey, (k, existing) -> {
            if (existing == null || now - existing.windowStartSec > LOCKOUT_SECONDS) {
                AttemptRecord fresh = new AttemptRecord(now);
                fresh.attempts.incrementAndGet();
                return fresh;
            }
            int count = existing.attempts.incrementAndGet();
            if (count >= MAX_FAILED_ATTEMPTS) {
                existing.lockedUntilEpochSec = now + LOCKOUT_SECONDS;
            }
            return existing;
        });
    }

    private static final class AttemptRecord {
        final long windowStartSec;
        final AtomicInteger attempts = new AtomicInteger(0);
        volatile long lockedUntilEpochSec = 0;

        AttemptRecord(long windowStartSec) {
            this.windowStartSec = windowStartSec;
        }
    }

    private void validatePasswordComplexity(String password) {
        if (password == null || password.length() < 8 || password.length() > 128
                || !password.matches(".*[A-Za-z].*")
                || !password.matches(".*\\d.*")) {
            throw new IllegalArgumentException("Password must be 8-128 characters and include a letter and a number.");
        }
    }

    private String sha256(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("Token hashing failed", e);
        }
    }
}
