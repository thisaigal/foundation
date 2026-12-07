package com.ngoplatform.service;

import com.ngoplatform.entity.Programme;
import com.ngoplatform.exception.ResourceNotFoundException;
import com.ngoplatform.repository.ProgrammeRepository;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class ProgrammeService {
    private final ProgrammeRepository repo;

    public ProgrammeService(ProgrammeRepository repo) {
        this.repo = repo;
    }

    public List<Programme> getPublished() {
        return repo.findByPublishedTrue();
    }

    public List<Programme> getAll() {
        return repo.findAll();
    }

    public Programme getById(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Programme not found: " + id));
    }

    public Programme save(Programme programme) {
        return repo.save(programme);
    }

    public void delete(Long id) {
        if (!repo.existsById(id)) {
            throw new ResourceNotFoundException("Programme not found: " + id);
        }
        repo.deleteById(id);
    }
}
