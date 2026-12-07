package com.ngoplatform.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Bounded in-memory sliding-window rate limiter protecting authentication,
 * password recovery, and public write endpoints against brute-force and spam attacks.
 */
@Component
public class RateLimitingFilter extends OncePerRequestFilter {

    private static final long WINDOW_MS = 60_000L;
    private static final int AUTH_LIMIT_PER_WINDOW = 10;
    private static final int PUBLIC_WRITE_LIMIT_PER_WINDOW = 30;
    private static final int MAX_TRACKED_BUCKETS = 10_000;

    private final Map<String, WindowCounter> buckets = new ConcurrentHashMap<>();

    @Value("${app.rate-limit.trust-proxy:false}")
    private boolean trustProxy;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        if (!"POST".equalsIgnoreCase(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        String path = request.getRequestURI();
        int limit = resolveLimit(path);
        if (limit <= 0) {
            filterChain.doFilter(request, response);
            return;
        }

        String clientIp = resolveClientIp(request);
        String bucketKey = clientIp + ":" + bucketGroup(path);

        if (buckets.size() >= MAX_TRACKED_BUCKETS) {
            long cutoff = System.currentTimeMillis() - WINDOW_MS;
            buckets.entrySet().removeIf(entry -> entry.getValue().windowStartMs < cutoff);
        }

        long now = System.currentTimeMillis();
        WindowCounter counter = buckets.compute(bucketKey, (k, existing) -> {
            if (existing == null || now - existing.windowStartMs >= WINDOW_MS) {
                return new WindowCounter(now);
            }
            return existing;
        });

        int count = counter.count.incrementAndGet();
        if (count > limit) {
            long retryAfterSec = Math.max(1L, (WINDOW_MS - (now - counter.windowStartMs) + 999L) / 1000L);
            response.setStatus(429);
            response.setHeader("Retry-After", String.valueOf(retryAfterSec));
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write("{\"timestamp\":\"" + Instant.now()
                    + "\",\"error\":\"Too Many Requests\",\"message\":\"Rate limit exceeded. Please retry after "
                    + retryAfterSec + " seconds.\"}");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private int resolveLimit(String path) {
        if (path.startsWith("/api/v1/auth/login")
                || path.startsWith("/api/v1/auth/forgot-password")
                || path.startsWith("/api/v1/auth/reset-password")
                || path.startsWith("/api/v1/auth/bootstrap-admin")
                || path.startsWith("/api/v1/auth/register")) {
            return AUTH_LIMIT_PER_WINDOW;
        }
        if (path.startsWith("/api/v1/payments/")
                || path.startsWith("/api/v1/donations")
                || path.startsWith("/api/v1/volunteers")
                || path.startsWith("/api/v1/partnerships")
                || path.startsWith("/api/v1/contact")
                || path.startsWith("/api/v1/newsletter/")) {
            return PUBLIC_WRITE_LIMIT_PER_WINDOW;
        }
        return 0;
    }

    private String bucketGroup(String path) {
        if (path.startsWith("/api/v1/auth/")) return "auth";
        if (path.startsWith("/api/v1/payments/")) return "payments";
        return "public-write";
    }

    private String resolveClientIp(HttpServletRequest request) {
        if (trustProxy) {
            String forwarded = request.getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                int comma = forwarded.indexOf(',');
                return (comma > 0 ? forwarded.substring(0, comma) : forwarded).trim();
            }
            String realIp = request.getHeader("X-Real-IP");
            if (realIp != null && !realIp.isBlank()) {
                return realIp.trim();
            }
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }

    private static final class WindowCounter {
        final long windowStartMs;
        final AtomicInteger count = new AtomicInteger(0);

        WindowCounter(long windowStartMs) {
            this.windowStartMs = windowStartMs;
        }
    }
}
