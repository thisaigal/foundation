package com.ngoplatform.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "impact_statistics")
public class ImpactStatistic {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "metric_key", nullable = false, unique = true, length = 80)
    private String metricKey;

    @Column(nullable = false, length = 120)
    private String label;

    @Column(name = "metric_value", nullable = false)
    private Long metricValue = 0L;

    @Column(name = "display_suffix", length = 20)
    private String displaySuffix;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getMetricKey() { return metricKey; }
    public void setMetricKey(String metricKey) { this.metricKey = metricKey; }
    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }
    public Long getMetricValue() { return metricValue; }
    public void setMetricValue(Long metricValue) { this.metricValue = metricValue; }
    public String getDisplaySuffix() { return displaySuffix; }
    public void setDisplaySuffix(String displaySuffix) { this.displaySuffix = displaySuffix; }
}
