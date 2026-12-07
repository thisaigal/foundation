package com.ngoplatform.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record VolunteerRequest(
        @NotBlank String fullName,
        @NotBlank @Email String email,
        @NotBlank String phone,
        String city,
        String areaOfInterest,
        String availability,
        String motivation
) {}
