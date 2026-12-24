package com.cartsphere.order.repository;

import com.cartsphere.order.entity.Order;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    @EntityGraph(attributePaths = "items")
    List<Order> findByUserIdOrderByCreatedAtDesc(Long userId);

    @EntityGraph(attributePaths = "items")
    List<Order> findAllBy(Sort sort);

    @EntityGraph(attributePaths = "items")
    Optional<Order> findWithItemsById(Long id);
}
