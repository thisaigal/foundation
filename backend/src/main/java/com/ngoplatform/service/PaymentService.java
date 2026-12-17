package com.ngoplatform.service;

import com.ngoplatform.dto.PaymentVerifyRequest;
import com.ngoplatform.dto.PaymentOrderResponse;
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
import java.math.RoundingMode;

@Service
public class PaymentService {

    private final TransactionRepository transactionRepo;
    private final DonationRepository donationRepo;
    private final CampaignRepository campaignRepo;
    private final EmailService emailService;
    private final AdminService adminService;
    private final RazorpayGateway razorpayGateway;

    @Value("${app.payment.razorpay-key-secret}")
    private String razorpayKeySecret;

    @Value("${app.payment.razorpay-webhook-secret:}")
    private String razorpayWebhookSecret;

    public PaymentService(TransactionRepository transactionRepo,
                          DonationRepository donationRepo,
                          CampaignRepository campaignRepo,
                          EmailService emailService,
                          AdminService adminService,
                          RazorpayGateway razorpayGateway) {
        this.transactionRepo = transactionRepo;
        this.donationRepo = donationRepo;
        this.campaignRepo = campaignRepo;
        this.emailService = emailService;
        this.adminService = adminService;
        this.razorpayGateway = razorpayGateway;
    }

    public PaymentOrderResponse createOrder(Long donationId) {
        if (donationId == null || donationId <= 0) {
            throw new IllegalArgumentException("Valid donationId is required");
        }
        Donation donation = donationRepo.findById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));

        if ("SUCCESS".equals(donation.getStatus())) {
            throw new IllegalArgumentException("Donation has already been paid and verified");
        }
        if (!"ONE_TIME".equals(donation.getFrequency())) {
            throw new IllegalArgumentException("Only one-time donations are currently supported.");
        }

        long amountPaise;
        try {
            amountPaise = donation.getAmount()
                    .movePointRight(2)
                    .setScale(0, RoundingMode.UNNECESSARY)
                    .longValueExact();
        } catch (ArithmeticException ex) {
            throw new IllegalArgumentException("Donation amount must be a valid INR amount.", ex);
        }

        var existingTx = transactionRepo.findByDonationId(donationId);
        Transaction tx;
        if (existingTx.isPresent()) {
            tx = existingTx.get();
            if ("VERIFIED".equals(tx.getPaymentStatus())) {
                throw new IllegalArgumentException("Donation order has already been verified");
            }
            if (tx.getGatewayOrderId() != null && tx.getGatewayOrderId().startsWith("order_")) {
                return toPaymentOrderResponse(donation, tx, amountPaise);
            }
        } else {
            tx = new Transaction();
            tx.setDonation(donation);
        }

        RazorpayGateway.RazorpayOrder gatewayOrder = razorpayGateway.createOrder(
                amountPaise,
                "donation-" + donationId,
                donationId
        );
        if (gatewayOrder == null || gatewayOrder.id() == null || !gatewayOrder.id().startsWith("order_")
                || !Long.valueOf(amountPaise).equals(gatewayOrder.amount())
                || !"INR".equals(gatewayOrder.currency())) {
            throw new IllegalStateException("Razorpay returned an invalid order response.");
        }

        tx.setGatewayOrderId(gatewayOrder.id());
        tx.setPaymentStatus("CREATED");
        return toPaymentOrderResponse(donation, transactionRepo.save(tx), amountPaise);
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

        String secret = razorpayKeySecret == null ? "" : razorpayKeySecret.trim();
        String expectedSig = hmacSha256(req.gatewayOrderId() + "|" + req.gatewayPaymentId(), secret);
        if (!constantTimeEquals(expectedSig, req.signature())) {
            throw new IllegalArgumentException("Invalid payment signature");
        }

        RazorpayGateway.RazorpayPayment gatewayPayment = razorpayGateway.fetchPayment(req.gatewayPaymentId());
        long expectedAmountPaise = tx.getDonation().getAmount()
                .movePointRight(2)
                .setScale(0, RoundingMode.UNNECESSARY)
                .longValueExact();
        if (gatewayPayment == null
                || !req.gatewayPaymentId().equals(gatewayPayment.id())
                || !req.gatewayOrderId().equals(gatewayPayment.orderId())
                || !Long.valueOf(expectedAmountPaise).equals(gatewayPayment.amount())
                || !"INR".equals(gatewayPayment.currency())) {
            throw new IllegalArgumentException("Razorpay payment is not captured for this donation.");
        }
        if ("authorized".equals(gatewayPayment.status())) {
            gatewayPayment = razorpayGateway.capturePayment(req.gatewayPaymentId(), expectedAmountPaise);
        }
        if (gatewayPayment == null || !"captured".equals(gatewayPayment.status())) {
            throw new IllegalArgumentException("Razorpay payment is not captured for this donation.");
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
        if (razorpayWebhookSecret == null || razorpayWebhookSecret.isBlank()
                || providedSignature == null || providedSignature.isBlank() || payload == null) {
            return false;
        }
        String expected = hmacSha256(payload, razorpayWebhookSecret);
        return constantTimeEquals(expected, providedSignature.trim());
    }

    private PaymentOrderResponse toPaymentOrderResponse(Donation donation, Transaction tx, long amountPaise) {
        return new PaymentOrderResponse(
                donation.getId(),
                tx.getGatewayOrderId(),
                razorpayGateway.getKeyId(),
                amountPaise,
                "INR",
                donation.getDonorName(),
                donation.getDonorEmail(),
                donation.getDonorPhone()
        );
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
