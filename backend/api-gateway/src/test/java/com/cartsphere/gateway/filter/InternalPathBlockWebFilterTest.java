package com.cartsphere.gateway.filter;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;

class InternalPathBlockWebFilterTest {

    private final InternalPathBlockWebFilter filter = new InternalPathBlockWebFilter(new ObjectMapper());

    @Test
    void blocksInternalEndpointsWith403() {
        MockServerWebExchange exchange = MockServerWebExchange.from(
                MockServerHttpRequest.post("/internal/products/1/reserve").build()
        );
        AtomicBoolean continued = new AtomicBoolean(false);
        WebFilterChain chain = ex -> {
            continued.set(true);
            return Mono.empty();
        };

        StepVerifier.create(filter.filter(exchange, chain)).verifyComplete();

        assertThat(continued.get()).isFalse();
        assertThat(exchange.getResponse().getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void allowsPublicApiEndpoints() {
        MockServerWebExchange exchange = MockServerWebExchange.from(
                MockServerHttpRequest.get("/api/products").build()
        );
        AtomicBoolean continued = new AtomicBoolean(false);
        WebFilterChain chain = ex -> {
            continued.set(true);
            return Mono.empty();
        };

        StepVerifier.create(filter.filter(exchange, chain)).verifyComplete();

        assertThat(continued.get()).isTrue();
    }
}
