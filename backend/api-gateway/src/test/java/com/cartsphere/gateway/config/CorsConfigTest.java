package com.cartsphere.gateway.config;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.web.cors.reactive.CorsWebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;

class CorsConfigTest {

    private static final String GATEWAY_BASE = "https://cartsphere-api-gateway.onrender.com";
    private static final String PROD_ORIGIN = "https://online-shopping-application-sevices.vercel.app";
    private static final String LOCAL_ORIGIN = "http://localhost:5173";

    private final CorsWebFilter corsFilter = new CorsConfig().corsWebFilter(PROD_ORIGIN + "," + LOCAL_ORIGIN);

    @Test
    void allowsProductionOriginOnProductsGetRequests() {
        for (String path : List.of("/api/products?sortBy=createdAt&sortDir=desc", "/api/products/categories")) {
            MockServerWebExchange exchange = MockServerWebExchange.from(
                    MockServerHttpRequest.get(GATEWAY_BASE + path)
                            .header(HttpHeaders.ORIGIN, PROD_ORIGIN)
                            .build()
            );
            AtomicBoolean chainCalled = new AtomicBoolean(false);
            WebFilterChain chain = ex -> {
                chainCalled.set(true);
                return Mono.empty();
            };

            StepVerifier.create(corsFilter.filter(exchange, chain)).verifyComplete();

            assertThat(chainCalled.get()).isTrue();
            assertThat(exchange.getResponse().getStatusCode()).isNull();
            assertThat(exchange.getResponse().getHeaders().getFirst(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN))
                    .isEqualTo(PROD_ORIGIN);
            assertThat(exchange.getResponse().getHeaders().getFirst(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS))
                    .isEqualTo("true");
        }
    }

    @Test
    void handlesOptionsPreflightForAllowedOriginAndMethods() {
        for (HttpMethod method : List.of(HttpMethod.GET, HttpMethod.POST, HttpMethod.PUT, HttpMethod.PATCH, HttpMethod.DELETE)) {
            MockServerWebExchange exchange = MockServerWebExchange.from(
                    MockServerHttpRequest.options(GATEWAY_BASE + "/api/orders")
                            .header(HttpHeaders.ORIGIN, PROD_ORIGIN)
                            .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, method.name())
                            .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Authorization,Content-Type")
                            .build()
            );
            AtomicBoolean chainCalled = new AtomicBoolean(false);
            WebFilterChain chain = ex -> {
                chainCalled.set(true);
                return Mono.empty();
            };

            StepVerifier.create(corsFilter.filter(exchange, chain)).verifyComplete();

            // Preflight is completed directly by CorsWebFilter before auth/routing (null status on MockServerHttpResponse = default 200 OK)
            assertThat(chainCalled.get()).isFalse();
            assertThat(exchange.getResponse().getStatusCode()).isNull();
            assertThat(exchange.getResponse().getHeaders().getFirst(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN))
                    .isEqualTo(PROD_ORIGIN);
            assertThat(exchange.getResponse().getHeaders().getAccessControlAllowMethods())
                    .contains(method, HttpMethod.OPTIONS);
            assertThat(exchange.getResponse().getHeaders().getFirst(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS))
                    .isEqualTo("true");
        }
    }

    @Test
    void allowsLocalhostOriginWhenConfigured() {
        MockServerWebExchange exchange = MockServerWebExchange.from(
                MockServerHttpRequest.get(GATEWAY_BASE + "/api/products")
                        .header(HttpHeaders.ORIGIN, LOCAL_ORIGIN)
                        .build()
        );
        AtomicBoolean chainCalled = new AtomicBoolean(false);

        StepVerifier.create(corsFilter.filter(exchange, ex -> {
            chainCalled.set(true);
            return Mono.empty();
        })).verifyComplete();

        assertThat(chainCalled.get()).isTrue();
        assertThat(exchange.getResponse().getHeaders().getFirst(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN))
                .isEqualTo(LOCAL_ORIGIN);
    }

    @Test
    void rejectsDisallowedAndTypoOriginsWith403AndNoAllowOriginHeader() {
        for (String badOrigin : List.of(
                "https://evil.example.com",
                "https://online-shopping-application-services.vercel.app" // typo: "services" instead of "sevices"
        )) {
            MockServerWebExchange getExchange = MockServerWebExchange.from(
                    MockServerHttpRequest.get(GATEWAY_BASE + "/api/products")
                            .header(HttpHeaders.ORIGIN, badOrigin)
                            .build()
            );
            AtomicBoolean getChainCalled = new AtomicBoolean(false);
            StepVerifier.create(corsFilter.filter(getExchange, ex -> {
                getChainCalled.set(true);
                return Mono.empty();
            })).verifyComplete();

            assertThat(getChainCalled.get()).isFalse();
            assertThat(getExchange.getResponse().getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
            assertThat(getExchange.getResponse().getHeaders().getFirst(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN)).isNull();

            MockServerWebExchange preflightExchange = MockServerWebExchange.from(
                    MockServerHttpRequest.options(GATEWAY_BASE + "/api/products")
                            .header(HttpHeaders.ORIGIN, badOrigin)
                            .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                            .build()
            );
            StepVerifier.create(corsFilter.filter(preflightExchange, ex -> Mono.empty())).verifyComplete();
            assertThat(preflightExchange.getResponse().getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
            assertThat(preflightExchange.getResponse().getHeaders().getFirst(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN)).isNull();
        }
    }

    @Test
    void normalizesTrailingSlashesWhitespaceAndWrappingQuotes() {
        List<String> parsed = CorsConfig.parseAllowedOrigins(
                " \"" + PROD_ORIGIN + "/\" , '" + LOCAL_ORIGIN + "///' , , " + PROD_ORIGIN
        );
        assertThat(parsed).containsExactly(PROD_ORIGIN, LOCAL_ORIGIN);
        assertThat(CorsConfig.parseAllowedOrigins("   ")).isEmpty();
    }
}
