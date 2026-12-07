package com.ngoplatform.service;

import com.ngoplatform.dto.DashboardStatsDto;
import com.ngoplatform.entity.AuditLog;
import com.ngoplatform.repository.*;
import org.springframework.stereotype.Service;

@Service
public class AdminService {

    private final DonationRepository donationRepo;
    private final VolunteerRepository volunteerRepo;
    private final CampaignRepository campaignRepo;
    private final ProgrammeRepository programmeRepo;
    private final ContactMessageRepository contactRepo;
    private final AuditLogRepository auditLogRepo;

    public AdminService(DonationRepository donationRepo,
                        VolunteerRepository volunteerRepo,
                        CampaignRepository campaignRepo,
                        ProgrammeRepository programmeRepo,
                        ContactMessageRepository contactRepo,
                        AuditLogRepository auditLogRepo) {
        this.donationRepo = donationRepo;
        this.volunteerRepo = volunteerRepo;
        this.campaignRepo = campaignRepo;
        this.programmeRepo = programmeRepo;
        this.contactRepo = contactRepo;
        this.auditLogRepo = auditLogRepo;
    }

    public DashboardStatsDto getDashboardStats() {
        return new DashboardStatsDto(
                donationRepo.count(),
                donationRepo.sumVerifiedDonations(),
                donationRepo.countByStatus("SUCCESS"),
                donationRepo.countByStatus("PENDING"),
                volunteerRepo.count(),
                campaignRepo.countByStatus("ACTIVE"),
                programmeRepo.count(),
                contactRepo.countByStatus("UNREAD")
        );
    }

    public void logAction(Long adminUserId, String action, String entityName, Long entityId, String details) {
        AuditLog log = new AuditLog();
        log.setAdminUserId(adminUserId);
        log.setAction(action);
        log.setEntityName(entityName);
        log.setEntityId(entityId);
        log.setDetails(details);
        auditLogRepo.save(log);
    }
}
