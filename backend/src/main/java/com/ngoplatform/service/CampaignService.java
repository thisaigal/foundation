package com.ngoplatform.service;

import com.ngoplatform.entity.Campaign;
import com.ngoplatform.exception.ResourceNotFoundException;
import com.ngoplatform.repository.CampaignRepository;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class CampaignService {
    private final CampaignRepository repo;

    public CampaignService(CampaignRepository repo) {
        this.repo = repo;
    }

    public List<Campaign> getAll() {
        return repo.findAll();
    }

    public Campaign getById(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Campaign not found: " + id));
    }

    public Campaign save(Campaign campaign) {
        return repo.save(campaign);
    }

    public void delete(Long id) {
        if (!repo.existsById(id)) {
            throw new ResourceNotFoundException("Campaign not found: " + id);
        }
        repo.deleteById(id);
    }
}
