# Grocery API - Endpoints Documentation

## 🔐 Authentication

### Register
```
POST /api/auth/register
Body: { email, password, first_name, last_name, phone }
Response: { user, token }
```

### Login
```
POST /api/auth/login
Body: { email, password }
Response: { user, token }
```

### Get Current User
```
GET /api/auth/me
Headers: Authorization: Bearer {token}
Response: { user }
```

### Impersonate Supplier Staff
```
POST /api/auth/impersonate-supplier
Headers: Authorization: Bearer {token}
Body: { supplier_id }
Response: { token, staff_role }
```

---

## 🛒 Products

### Browse Products (Public)
```
GET /api/products?search={query}&category={id}&supplier={id}
Response: { data: [products] }
```

### Get Product
```
GET /api/products/:id
Response: { product }
```

### Create Product (Supplier)
```
POST /api/products
Headers: Authorization: Bearer {token}
Body: { name, base_price, category_id, unit, description, images, stock_quantity, ... }
Response: { product }
```

### Update Product (Supplier)
```
PUT /api/products/:id
Headers: Authorization: Bearer {token}
Body: { name, base_price, ... }
Response: { product }
```

### Delete Product (Supplier)
```
DELETE /api/products/:id
Headers: Authorization: Bearer {token}
Response: { message }
```

---

## 🛍️ Shopping Cart

### Get Cart
```
GET /api/cart
Headers: Authorization: Bearer {token}
Response: { data: [cart_items] }
```

### Add to Cart
```
POST /api/cart
Headers: Authorization: Bearer {token}
Body: { product_id, quantity }
Response: { cart_item }
```

### Update Cart Item
```
PUT /api/cart/:id
Headers: Authorization: Bearer {token}
Body: { quantity }
Response: { cart_item }
```

### Remove from Cart
```
DELETE /api/cart/:id
Headers: Authorization: Bearer {token}
Response: { message }
```

### Clear Cart
```
DELETE /api/cart
Headers: Authorization: Bearer {token}
Response: { message }
```

---

## 📦 Orders

### Create Order
```
POST /api/orders
Headers: Authorization: Bearer {token}
Body: { supplier_id, delivery_address_id, customer_notes }
Response: { order }
```

### Get My Orders
```
GET /api/orders
Headers: Authorization: Bearer {token}
Response: { data: [orders] }
```

### Get Order Details
```
GET /api/orders/:id
Headers: Authorization: Bearer {token}
Response: { order (with items) }
```

### Update Order Status (Supplier)
```
PUT /api/orders/:id/status
Headers: Authorization: Bearer {token}
Body: { status, supplier_notes }
Response: { order }
```

### Get Supplier Orders (Supplier)
```
GET /api/orders/supplier/:supplierId?status={status}
Headers: Authorization: Bearer {token}
Response: { data: [orders] }
```

---

## 🏪 Suppliers

### List Suppliers (Public)
```
GET /api/suppliers
Response: { data: [suppliers] }
```

### Featured Suppliers (Public)
```
GET /api/suppliers/featured
Response: { data: [suppliers] }
```

### Get Supplier (Public)
```
GET /api/suppliers/:id
Response: { supplier }
```

### Create Supplier (Admin)
```
POST /api/suppliers
Headers: Authorization: Bearer {token}
Body: { business_name, description, phone, email, address, ... }
Response: { supplier }
```

### Update Supplier
```
PUT /api/suppliers/:id
Headers: Authorization: Bearer {token}
Body: { business_name, description, ... }
Response: { supplier }
```

### Get Supplier Products
```
GET /api/suppliers/:id/products
Response: { data: [products] }
```

---

## 👥 Staff Management

### Add Staff Member (Supplier Admin)
```
POST /api/staff/register
Headers: Authorization: Bearer {token}
Body: { supplier_id, user_id, role, pin }
Response: { staff }
```

### List Supplier Staff
```
GET /api/staff/supplier/:supplierId
Headers: Authorization: Bearer {token}
Response: { data: [staff] }
```

### Update Staff Role
```
PUT /api/staff/:id/role
Headers: Authorization: Bearer {token}
Body: { role }
Response: { staff }
```

### Remove Staff Member
```
DELETE /api/staff/:id
Headers: Authorization: Bearer {token}
Response: { message }
```

---

## 🚗 Drivers & Delivery

### Register as Driver
```
POST /api/drivers/register
Headers: Authorization: Bearer {token}
Body: { license_number, vehicle_type, vehicle_make, vehicle_model, ... }
Response: { driver }
```

### Get My Driver Profile
```
GET /api/drivers/me
Headers: Authorization: Bearer {token}
Response: { driver }
```

### Set Availability
```
PUT /api/drivers/availability
Headers: Authorization: Bearer {token}
Body: { is_available }
Response: { message, is_available }
```

### Get Available Deliveries
```
GET /api/deliveries/available
Headers: Authorization: Bearer {token}
Response: { data: [deliveries] }
```

### Accept Delivery
```
POST /api/deliveries/:id/accept
Headers: Authorization: Bearer {token}
Response: { delivery }
```

### Update Delivery Status
```
PUT /api/deliveries/:id/status
Headers: Authorization: Bearer {token}
Body: { status }
Response: { delivery }
```

### Get My Deliveries
```
GET /api/drivers/deliveries
Headers: Authorization: Bearer {token}
Response: { data: [deliveries] }
```

---

## 💬 Chat

### Get My Chat Rooms
```
GET /api/chat/rooms
Headers: Authorization: Bearer {token}
Response: { data: [rooms] }
```

### Get Messages
```
GET /api/chat/rooms/:id/messages
Headers: Authorization: Bearer {token}
Response: { data: [messages] }
```

### Send Message
```
POST /api/chat/rooms/:id/messages
Headers: Authorization: Bearer {token}
Body: { message, attachments }
Response: { message }
```

### Create Chat Room
```
POST /api/chat/rooms
Headers: Authorization: Bearer {token}
Body: { order_id }
Response: { room }
```

### Mark Message as Read
```
PUT /api/chat/messages/:id/read
Headers: Authorization: Bearer {token}
Response: { message }
```

---

## 🔔 Notifications

### Get Notifications
```
GET /api/notifications?unread=true
Headers: Authorization: Bearer {token}
Response: { data: [notifications] }
```

### Mark as Read
```
PUT /api/notifications/:id/read
Headers: Authorization: Bearer {token}
Response: { message }
```

### Mark All as Read
```
PUT /api/notifications/read-all
Headers: Authorization: Bearer {token}
Response: { message }
```

### Get Preferences
```
GET /api/notifications/preferences
Headers: Authorization: Bearer {token}
Response: { preferences }
```

### Update Preferences
```
PUT /api/notifications/preferences
Headers: Authorization: Bearer {token}
Body: { push_enabled, email_enabled, sms_enabled, ... }
Response: { preferences }
```

### Send Notification (Admin)
```
POST /api/notifications/send
Headers: Authorization: Bearer {token}
Body: { user_id, type, title, message, data, channel }
Response: { notification }
```

---

## 📂 Categories

### List Categories (Public)
```
GET /api/categories
Response: { data: [categories] }
```

### Get Category
```
GET /api/categories/:id
Response: { category }
```

### Create Category (Admin)
```
POST /api/categories
Headers: Authorization: Bearer {token}
Body: { name, description, icon, parent_id, sort_order }
Response: { category }
```

### Update Category (Admin)
```
PUT /api/categories/:id
Headers: Authorization: Bearer {token}
Body: { name, description, ... }
Response: { category }
```

### Delete Category (Admin)
```
DELETE /api/categories/:id
Headers: Authorization: Bearer {token}
Response: { message }
```

---

## 📊 Summary

**Total Endpoints:** 56

- **Auth:** 4 endpoints
- **Products:** 5 endpoints
- **Cart:** 5 endpoints
- **Orders:** 5 endpoints
- **Suppliers:** 6 endpoints
- **Staff:** 4 endpoints
- **Categories:** 5 endpoints ✨
- **Drivers:** 7 endpoints ✨
- **Chat:** 5 endpoints ✨
- **Notifications:** 6 endpoints ✨
- **Health:** 1 endpoint

---

## 🔑 Authorization Levels

1. **Public** - No authentication required
2. **Customer** - Authenticated user
3. **Supplier Staff** - Staff member of a supplier
4. **Supplier Admin** - Owner/Manager of a supplier
5. **Platform Admin** - System administrator

---

## 📝 Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `409` - Conflict
- `500` - Server Error

---

**Last Updated:** December 3, 2025
**Version:** 1.0.0
