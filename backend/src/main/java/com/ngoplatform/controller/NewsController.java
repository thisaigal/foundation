package com.ngoplatform.controller;

import com.ngoplatform.entity.News;
import com.ngoplatform.exception.ResourceNotFoundException;
import com.ngoplatform.repository.NewsRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/news")
public class NewsController {

    private final NewsRepository repo;

    public NewsController(NewsRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public ResponseEntity<List<News>> list() {
        return ResponseEntity.ok(repo.findByPublishedTrueOrderByPublishedAtDesc());
    }

    @GetMapping("/{slug}")
    public ResponseEntity<News> bySlug(@PathVariable String slug) {
        return ResponseEntity.ok(repo.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("News article not found: " + slug)));
    }
}
