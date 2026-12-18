package com.ngoplatform.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth/bootstrap-admin")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class InitialAdminBootstrapController {

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> status() {
        return ResponseEntity.status(HttpStatus.GONE).body(Map.of(
                "enabled", false,
                "message", "Initial administrator bootstrap has been permanently disabled."
        ));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> bootstrap() {
        return ResponseEntity.status(HttpStatus.GONE).body(Map.of(
                "enabled", false,
                "message", "Initial administrator bootstrap has been permanently disabled."
        ));
    }
}
