package com.ngoplatform.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record PartnershipRequest(
        @NotBlank String organisationName,
        @NotBlank String contactPerson,
        @NotBlank @Email String contactEmail,
        String contactPhone,
        @NotBlank String partnershipType,
        String proposalSummary
) {}
