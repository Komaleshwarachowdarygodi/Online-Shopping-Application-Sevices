-- ============================================================================
-- CartSphere Safe Non-Destructive Migration (MySQL 8 & TiDB Cloud Starter)
-- Date: 2026-12-24
-- Purpose: Add missing coupon_code and discount_amount columns on `orders`
--          to match com.cartsphere.order.entity.Order.
-- Safety:  Does NOT drop, recreate, or overwrite any table or existing row.
--          Idempotent — safe to run more than once.
-- ============================================================================

USE shopping_app;

SET @col_coupon := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'orders'
      AND COLUMN_NAME = 'coupon_code'
);
SET @sql_coupon := IF(
    @col_coupon = 0,
    'ALTER TABLE orders ADD COLUMN coupon_code VARCHAR(32) NULL AFTER total_amount',
    'SELECT ''coupon_code already exists'' AS status'
);
PREPARE stmt1 FROM @sql_coupon;
EXECUTE stmt1;
DEALLOCATE PREPARE stmt1;

SET @col_discount := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'orders'
      AND COLUMN_NAME = 'discount_amount'
);
SET @sql_discount := IF(
    @col_discount = 0,
    'ALTER TABLE orders ADD COLUMN discount_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00 AFTER coupon_code',
    'SELECT ''discount_amount already exists'' AS status'
);
PREPARE stmt2 FROM @sql_discount;
EXECUTE stmt2;
DEALLOCATE PREPARE stmt2;
