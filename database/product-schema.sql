-- ============================================================================
-- CartSphere Product Service Database Initialization (productdb)
-- Engine: MySQL 8.x
-- ============================================================================

CREATE DATABASE IF NOT EXISTS productdb
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE productdb;

CREATE TABLE IF NOT EXISTS products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT NULL,
    price DECIMAL(12, 2) NOT NULL,
    quantity INT NOT NULL,
    category VARCHAR(80) NOT NULL,
    image_url VARCHAR(500) NULL,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_products_price_positive CHECK (price > 0),
    CONSTRAINT chk_products_quantity_non_negative CHECK (quantity >= 0),
    INDEX idx_products_name (name),
    INDEX idx_products_category (category),
    INDEX idx_products_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Optional sample seed data (safe to run once; skipped if products already exist)
INSERT INTO products (name, description, price, quantity, category, image_url)
SELECT * FROM (
    SELECT 'Nova Pro Wireless Headphones' AS name,
           'Active noise-cancelling over-ear headphones with 40-hour battery life, spatial audio, and plush memory foam cushions.' AS description,
           149.99 AS price,
           35 AS quantity,
           'Audio' AS category,
           'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80' AS image_url
    UNION ALL
    SELECT 'Obsidian Mechanical Keyboard',
           'Compact 75% hot-swappable mechanical keyboard with anodized aluminum frame, tactile switches, and warm white backlight.',
           119.00, 22, 'Electronics',
           'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80'
    UNION ALL
    SELECT 'ChronoX Smart Watch Series 5',
           'AMOLED always-on display smartwatch featuring heart-rate monitoring, GPS tracking, and 7-day battery endurance.',
           229.50, 18, 'Electronics',
           'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80'
    UNION ALL
    SELECT 'Apex Minimalist Backpack',
           'Water-resistant 22L commuter backpack with padded 16-inch laptop compartment and hidden anti-theft travel pocket.',
           74.99, 48, 'Accessories',
           'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80'
    UNION ALL
    SELECT 'AeroGlide Running Sneakers',
           'Lightweight breathable mesh runners engineered with responsive dual-density cushioning for daily mileage.',
           94.50, 30, 'Fashion',
           'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80'
    UNION ALL
    SELECT 'Studio Desk Lamp Matte Black',
           'Architect LED desk lamp with stepless dimming, adjustable color temperature, and USB-C fast-charge base.',
           59.00, 40, 'Home',
           'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80'
    UNION ALL
    SELECT 'Vertex 4K Ultra Monitor 27"',
           'IPS 27-inch 4K UHD display with 99% sRGB accuracy, thin bezels, and single-cable 65W USB-C power delivery.',
           389.00, 12, 'Electronics',
           'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80'
    UNION ALL
    SELECT 'Pulse Portable Bluetooth Speaker',
           'IP67 waterproof compact speaker with punchy 360-degree sound and dual-speaker stereo pairing mode.',
           64.99, 55, 'Audio',
           'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=80'
    UNION ALL
    SELECT 'Vanguard Polarized Sunglasses',
           'Classic matte-acetate frames with UV400 polarized lenses and micro-hinge spring temples.',
           49.99, 60, 'Accessories',
           'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=80'
    UNION ALL
    SELECT 'Ceramic Pour-Over Coffee Set',
           'Hand-glazed matte charcoal dripper and 600ml glass carafe designed for clean, aromatic morning brews.',
           44.50, 27, 'Home',
           'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80'
    UNION ALL
    SELECT 'Endurance Adjustable Dumbbell Pair',
           'Space-saving steel dumbbells with rapid dial weight selection from 2.5 kg to 24 kg for home workouts.',
           199.00, 10, 'Fitness',
           'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=900&q=80'
    UNION ALL
    SELECT 'Merino Everyday Crew Jacket',
           'Tailored zip-front overshirt woven from breathable merino blend fabric for crisp evening layering.',
           88.00, 20, 'Fashion',
           'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80'
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM products LIMIT 1);
