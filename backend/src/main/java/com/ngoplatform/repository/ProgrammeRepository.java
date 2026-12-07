package com.ngoplatform.repository;

import com.ngoplatform.entity.Programme;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ProgrammeRepository extends JpaRepository<Programme, Long> {
    List<Programme> findByPublishedTrue();
    Optional<Programme> findBySlug(String slug);
}
