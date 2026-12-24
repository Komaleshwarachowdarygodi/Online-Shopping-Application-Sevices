package com.cartsphere.order.dto;

import com.cartsphere.order.entity.PaymentStatus;
import jakarta.validation.constraints.NotNull;

public record PaymentStatusUpdateRequest(
        @NotNull(message = "Payment status is required")
        PaymentStatus paymentStatus
) {
}
