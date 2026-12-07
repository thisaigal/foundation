package com.ngoplatform.dto;

import jakarta.validation.constraints.Size;
import java.util.List;

public record AdminUserAccessRequest(
        @Size(max = 50) String role,
        @Size(max = 30) List<@Size(max = 50) String> permissions,
        Boolean active
) {}
