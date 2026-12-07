package com.ngoplatform.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public record AdminInviteRequest(
        @NotBlank @Size(max = 120) String fullName,
        @NotBlank @Email @Size(max = 150) String email,
        @Size(max = 40) String phone,
        @NotBlank @Size(max = 50) String role,
        @Size(max = 30) List<@Size(max = 50) String> permissions
) {
    public AdminInviteRequest {
        permissions = permissions == null ? List.of() : List.copyOf(permissions);
    }
}
