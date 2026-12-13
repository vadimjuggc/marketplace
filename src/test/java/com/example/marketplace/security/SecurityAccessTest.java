package com.example.marketplace.security;

import com.example.marketplace.dto.ProductResponse;
import com.example.marketplace.entity.Role;
import com.example.marketplace.entity.User;
import com.example.marketplace.repository.ProductRepository;
import com.example.marketplace.repository.UserRepository;
import com.example.marketplace.service.ProductService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityAccessTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private ProductService productService;

    @Autowired
    private EntityManager entityManager;

    @Test
    @DisplayName("Публичный каталог доступен без токена")
    void getPublicProducts_Unauthorized_ReturnsOk() throws Exception {
        mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Попытка оформить заказ без токена возвращает 401 Unauthorized или 403 Forbidden")
    void createOrder_WithoutToken_ReturnsUnauthorized() throws Exception {
        mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productId\": 1}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Запрос с некорректным JWT токеном отклоняется")
    void requestWithInvalidToken_ReturnsForbidden() throws Exception {
        mockMvc.perform(get("/api/orders/my")
                        .header("Authorization", "Bearer invalid_malformed_token"))
                .andExpect(status().isForbidden());
    }

    @Test
    @Transactional
    @DisplayName("Владелец может обновить активное объявление и изменить набор фотографий")
    void updateProduct_OnlyOwnerCanEditActiveListing() throws Exception {
        User seller = createUser();
        User otherUser = createUser();
        ProductResponse product = productService.createProduct(
                "Старое название", "Описание", new BigDecimal("100"), "Минск",
                List.of(photo("remove.jpg"), photo("keep.jpg")), seller.getId());
        entityManager.flush();
        entityManager.clear();

        Long removedImageId = product.imageIds().get(0);
        Long retainedImageId = product.imageIds().get(1);
        var updateRequest = multipart(HttpMethod.PUT, "/api/products/{id}", product.id())
                .file(photo("new-cover.jpg"))
                .param("title", "Новое название")
                .param("description", "")
                .param("price", "120.50")
                .param("city", "Гродно")
                .param("retainedImageIds", retainedImageId.toString());

        mockMvc.perform(updateRequest.header("Authorization", bearerToken(otherUser)))
                .andExpect(status().isForbidden());

        mockMvc.perform(multipart(HttpMethod.PUT, "/api/products/{id}", product.id())
                        .file(photo("new-cover.jpg"))
                        .param("title", "Новое название")
                        .param("description", "")
                        .param("price", "120.50")
                        .param("city", "Гродно")
                        .param("retainedImageIds", retainedImageId.toString())
                        .header("Authorization", bearerToken(seller)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Новое название"))
                .andExpect(jsonPath("$.description").isEmpty())
                .andExpect(jsonPath("$.price").value(120.50))
                .andExpect(jsonPath("$.city").value("Гродно"))
                .andExpect(jsonPath("$.imageIds.length()").value(2))
                .andExpect(jsonPath("$.imageIds[1]").value(retainedImageId.intValue()));

        entityManager.flush();
        entityManager.clear();
        ProductResponse updated = productService.getProductById(product.id());
        mockMvc.perform(get("/api/images/{id}", updated.previewImageId()))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/images/{id}", removedImageId))
                .andExpect(status().isNotFound());

        mockMvc.perform(multipart(HttpMethod.PUT, "/api/products/{id}", product.id())
                        .param("title", "Новое название")
                        .param("price", "120.50")
                        .param("city", "Гродно")
                        .param("retainedImageIds", updated.previewImageId().toString(), retainedImageId.toString())
                        .param("coverImageId", retainedImageId.toString())
                        .header("Authorization", bearerToken(seller)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.previewImageId").value(retainedImageId.intValue()))
                .andExpect(jsonPath("$.imageIds[0]").value(retainedImageId.intValue()));

        productRepository.findById(product.id()).orElseThrow().setSold(true);
        mockMvc.perform(multipart(HttpMethod.PUT, "/api/products/{id}", product.id())
                        .param("title", "Попытка изменения")
                        .param("price", "100")
                        .param("city", "Гродно")
                        .header("Authorization", bearerToken(seller)))
                .andExpect(status().isBadRequest());
    }

    private User createUser() {
        String suffix = UUID.randomUUID().toString().substring(0, 12);
        User user = new User();
        user.setNickName("user_" + suffix);
        user.setEmail(suffix + "@marketplace.by");
        user.setPassword("test-password");
        user.setActive(true);
        user.setRole(Role.ROLE_USER);
        return userRepository.save(user);
    }

    private String bearerToken(User user) {
        return "Bearer " + jwtService.generateToken(user.getId(), user.getEmail(), user.getRole().name());
    }

    private MockMultipartFile photo(String name) {
        return new MockMultipartFile("images", name, "image/jpeg", new byte[]{1, 2, 3});
    }
}
