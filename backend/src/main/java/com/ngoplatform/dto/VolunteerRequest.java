package com.ngoplatform.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record VolunteerRequest(
        @NotBlank @Size(min = 2, max = 140) String fullName,
        @NotBlank @Email @Size(max = 150) String email,
        @NotBlank @Pattern(regexp = "^[0-9+\\-\\s()]{10,20}$", message = "Valid 10-15 digit phone number is required") String phone,
        @Size(max = 100) String city,
        @Size(max = 140) String areaOfInterest,
        @Size(max = 80) String availability,
        @Size(max = 2000) String motivation
) {}
