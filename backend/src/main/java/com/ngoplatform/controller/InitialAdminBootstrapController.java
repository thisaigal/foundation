package com.ngoplatform.controller;

import com.ngoplatform.dto.AdminInviteResponse;
import com.ngoplatform.dto.InitialAdminBootstrapRequest;
import com.ngoplatform.dto.InitialAdminBootstrapStatus;
import com.ngoplatform.service.SupabaseAdminInvitationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth/bootstrap-admin")
public class InitialAdminBootstrapController {

    private final SupabaseAdminInvitationService invitationService;

    public InitialAdminBootstrapController(SupabaseAdminInvitationService invitationService) {
        this.invitationService = invitationService;
    }

    @GetMapping("/status")
    public ResponseEntity<InitialAdminBootstrapStatus> status() {
        return ResponseEntity.ok(invitationService.getBootstrapStatus());
    }

    @PostMapping
    public ResponseEntity<AdminInviteResponse> bootstrap(
            @Valid @RequestBody InitialAdminBootstrapRequest request
    ) {
        return ResponseEntity.ok(invitationService.bootstrapInitialAdmin(request.fullName()));
    }
}
