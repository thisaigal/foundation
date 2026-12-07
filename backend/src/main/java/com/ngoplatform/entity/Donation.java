package com.ngoplatform.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "donations")
public class Donation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "donor_user_id")
    private User donorUser;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "campaign_id")
    private Campaign campaign;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "programme_id")
    private Programme programme;

    @Column(name = "donor_unique_id", length = 40)
    private String donorUniqueId;

    @Column(name = "donor_name", nullable = false, length = 140)
    private String donorName;

    @Column(name = "donor_email", nullable = false, length = 150)
    private String donorEmail;

    @Column(name = "donor_phone", nullable = false, length = 40)
    private String donorPhone;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 30)
    private String frequency = "ONE_TIME";

    @Column(length = 180)
    private String purpose;

    @Column(nullable = false, length = 30)
    private String status = "PENDING";

    @Column(name = "anonymous_public", nullable = false)
    private boolean anonymousPublic = false;

    @Column(name = "created_at", updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getDonorUser() { return donorUser; }
    public void setDonorUser(User donorUser) { this.donorUser = donorUser; }
    public Campaign getCampaign() { return campaign; }
    public void setCampaign(Campaign campaign) { this.campaign = campaign; }
    public Programme getProgramme() { return programme; }
    public void setProgramme(Programme programme) { this.programme = programme; }
    public String getDonorUniqueId() { return donorUniqueId; }
    public void setDonorUniqueId(String donorUniqueId) { this.donorUniqueId = donorUniqueId; }
    public String getDonorName() { return donorName; }
    public void setDonorName(String donorName) { this.donorName = donorName; }
    public String getDonorEmail() { return donorEmail; }
    public void setDonorEmail(String donorEmail) { this.donorEmail = donorEmail; }
    public String getDonorPhone() { return donorPhone; }
    public void setDonorPhone(String donorPhone) { this.donorPhone = donorPhone; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public String getFrequency() { return frequency; }
    public void setFrequency(String frequency) { this.frequency = frequency; }
    public String getPurpose() { return purpose; }
    public void setPurpose(String purpose) { this.purpose = purpose; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public boolean isAnonymousPublic() { return anonymousPublic; }
    public void setAnonymousPublic(boolean anonymousPublic) { this.anonymousPublic = anonymousPublic; }
    public Instant getCreatedAt() { return createdAt; }
}
