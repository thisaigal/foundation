package com.ngoplatform.repository;

import com.ngoplatform.entity.Campaign;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CampaignRepository extends JpaRepository<Campaign, Long> {
    List<Campaign> findByStatus(String status);
    Optional<Campaign> findBySlug(String slug);
    long countByStatus(String status);
}
