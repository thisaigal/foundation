package com.ngoplatform.controller;

import com.ngoplatform.dto.AdminReportResponse;
import com.ngoplatform.entity.Donation;
import com.ngoplatform.entity.Transaction;
import com.ngoplatform.entity.User;
import com.ngoplatform.repository.TransactionRepository;
import com.ngoplatform.repository.UserRepository;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/reports")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminReportController {

    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;

    public AdminReportController(UserRepository userRepository,
                                 TransactionRepository transactionRepository) {
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
    }

    @GetMapping("/records")
    @Transactional(readOnly = true)
    public AdminReportResponse records() {
        List<AdminReportResponse.Signup> signups = userRepository
                .findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(this::toSignup)
                .toList();

        List<AdminReportResponse.Payment> payments = transactionRepository.findAllForAdminReport()
                .stream()
                .map(this::toPayment)
                .toList();

        return new AdminReportResponse(signups, payments);
    }

    private AdminReportResponse.Signup toSignup(User user) {
        return new AdminReportResponse.Signup(
                user.getId(),
                user.getUniqueId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole() != null ? user.getRole().getName() : "",
                user.isActive(),
                user.getCreatedAt()
        );
    }

    private AdminReportResponse.Payment toPayment(Transaction transaction) {
        Donation donation = transaction.getDonation();
        return new AdminReportResponse.Payment(
                transaction.getId(),
                donation.getId(),
                donation.getDonorName(),
                donation.getDonorEmail(),
                donation.getDonorPhone(),
                donation.getAmount(),
                donation.getFrequency(),
                donation.getStatus(),
                transaction.getPaymentStatus(),
                donation.getPurpose(),
                donation.getCampaign() != null ? donation.getCampaign().getTitle() : null,
                donation.getProgramme() != null ? donation.getProgramme().getTitle() : null,
                transaction.getGatewayOrderId(),
                transaction.getGatewayPaymentId(),
                donation.getCreatedAt(),
                transaction.getVerifiedAt()
        );
    }
}
