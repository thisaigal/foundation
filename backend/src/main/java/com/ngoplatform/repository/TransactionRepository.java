package com.ngoplatform.repository;

import com.ngoplatform.entity.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    Optional<Transaction> findByGatewayOrderId(String gatewayOrderId);
    boolean existsByGatewayPaymentId(String gatewayPaymentId);
}
