package com.cartsphere.payment.dto;

import com.cartsphere.payment.entity.PaymentStatus;

public record OrderPaymentStatusUpdateRequest(
        PaymentStatus paymentStatus
) {
}
