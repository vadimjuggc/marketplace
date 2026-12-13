package com.example.marketplace.service;

import com.example.marketplace.dto.ProductResponse;
import com.example.marketplace.dto.UpdateProductRequest;
import com.example.marketplace.entity.Image;
import com.example.marketplace.entity.Product;
import com.example.marketplace.entity.User;
import com.example.marketplace.exception.ResourceNotFoundException;
import com.example.marketplace.mapper.ProductMapper;
import com.example.marketplace.repository.ImageRepository;
import com.example.marketplace.repository.ProductRepository;
import com.example.marketplace.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final ImageRepository imageRepository;
    private final ProductMapper productMapper;

    public ProductService(ProductRepository productRepository,
                          UserRepository userRepository,
                          ImageRepository imageRepository,
                          ProductMapper productMapper) {
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.imageRepository = imageRepository;
        this.productMapper = productMapper;
    }

    private List<ProductResponse> mapProducts(List<Product> products) {
        if (products.isEmpty()) {
            return List.of();
        }
        List<Long> productIds = products.stream().map(Product::getId).toList();
        Map<Long, List<Long>> imageIdsByProduct = new HashMap<>();
        for (Object[] row : imageRepository.findImageIdsByProductIds(productIds)) {
            Long productId = (Long) row[0];
            Long imageId = (Long) row[1];
            imageIdsByProduct.computeIfAbsent(productId, k -> new ArrayList<>()).add(imageId);
        }
        return products.stream()
                .map(p -> productMapper.toResponse(p, imageIdsByProduct.getOrDefault(p.getId(), List.of())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getAllProducts(String keyword, String city) {
        return mapProducts(productRepository.searchProducts(keyword, city));
    }

    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Товар с id " + id + " не найден"));
        return productMapper.toResponse(product, getImageIds(id));
    }

    @Transactional
    public ProductResponse createProduct(String title, String description, BigDecimal price, String city,
                                         List<MultipartFile> files, Long userId) throws IOException {
        User seller = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Пользователь не найден"));

        Product product = new Product();
        product.setTitle(title);
        product.setCity(city);
        product.setDescription(description);
        product.setPrice(price);
        product.setSeller(seller);
        product.setSold(false);

        Product savedProduct = productRepository.save(product);

        if (files != null && !files.isEmpty()) {
            boolean isFirst = true;
            for (MultipartFile file : files) {
                if (file.isEmpty()) continue;

                Image savedImage = saveImage(savedProduct, file);
                savedProduct.getImages().add(savedImage);

                if (isFirst) {
                    savedProduct.setPreviewImageId(savedImage.getId());
                    isFirst = false;
                }
            }
            savedProduct = productRepository.save(savedProduct);
        }

        return productMapper.toResponse(savedProduct);
    }

    @Transactional(rollbackFor = IOException.class)
    public ProductResponse updateProduct(Long productId, UpdateProductRequest request, Long userId)
            throws IOException {
        Product product = productRepository.findByIdForUpdate(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Товар не найден"));

        if (product.getSeller() == null || !product.getSeller().getId().equals(userId)) {
            throw new SecurityException("Вы не можете редактировать чужое объявление");
        }
        if (product.isSold()) {
            throw new IllegalStateException("Нельзя редактировать уже проданный товар");
        }

        List<Long> currentImageIds = getImageIds(productId);
        List<Long> retainedImageIds = request.retainedImageIds();
        if (new HashSet<>(retainedImageIds).size() != retainedImageIds.size()
                || !currentImageIds.containsAll(retainedImageIds)) {
            throw new IllegalStateException("Список фотографий объявления изменился. Откройте редактирование заново");
        }
        if (request.coverImageId() != null && !retainedImageIds.contains(request.coverImageId())) {
            throw new IllegalStateException("Обложка должна быть среди фотографий объявления");
        }

        List<MultipartFile> files = request.images();
        int imageCount = retainedImageIds.size() + files.size();
        if (imageCount > 5) {
            throw new IllegalStateException("Максимальное количество фотографий — 5");
        }
        if (imageCount == 0 && !currentImageIds.isEmpty()) {
            throw new IllegalStateException("Оставьте хотя бы одну фотографию объявления");
        }
        for (MultipartFile file : files) {
            if (file.isEmpty() || file.getContentType() == null || !file.getContentType().startsWith("image/")) {
                throw new IllegalStateException("Допускаются только файлы изображений");
            }
        }

        List<Long> removedImageIds = currentImageIds.stream()
                .filter(id -> !retainedImageIds.contains(id))
                .toList();
        if (!removedImageIds.isEmpty()) {
            imageRepository.deleteAllByIdInBatch(removedImageIds);
        }

        List<Long> updatedImageIds = new ArrayList<>(currentImageIds);
        updatedImageIds.retainAll(retainedImageIds);
        Long coverImageId = request.coverImageId();
        for (MultipartFile file : files) {
            Long imageId = saveImage(product, file).getId();
            updatedImageIds.add(imageId);
            if (coverImageId == null) {
                coverImageId = imageId;
            }
        }
        if (coverImageId == null && !updatedImageIds.isEmpty()) {
            coverImageId = updatedImageIds.get(0);
        }

        product.setTitle(request.title());
        product.setDescription(request.description());
        product.setPrice(request.price());
        product.setCity(request.city());
        product.setPreviewImageId(coverImageId);
        return productMapper.toResponse(product, updatedImageIds);
    }

    private List<Long> getImageIds(Long productId) {
        return imageRepository.findImageIdsByProductIds(List.of(productId)).stream()
                .map(row -> (Long) row[1])
                .toList();
    }

    private Image saveImage(Product product, MultipartFile file) throws IOException {
        Image image = new Image();
        image.setName(file.getName());
        image.setOriginalFileName(file.getOriginalFilename());
        image.setContentType(file.getContentType());
        image.setSize(file.getSize());
        image.setBytes(file.getBytes());
        image.setProduct(product);
        return imageRepository.save(image);
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getMyProducts(Long userId) {
        return mapProducts(productRepository.findBySeller_IdOrderByCreatedAtDesc(userId));
    }

    @Transactional
    public void deleteProduct(Long productId, Long userId) {
        Product product = productRepository.findByIdForUpdate(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Товар не найден"));

        if (product.getSeller() == null || !product.getSeller().getId().equals(userId)) {
            throw new IllegalArgumentException("Вы не можете удалить чужой товар");
        }

        if (product.isSold()) {
            throw new IllegalStateException("Нельзя удалить уже проданный товар");
        }

        productRepository.delete(product);
    }
}
