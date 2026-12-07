package com.ngoplatform.repository;

import com.ngoplatform.entity.SuccessStory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SuccessStoryRepository extends JpaRepository<SuccessStory, Long> {
    List<SuccessStory> findByPublishedTrue();
}
