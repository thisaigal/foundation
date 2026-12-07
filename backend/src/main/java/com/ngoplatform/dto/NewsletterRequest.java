package com.ngoplatform.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record NewsletterRequest(
        @NotBlank(message = "Email is required")
        @Email(message = "Valid email address is required")
        @Size(max = 150)
        String email
) {}
