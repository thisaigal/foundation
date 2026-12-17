package com.ngoplatform.controller;

import com.ngoplatform.dto.PaymentCreateRequest;
import com.ngoplatform.dto.PaymentOrderResponse;
import com.ngoplatform.dto.PaymentVerifyRequest;
import com.ngoplatform.entity.Transaction;
import com.ngoplatform.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/payments")
public class PaymentController {

    private final PaymentService service;

    public PaymentController(PaymentService service) {
        this.service = service;
    }

    @PostMapping("/create")
    public ResponseEntity<PaymentOrderResponse> create(@Valid @RequestBody PaymentCreateRequest req) {
        return ResponseEntity.ok(service.createOrder(req.donationId()));
    }

    @PostMapping("/verify")
    public ResponseEntity<Transaction> verify(@Valid @RequestBody PaymentVerifyRequest req) {
        return ResponseEntity.ok(service.verifyPayment(req));
    }

    @PostMapping("/webhook")
    public ResponseEntity<Map<String, String>> webhook(@RequestHeader(value = "X-Razorpay-Signature", required = false) String sig,
                                                       @RequestBody String rawPayload) {
        if (!service.verifyWebhookSignature(rawPayload, sig)) {
            return ResponseEntity.status(401).body(Map.of("status", "invalid or missing signature"));
        }
        return ResponseEntity.ok(Map.of("status", "webhook verified"));
    }
}
