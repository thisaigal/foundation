package com.ngoplatform.controller;

import com.ngoplatform.dto.AdminUserAccessRequest;
import com.ngoplatform.dto.DashboardStatsDto;
import com.ngoplatform.dto.VolunteerStatusRequest;
import com.ngoplatform.entity.*;
import com.ngoplatform.exception.ResourceNotFoundException;
import com.ngoplatform.repository.*;
import com.ngoplatform.service.*;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_STAFF','CONTENT_ADMIN','DONATION_MANAGER','VOLUNTEER_MANAGER','PARTNERSHIP_MANAGER')")
public class AdminController {

    private static final Set<String> ALLOWED_ROLES = Set.of(
            "SUPER_ADMIN",
            "TRUST_STAFF",
            "DONOR",
            "ASSISTANCE_APPLICANT",
            "CONTENT_ADMIN",
            "DONATION_MANAGER",
            "VOLUNTEER_MANAGER",
            "PARTNERSHIP_MANAGER"
    );

    private static final Set<String> ALLOWED_STAFF_PERMISSIONS = Set.of(
            "HELP_REQUESTS",
            "ASSISTANCE_INTAKE",
            "SUPPORTERS",
            "CONTRIBUTIONS",
            "DONATIONS",
            "CAMPAIGNS",
            "PROGRAMMES",
            "INSTITUTIONS",
            "VOLUNTEERS",
            "PARTNERSHIPS",
            "CONTENT",
            "ENQUIRIES",
            "REPORTS"
    );

    private final AdminService adminService;
    private final ProgrammeService programmeService;
    private final InstitutionService institutionService;
    private final CampaignService campaignService;
    private final DonationService donationService;
    private final VolunteerService volunteerService;
    private final PartnershipRepository partnershipRepo;
    private final NewsRepository newsRepo;
    private final GalleryRepository galleryRepo;
    private final ContactMessageRepository contactRepo;
    private final UserRepository userRepo;
    private final RoleRepository roleRepo;
    private final AuditLogRepository auditLogRepo;

    public AdminController(AdminService adminService,
                           ProgrammeService programmeService,
                           InstitutionService institutionService,
                           CampaignService campaignService,
                           DonationService donationService,
                           VolunteerService volunteerService,
                           PartnershipRepository partnershipRepo,
                           NewsRepository newsRepo,
                           GalleryRepository galleryRepo,
                           ContactMessageRepository contactRepo,
                           UserRepository userRepo,
                           RoleRepository roleRepo,
                           AuditLogRepository auditLogRepo) {
        this.adminService = adminService;
        this.programmeService = programmeService;
        this.institutionService = institutionService;
        this.campaignService = campaignService;
        this.donationService = donationService;
        this.volunteerService = volunteerService;
        this.partnershipRepo = partnershipRepo;
        this.newsRepo = newsRepo;
        this.galleryRepo = galleryRepo;
        this.contactRepo = contactRepo;
        this.userRepo = userRepo;
        this.roleRepo = roleRepo;
        this.auditLogRepo = auditLogRepo;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardStatsDto> dashboard() {
        return ResponseEntity.ok(adminService.getDashboardStats());
    }

    @GetMapping("/reports")
    public ResponseEntity<Map<String, Object>> reports() {
        return ResponseEntity.ok(Map.of("summary", adminService.getDashboardStats()));
    }

    // Programmes CRUD
    @PostMapping("/programmes")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CONTENT_ADMIN') or hasAuthority('PERM_PROGRAMMES')")
    public ResponseEntity<Programme> createProgramme(@RequestBody Programme p) {
        if (p.getTitle() == null || p.getTitle().isBlank() || p.getSlug() == null || p.getSlug().isBlank()
                || p.getShortDescription() == null || p.getShortDescription().isBlank()) {
            throw new IllegalArgumentException("Programme title, slug, and shortDescription are required.");
        }
        p.setId(null);
        return ResponseEntity.ok(programmeService.save(p));
    }

    @DeleteMapping("/programmes/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CONTENT_ADMIN') or hasAuthority('PERM_PROGRAMMES')")
    public ResponseEntity<Void> deleteProgramme(@PathVariable Long id) {
        programmeService.delete(id);
        return ResponseEntity.noContent().build();
    }

    // Institutions CRUD
    @PostMapping("/institutions")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CONTENT_ADMIN') or hasAuthority('PERM_INSTITUTIONS')")
    public ResponseEntity<Institution> createInstitution(@RequestBody Institution i) {
        if (i.getCode() == null || i.getCode().isBlank() || i.getSlug() == null || i.getSlug().isBlank()
                || i.getName() == null || i.getName().isBlank()) {
            throw new IllegalArgumentException("Institution code, slug, and name are required.");
        }
        i.setId(null);
        return ResponseEntity.ok(institutionService.save(i));
    }

    @DeleteMapping("/institutions/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CONTENT_ADMIN') or hasAuthority('PERM_INSTITUTIONS')")
    public ResponseEntity<Void> deleteInstitution(@PathVariable Long id) {
        institutionService.delete(id);
        return ResponseEntity.noContent().build();
    }

    // Campaigns CRUD
    @PostMapping("/campaigns")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CONTENT_ADMIN','DONATION_MANAGER') or hasAuthority('PERM_CAMPAIGNS')")
    public ResponseEntity<Campaign> createCampaign(@RequestBody Campaign c) {
        if (c.getTitle() == null || c.getTitle().isBlank() || c.getSlug() == null || c.getSlug().isBlank()) {
            throw new IllegalArgumentException("Campaign title and slug are required.");
        }
        c.setId(null);
        c.setRaisedAmount(BigDecimal.ZERO);
        return ResponseEntity.ok(campaignService.save(c));
    }

    @DeleteMapping("/campaigns/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CONTENT_ADMIN') or hasAuthority('PERM_CAMPAIGNS')")
    public ResponseEntity<Void> deleteCampaign(@PathVariable Long id) {
        campaignService.delete(id);
        return ResponseEntity.noContent().build();
    }

    // Donations
    @GetMapping("/donations")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','DONATION_MANAGER') or hasAuthority('PERM_DONATIONS')")
    public ResponseEntity<List<Donation>> listDonations() {
        return ResponseEntity.ok(donationService.getAll());
    }

    @GetMapping("/donations/lookup")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','DONATION_MANAGER') or hasAuthority('PERM_DONATIONS')")
    public ResponseEntity<Map<String, Object>> lookupDonationsByUniqueId(@RequestParam String uniqueId) {
        return ResponseEntity.ok(donationService.lookupByUniqueId(uniqueId));
    }

    // Volunteers
    @GetMapping("/volunteers")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','VOLUNTEER_MANAGER') or hasAuthority('PERM_VOLUNTEERS')")
    public ResponseEntity<List<Volunteer>> listVolunteers() {
        return ResponseEntity.ok(volunteerService.getAll());
    }

    @PatchMapping("/volunteers/{id}/status")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','VOLUNTEER_MANAGER') or hasAuthority('PERM_VOLUNTEERS')")
    public ResponseEntity<Volunteer> updateVolunteerStatus(@PathVariable Long id,
                                                           @Valid @RequestBody VolunteerStatusRequest body) {
        return ResponseEntity.ok(volunteerService.updateStatus(id, body.status()));
    }

    @DeleteMapping("/volunteers/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','VOLUNTEER_MANAGER') or hasAuthority('PERM_VOLUNTEERS')")
    public ResponseEntity<Void> deleteVolunteer(@PathVariable Long id) {
        volunteerService.delete(id);
        return ResponseEntity.noContent().build();
    }

    // Partnerships
    @GetMapping("/partnerships")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','PARTNERSHIP_MANAGER') or hasAuthority('PERM_PARTNERSHIPS')")
    public ResponseEntity<List<Partnership>> listPartnerships() {
        return ResponseEntity.ok(partnershipRepo.findAll());
    }

    // News & Gallery
    @PostMapping("/news")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CONTENT_ADMIN') or hasAuthority('PERM_CONTENT')")
    public ResponseEntity<News> createNews(@RequestBody News n) {
        if (n.getTitle() == null || n.getTitle().isBlank() || n.getSlug() == null || n.getSlug().isBlank()
                || n.getContent() == null || n.getContent().isBlank() || n.getCategory() == null || n.getCategory().isBlank()) {
            throw new IllegalArgumentException("News title, slug, category, and content are required.");
        }
        n.setId(null);
        return ResponseEntity.ok(newsRepo.save(n));
    }

    @DeleteMapping("/news/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CONTENT_ADMIN') or hasAuthority('PERM_CONTENT')")
    public ResponseEntity<Void> deleteNews(@PathVariable Long id) {
        if (!newsRepo.existsById(id)) {
            throw new ResourceNotFoundException("News article not found: " + id);
        }
        newsRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/gallery")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CONTENT_ADMIN') or hasAuthority('PERM_CONTENT')")
    public ResponseEntity<Gallery> addGallery(@RequestBody Gallery g) {
        if (g.getTitle() == null || g.getTitle().isBlank() || g.getFileUrl() == null || g.getFileUrl().isBlank()) {
            throw new IllegalArgumentException("Gallery title and fileUrl are required.");
        }
        g.setId(null);
        return ResponseEntity.ok(galleryRepo.save(g));
    }

    @DeleteMapping("/gallery/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CONTENT_ADMIN') or hasAuthority('PERM_CONTENT')")
    public ResponseEntity<Void> deleteGallery(@PathVariable Long id) {
        if (!galleryRepo.existsById(id)) {
            throw new ResourceNotFoundException("Gallery item not found: " + id);
        }
        galleryRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // Enquiries, Users & Audit Logs
    @GetMapping("/enquiries")
    @PreAuthorize("hasRole('SUPER_ADMIN') or hasAuthority('PERM_ENQUIRIES')")
    public ResponseEntity<List<ContactMessage>> listEnquiries() {
        return ResponseEntity.ok(contactRepo.findAll());
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<List<User>> listUsers() {
        return ResponseEntity.ok(userRepo.findAll());
    }

    @PatchMapping("/users/{id}/access")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<User> updateUserAccess(@PathVariable Long id,
                                                 @Valid @RequestBody AdminUserAccessRequest body,
                                                 Authentication auth) {
        User target = userRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
        User actor = auth != null ? userRepo.findByEmail(auth.getName().toLowerCase()).orElse(null) : null;
        boolean isSelf = actor != null && actor.getId().equals(target.getId());

        if (body.role() != null && !body.role().isBlank()) {
            String normalizedRole = body.role().trim().toUpperCase();
            if (!ALLOWED_ROLES.contains(normalizedRole)) {
                throw new IllegalArgumentException("Invalid role: " + body.role());
            }
            if (isSelf && !"SUPER_ADMIN".equals(normalizedRole)) {
                throw new IllegalArgumentException("You cannot demote your own Super Admin account.");
            }
            Role role = roleRepo.findByName(normalizedRole).orElseGet(() -> {
                Role created = new Role();
                created.setName(normalizedRole);
                return roleRepo.save(created);
            });
            target.setRole(role);
        }
        if (body.permissions() != null) {
            List<String> sanitized = body.permissions().stream()
                    .map(p -> p.trim().toUpperCase())
                    .filter(p -> !p.isEmpty())
                    .toList();
            for (String perm : sanitized) {
                if (!ALLOWED_STAFF_PERMISSIONS.contains(perm)) {
                    throw new IllegalArgumentException("Invalid permission key: " + perm);
                }
            }
            target.setPermissions("TRUST_STAFF".equals(target.getRole().getName()) ? String.join(",", sanitized) : "");
        }
        if (body.active() != null) {
            if (isSelf && !body.active()) {
                throw new IllegalArgumentException("You cannot deactivate your own Super Admin account.");
            }
            target.setActive(body.active());
        }
        User saved = userRepo.save(target);
        adminService.logAction(actor != null ? actor.getId() : saved.getId(), "USER_ACCESS_UPDATED", "User", saved.getId(),
                "Updated role=" + saved.getRole().getName() + ", active=" + saved.isActive());
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<List<AuditLog>> listAuditLogs() {
        return ResponseEntity.ok(auditLogRepo.findAll());
    }
}
