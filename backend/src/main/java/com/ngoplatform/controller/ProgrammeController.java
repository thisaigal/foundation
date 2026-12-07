package com.ngoplatform.controller;

import com.ngoplatform.entity.Programme;
import com.ngoplatform.service.ProgrammeService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/programmes")
public class ProgrammeController {

    private final ProgrammeService service;

    public ProgrammeController(ProgrammeService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<Programme>> list() {
        return ResponseEntity.ok(service.getPublished());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Programme> get(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }
}
