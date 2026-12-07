package com.ngoplatform.controller;

import com.ngoplatform.dto.DashboardStatsDto;
import com.ngoplatform.entity.*;
import com.ngoplatform.repository.*;
import com.ngoplatform.service.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_STAFF','CONTENT_ADMIN','DONATION_MANAGER','VOLUNTEER_MANAGER','PARTNERSHIP_MANAGER')")
public class AdminController {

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
    public ResponseEntity<Volunteer> updateVolunteerStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(volunteerService.updateStatus(id, body.get("status")));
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
        return ResponseEntity.ok(newsRepo.save(n));
    }

    @DeleteMapping("/news/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CONTENT_ADMIN') or hasAuthority('PERM_CONTENT')")
    public ResponseEntity<Void> deleteNews(@PathVariable Long id) {
        newsRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/gallery")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CONTENT_ADMIN') or hasAuthority('PERM_CONTENT')")
    public ResponseEntity<Gallery> addGallery(@RequestBody Gallery g) {
        return ResponseEntity.ok(galleryRepo.save(g));
    }

    @DeleteMapping("/gallery/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CONTENT_ADMIN') or hasAuthority('PERM_CONTENT')")
    public ResponseEntity<Void> deleteGallery(@PathVariable Long id) {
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
    public ResponseEntity<User> updateUserAccess(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        User target = userRepo.findById(id).orElseThrow();
        if (body.get("role") instanceof String roleName && !roleName.isBlank()) {
            Role role = roleRepo.findByName(roleName).orElseGet(() -> {
                Role created = new Role();
                created.setName(roleName);
                return roleRepo.save(created);
            });
            target.setRole(role);
        }
        if (body.get("permissions") instanceof List<?> perms) {
            target.setPermissions(String.join(",", perms.stream().map(String::valueOf).toList()));
        }
        if (body.get("active") instanceof Boolean active) {
            target.setActive(active);
        }
        User saved = userRepo.save(target);
        adminService.logAction(saved.getId(), "USER_ACCESS_UPDATED", "User", saved.getId(),
                "Updated role=" + saved.getRole().getName() + ", active=" + saved.isActive());
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<List<AuditLog>> listAuditLogs() {
        return ResponseEntity.ok(auditLogRepo.findAll());
    }
}
