package com.ngoplatform.repository;

import com.ngoplatform.entity.Campaign;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface CampaignRepository extends JpaRepository<Campaign, Long> {
    List<Campaign> findByStatus(String status);
    Optional<Campaign> findBySlug(String slug);
    long countByStatus(String status);

    @Modifying
    @Query("UPDATE Campaign c SET c.raisedAmount = c.raisedAmount + :delta WHERE c.id = :id")
    int incrementRaisedAmount(@Param("id") Long id, @Param("delta") BigDecimal delta);
}
