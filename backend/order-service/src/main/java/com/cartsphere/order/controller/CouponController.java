package com.cartsphere.order.controller;

import com.cartsphere.order.dto.ApiResponse;
import com.cartsphere.order.dto.CouponRequest;
import com.cartsphere.order.dto.CouponResponse;
import com.cartsphere.order.dto.ValidateCouponRequest;
import com.cartsphere.order.service.CouponService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class CouponController {

    private final CouponService couponService;

    public CouponController(CouponService couponService) {
        this.couponService = couponService;
    }

    @GetMapping("/coupons/active")
    public ResponseEntity<ApiResponse<List<CouponResponse>>> getActiveCoupons() {
        return ResponseEntity.ok(ApiResponse.ok("Active promo codes retrieved", couponService.listActive()));
    }

    @PostMapping("/validate-coupon")
    public ResponseEntity<ApiResponse<CouponResponse.ValidationResult>> validateCoupon(
            @Valid @RequestBody ValidateCouponRequest request
    ) {
        CouponResponse.ValidationResult result = couponService.validateAndCalculate(request.code(), request.subtotal());
        return ResponseEntity.ok(ApiResponse.ok("Promo code applied: " + result.code(), result));
    }

    @GetMapping("/coupons")
    public ResponseEntity<ApiResponse<List<CouponResponse>>> listAllCoupons() {
        return ResponseEntity.ok(ApiResponse.ok("All coupons retrieved", couponService.listAll()));
    }

    @PostMapping("/coupons")
    public ResponseEntity<ApiResponse<CouponResponse>> createCoupon(@Valid @RequestBody CouponRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Coupon created successfully", couponService.create(request)));
    }

    @DeleteMapping("/coupons/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteCoupon(@PathVariable Long id) {
        couponService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Coupon deleted successfully", null));
    }
}
