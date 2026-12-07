package com.ngoplatform.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ContactRequest(
        @NotBlank @Size(min = 2, max = 140) String name,
        @NotBlank @Email @Size(max = 150) String email,
        @Size(max = 40) String phone,
        @Size(max = 180) String subject,
        @NotBlank @Size(min = 5, max = 5000) String message
) {}
