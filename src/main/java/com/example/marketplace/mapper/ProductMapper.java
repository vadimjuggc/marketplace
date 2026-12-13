package com.example.marketplace.mapper;

import com.example.marketplace.dto.ProductResponse;
import com.example.marketplace.entity.Image;
import com.example.marketplace.entity.Product;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class ProductMapper {
    public ProductResponse toResponse(Product product) {
        List<Long> imageIds = (product.getImages() != null)
                ? product.getImages().stream().map(Image::getId).toList()
                : List.of();
        return toResponse(product, imageIds);
    }

    public ProductResponse toResponse(Product product, List<Long> imageIds) {
        List<Long> safeImageIds = imageIds != null ? imageIds : List.of();

        Long previewId = product.getPreviewImageId() != null
                ? product.getPreviewImageId()
                : (!safeImageIds.isEmpty() ? safeImageIds.get(0) : null);

        if (!safeImageIds.isEmpty() && !safeImageIds.get(0).equals(previewId) && safeImageIds.contains(previewId)) {
            safeImageIds = new ArrayList<>(safeImageIds);
            safeImageIds.remove(previewId);
            safeImageIds.add(0, previewId);
        }

        return new ProductResponse(
                product.getId(),
                product.getTitle(),
                product.getDescription(),
                product.getPrice(),
                product.getCity(),
                previewId,
                safeImageIds,
                product.isSold(),
                product.getSeller() != null ? product.getSeller().getNickName() : "Unknown",
                product.getCreatedAt()
        );
    }
}
