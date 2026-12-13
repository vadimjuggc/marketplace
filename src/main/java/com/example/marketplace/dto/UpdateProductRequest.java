package com.example.marketplace.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.List;

public record UpdateProductRequest(
        @NotBlank(message = "Введите название")
        @Size(min = 3, max = 100, message = "Название должно содержать от 3 до 100 символов") String title,
        @Size(max = 2000, message = "Описание слишком длинное") String description,
        @NotNull(message = "Введите цену") @Positive(message = "Цена должна быть больше 0") BigDecimal price,
        @NotBlank(message = "Введите город")
        @Size(min = 3, max = 50, message = "Название города должно содержать от 3 до 50 символов") String city,
        @Size(max = 5) List<Long> retainedImageIds,
        @Size(max = 5) List<MultipartFile> images,
        Long coverImageId
) {
    public UpdateProductRequest {
        title = title == null ? null : title.strip();
        description = description == null || description.isBlank() ? null : description.strip();
        city = city == null ? null : city.strip();
        retainedImageIds = retainedImageIds == null ? List.of() : retainedImageIds;
        images = images == null ? List.of() : images;
    }
}
