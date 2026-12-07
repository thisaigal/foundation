package com.ngoplatform.repository;

import com.ngoplatform.entity.Transaction;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    Optional<Transaction> findByDonationId(Long donationId);
    Optional<Transaction> findByGatewayOrderId(String gatewayOrderId);
    boolean existsByGatewayPaymentId(String gatewayPaymentId);

    @EntityGraph(attributePaths = {"donation", "donation.campaign", "donation.programme"})
    @Query("SELECT t FROM Transaction t ORDER BY t.id DESC")
    List<Transaction> findAllForAdminReport();
}
