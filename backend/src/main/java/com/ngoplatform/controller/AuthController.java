package com.ngoplatform.controller;

import com.ngoplatform.dto.*;
import com.ngoplatform.security.SupabaseUserSyncService;
import com.ngoplatform.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final SupabaseUserSyncService supabaseUserSyncService;

    public AuthController(AuthService authService, SupabaseUserSyncService supabaseUserSyncService) {
        this.authService = authService;
        this.supabaseUserSyncService = supabaseUserSyncService;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/register/donor")
    public ResponseEntity<AuthResponse> registerDonor(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.ok(authService.registerWithRole(request, "DONOR"));
    }

    @PostMapping("/register/applicant")
    public ResponseEntity<AuthResponse> registerApplicant(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.ok(authService.registerWithRole(request, "ASSISTANCE_APPLICANT"));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        return ResponseEntity.ok(authService.requestPasswordReset(request.email()));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        return ResponseEntity.ok(authService.resetPassword(request.token(), request.newPassword()));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout() {
        return ResponseEntity.ok(Map.of("message", "Logged out successfully"));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication auth) {
        if (auth == null) return ResponseEntity.status(401).build();
        return supabaseUserSyncService.getProfileByEmail(auth.getName())
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.ok(Map.of(
                        "email", auth.getName(),
                        "authorities", auth.getAuthorities()
                )));
    }

    @PostMapping("/sync")
    public ResponseEntity<?> syncProfile(Authentication auth) {
        return me(auth);
    }
}
