package com.cartsphere.order.controller;

import com.cartsphere.order.dto.ApiResponse;
import com.cartsphere.order.dto.OrderResponse;
import com.cartsphere.order.dto.PaymentStatusUpdateRequest;
import com.cartsphere.order.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/internal/orders")
public class InternalOrderController {

    private final OrderService orderService;

    public InternalOrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderResponse>> getOrderForPayment(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Order retrieved", orderService.getOrderInternal(id)));
    }

    @PutMapping("/{id}/payment-status")
    public ResponseEntity<ApiResponse<OrderResponse>> updatePaymentStatus(
            @PathVariable Long id,
            @Valid @RequestBody PaymentStatusUpdateRequest request
    ) {
        OrderResponse updated = orderService.updatePaymentStatus(id, request.paymentStatus());
        return ResponseEntity.ok(ApiResponse.ok("Payment status updated", updated));
    }
}
