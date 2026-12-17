package com.ngoplatform.config;

import io.jsonwebtoken.io.Decoders;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/**
 * Verifies critical cryptographic and CORS configuration at startup.
 * Fails fast in production if default/placeholder secrets or wildcard CORS origins are configured.
 */
@Component
public class SecurityStartupValidator {

    private static final Logger log = LoggerFactory.getLogger(SecurityStartupValidator.class);
    private static final String DEV_JWT_DEFAULT =
            "bmdvLXBsYXRmb3JtLWRldi1zZWNyZXQta2V5LXNob3VsZC1iZS1yZXBsYWNlZC1pbi1wcm9kLTI1Ng==";
    private static final String DEV_RAZORPAY_DEFAULT = "dev_razorpay_secret";

    private final Environment environment;

    @Value("${app.jwt.secret:}")
    private String jwtSecret;

    @Value("${app.payment.razorpay-key-secret:}")
    private String razorpayKeySecret;

    @Value("${app.payment.razorpay-key-id:}")
    private String razorpayKeyId;

    @Value("${app.cors.allowed-origins:}")
    private String allowedOrigins;

    public SecurityStartupValidator(Environment environment) {
        this.environment = environment;
    }

    @PostConstruct
    public void validate() {
        boolean isProd = Arrays.stream(environment.getActiveProfiles())
                .anyMatch(p -> "prod".equalsIgnoreCase(p) || "production".equalsIgnoreCase(p));

        boolean weakJwt = isWeakSecret(jwtSecret, DEV_JWT_DEFAULT) || decodedLength(jwtSecret) < 32;
        boolean weakRazorpaySecret = isWeakSecret(razorpayKeySecret, DEV_RAZORPAY_DEFAULT)
                || razorpayKeySecret.trim().length() < 24;
        boolean missingRazorpayKeyId = razorpayKeyId == null || razorpayKeyId.isBlank();
        boolean wildcardCors = allowedOrigins != null && Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .anyMatch("*"::equals);

        if (isProd) {
            if (weakJwt) {
                throw new IllegalStateException("Insecure JWT_SECRET configured for production profile. Provide a >= 256-bit secret.");
            }
            if (weakRazorpaySecret) {
                throw new IllegalStateException("Insecure RAZORPAY_KEY_SECRET configured for production profile. Provide a strong secret (>= 24 chars).");
            }
            if (missingRazorpayKeyId) {
                throw new IllegalStateException("RAZORPAY_KEY_ID is required for production payments.");
            }
            if (wildcardCors) {
                throw new IllegalStateException("Wildcard CORS origin '*' is not permitted in production profile.");
            }
        } else {
            if (weakJwt) {
                log.warn("Development fallback/weak JWT_SECRET is active. Replace JWT_SECRET before deploying to production.");
            }
            if (weakRazorpaySecret) {
                log.warn("Development fallback/weak RAZORPAY_KEY_SECRET is active. Replace RAZORPAY_KEY_SECRET before deploying to production.");
            }
            if (missingRazorpayKeyId) {
                log.warn("RAZORPAY_KEY_ID is not configured; payment orders cannot be created.");
            }
        }
    }

    private boolean isWeakSecret(String value, String knownDefault) {
        if (value == null || value.isBlank()) return true;
        String trimmed = value.trim();
        String lower = trimmed.toLowerCase();
        return trimmed.equals(knownDefault)
                || lower.contains("replacewith")
                || lower.contains("placeholder")
                || lower.contains("your-")
                || lower.contains("changeme");
    }

    private int decodedLength(String secret) {
        if (secret == null || secret.isBlank()) return 0;
        try {
            return Decoders.BASE64.decode(secret.trim()).length;
        } catch (Exception ex) {
            return secret.trim().getBytes(StandardCharsets.UTF_8).length;
        }
    }
}
