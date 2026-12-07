package com.ngoplatform.dto;

public record InitialAdminBootstrapStatus(
        boolean enabled,
        String email,
        String message
) {}
