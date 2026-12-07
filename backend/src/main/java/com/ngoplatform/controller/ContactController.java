package com.ngoplatform.controller;

import com.ngoplatform.dto.ContactRequest;
import com.ngoplatform.entity.ContactMessage;
import com.ngoplatform.entity.NewsletterSubscriber;
import com.ngoplatform.repository.ContactMessageRepository;
import com.ngoplatform.repository.NewsletterSubscriberRepository;
import com.ngoplatform.service.EmailService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class ContactController {

    private final ContactMessageRepository contactRepo;
    private final NewsletterSubscriberRepository subscriberRepo;
    private final EmailService emailService;

    public ContactController(ContactMessageRepository contactRepo,
                             NewsletterSubscriberRepository subscriberRepo,
                             EmailService emailService) {
        this.contactRepo = contactRepo;
        this.subscriberRepo = subscriberRepo;
        this.emailService = emailService;
    }

    @PostMapping("/contact")
    public ResponseEntity<ContactMessage> submitContact(@Valid @RequestBody ContactRequest req) {
        ContactMessage msg = new ContactMessage();
        msg.setName(req.name());
        msg.setEmail(req.email());
        msg.setPhone(req.phone());
        msg.setSubject(req.subject());
        msg.setMessage(req.message());
        ContactMessage saved = contactRepo.save(msg);
        emailService.sendNotification(msg.getEmail(), "We Received Your Enquiry",
                "Thank you " + msg.getName() + " for contacting us. Our team will reply shortly.");
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/newsletter/subscribe")
    public ResponseEntity<Map<String, String>> subscribe(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        if (email == null || email.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email is required"));
        }
        subscriberRepo.findByEmail(email).orElseGet(() -> {
            NewsletterSubscriber sub = new NewsletterSubscriber();
            sub.setEmail(email);
            return subscriberRepo.save(sub);
        });
        return ResponseEntity.ok(Map.of("message", "Subscribed successfully"));
    }
}
