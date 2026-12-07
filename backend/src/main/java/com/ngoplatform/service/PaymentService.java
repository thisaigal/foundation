package com.ngoplatform.service;

import com.ngoplatform.dto.PaymentVerifyRequest;
import com.ngoplatform.entity.Campaign;
import com.ngoplatform.entity.Donation;
import com.ngoplatform.entity.Transaction;
import com.ngoplatform.exception.ResourceNotFoundException;
import com.ngoplatform.repository.CampaignRepository;
import com.ngoplatform.repository.DonationRepository;
import com.ngoplatform.repository.TransactionRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class PaymentService {

    private final TransactionRepository transactionRepo;
    private final DonationRepository donationRepo;
    private final CampaignRepository campaignRepo;
    private final EmailService emailService;
    private final AdminService adminService;

    @Value("${app.payment.webhook-secret}")
    private String webhookSecret;

    public PaymentService(TransactionRepository transactionRepo,
                          DonationRepository donationRepo,
                          CampaignRepository campaignRepo,
                          EmailService emailService,
                          AdminService adminService) {
        this.transactionRepo = transactionRepo;
        this.donationRepo = donationRepo;
        this.campaignRepo = campaignRepo;
        this.emailService = emailService;
        this.adminService = adminService;
    }

    @Transactional
    public Transaction createOrder(Long donationId) {
        if (donationId == null || donationId <= 0) {
            throw new IllegalArgumentException("Valid donationId is required");
        }
        Donation donation = donationRepo.findById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));

        if ("SUCCESS".equals(donation.getStatus())) {
            throw new IllegalArgumentException("Donation has already been paid and verified");
        }

        var existingTx = transactionRepo.findByDonationId(donationId);
        if (existingTx.isPresent()) {
            Transaction tx = existingTx.get();
            if ("VERIFIED".equals(tx.getPaymentStatus())) {
                throw new IllegalArgumentException("Donation order has already been verified");
            }
            return tx;
        }

        Transaction tx = new Transaction();
        tx.setDonation(donation);
        tx.setGatewayOrderId("ORD-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase());
        tx.setPaymentStatus("CREATED");
        return transactionRepo.save(tx);
    }

    @Transactional
    public Transaction verifyPayment(PaymentVerifyRequest req) {
        if (transactionRepo.existsByGatewayPaymentId(req.gatewayPaymentId())) {
            throw new IllegalArgumentException("Duplicate payment ID detected");
        }

        Transaction tx = transactionRepo.findByGatewayOrderId(req.gatewayOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + req.gatewayOrderId()));

        if (tx.getDonation() == null || !tx.getDonation().getId().equals(req.donationId())) {
            throw new IllegalArgumentException("Donation ID does not match payment order");
        }

        if ("VERIFIED".equals(tx.getPaymentStatus()) || "SUCCESS".equals(tx.getDonation().getStatus())) {
            throw new IllegalArgumentException("Donation order has already been verified");
        }

        String expectedSig = hmacSha256(req.gatewayOrderId() + "|" + req.gatewayPaymentId(), webhookSecret);
        if (!constantTimeEquals(expectedSig, req.signature())) {
            throw new IllegalArgumentException("Invalid payment signature");
        }

        tx.setGatewayPaymentId(req.gatewayPaymentId());
        tx.setSignatureHash(req.signature());
        tx.setPaymentStatus("VERIFIED");
        tx.setVerifiedAt(Instant.now());

        Donation donation = tx.getDonation();
        donation.setStatus("SUCCESS");
        donationRepo.save(donation);

        if (donation.getCampaign() != null) {
            campaignRepo.incrementRaisedAmount(donation.getCampaign().getId(), donation.getAmount());
        }

        adminService.logAction(
                donation.getDonorUser() != null ? donation.getDonorUser().getId() : null,
                "PAYMENT_VERIFIED",
                "Payment",
                donation.getId(),
                "Verified gateway payment " + req.gatewayPaymentId()
        );

        emailService.sendNotification(
                donation.getDonorEmail(),
                "Thank You for Your Verified Contribution",
                "Dear " + donation.getDonorName() + ", we have verified your contribution of " + donation.getAmount() + "."
        );

        return transactionRepo.save(tx);
    }

    public boolean verifyWebhookSignature(String payload, String providedSignature) {
        if (providedSignature == null || providedSignature.isBlank() || payload == null) {
            return false;
        }
        String expected = hmacSha256(payload, webhookSecret);
        return constantTimeEquals(expected, providedSignature.trim());
    }

    private boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) return false;
        return MessageDigest.isEqual(
                a.getBytes(StandardCharsets.UTF_8),
                b.getBytes(StandardCharsets.UTF_8)
        );
    }

    private String hmacSha256(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("HMAC verification failed", e);
        }
    }
}
