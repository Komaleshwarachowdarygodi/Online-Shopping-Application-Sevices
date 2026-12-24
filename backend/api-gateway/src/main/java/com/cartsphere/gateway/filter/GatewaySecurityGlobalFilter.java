package com.cartsphere.gateway.filter;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class GatewaySecurityGlobalFilter implements GlobalFilter, Ordered {

    private static final Logger log = LoggerFactory.getLogger(GatewaySecurityGlobalFilter.class);
    private final SecretKey signingKey;
    private final ObjectMapper objectMapper;

    public GatewaySecurityGlobalFilter(
            @Value("${security.jwt.secret}") String secret,
            ObjectMapper objectMapper
    ) {
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException("JWT_SECRET environment variable must be configured");
        }
        byte[] keyBytes = decodeSecret(secret);
        if (keyBytes.length < 32) {
            throw new IllegalStateException("JWT_SECRET must be at least 256 bits (32 bytes)");
        }
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
        this.objectMapper = objectMapper;
    }

    private byte[] decodeSecret(String secret) {
        try {
            byte[] decoded = Base64.getDecoder().decode(secret);
            if (decoded.length >= 32) {
                return decoded;
            }
        } catch (IllegalArgumentException ignored) {
            // Fall through to raw UTF-8 bytes
        }
        return secret.getBytes(StandardCharsets.UTF_8);
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        String path = request.getURI().getRawPath();
        HttpMethod method = request.getMethod();

        // Add baseline security headers on every gateway response
        ServerHttpResponse response = exchange.getResponse();
        response.getHeaders().set("X-Content-Type-Options", "nosniff");
        response.getHeaders().set("X-Frame-Options", "DENY");
        response.getHeaders().set("Referrer-Policy", "strict-origin-when-cross-origin");

        // Block any external access to internal service-to-service routes
        if (path != null && (path.startsWith("/internal/") || path.equals("/internal") || path.contains("/internal/"))) {
            log.warn("Blocked external request to internal route: {} {}", method, path);
            return writeJsonError(exchange, HttpStatus.FORBIDDEN, "Internal routes are not accessible via the gateway");
        }

        // Allow CORS preflight requests
        if (HttpMethod.OPTIONS.equals(method)) {
            return chain.filter(exchange);
        }

        // Strip any client-supplied internal header to prevent spoofing
        ServerHttpRequest.Builder mutated = request.mutate()
                .headers(headers -> headers.remove("X-Internal-Service-Key"));

        if (isPublicEndpoint(path, method)) {
            return chain.filter(exchange.mutate().request(mutated.build()).build());
        }

        String authHeader = request.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return writeJsonError(exchange, HttpStatus.UNAUTHORIZED, "Authentication required");
        }

        String token = authHeader.substring(7).trim();
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(signingKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            String userId = claims.getSubject();
            String role = claims.get("role", String.class);
            if (userId != null) {
                mutated.header("X-User-Id", userId);
            }
            if (role != null) {
                mutated.header("X-User-Role", role);
            }
        } catch (JwtException | IllegalArgumentException ex) {
            log.debug("Gateway rejected invalid JWT: {}", ex.getMessage());
            return writeJsonError(exchange, HttpStatus.UNAUTHORIZED, "Invalid or expired authentication token");
        }

        return chain.filter(exchange.mutate().request(mutated.build()).build());
    }

    private boolean isPublicEndpoint(String path, HttpMethod method) {
        if (path == null) {
            return false;
        }
        if (path.startsWith("/actuator/health") || path.startsWith("/actuator/info")) {
            return true;
        }
        if (path.startsWith("/api/auth/")) {
            return true;
        }
        if (HttpMethod.GET.equals(method) && path.equals("/api/orders/coupons/active")) {
            return true;
        }
        if (HttpMethod.GET.equals(method) && path.equals("/api/products/low-stock")) {
            return false;
        }
        return HttpMethod.GET.equals(method) && (path.equals("/api/products") || path.startsWith("/api/products/"));
    }

    private Mono<Void> writeJsonError(ServerWebExchange exchange, HttpStatus status, String message) {
        ServerHttpResponse response = exchange.getResponse();
        response.setStatusCode(status);
        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("success", false);
        body.put("message", message);
        body.put("data", null);
        body.put("timestamp", Instant.now().toString());

        try {
            byte[] bytes = objectMapper.writeValueAsBytes(body);
            DataBuffer buffer = response.bufferFactory().wrap(bytes);
            return response.writeWith(Mono.just(buffer));
        } catch (Exception ex) {
            return response.setComplete();
        }
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE + 10;
    }
}
