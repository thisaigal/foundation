package com.ngoplatform.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "success_stories")
public class SuccessStory {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "programme_id")
    private Programme programme;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "beneficiary_label", length = 140)
    private String beneficiaryLabel;

    @Column(length = 120)
    private String location;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String summary;

    @Column(name = "image_url")
    private String imageUrl;

    @Column(nullable = false)
    private boolean published = true;

    @Column(name = "created_at", updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Programme getProgramme() { return programme; }
    public void setProgramme(Programme programme) { this.programme = programme; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getBeneficiaryLabel() { return beneficiaryLabel; }
    public void setBeneficiaryLabel(String beneficiaryLabel) { this.beneficiaryLabel = beneficiaryLabel; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
    public Instant getCreatedAt() { return createdAt; }
}
