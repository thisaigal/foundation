package com.ngoplatform.controller;

import com.ngoplatform.dto.PartnershipRequest;
import com.ngoplatform.entity.Partnership;
import com.ngoplatform.repository.PartnershipRepository;
import com.ngoplatform.service.EmailService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/partnerships")
public class PartnershipController {

    private final PartnershipRepository repo;
    private final EmailService emailService;

    public PartnershipController(PartnershipRepository repo, EmailService emailService) {
        this.repo = repo;
        this.emailService = emailService;
    }

    @PostMapping
    public ResponseEntity<Partnership> submit(@Valid @RequestBody PartnershipRequest req) {
        Partnership p = new Partnership();
        p.setOrganisationName(req.organisationName());
        p.setContactPerson(req.contactPerson());
        p.setContactEmail(req.contactEmail());
        p.setContactPhone(req.contactPhone());
        p.setPartnershipType(req.partnershipType());
        p.setProposalSummary(req.proposalSummary());
        Partnership saved = repo.save(p);
        emailService.sendNotification(p.getContactEmail(), "CSR Partnership Enquiry Received",
                "Thank you for reaching out regarding " + p.getPartnershipType() + ".");
        return ResponseEntity.ok(saved);
    }
}
