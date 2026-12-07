package com.ngoplatform.dto;

import java.util.List;

public record AuthResponse(
        String token,
        String uniqueId,
        String email,
        String fullName,
        String role,
        List<String> permissions
) {}
