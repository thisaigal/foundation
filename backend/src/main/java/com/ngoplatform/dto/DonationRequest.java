package com.ngoplatform.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record DonationRequest(
        @NotBlank @Size(min = 2, max = 140) String donorName,
        @NotBlank @Email @Size(max = 150) String donorEmail,
        @NotBlank @Pattern(regexp = "^[0-9+\\-\\s()]{10,20}$", message = "Valid 10-15 digit phone number is required") String donorPhone,
        @NotNull @DecimalMin("1.00") @DecimalMax("100000000.00") BigDecimal amount,
        @Pattern(regexp = "^(ONE_TIME|MONTHLY)$", message = "Frequency must be ONE_TIME or MONTHLY") String frequency,
        @Size(max = 180) String purpose,
        Long campaignId,
        Long programmeId,
        Boolean anonymousPublic
) {}
