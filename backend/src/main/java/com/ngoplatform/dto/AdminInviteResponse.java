package com.ngoplatform.dto;

import java.util.UUID;

public record AdminInviteResponse(
        UUID userId,
        String email,
        String fullName,
        String role,
        String message
) {}
