package com.ngoplatform.repository;

import com.ngoplatform.entity.ContactMessage;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContactMessageRepository extends JpaRepository<ContactMessage, Long> {
    long countByStatus(String status);
}
