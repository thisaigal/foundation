package com.ngoplatform.repository;

import com.ngoplatform.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findBySupabaseAuthId(UUID supabaseAuthId);
    Optional<User> findByUniqueIdIgnoreCase(String uniqueId);
    Optional<User> findByResetTokenHash(String resetTokenHash);

    @Query("""
            select count(u) > 0
            from User u
            where u.active = true
              and u.supabaseAuthId is not null
              and u.role.name = 'SUPER_ADMIN'
            """)
    boolean existsActiveSupabaseSuperAdmin();
}
