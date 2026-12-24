package com.cartsphere.gateway.filter;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import javax.crypto.SecretKey;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;

class GatewaySecurityGlobalFilterTest {

    private static final String TEST_SECRET = "dGVzdC1qd3Qtc2VjcmV0LWtleS1mb3ItY2FydHNwaGVyZS11bml0LXRlc3RzLTIwMjY=";
    private GatewaySecurityGlobalFilter filter;

    @BeforeEach
    void setUp() {
        filter = new GatewaySecurityGlobalFilter(TEST_SECRET, new ObjectMapper());
    }

    private String validToken() {
        SecretKey key = Keys.hmacShaKeyFor(Base64.getDecoder().decode(TEST_SECRET));
        Instant now = Instant.now();
        return Jwts.builder()
                .subject("42")
                .claim("role", "CUSTOMER")
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(3600)))
                .signWith(key)
                .compact();
    }

    @Test
    void blocksInternalRoutesWithForbidden() {
        MockServerWebExchange exchange = MockServerWebExchange.from(
                MockServerHttpRequest.post("/internal/products/1/reserve").build()
        );
        AtomicBoolean chainCalled = new AtomicBoolean(false);
        GatewayFilterChain chain = ex -> {
            chainCalled.set(true);
            return Mono.empty();
        };

        StepVerifier.create(filter.filter(exchange, chain)).verifyComplete();

        assertThat(chainCalled.get()).isFalse();
        assertThat(exchange.getResponse().getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void allowsPublicProductGetAndAuthRoutes() {
        MockServerWebExchange exchange = MockServerWebExchange.from(
                MockServerHttpRequest.get("/api/products")
                        .header("X-Internal-Service-Key", "spoofed")
                        .build()
        );
        AtomicBoolean chainCalled = new AtomicBoolean(false);
        GatewayFilterChain chain = ex -> {
            chainCalled.set(true);
            assertThat(ex.getRequest().getHeaders().getFirst("X-Internal-Service-Key")).isNull();
            return Mono.empty();
        };

        StepVerifier.create(filter.filter(exchange, chain)).verifyComplete();
        assertThat(chainCalled.get()).isTrue();
    }

    @Test
    void rejectsProtectedRouteWithoutTokenAndAllowsWithValidToken() {
        MockServerWebExchange unauth = MockServerWebExchange.from(
                MockServerHttpRequest.get("/api/orders/my").build()
        );
        StepVerifier.create(filter.filter(unauth, ex -> Mono.empty())).verifyComplete();
        assertThat(unauth.getResponse().getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);

        MockServerWebExchange authed = MockServerWebExchange.from(
                MockServerHttpRequest.get("/api/orders/my")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + validToken())
                        .build()
        );
        AtomicBoolean chainCalled = new AtomicBoolean(false);
        GatewayFilterChain chain = ex -> {
            chainCalled.set(true);
            assertThat(ex.getRequest().getHeaders().getFirst("X-User-Id")).isEqualTo("42");
            assertThat(ex.getRequest().getHeaders().getFirst("X-User-Role")).isEqualTo("CUSTOMER");
            return Mono.empty();
        };

        StepVerifier.create(filter.filter(authed, chain)).verifyComplete();
        assertThat(chainCalled.get()).isTrue();
    }

    @Test
    void allowsOptionsPreflightWithoutJwtToken() {
        MockServerWebExchange exchange = MockServerWebExchange.from(
                MockServerHttpRequest.options("/api/orders")
                        .header(HttpHeaders.ORIGIN, "https://online-shopping-application-sevices.vercel.app")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                        .build()
        );
        AtomicBoolean chainCalled = new AtomicBoolean(false);
        StepVerifier.create(filter.filter(exchange, ex -> {
            chainCalled.set(true);
            return Mono.empty();
        })).verifyComplete();

        assertThat(chainCalled.get()).isTrue();
        assertThat(exchange.getResponse().getStatusCode()).isNull();
    }
}
