package com.ngoplatform.controller;

import com.ngoplatform.dto.AdminInviteRequest;
import com.ngoplatform.dto.AdminInviteResponse;
import com.ngoplatform.service.SupabaseAdminInvitationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/users")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminInvitationController {

    private final SupabaseAdminInvitationService invitationService;

    public AdminInvitationController(SupabaseAdminInvitationService invitationService) {
        this.invitationService = invitationService;
    }

    @PostMapping("/invitations")
    public ResponseEntity<AdminInviteResponse> invite(
            @Valid @RequestBody AdminInviteRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(invitationService.invite(request, authentication.getName()));
    }
}
