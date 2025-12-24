import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3007';

class ApiService {
  constructor() {
    this.api = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Add auth token to requests
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Handle 401 errors
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth
  async register(data) {
    const response = await this.api.post('/api/auth/register', data);
    return response.data;
  }

  async login(credentials) {
    const response = await this.api.post('/api/auth/login', credentials);
    return response.data;
  }

  async getProfile() {
    const response = await this.api.get('/api/auth/profile');
    return response.data;
  }

  // Products
  async getProducts(params = {}) {
    const response = await this.api.get('/api/products', { params });
    return response.data;
  }

  async getProduct(id) {
    const response = await this.api.get(`/api/products/${id}`);
    return response.data;
  }

  async searchProducts(query) {
    const response = await this.api.get('/api/products/search', {
      params: { q: query }
    });
    return response.data;
  }

  // Categories
  async getCategories() {
    const response = await this.api.get('/api/categories');
    return response.data;
  }

  // Suppliers
  async getSuppliers(params = {}) {
    const response = await this.api.get('/api/suppliers', { params });
    return response.data;
  }

  async getSupplier(id) {
    const response = await this.api.get(`/api/suppliers/${id}`);
    return response.data;
  }

  // Cart
  async getCart() {
    const response = await this.api.get('/api/cart');
    return response.data;
  }

  async addToCart(data) {
    const response = await this.api.post('/api/cart', data);
    return response.data;
  }

  async updateCartItem(itemId, data) {
    const response = await this.api.put(`/api/cart/${itemId}`, data);
    return response.data;
  }

  async removeFromCart(itemId) {
    const response = await this.api.delete(`/api/cart/${itemId}`);
    return response.data;
  }

  async clearCart() {
    const response = await this.api.delete('/api/cart');
    return response.data;
  }

  // Orders
  async createOrder(data) {
    const response = await this.api.post('/api/orders', data);
    return response.data;
  }

  async getOrders(params = {}) {
    const response = await this.api.get('/api/orders', { params });
    return response.data;
  }

  async getOrder(id) {
    const response = await this.api.get(`/api/orders/${id}`);
    return response.data;
  }

  async updateOrderStatus(id, status, additionalData = {}) {
    const response = await this.api.put(`/api/orders/${id}/status`, { 
      status, 
      ...additionalData 
    });
    return response.data;
  }

  async acceptOrder(id) {
    const response = await this.api.post(`/api/orders/${id}/accept`);
    return response.data;
  }

  async completeOrder(id) {
    const response = await this.api.post(`/api/orders/${id}/complete`);
    return response.data;
  }

  async getSupplierOrders(params = {}) {
    const response = await this.api.get('/api/supplier/orders', { params });
    return response.data;
  }

  // Addresses
  async getAddresses() {
    const response = await this.api.get('/api/auth/addresses');
    return response.data;
  }

  async addAddress(data) {
    const response = await this.api.post('/api/auth/addresses', data);
    return response.data;
  }

  async updateAddress(id, data) {
    const response = await this.api.put(`/api/auth/addresses/${id}`, data);
    return response.data;
  }

  async deleteAddress(id) {
    const response = await this.api.delete(`/api/auth/addresses/${id}`);
    return response.data;
  }

  // Supplier Products (for supplier dashboard)
  async getSupplierProducts() {
    const response = await this.api.get('/api/supplier/products');
    return response.data;
  }

  async createProduct(data) {
    const response = await this.api.post('/api/supplier/products', data);
    return response.data;
  }

  async updateProduct(id, data) {
    const response = await this.api.put(`/api/supplier/products/${id}`, data);
    return response.data;
  }

  async deleteProduct(id) {
    const response = await this.api.delete(`/api/supplier/products/${id}`);
    return response.data;
  }

  // Supplier Orders
  async getSupplierOrders(params = {}) {
    const response = await this.api.get('/api/supplier/orders', { params });
    return response.data;
  }

  // Staff Management
  async getStaff(supplierId) {
    const response = await this.api.get(`/api/suppliers/${supplierId}/staff`);
    return response.data;
  }

  async addStaff(supplierId, data) {
    const response = await this.api.post(`/api/suppliers/${supplierId}/staff`, data);
    return response.data;
  }

  async updateStaff(staffId, data) {
    const response = await this.api.put(`/api/suppliers/staff/${staffId}/role`, data);
    return response.data;
  }

  async deleteStaff(staffId) {
    const response = await this.api.delete(`/api/suppliers/staff/${staffId}`);
    return response.data;
  }

  async getSupplierStaff(supplierId) {
    const response = await this.api.get(`/api/suppliers/${supplierId}/staff`);
    return response.data;
  }

  // Supplier Settings
  async getSupplierSettings() {
    const response = await this.api.get('/api/supplier/settings');
    return response.data;
  }

  async updateSupplierSettings(settings) {
    const response = await this.api.put('/api/supplier/settings', { settings });
    return response.data;
  }

  // Admin - Supplier Management
  async createSupplier(data) {
    const response = await this.api.post('/api/suppliers', data);
    return response.data;
  }

  async updateSupplier(id, data) {
    const response = await this.api.put(`/api/suppliers/${id}`, data);
    return response.data;
  }

  async deleteSupplier(id) {
    const response = await this.api.delete(`/api/suppliers/${id}`);
    return response.data;
  }

  // Admin - Category Management
  async createCategory(data) {
    const response = await this.api.post('/api/categories', data);
    return response.data;
  }

  async updateCategory(id, data) {
    const response = await this.api.put(`/api/categories/${id}`, data);
    return response.data;
  }

  async deleteCategory(id) {
    const response = await this.api.delete(`/api/categories/${id}`);
    return response.data;
  }

  // Admin - User Management
  async getUsers(params = {}) {
    const response = await this.api.get('/api/users', { params });
    return response.data;
  }

  async createUser(data) {
    const response = await this.api.post('/api/users', data);
    return response.data;
  }

  async updateUser(id, data) {
    const response = await this.api.put(`/api/users/${id}`, data);
    return response.data;
  }

  async deleteUser(id) {
    const response = await this.api.delete(`/api/users/${id}`);
    return response.data;
  }

  async assignUserToSupplier(data) {
    const response = await this.api.post('/api/users/assign-supplier', data);
    return response.data;
  }

  // Notifications
  async getNotifications(params = {}) {
    const response = await this.api.get('/api/notifications', { params });
    return response.data;
  }

  async markNotificationAsRead(id) {
    const response = await this.api.put(`/api/notifications/${id}/read`);
    return response.data;
  }

  async markAllNotificationsAsRead() {
    const response = await this.api.put('/api/notifications/read-all');
    return response.data;
  }

  async getNotificationPreferences() {
    const response = await this.api.get('/api/notifications/preferences');
    return response.data;
  }

  async updateNotificationPreferences(data) {
    const response = await this.api.put('/api/notifications/preferences', data);
    return response.data;
  }

  async registerDeviceToken(token, platform = 'web') {
    const response = await this.api.post('/api/notifications/register-token', { token, platform });
    return response.data;
  }

  // Payments
  async createSetupIntent() {
    const response = await this.api.post('/api/payments/setup-intent');
    return response.data;
  }

  async getPaymentMethods() {
    const response = await this.api.get('/api/payments/methods');
    return response.data;
  }

  async payForOrder(orderId, paymentMethodId) {
    const response = await this.api.post(`/api/payments/orders/${orderId}/pay`, {
      payment_method_id: paymentMethodId
    });
    return response.data;
  }

  async getOrderPayment(orderId) {
    const response = await this.api.get(`/api/payments/orders/${orderId}`);
    return response.data;
  }

  async refundOrder(orderId) {
    const response = await this.api.post(`/api/payments/orders/${orderId}/refund`);
    return response.data;
  }
}

export default new ApiService();
