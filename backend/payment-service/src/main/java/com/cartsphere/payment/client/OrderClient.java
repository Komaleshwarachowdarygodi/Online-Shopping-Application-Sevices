package com.cartsphere.payment.client;

import com.cartsphere.payment.dto.ApiResponse;
import com.cartsphere.payment.dto.OrderPaymentStatusUpdateRequest;
import com.cartsphere.payment.dto.OrderSummaryDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(
        name = "order-service",
        url = "${clients.order-service.url:}",
        configuration = OrderFeignConfig.class
)
public interface OrderClient {

    @GetMapping("/internal/orders/{id}")
    ApiResponse<OrderSummaryDto> getOrder(@PathVariable("id") Long id);

    @PutMapping("/internal/orders/{id}/payment-status")
    ApiResponse<OrderSummaryDto> updatePaymentStatus(
            @PathVariable("id") Long id,
            @RequestBody OrderPaymentStatusUpdateRequest request
    );
}
