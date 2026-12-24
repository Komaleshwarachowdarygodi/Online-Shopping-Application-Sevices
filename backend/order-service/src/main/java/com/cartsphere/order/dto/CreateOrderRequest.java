package com.cartsphere.order.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateOrderRequest(
        @NotEmpty(message = "Order must contain at least one item")
        @Valid
        List<OrderItemRequest> items,

        @NotBlank(message = "Shipping address is required")
        @Size(max = 500, message = "Shipping address must not exceed 500 characters")
        String shippingAddress,

        @NotBlank(message = "Shipping phone is required")
        @Size(max = 20, message = "Shipping phone must not exceed 20 characters")
        String shippingPhone,

        @Size(max = 32, message = "Coupon code must not exceed 32 characters")
        String couponCode
) {
    public CreateOrderRequest(List<OrderItemRequest> items, String shippingAddress, String shippingPhone) {
        this(items, shippingAddress, shippingPhone, null);
    }
}
