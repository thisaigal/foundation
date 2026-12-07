package com.ngoplatform.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwsHeader;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.LocatorAdapter;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.math.BigInteger;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.AlgorithmParameters;
import java.security.Key;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.ECParameterSpec;
import java.security.spec.ECPoint;
import java.security.spec.ECPublicKeySpec;
import java.security.spec.RSAPublicKeySpec;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Verifies Supabase Auth JWTs using either:
 * 1) Asymmetric JWKS keys from {SUPABASE_URL}/auth/v1/.well-known/jwks.json (ES256 / RS256)
 * 2) Legacy symmetric HS256 secret (SUPABASE_JWT_SECRET)
 */
@Service
public class SupabaseJwtService {

    private static final Duration JWKS_TTL = Duration.ofMinutes(15);
    private static final Duration JWKS_MIN_REFRESH_INTERVAL = Duration.ofSeconds(15);
    private static final Set<String> ALLOWED_HMAC_ALGS = Set.of("HS256", "HS384", "HS512");
    private static final Set<String> ALLOWED_ASYM_ALGS = Set.of("ES256", "ES384", "ES512", "RS256", "RS384", "RS512");

    @Value("${app.supabase.url:}")
    private String supabaseUrl;

    @Value("${app.supabase.jwt-secret:}")
    private String supabaseJwtSecret;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    private final Map<String, PublicKey> jwksCache = new ConcurrentHashMap<>();
    private volatile Instant jwksLastFetched = Instant.EPOCH;

    public boolean isConfigured() {
        return (supabaseUrl != null && !supabaseUrl.isBlank())
                || (supabaseJwtSecret != null && !supabaseJwtSecret.isBlank());
    }

    public Optional<Claims> verifyToken(String token) {
        if (!isConfigured() || token == null || token.isBlank()) {
            return Optional.empty();
        }
        try {
            Claims claims = Jwts.parser()
                    .keyLocator(new LocatorAdapter<Key>() {
                        @Override
                        protected Key locate(JwsHeader header) {
                            return resolveKey(header);
                        }
                    })
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            Date expiration = claims.getExpiration();
            if (expiration == null || expiration.before(new Date())) {
                return Optional.empty();
            }

            Set<String> aud = claims.getAudience();
            if (aud != null && !aud.isEmpty() && !aud.contains("authenticated")) {
                return Optional.empty();
            }

            String supabaseRole = claims.get("role", String.class);
            if (supabaseRole != null && !"authenticated".equals(supabaseRole)) {
                return Optional.empty();
            }

            if (supabaseUrl != null && !supabaseUrl.isBlank()) {
                String expectedIssuerPrefix = normalizeBaseUrl(supabaseUrl) + "/auth/v1";
                String issuer = claims.getIssuer();
                if (issuer == null || !issuer.startsWith(expectedIssuerPrefix)) {
                    return Optional.empty();
                }
            }
            return Optional.of(claims);
        } catch (Exception ex) {
            return Optional.empty();
        }
    }

    private Key resolveKey(JwsHeader header) {
        String alg = header.getAlgorithm();
        if (alg == null) {
            return null;
        }
        if (ALLOWED_HMAC_ALGS.contains(alg)) {
            if (supabaseJwtSecret == null || supabaseJwtSecret.isBlank()) {
                return null;
            }
            byte[] keyBytes = supabaseJwtSecret.getBytes(StandardCharsets.UTF_8);
            if (keyBytes.length < 32) {
                return null;
            }
            SecretKey secretKey = Keys.hmacShaKeyFor(keyBytes);
            return secretKey;
        }
        if (!ALLOWED_ASYM_ALGS.contains(alg)) {
            return null;
        }

        String kid = header.getKeyId();
        if (kid == null || kid.isBlank() || supabaseUrl == null || supabaseUrl.isBlank()) {
            return null;
        }
        PublicKey cached = jwksCache.get(kid);
        if (cached != null && Instant.now().isBefore(jwksLastFetched.plus(JWKS_TTL))) {
            return cached;
        }
        refreshJwksIfAllowed();
        return jwksCache.get(kid);
    }

    private synchronized void refreshJwksIfAllowed() {
        Instant now = Instant.now();
        if (now.isBefore(jwksLastFetched.plus(JWKS_MIN_REFRESH_INTERVAL))) {
            return;
        }
        try {
            String jwksEndpoint = normalizeBaseUrl(supabaseUrl) + "/auth/v1/.well-known/jwks.json";
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(jwksEndpoint))
                    .timeout(Duration.ofSeconds(5))
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                return;
            }
            JsonNode root = objectMapper.readTree(response.body());
            JsonNode keys = root.get("keys");
            if (keys == null || !keys.isArray()) {
                return;
            }
            Map<String, PublicKey> parsed = new ConcurrentHashMap<>();
            for (JsonNode jwk : keys) {
                String kid = jwk.path("kid").asText("");
                if (kid.isEmpty()) continue;
                PublicKey key = parseJwk(jwk);
                if (key != null) {
                    parsed.put(kid, key);
                }
            }
            if (!parsed.isEmpty()) {
                jwksCache.clear();
                jwksCache.putAll(parsed);
            }
            jwksLastFetched = now;
        } catch (Exception ignored) {
            // Leave existing cache untouched if JWKS endpoint is temporarily unreachable
        }
    }

    private PublicKey parseJwk(JsonNode jwk) {
        try {
            String kty = jwk.path("kty").asText("");
            if ("EC".equals(kty)) {
                String crv = jwk.path("crv").asText("P-256");
                String stdName = switch (crv) {
                    case "P-256" -> "secp256r1";
                    case "P-384" -> "secp384r1";
                    case "P-521" -> "secp521r1";
                    default -> "secp256r1";
                };
                byte[] xBytes = Base64.getUrlDecoder().decode(jwk.path("x").asText());
                byte[] yBytes = Base64.getUrlDecoder().decode(jwk.path("y").asText());
                ECPoint point = new ECPoint(new BigInteger(1, xBytes), new BigInteger(1, yBytes));

                AlgorithmParameters params = AlgorithmParameters.getInstance("EC");
                params.init(new ECGenParameterSpec(stdName));
                ECParameterSpec ecSpec = params.getParameterSpec(ECParameterSpec.class);
                return KeyFactory.getInstance("EC").generatePublic(new ECPublicKeySpec(point, ecSpec));
            }
            if ("RSA".equals(kty)) {
                byte[] nBytes = Base64.getUrlDecoder().decode(jwk.path("n").asText());
                byte[] eBytes = Base64.getUrlDecoder().decode(jwk.path("e").asText());
                RSAPublicKeySpec rsaSpec = new RSAPublicKeySpec(new BigInteger(1, nBytes), new BigInteger(1, eBytes));
                return KeyFactory.getInstance("RSA").generatePublic(rsaSpec);
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private String normalizeBaseUrl(String url) {
        String trimmed = url.trim();
        return trimmed.endsWith("/") ? trimmed.substring(0, trimmed.length() - 1) : trimmed;
    }
}
