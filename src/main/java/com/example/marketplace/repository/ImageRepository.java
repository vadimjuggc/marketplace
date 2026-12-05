package com.example.marketplace.repository;

import com.example.marketplace.entity.Image;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ImageRepository extends JpaRepository<Image, Long> {
    List<Image> findByProduct_Id(Long productId);

    @Query("SELECT i.product.id, i.id FROM Image i WHERE i.product.id IN :productIds ORDER BY i.id ASC")
    List<Object[]> findImageIdsByProductIds(@Param("productIds") List<Long> productIds);
}
