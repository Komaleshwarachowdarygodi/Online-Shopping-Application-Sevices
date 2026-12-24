package com.cartsphere.payment.dto;

import com.cartsphere.payment.entity.PaymentMethod;
import com.cartsphere.payment.entity.PaymentStatus;
import jakarta.validation.constraints.NotNull;

public record ProcessPaymentRequest(
        @NotNull(message = "Order ID is required")
        Long orderId,

        @NotNull(message = "Payment method is required")
        PaymentMethod paymentMethod,

        // Optional demo toggle: SUCCESS (default) or FAILED to test decline/retry UX
        PaymentStatus simulateOutcome
) {
}
