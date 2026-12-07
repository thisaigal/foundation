package com.ngoplatform;

import com.ngoplatform.controller.AdminReportController;
import com.ngoplatform.entity.Campaign;
import com.ngoplatform.entity.Donation;
import com.ngoplatform.entity.Programme;
import com.ngoplatform.entity.Role;
import com.ngoplatform.entity.Transaction;
import com.ngoplatform.entity.User;
import com.ngoplatform.repository.TransactionRepository;
import com.ngoplatform.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminReportControllerTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private TransactionRepository transactionRepository;

    @Test
    void recordsMapsSignupAndPaymentFieldsForExport() {
        Role role = new Role();
        role.setName("DONOR");

        User user = new User();
        user.setId(7L);
        user.setUniqueId("TC-DNR-2026-ABC123");
        user.setFullName("Donor Name");
        user.setEmail("donor@example.org");
        user.setPhone("1234567890");
        user.setRole(role);

        Campaign campaign = new Campaign();
        campaign.setTitle("School Kits");

        Programme programme = new Programme();
        programme.setTitle("Education");

        Donation donation = new Donation();
        donation.setId(11L);
        donation.setDonorName("Donor Name");
        donation.setDonorEmail("donor@example.org");
        donation.setDonorPhone("1234567890");
        donation.setAmount(new BigDecimal("250.00"));
        donation.setFrequency("ONE_TIME");
        donation.setStatus("SUCCESS");
        donation.setPurpose("Books");
        donation.setCampaign(campaign);
        donation.setProgramme(programme);

        Transaction transaction = new Transaction();
        transaction.setId(15L);
        transaction.setDonation(donation);
        transaction.setGatewayOrderId("ORDER-15");
        transaction.setGatewayPaymentId("PAYMENT-15");
        transaction.setPaymentStatus("VERIFIED");
        transaction.setVerifiedAt(Instant.parse("2026-12-01T10:15:30Z"));

        when(userRepository.findAll(any(Sort.class))).thenReturn(List.of(user));
        when(transactionRepository.findAllForAdminReport()).thenReturn(List.of(transaction));

        var report = new AdminReportController(userRepository, transactionRepository).records();

        assertEquals(1, report.signups().size());
        assertEquals("Donor Name", report.signups().get(0).fullName());
        assertEquals("donor@example.org", report.signups().get(0).email());
        assertEquals("DONOR", report.signups().get(0).role());

        assertEquals(1, report.payments().size());
        var payment = report.payments().get(0);
        assertEquals(15L, payment.transactionId());
        assertEquals(11L, payment.donationId());
        assertEquals(new BigDecimal("250.00"), payment.amount());
        assertEquals("School Kits", payment.campaign());
        assertEquals("Education", payment.programme());
        assertEquals("ORDER-15", payment.gatewayOrderId());
        assertEquals("PAYMENT-15", payment.gatewayPaymentId());
        assertEquals(Instant.parse("2026-12-01T10:15:30Z"), payment.verifiedAt());
        assertNotNull(payment.createdAt());
    }
}
