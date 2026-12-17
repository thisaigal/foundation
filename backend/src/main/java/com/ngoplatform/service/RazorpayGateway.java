package com.ngoplatform.service;

import com.fasterxml.jackson.annotation.JsonProperty;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.function.Supplier;

@Component
public class RazorpayGateway {

    private static final Logger log = LoggerFactory.getLogger(RazorpayGateway.class);
    private static final String PROVIDER_ERROR =
            "Razorpay rejected the payment request. Check that the backend key ID and secret belong to the same account and mode.";

    private final RestClient restClient;
    private final String keyId;
    private final String keySecret;

    public RazorpayGateway(
            RestClient.Builder builder,
            @Value("${app.payment.razorpay-key-id:}") String keyId,
            @Value("${app.payment.razorpay-key-secret:}") String keySecret) {
        this.keyId = keyId == null ? "" : keyId.trim();
        this.keySecret = keySecret == null ? "" : keySecret.trim();
        this.restClient = builder
                .baseUrl("https://api.razorpay.com/v1")
                .defaultHeaders(headers -> headers.setBasicAuth(this.keyId, this.keySecret))
                .defaultStatusHandler(HttpStatusCode::isError, (request, response) -> {
                    log.warn("Razorpay API returned HTTP {}", response.getStatusCode().value());
                    throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, PROVIDER_ERROR);
                })
                .build();
    }

    public String getKeyId() {
        return keyId;
    }

    public RazorpayOrder createOrder(long amountPaise, String receipt, Long donationId) {
        requireCredentials();
        return callRazorpay(() -> restClient.post()
                    .uri("/orders")
                    .body(Map.of(
                            "amount", amountPaise,
                            "currency", "INR",
                            "receipt", receipt,
                            "notes", Map.of("donation_id", donationId.toString())
                    ))
                    .retrieve()
                    .body(RazorpayOrder.class));
    }

    public RazorpayPayment fetchPayment(String paymentId) {
        requireCredentials();
        return callRazorpay(() -> restClient.get()
                    .uri("/payments/{paymentId}", paymentId)
                    .retrieve()
                    .body(RazorpayPayment.class));
    }

    public RazorpayPayment capturePayment(String paymentId, long amountPaise) {
        requireCredentials();
        return callRazorpay(() -> restClient.post()
                    .uri("/payments/{paymentId}/capture", paymentId)
                    .body(Map.of("amount", amountPaise, "currency", "INR"))
                    .retrieve()
                    .body(RazorpayPayment.class));
    }

    private <T> T callRazorpay(Supplier<T> request) {
        try {
            return request.get();
        } catch (ResourceAccessException ex) {
            log.warn("Could not connect to the Razorpay API.");
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "The payment provider could not be reached. Check the backend's outbound network connection."
            );
        }
    }

    private void requireCredentials() {
        if (keyId.isEmpty() || keySecret.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Razorpay API credentials are not configured on the backend."
            );
        }
    }

    public record RazorpayOrder(String id, Long amount, String currency) {}

    public record RazorpayPayment(
            String id,
            @JsonProperty("order_id") String orderId,
            Long amount,
            String currency,
            String status
    ) {}
}
