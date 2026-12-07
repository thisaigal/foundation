package com.ngoplatform.repository;

import com.ngoplatform.entity.Donation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.math.BigDecimal;
import java.util.List;

public interface DonationRepository extends JpaRepository<Donation, Long> {
    long countByStatus(String status);
    List<Donation> findByDonorUniqueIdIgnoreCase(String donorUniqueId);
    List<Donation> findByDonorEmailIgnoreCase(String donorEmail);

    @Query("SELECT COALESCE(SUM(d.amount), 0) FROM Donation d WHERE d.status = 'SUCCESS'")
    BigDecimal sumVerifiedDonations();
}
