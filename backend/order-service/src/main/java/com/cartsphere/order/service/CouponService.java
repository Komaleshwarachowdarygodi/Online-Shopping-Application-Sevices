package com.cartsphere.order.service;

import com.cartsphere.order.dto.CouponRequest;
import com.cartsphere.order.dto.CouponResponse;
import com.cartsphere.order.entity.Coupon;
import com.cartsphere.order.exception.ResourceNotFoundException;
import com.cartsphere.order.repository.CouponRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Locale;

@Service
public class CouponService {

    private final CouponRepository couponRepository;

    public CouponService(CouponRepository couponRepository) {
        this.couponRepository = couponRepository;
    }

    @Transactional(readOnly = true)
    public CouponResponse.ValidationResult validateAndCalculate(String rawCode, BigDecimal subtotal) {
        String code = rawCode.trim().toUpperCase(Locale.ROOT);
        Coupon coupon = couponRepository.findByCodeIgnoreCase(code)
                .orElseThrow(() -> new IllegalArgumentException("Invalid promo code: " + code));

        if (!coupon.isActive()) {
            throw new IllegalArgumentException("Promo code " + code + " is no longer active");
        }
        if (subtotal.compareTo(coupon.getMinOrderAmount()) < 0) {
            throw new IllegalArgumentException(
                    "Code " + code + " requires a minimum order of $" + coupon.getMinOrderAmount().setScale(2, RoundingMode.HALF_UP)
            );
        }

        BigDecimal discount;
        if (coupon.getDiscountType() == Coupon.DiscountType.PERCENTAGE) {
            discount = subtotal.multiply(coupon.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        } else {
            discount = coupon.getDiscountValue().setScale(2, RoundingMode.HALF_UP);
        }
        if (discount.compareTo(subtotal) > 0) {
            discount = subtotal.setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal finalTotal = subtotal.subtract(discount).setScale(2, RoundingMode.HALF_UP);

        return new CouponResponse.ValidationResult(
                coupon.getCode(),
                coupon.getDescription(),
                subtotal.setScale(2, RoundingMode.HALF_UP),
                discount,
                finalTotal
        );
    }

    @Transactional(readOnly = true)
    public List<CouponResponse> listAll() {
        return couponRepository.findAll(Sort.by(Sort.Direction.ASC, "code"))
                .stream()
                .map(CouponResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CouponResponse> listActive() {
        return couponRepository.findAll(Sort.by(Sort.Direction.ASC, "code"))
                .stream()
                .filter(Coupon::isActive)
                .map(CouponResponse::from)
                .toList();
    }

    @Transactional
    public CouponResponse create(CouponRequest req) {
        String code = req.code().trim().toUpperCase(Locale.ROOT);
        if (couponRepository.existsByCodeIgnoreCase(code)) {
            throw new IllegalArgumentException("Coupon code already exists: " + code);
        }
        if (req.discountType() == Coupon.DiscountType.PERCENTAGE
                && req.discountValue().compareTo(BigDecimal.valueOf(90)) > 0) {
            throw new IllegalArgumentException("Percentage discount cannot exceed 90%");
        }
        Coupon coupon = new Coupon(
                code,
                req.description() == null ? null : req.description().trim(),
                req.discountType(),
                req.discountValue().setScale(2, RoundingMode.HALF_UP),
                req.minOrderAmount() == null ? BigDecimal.ZERO : req.minOrderAmount().setScale(2, RoundingMode.HALF_UP),
                req.active() == null || req.active()
        );
        return CouponResponse.from(couponRepository.save(coupon));
    }

    @Transactional
    public void delete(Long id) {
        Coupon coupon = couponRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Coupon not found with id: " + id));
        couponRepository.delete(coupon);
    }
}
