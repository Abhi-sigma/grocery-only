# Grocery Delivery Platform - Project Plan

## 🎯 Project Overview
Clean, focused grocery delivery platform built from proven components of the HomeMeal multi-service platform.

**Target:** Production-ready in 3 days
**Subdomain:** grocery.homemeal.com

---

## 📊 Architecture

### **Backend: grocery-api**
- Node.js + Express-like server
- PostgreSQL database (21 tables)
- JWT authentication with staff impersonation
- Real-time features (WebSocket/SSE)

### **Frontend: grocery-web**
- React + Webpack
- Material-UI components
- Real-time updates
- Mobile-responsive

---

## 🗄️ Database Schema (21 Tables)

### **User Management (3 tables)**
1. `users` - All users (customers, suppliers, drivers, admins)
2. `addresses` - Delivery addresses
3. `user_sessions` - Session tracking

### **Supplier & Staff (4 tables)**
4. `suppliers` - Grocery stores/vendors
5. `supplier_staff` - Staff members
6. `staff_roles` - Role definitions (optional, can use enum)
7. `staff_permissions` - Permission matrix (optional)

### **Product Catalog (2 tables)**
8. `categories` - Product categories
9. `products` - Grocery items

### **Shopping & Orders (4 tables)**
10. `cart_items` - Shopping cart
11. `orders` - Order header
12. `order_items` - Order line items
13. `payments` - Stripe transactions

### **Delivery System (4 tables)**
14. `drivers` - Driver profiles
15. `driver_availability` - Shifts and zones
16. `deliveries` - Delivery assignments
17. `delivery_tracking` - Real-time tracking

### **Chat System (3 tables)**
18. `chat_rooms` - Conversation rooms
19. `chat_messages` - Messages
20. `chat_participants` - Room membership

### **Notifications (2 tables)**
21. `notifications` - All notifications
22. `notification_preferences` - User settings

---

## 🔧 Components to Copy from HomeMeal

### **Backend Routes (Copy & Adapt)**
- ✅ `routes/auth.js` → `routes/auth.js` (100% reuse)
- ✅ `routes/supplierStaff.js` → `routes/staff.js` (100% reuse)
- ✅ `routes/drivingServices.js` → `routes/drivers.js` (100% reuse)
- ✅ `routes/chat.js` → `routes/chat.js` (100% reuse)
- ✅ `routes/notifications.js` → `routes/notifications.js` (100% reuse)
- ✅ `routes/payments.js` → `routes/payments.js` (100% reuse)
- 🆕 `routes/products.js` → Simplified, grocery-only
- 🆕 `routes/orders.js` → Simplified, no custom orders
- 🆕 `routes/suppliers.js` → Grocery-specific

### **Backend Utils (Copy 100%)**
- ✅ `utils/errorHandler.js` (security fix)
- ✅ `utils/tableHelpers.js` (graceful degradation)
- ✅ `lib/authHelpers.js` (impersonation)

### **Frontend Components (Copy & Rebrand)**
- ✅ `src/contexts/AuthContext.js`
- ✅ `src/components/Header.js`
- ✅ `src/components/Footer.js`
- ✅ `src/pages/Login.js`
- ✅ `src/pages/Register.js`
- 🆕 `src/pages/Browse.js` (new)
- 🆕 `src/pages/Cart.js` (new)
- 🆕 `src/pages/Checkout.js` (new)

---

## 📅 3-Day Timeline

### **Day 1: Backend Foundation**
**Morning (4 hours):**
- [x] Create project structure
- [ ] Setup package.json, dependencies
- [ ] Create database schema (21 tables)
- [ ] Copy utils (errorHandler, tableHelpers, authHelpers)

**Afternoon (4 hours):**
- [ ] Copy auth routes
- [ ] Copy driver routes
- [ ] Copy chat routes
- [ ] Copy notification routes
- [ ] Copy staff routes

**Evening (2 hours):**
- [ ] Create grocery-specific routes (products, orders, suppliers)
- [ ] Test API endpoints
- [ ] Seed initial data

### **Day 2: Frontend Development**
**Morning (4 hours):**
- [ ] Create React project structure
- [ ] Copy auth context & components
- [ ] Setup routing
- [ ] Create product browsing UI

**Afternoon (4 hours):**
- [ ] Shopping cart
- [ ] Checkout flow
- [ ] Order tracking
- [ ] Chat interface

**Evening (2 hours):**
- [ ] Supplier dashboard
- [ ] Driver app interface
- [ ] Staff switcher

### **Day 3: Integration & Deploy**
**Morning (4 hours):**
- [ ] Connect frontend to backend
- [ ] Real-time features (chat, notifications, tracking)
- [ ] Payment integration (Stripe)

**Afternoon (4 hours):**
- [ ] End-to-end testing
- [ ] Bug fixes
- [ ] Mobile responsive testing

**Evening (2 hours):**
- [ ] Deploy to subdomain
- [ ] SSL setup
- [ ] Production testing
- [ ] 🎉 GO LIVE

---

## 🚀 Features Included

### **Customer Features**
- ✅ Browse products by category
- ✅ Search & filter
- ✅ Add to cart
- ✅ Checkout & payment
- ✅ Order tracking (real-time)
- ✅ Chat with supplier
- ✅ Chat with driver
- ✅ Order history
- ✅ Notifications (push, email, SMS)

### **Supplier Features**
- ✅ Product management
- ✅ Order management
- ✅ Staff management
- ✅ Staff impersonation
- ✅ Chat with customers
- ✅ Analytics dashboard
- ✅ Notifications (new orders, driver pickup)

### **Driver Features**
- ✅ View available deliveries
- ✅ Accept/reject deliveries
- ✅ Navigation to pickup/delivery
- ✅ Update delivery status
- ✅ Chat with customer
- ✅ Earnings tracking
- ✅ Notifications (new deliveries, urgent alerts)

### **Admin Features**
- ✅ Manage suppliers
- ✅ Manage drivers
- ✅ Manage products
- ✅ View all orders
- ✅ Analytics & reports

---

## 🔐 Security Features

- ✅ JWT authentication
- ✅ Staff impersonation (secure role switching)
- ✅ Sanitized error messages (no SQL exposure)
- ✅ Graceful degradation (no 500 errors)
- ✅ HTTPS only
- ✅ CORS protection
- ✅ Rate limiting
- ✅ Input validation

---

## 📱 Tech Stack

### **Backend**
- Node.js 18+
- PostgreSQL 14+
- Knex.js (migrations & queries)
- JWT (authentication)
- Stripe (payments)
- Firebase (push notifications)
- Twilio (SMS - optional)

### **Frontend**
- React 18
- Material-UI
- React Router
- Axios
- WebSocket/SSE (real-time)

---

## 🎨 Branding

**Name:** GroceryMeal (or your choice)
**Domain:** grocery.homemeal.com
**Colors:** Fresh greens, clean whites
**Logo:** Grocery-themed

---

## 📝 Next Steps

1. Review this plan
2. Start Day 1 implementation
3. Copy proven components
4. Build grocery-specific features
5. Test & deploy

**Estimated Completion:** 3 days (24 hours of focused work)

---

**Created:** December 3, 2025
**Status:** Ready to start! 🚀
