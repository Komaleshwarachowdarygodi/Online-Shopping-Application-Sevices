package com.cartsphere.payment.controller;

import com.cartsphere.payment.dto.ApiResponse;
import com.cartsphere.payment.dto.PaymentResponse;
import com.cartsphere.payment.dto.ProcessPaymentRequest;
import com.cartsphere.payment.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PaymentResponse>> processPayment(
            Authentication authentication,
            @Valid @RequestBody ProcessPaymentRequest request
    ) {
        PaymentResponse result = paymentService.processPayment(parseUserId(authentication), request);
        String msg = result.status().name().equals("SUCCESS")
                ? "Simulated payment completed successfully"
                : "Simulated payment failed — you may retry";
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(msg, result));
    }

    @GetMapping("/my")
    public ResponseEntity<ApiResponse<List<PaymentResponse>>> getMyPayments(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Payment history retrieved successfully",
                paymentService.getMyPayments(parseUserId(authentication))
        ));
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<ApiResponse<List<PaymentResponse>>> getPaymentsForOrder(
            Authentication authentication,
            @PathVariable Long orderId
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Order payments retrieved successfully",
                paymentService.getPaymentsForOrder(parseUserId(authentication), isAdmin(authentication), orderId)
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PaymentResponse>> getPaymentById(
            Authentication authentication,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Payment retrieved successfully",
                paymentService.getPaymentById(parseUserId(authentication), isAdmin(authentication), id)
        ));
    }

    @PostMapping("/{id}/refund")
    public ResponseEntity<ApiResponse<PaymentResponse>> refundPayment(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Simulated payment refunded successfully",
                paymentService.refundPayment(id)
        ));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<PaymentResponse>>> getAllPayments() {
        return ResponseEntity.ok(ApiResponse.ok("All payments retrieved successfully", paymentService.getAllPayments()));
    }

    private Long parseUserId(Authentication authentication) {
        try {
            return Long.parseLong(authentication.getName());
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("Invalid authenticated user identifier");
        }
    }

    private boolean isAdmin(Authentication authentication) {
        return authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }
}
