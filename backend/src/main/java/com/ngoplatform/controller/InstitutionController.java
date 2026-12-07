package com.ngoplatform.controller;

import com.ngoplatform.entity.Institution;
import com.ngoplatform.service.InstitutionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/institutions")
public class InstitutionController {

    private final InstitutionService service;

    public InstitutionController(InstitutionService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<Institution>> list() {
        return ResponseEntity.ok(service.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Institution> get(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }
}
