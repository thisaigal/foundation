package com.ngoplatform;

import com.ngoplatform.dto.VolunteerRequest;
import com.ngoplatform.entity.Volunteer;
import com.ngoplatform.repository.VolunteerRepository;
import com.ngoplatform.service.EmailService;
import com.ngoplatform.service.VolunteerService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NgoPlatformApplicationTests {

    @Mock
    private VolunteerRepository volunteerRepository;

    @Mock
    private EmailService emailService;

    @InjectMocks
    private VolunteerService volunteerService;

    @Test
    void applyCreatesPendingVolunteerAndSendsNotification() {
        Volunteer saved = new Volunteer();
        saved.setFullName("Ananya Krishnan");
        saved.setEmail("ananya@example.org");
        saved.setStatus("PENDING");

        when(volunteerRepository.save(any(Volunteer.class))).thenReturn(saved);

        Volunteer result = volunteerService.apply(new VolunteerRequest(
                "Ananya Krishnan", "ananya@example.org", "9876543210",
                "Villuppuram", "Education", "Weekends", "Happy to teach"
        ));

        assertEquals("PENDING", result.getStatus());
        verify(emailService).sendNotification(any(), any(), any());
    }
}
