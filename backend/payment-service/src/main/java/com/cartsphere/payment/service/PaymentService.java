package com.cartsphere.payment.service;

import com.cartsphere.payment.client.OrderClient;
import com.cartsphere.payment.dto.ApiResponse;
import com.cartsphere.payment.dto.OrderPaymentStatusUpdateRequest;
import com.cartsphere.payment.dto.OrderSummaryDto;
import com.cartsphere.payment.dto.PaymentResponse;
import com.cartsphere.payment.dto.ProcessPaymentRequest;
import com.cartsphere.payment.entity.Payment;
import com.cartsphere.payment.entity.PaymentMethod;
import com.cartsphere.payment.entity.PaymentStatus;
import com.cartsphere.payment.exception.ExternalServiceException;
import com.cartsphere.payment.exception.InvalidPaymentStateException;
import com.cartsphere.payment.exception.ResourceNotFoundException;
import com.cartsphere.payment.repository.PaymentRepository;
import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.RoundingMode;
import java.time.Year;
import java.util.List;
import java.util.UUID;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final PaymentRepository paymentRepository;
    private final OrderClient orderClient;

    public PaymentService(PaymentRepository paymentRepository, OrderClient orderClient) {
        this.paymentRepository = paymentRepository;
        this.orderClient = orderClient;
    }

    public PaymentResponse processPayment(Long userId, ProcessPaymentRequest request) {
        OrderSummaryDto order = fetchOrder(request.orderId());
        if (!order.userId().equals(userId)) {
            throw new AccessDeniedException("You do not have permission to pay for this order");
        }
        if ("CANCELLED".equalsIgnoreCase(order.status())) {
            throw new InvalidPaymentStateException("Cannot process payment for a cancelled order");
        }
        if ("SUCCESS".equalsIgnoreCase(order.paymentStatus())
                || paymentRepository.existsByOrderIdAndStatus(order.id(), PaymentStatus.SUCCESS)) {
            throw new InvalidPaymentStateException("This order has already been paid");
        }

        PaymentStatus simulatedStatus = resolveOutcome(request);
        String failureReason = simulatedStatus == PaymentStatus.FAILED
                ? "Simulated payment decline selected during checkout"
                : null;

        Payment payment = new Payment();
        payment.setPaymentReference(generateReference());
        payment.setOrderId(order.id());
        payment.setUserId(userId);
        payment.setAmount(order.totalAmount().setScale(2, RoundingMode.HALF_UP));
        payment.setPaymentMethod(request.paymentMethod().name());
        payment.setStatus(simulatedStatus);
        payment.setFailureReason(failureReason);

        Payment saved = paymentRepository.save(payment);

        try {
            orderClient.updatePaymentStatus(order.id(), new OrderPaymentStatusUpdateRequest(simulatedStatus));
        } catch (FeignException ex) {
            log.error("Failed to sync payment status {} to order {}: status={}", simulatedStatus, order.id(), ex.status());
            saved.setStatus(PaymentStatus.FAILED);
            saved.setFailureReason("Order confirmation sync failed; please retry payment");
            paymentRepository.save(saved);
            throw new ExternalServiceException("Could not confirm payment with order service. Please retry.");
        }

        return PaymentResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getMyPayments(Long userId) {
        return paymentRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(PaymentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public PaymentResponse getPaymentById(Long userId, boolean isAdmin, Long paymentId) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found with id: " + paymentId));
        if (!isAdmin && !payment.getUserId().equals(userId)) {
            throw new AccessDeniedException("You do not have permission to view this payment");
        }
        return PaymentResponse.from(payment);
    }

    public PaymentResponse refundPayment(Long paymentId) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found with id: " + paymentId));
        if (payment.getStatus() == PaymentStatus.REFUNDED) {
            throw new InvalidPaymentStateException("This payment has already been refunded");
        }
        if (payment.getStatus() != PaymentStatus.SUCCESS) {
            throw new InvalidPaymentStateException("Only SUCCESS payments can be refunded");
        }
        payment.setStatus(PaymentStatus.REFUNDED);
        Payment saved = paymentRepository.save(payment);
        try {
            orderClient.updatePaymentStatus(saved.getOrderId(), new OrderPaymentStatusUpdateRequest(PaymentStatus.REFUNDED));
        } catch (FeignException ex) {
            log.error("Failed to sync REFUNDED status for order {}: status={}", saved.getOrderId(), ex.status());
            throw new ExternalServiceException("Payment refunded locally, but order sync failed. Please retry.");
        }
        return PaymentResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getAllPayments() {
        return paymentRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(PaymentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getPaymentsForOrder(Long userId, boolean isAdmin, Long orderId) {
        OrderSummaryDto order = fetchOrder(orderId);
        if (!isAdmin && !order.userId().equals(userId)) {
            throw new AccessDeniedException("You do not have permission to view payments for this order");
        }
        return paymentRepository.findByOrderIdOrderByCreatedAtDesc(orderId)
                .stream()
                .map(PaymentResponse::from)
                .toList();
    }

    private PaymentStatus resolveOutcome(ProcessPaymentRequest request) {
        if (request.paymentMethod() == PaymentMethod.COD) {
            return PaymentStatus.SUCCESS;
        }
        if (request.simulateOutcome() == PaymentStatus.FAILED) {
            return PaymentStatus.FAILED;
        }
        return PaymentStatus.SUCCESS;
    }

    private OrderSummaryDto fetchOrder(Long orderId) {
        try {
            ApiResponse<OrderSummaryDto> response = orderClient.getOrder(orderId);
            if (response == null || !response.success() || response.data() == null) {
                throw new ExternalServiceException("Order service returned an invalid response for order " + orderId);
            }
            return response.data();
        } catch (FeignException.NotFound ex) {
            throw new ResourceNotFoundException("Order not found with id: " + orderId);
        } catch (FeignException ex) {
            log.error("Failed to fetch order {}: status={}", orderId, ex.status());
            throw new ExternalServiceException("Order service is currently unavailable. Please try again.");
        }
    }

    private String generateReference() {
        String shortId = UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase();
        return "PAY-" + Year.now().getValue() + "-" + shortId;
    }
}
