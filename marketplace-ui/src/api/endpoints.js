import api, { API_URL } from './axios';

export const authApi = {
    login: (data) => api.post('/auth/login', data),
    sendVerificationCode: (data) => api.post('/auth/register/send-code', data),
    register: (data) => api.post('/auth/register', data),
};

export const productApi = {
    getAll: (keyword, city) =>
        api.get('/products', {
            params: {
                keyword: keyword || undefined,
                city: city || undefined,
            },
        }),
    getById: (id) => api.get(`/products/${id}`),
    getMyProducts: () => api.get('/products/my'),
    create: (formData) => api.post('/products', formData),
    update: (id, formData) => api.put(`/products/${id}`, formData),
    delete: (id) => api.delete(`/products/${id}`),
};

export const orderApi = {
    create: (productId) => api.post('/orders', { productId }),
    getMyOrders: () => api.get('/orders/my'),
};

export const userApi = {
    getByNickname: (nickName) => api.get(`/users/${nickName}`),
};

export const imageApi = {
    getUrl: (id) => `${API_URL}/images/${id}`,
};
