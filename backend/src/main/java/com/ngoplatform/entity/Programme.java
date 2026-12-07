package com.ngoplatform.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "programmes")
public class Programme {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 120)
    private String slug;

    @Column(nullable = false, length = 180)
    private String title;

    @Column(name = "short_description", nullable = false, length = 400)
    private String shortDescription;

    @Column(columnDefinition = "TEXT")
    private String overview;

    @Column(name = "problems_addressed", columnDefinition = "TEXT")
    private String problemsAddressed;

    @Column(columnDefinition = "TEXT")
    private String objectives;

    @Column(name = "activities_services", columnDefinition = "TEXT")
    private String activitiesServices;

    @Column(name = "target_beneficiaries")
    private String targetBeneficiaries;

    @Column(name = "implementation_approach", columnDefinition = "TEXT")
    private String implementationApproach;

    @Column(name = "hero_image_url")
    private String heroImageUrl;

    @Column(nullable = false)
    private boolean published = true;

    @Column(name = "created_at", updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getShortDescription() { return shortDescription; }
    public void setShortDescription(String shortDescription) { this.shortDescription = shortDescription; }
    public String getOverview() { return overview; }
    public void setOverview(String overview) { this.overview = overview; }
    public String getProblemsAddressed() { return problemsAddressed; }
    public void setProblemsAddressed(String problemsAddressed) { this.problemsAddressed = problemsAddressed; }
    public String getObjectives() { return objectives; }
    public void setObjectives(String objectives) { this.objectives = objectives; }
    public String getActivitiesServices() { return activitiesServices; }
    public void setActivitiesServices(String activitiesServices) { this.activitiesServices = activitiesServices; }
    public String getTargetBeneficiaries() { return targetBeneficiaries; }
    public void setTargetBeneficiaries(String targetBeneficiaries) { this.targetBeneficiaries = targetBeneficiaries; }
    public String getImplementationApproach() { return implementationApproach; }
    public void setImplementationApproach(String implementationApproach) { this.implementationApproach = implementationApproach; }
    public String getHeroImageUrl() { return heroImageUrl; }
    public void setHeroImageUrl(String heroImageUrl) { this.heroImageUrl = heroImageUrl; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
    public Instant getCreatedAt() { return createdAt; }
}
