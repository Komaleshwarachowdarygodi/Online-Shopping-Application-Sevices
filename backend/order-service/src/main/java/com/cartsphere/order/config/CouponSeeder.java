package com.cartsphere.order.config;

import com.cartsphere.order.entity.Coupon;
import com.cartsphere.order.repository.CouponRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class CouponSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(CouponSeeder.class);
    private final CouponRepository couponRepository;

    public CouponSeeder(CouponRepository couponRepository) {
        this.couponRepository = couponRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (couponRepository.count() > 0) {
            return;
        }
        couponRepository.saveAll(List.of(
                new Coupon("WELCOME10", "10% off your order", Coupon.DiscountType.PERCENTAGE, new BigDecimal("10.00"), BigDecimal.ZERO, true),
                new Coupon("SAVE20", "$20 off orders $100+", Coupon.DiscountType.FIXED, new BigDecimal("20.00"), new BigDecimal("100.00"), true),
                new Coupon("SPHERE15", "15% off orders $150+", Coupon.DiscountType.PERCENTAGE, new BigDecimal("15.00"), new BigDecimal("150.00"), true)
        ));
        log.info("Seeded 3 default CartSphere promo codes: WELCOME10, SAVE20, SPHERE15");
    }
}
