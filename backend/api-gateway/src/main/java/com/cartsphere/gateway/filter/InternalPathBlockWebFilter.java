package com.cartsphere.gateway.filter;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class InternalPathBlockWebFilter implements WebFilter {

    private static final Logger log = LoggerFactory.getLogger(InternalPathBlockWebFilter.class);
    private final ObjectMapper objectMapper;

    public InternalPathBlockWebFilter(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        String path = exchange.getRequest().getURI().getRawPath();
        if (path != null && (path.equals("/internal") || path.startsWith("/internal/") || path.contains("/internal/"))) {
            log.warn("Blocked external request to internal route: {} {}", exchange.getRequest().getMethod(), path);
            ServerHttpResponse response = exchange.getResponse();
            response.setStatusCode(HttpStatus.FORBIDDEN);
            response.getHeaders().setContentType(MediaType.APPLICATION_JSON);
            response.getHeaders().set("X-Content-Type-Options", "nosniff");
            response.getHeaders().set("X-Frame-Options", "DENY");

            Map<String, Object> body = new LinkedHashMap<>();
            body.put("success", false);
            body.put("message", "Internal routes are not accessible via the gateway");
            body.put("data", null);
            body.put("timestamp", Instant.now().toString());
            try {
                DataBuffer buffer = response.bufferFactory().wrap(objectMapper.writeValueAsBytes(body));
                return response.writeWith(Mono.just(buffer));
            } catch (Exception ex) {
                return response.setComplete();
            }
        }
        return chain.filter(exchange);
    }
}
