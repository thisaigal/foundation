package com.ngoplatform.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record AdminReportResponse(List<Signup> signups, List<Payment> payments) {

    public record Signup(
            Long id,
            String memberId,
            String fullName,
            String email,
            String phone,
            String role,
            boolean active,
            Instant signedUpAt
    ) {}

    public record Payment(
            Long transactionId,
            Long donationId,
            String donorName,
            String donorEmail,
            String donorPhone,
            BigDecimal amount,
            String frequency,
            String donationStatus,
            String transactionStatus,
            String purpose,
            String campaign,
            String programme,
            String gatewayOrderId,
            String gatewayPaymentId,
            Instant createdAt,
            Instant verifiedAt
    ) {}
}
