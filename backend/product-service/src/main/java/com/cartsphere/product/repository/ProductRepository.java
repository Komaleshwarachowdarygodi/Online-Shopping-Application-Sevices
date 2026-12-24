package com.cartsphere.product.repository;

import com.cartsphere.product.entity.Product;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long> {

    List<Product> findByNameContainingIgnoreCase(String name, Sort sort);

    List<Product> findByCategoryIgnoreCase(String category, Sort sort);

    List<Product> findByNameContainingIgnoreCaseAndCategoryIgnoreCase(String name, String category, Sort sort);

    @Query("SELECT DISTINCT p.category FROM Product p ORDER BY p.category ASC")
    List<String> findDistinctCategories();

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Product p SET p.quantity = p.quantity - :qty, p.version = p.version + 1, p.updatedAt = :now " +
           "WHERE p.id = :id AND p.quantity >= :qty")
    int decrementStock(@Param("id") Long id, @Param("qty") int qty, @Param("now") Instant now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Product p SET p.quantity = p.quantity + :qty, p.version = p.version + 1, p.updatedAt = :now " +
           "WHERE p.id = :id")
    int incrementStock(@Param("id") Long id, @Param("qty") int qty, @Param("now") Instant now);
}
