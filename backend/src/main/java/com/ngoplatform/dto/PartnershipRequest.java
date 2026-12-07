package com.ngoplatform.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PartnershipRequest(
        @NotBlank @Size(min = 2, max = 180) String organisationName,
        @NotBlank @Size(min = 2, max = 140) String contactPerson,
        @NotBlank @Email @Size(max = 150) String contactEmail,
        @Size(max = 40) String contactPhone,
        @NotBlank @Size(max = 80) String partnershipType,
        @Size(max = 3000) String proposalSummary
) {}
