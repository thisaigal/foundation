package com.ngoplatform.controller;

import com.ngoplatform.entity.Gallery;
import com.ngoplatform.repository.GalleryRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/gallery")
public class GalleryController {

    private final GalleryRepository repo;

    public GalleryController(GalleryRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public ResponseEntity<List<Gallery>> list() {
        return ResponseEntity.ok(repo.findAll());
    }
}
