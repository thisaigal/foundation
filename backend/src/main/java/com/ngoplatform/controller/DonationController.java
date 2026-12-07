package com.ngoplatform.controller;

import com.ngoplatform.dto.DonationRequest;
import com.ngoplatform.entity.Donation;
import com.ngoplatform.service.DonationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/donations")
public class DonationController {

    private final DonationService service;

    public DonationController(DonationService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<Donation> create(@Valid @RequestBody DonationRequest req, Authentication auth) {
        String callerEmail = auth != null ? auth.getName() : null;
        return ResponseEntity.ok(service.createDonation(req, callerEmail));
    }

    @GetMapping("/my")
    public ResponseEntity<java.util.List<Donation>> myDonations(Authentication auth) {
        if (auth == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(service.getByDonorEmail(auth.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Donation> get(@PathVariable Long id, Authentication auth) {
        if (auth == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        Donation donation = service.getById(id);
        boolean isPrivileged = auth.getAuthorities().stream().anyMatch(a ->
                a.getAuthority().equals("ROLE_SUPER_ADMIN")
                || a.getAuthority().equals("ROLE_DONATION_MANAGER")
                || a.getAuthority().equals("PERM_DONATIONS")
        );
        boolean isOwner = donation.getDonorEmail() != null
                && donation.getDonorEmail().equalsIgnoreCase(auth.getName());
        if (!isPrivileged && !isOwner) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(donation);
    }
}
