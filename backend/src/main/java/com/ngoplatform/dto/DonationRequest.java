package com.ngoplatform.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;

public record DonationRequest(
        @NotBlank String donorName,
        @NotBlank @Email String donorEmail,
        @NotBlank @Pattern(regexp = "^[0-9+\\-\\s()]{10,20}$", message = "Valid 10-15 digit phone number is required") String donorPhone,
        @NotNull @DecimalMin("1.00") BigDecimal amount,
        String frequency,
        String purpose,
        Long campaignId,
        Long programmeId,
        Boolean anonymousPublic
) {}
