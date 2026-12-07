package com.ngoplatform.security;

import com.ngoplatform.entity.User;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final SupabaseJwtService supabaseJwtService;
    private final SupabaseUserSyncService supabaseUserSyncService;
    private final UserDetailsServiceImpl userDetailsService;

    public JwtAuthFilter(JwtService jwtService,
                         SupabaseJwtService supabaseJwtService,
                         SupabaseUserSyncService supabaseUserSyncService,
                         UserDetailsServiceImpl userDetailsService) {
        this.jwtService = jwtService;
        this.supabaseJwtService = supabaseJwtService;
        this.supabaseUserSyncService = supabaseUserSyncService;
        this.userDetailsService = userDetailsService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        final String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        final String jwt = authHeader.substring(7);
        try {
            if (SecurityContextHolder.getContext().getAuthentication() == null) {
                Optional<Claims> supabaseClaims = supabaseJwtService.verifyToken(jwt);
                if (supabaseClaims.isPresent()) {
                    authenticateSupabaseUser(supabaseClaims.get(), request);
                } else {
                    authenticateLocalJwt(jwt, request);
                }
            }
        } catch (Exception ignored) {
            // Invalid or expired JWT leaves SecurityContext unauthenticated
        }

        filterChain.doFilter(request, response);
    }

    private void authenticateSupabaseUser(Claims claims, HttpServletRequest request) {
        String email = claims.get("email", String.class);
        String subject = claims.getSubject();
        if (email == null || email.isBlank() || subject == null || subject.isBlank()) {
            return;
        }

        UUID supabaseAuthId = UUID.fromString(subject);
        Object metaObj = claims.get("user_metadata");
        String fullName = null;
        String phone = null;
        String requestedRole = null;
        if (metaObj instanceof Map<?, ?> meta) {
            fullName = meta.get("full_name") instanceof String s ? s : null;
            phone = meta.get("phone") instanceof String s ? s : null;
            requestedRole = meta.get("role") instanceof String s ? s : null;
        }

        User user = supabaseUserSyncService.syncOrProvisionUser(
                supabaseAuthId, email, fullName, phone, requestedRole
        );
        if (!user.isActive()) {
            return;
        }

        UserDetails userDetails = supabaseUserSyncService.toUserDetails(user);
        UsernamePasswordAuthenticationToken authToken =
                new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
        authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
        SecurityContextHolder.getContext().setAuthentication(authToken);
    }

    private void authenticateLocalJwt(String jwt, HttpServletRequest request) {
        final String userEmail = jwtService.extractUsername(jwt);
        if (userEmail == null) return;
        UserDetails userDetails = userDetailsService.loadUserByUsername(userEmail);
        if (userDetails.isEnabled() && jwtService.isTokenValid(jwt, userDetails)) {
            UsernamePasswordAuthenticationToken authToken =
                    new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
            authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
            SecurityContextHolder.getContext().setAuthentication(authToken);
        }
    }
}
