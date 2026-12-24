package com.cartsphere.payment.client;

import feign.RequestInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;

public class OrderFeignConfig {

    @Bean
    public RequestInterceptor internalKeyInterceptor(
            @Value("${security.internal.service-key}") String internalServiceKey
    ) {
        return template -> template.header("X-Internal-Service-Key", internalServiceKey);
    }
}
