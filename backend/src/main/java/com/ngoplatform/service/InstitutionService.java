package com.ngoplatform.service;

import com.ngoplatform.entity.Institution;
import com.ngoplatform.exception.ResourceNotFoundException;
import com.ngoplatform.repository.InstitutionRepository;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class InstitutionService {
    private final InstitutionRepository repo;

    public InstitutionService(InstitutionRepository repo) {
        this.repo = repo;
    }

    public List<Institution> getAll() {
        return repo.findAll();
    }

    public Institution getById(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Institution not found: " + id));
    }

    public Institution save(Institution institution) {
        return repo.save(institution);
    }

    public void delete(Long id) {
        if (!repo.existsById(id)) {
            throw new ResourceNotFoundException("Institution not found: " + id);
        }
        repo.deleteById(id);
    }
}
