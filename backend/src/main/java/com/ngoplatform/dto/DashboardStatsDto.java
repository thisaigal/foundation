package com.ngoplatform.dto;

import java.math.BigDecimal;

public record DashboardStatsDto(
        long totalDonations,
        BigDecimal totalDonationAmount,
        long successfulTransactions,
        long pendingTransactions,
        long totalVolunteers,
        long activeCampaigns,
        long totalProgrammes,
        long newEnquiries
) {}
