package com.ngoplatform.security;

import com.ngoplatform.entity.User;
import com.ngoplatform.repository.UserRepository;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class UserDetailsServiceImpl implements UserDetailsService {

    private final UserRepository userRepository;

    public UserDetailsServiceImpl(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        User user = userRepository.findByEmail(identifier.trim().toLowerCase())
                .or(() -> userRepository.findByUniqueIdIgnoreCase(identifier.trim()))
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + identifier));

        List<GrantedAuthority> authorities = new ArrayList<>();
        authorities.add(new SimpleGrantedAuthority("ROLE_" + user.getRole().getName()));
        for (String perm : user.getPermissionList()) {
            authorities.add(new SimpleGrantedAuthority("PERM_" + perm));
        }

        String passwordHash = user.getPasswordHash();
        if (passwordHash == null || passwordHash.isBlank()) {
            passwordHash = "!SUPABASE_MANAGED!";
        }

        return new org.springframework.security.core.userdetails.User(
                user.getEmail(),
                passwordHash,
                user.isActive(),
                true, true, true,
                authorities
        );
    }
}
