package com.ngoplatform.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record PaymentCreateRequest(
        @NotNull(message = "Donation ID is required")
        @Positive(message = "Donation ID must be positive")
        Long donationId
) {}
