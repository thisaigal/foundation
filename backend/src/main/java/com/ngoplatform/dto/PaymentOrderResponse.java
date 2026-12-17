package com.ngoplatform.dto;

public record PaymentOrderResponse(
        Long donationId,
        String gatewayOrderId,
        String keyId,
        Long amount,
        String currency,
        String donorName,
        String donorEmail,
        String donorPhone
) {}
