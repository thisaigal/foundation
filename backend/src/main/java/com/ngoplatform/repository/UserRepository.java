package com.ngoplatform.repository;

import com.ngoplatform.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findBySupabaseAuthId(UUID supabaseAuthId);
    Optional<User> findByUniqueIdIgnoreCase(String uniqueId);
    Optional<User> findByResetTokenHash(String resetTokenHash);
}
