package com.ngoplatform.service;

import com.ngoplatform.dto.DonationRequest;
import com.ngoplatform.entity.Campaign;
import com.ngoplatform.entity.Donation;
import com.ngoplatform.entity.Programme;
import com.ngoplatform.exception.ResourceNotFoundException;
import com.ngoplatform.repository.CampaignRepository;
import com.ngoplatform.repository.DonationRepository;
import com.ngoplatform.repository.ProgrammeRepository;
import com.ngoplatform.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
public class DonationService {

    private final DonationRepository donationRepo;
    private final CampaignRepository campaignRepo;
    private final ProgrammeRepository programmeRepo;
    private final UserRepository userRepo;

    public DonationService(DonationRepository donationRepo,
                           CampaignRepository campaignRepo,
                           ProgrammeRepository programmeRepo,
                           UserRepository userRepo) {
        this.donationRepo = donationRepo;
        this.campaignRepo = campaignRepo;
        this.programmeRepo = programmeRepo;
        this.userRepo = userRepo;
    }

    public Donation createDonation(DonationRequest req) {
        return createDonation(req, null);
    }

    public Donation createDonation(DonationRequest req, String authenticatedEmail) {
        Donation d = new Donation();
        d.setDonorName(req.donorName().trim());
        d.setDonorEmail(req.donorEmail().trim().toLowerCase());
        d.setDonorPhone(req.donorPhone().trim());
        d.setAmount(req.amount());
        d.setFrequency(req.frequency() != null ? req.frequency() : "ONE_TIME");
        d.setPurpose(req.purpose());
        d.setAnonymousPublic(Boolean.TRUE.equals(req.anonymousPublic()));
        d.setStatus("PENDING");

        if (authenticatedEmail != null) {
            userRepo.findByEmail(authenticatedEmail).ifPresent(user -> {
                d.setDonorUser(user);
                d.setDonorUniqueId(user.getUniqueId());
            });
        }
        if (d.getDonorUniqueId() == null || d.getDonorUniqueId().isBlank()) {
            userRepo.findByEmail(d.getDonorEmail()).ifPresentOrElse(
                    user -> d.setDonorUniqueId(user.getUniqueId()),
                    () -> d.setDonorUniqueId("TC-GST-" + java.time.Year.now() + "-"
                            + java.util.UUID.randomUUID().toString().substring(0, 6).toUpperCase())
            );
        }

        if (req.campaignId() != null) {
            Campaign c = campaignRepo.findById(req.campaignId())
                    .orElseThrow(() -> new ResourceNotFoundException("Campaign not found"));
            d.setCampaign(c);
        }
        if (req.programmeId() != null) {
            Programme p = programmeRepo.findById(req.programmeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Programme not found"));
            d.setProgramme(p);
        }
        return donationRepo.save(d);
    }

    public Donation getById(Long id) {
        return donationRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + id));
    }

    public List<Donation> getAll() {
        return donationRepo.findAll();
    }

    public List<Donation> getByDonorEmail(String email) {
        return donationRepo.findByDonorEmailIgnoreCase(email);
    }

    public java.util.Map<String, Object> lookupByUniqueId(String query) {
        String clean = query == null ? "" : query.trim();
        var userOpt = userRepo.findByUniqueIdIgnoreCase(clean)
                .or(() -> userRepo.findByEmail(clean.toLowerCase()));
        List<Donation> matches = userOpt
                .map(u -> donationRepo.findByDonorEmailIgnoreCase(u.getEmail()))
                .orElseGet(() -> donationRepo.findByDonorUniqueIdIgnoreCase(clean));

        BigDecimal totalPaid = matches.stream()
                .filter(d -> "SUCCESS".equals(d.getStatus()))
                .map(Donation::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return java.util.Map.of(
                "uniqueId", userOpt.map(u -> u.getUniqueId()).orElse(clean),
                "fullName", userOpt.map(u -> u.getFullName()).orElse(matches.isEmpty() ? "Unknown" : matches.get(0).getDonorName()),
                "email", userOpt.map(u -> u.getEmail()).orElse(matches.isEmpty() ? "" : matches.get(0).getDonorEmail()),
                "phone", userOpt.map(u -> u.getPhone() != null ? u.getPhone() : "").orElse(matches.isEmpty() ? "" : matches.get(0).getDonorPhone()),
                "totalPaid", totalPaid,
                "transactions", matches
        );
    }
}
