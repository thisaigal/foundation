package com.ngoplatform.service;

import com.ngoplatform.dto.VolunteerRequest;
import com.ngoplatform.entity.Volunteer;
import com.ngoplatform.exception.ResourceNotFoundException;
import com.ngoplatform.repository.VolunteerRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class VolunteerService {

    private final VolunteerRepository repo;
    private final EmailService emailService;

    public VolunteerService(VolunteerRepository repo, EmailService emailService) {
        this.repo = repo;
        this.emailService = emailService;
    }

    public Volunteer apply(VolunteerRequest req) {
        Volunteer v = new Volunteer();
        v.setFullName(req.fullName());
        v.setEmail(req.email());
        v.setPhone(req.phone());
        v.setCity(req.city());
        v.setAreaOfInterest(req.areaOfInterest());
        v.setAvailability(req.availability());
        v.setMotivation(req.motivation());
        v.setStatus("PENDING");
        Volunteer saved = repo.save(v);

        emailService.sendNotification(
                v.getEmail(),
                "Volunteer Application Received",
                "Thank you " + v.getFullName() + " for applying to volunteer with us."
        );
        return saved;
    }

    public List<Volunteer> getAll() {
        return repo.findAll();
    }

    public Volunteer updateStatus(Long id, String status) {
        Volunteer v = repo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Volunteer not found: " + id));
        v.setStatus(status);
        Volunteer saved = repo.save(v);
        emailService.sendNotification(
                v.getEmail(),
                "Volunteer Application Status Update",
                "Your volunteer application status has been updated to: " + status
        );
        return saved;
    }

    public void delete(Long id) {
        if (!repo.existsById(id)) {
            throw new ResourceNotFoundException("Volunteer not found: " + id);
        }
        repo.deleteById(id);
    }
}
