package com.ngoplatform.repository;

import com.ngoplatform.entity.News;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface NewsRepository extends JpaRepository<News, Long> {
    List<News> findByPublishedTrueOrderByPublishedAtDesc();
    Optional<News> findBySlug(String slug);
}
