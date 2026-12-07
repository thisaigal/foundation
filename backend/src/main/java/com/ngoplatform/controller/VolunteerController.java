package com.ngoplatform.controller;

import com.ngoplatform.dto.VolunteerRequest;
import com.ngoplatform.entity.Volunteer;
import com.ngoplatform.service.VolunteerService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/volunteers")
public class VolunteerController {

    private final VolunteerService service;

    public VolunteerController(VolunteerService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<Volunteer> apply(@Valid @RequestBody VolunteerRequest req) {
        return ResponseEntity.ok(service.apply(req));
    }
}
