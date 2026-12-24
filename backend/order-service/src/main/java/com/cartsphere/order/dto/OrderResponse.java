package com.cartsphere.order.dto;

import com.cartsphere.order.entity.Order;
import com.cartsphere.order.entity.OrderStatus;
import com.cartsphere.order.entity.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponse(
        Long id,
        String orderNumber,
        Long userId,
        BigDecimal totalAmount,
        String couponCode,
        BigDecimal discountAmount,
        OrderStatus status,
        PaymentStatus paymentStatus,
        String shippingAddress,
        String shippingPhone,
        List<OrderItemResponse> items,
        Instant createdAt,
        Instant updatedAt
) {
    public static OrderResponse from(Order order) {
        return new OrderResponse(
                order.getId(),
                order.getOrderNumber(),
                order.getUserId(),
                order.getTotalAmount(),
                order.getCouponCode(),
                order.getDiscountAmount() == null ? BigDecimal.ZERO : order.getDiscountAmount(),
                order.getStatus(),
                order.getPaymentStatus(),
                order.getShippingAddress(),
                order.getShippingPhone(),
                order.getItems().stream().map(OrderItemResponse::from).toList(),
                order.getCreatedAt(),
                order.getUpdatedAt()
        );
    }
}
