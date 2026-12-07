package com.ngoplatform.controller;

import com.ngoplatform.entity.ImpactStatistic;
import com.ngoplatform.entity.SuccessStory;
import com.ngoplatform.repository.ImpactStatisticRepository;
import com.ngoplatform.repository.SuccessStoryRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/impact")
public class ImpactController {

    private final ImpactStatisticRepository statsRepo;
    private final SuccessStoryRepository storiesRepo;

    public ImpactController(ImpactStatisticRepository statsRepo, SuccessStoryRepository storiesRepo) {
        this.statsRepo = statsRepo;
        this.storiesRepo = storiesRepo;
    }

    @GetMapping
    public ResponseEntity<List<ImpactStatistic>> stats() {
        return ResponseEntity.ok(statsRepo.findAll());
    }

    @GetMapping("/stories")
    public ResponseEntity<List<SuccessStory>> stories() {
        return ResponseEntity.ok(storiesRepo.findByPublishedTrue());
    }
}
