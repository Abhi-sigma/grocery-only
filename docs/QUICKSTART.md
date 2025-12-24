# Grocery API - Quick Start Guide

## ✅ What's Done

### Backend Foundation Complete!
- ✅ Project structure created
- ✅ package.json with dependencies
- ✅ Environment configuration (.env.example)
- ✅ Database migration (20 tables)
- ✅ Knex configuration
- ✅ Main server file
- ✅ Security utilities (errorHandler, tableHelpers)
- ✅ Auth helpers (JWT + impersonation)

## 🚀 Next Steps

### 1. Install Dependencies
```bash
cd d:\homemeal\grocery-api
npm install
```

### 2. Setup Environment
```bash
# Copy example env file
copy .env.example .env

# Edit .env with your database credentials
# Minimum required:
# DB_NAME=grocery_db
# DB_USER=postgres
# DB_PASSWORD=your_password
# JWT_SECRET=your_secret_key
```

### 3. Create Database
```bash
# In PostgreSQL
createdb grocery_db

# Or using psql
psql -U postgres -c "CREATE DATABASE grocery_db;"
```

### 4. Run Migrations
```bash
npm run migrate
```

This will create all 20 tables:
- users
- addresses
- user_sessions
- suppliers
- supplier_staff
- categories
- products
- cart_items
- orders
- order_items
- payments
- drivers
- driver_availability
- deliveries
- delivery_tracking
- chat_rooms
- chat_messages
- chat_participants
- notifications
- notification_preferences

### 5. Start Server
```bash
npm run dev
```

Server will start on http://localhost:3007

### 6. Test Health Check
```bash
curl http://localhost:3007/health
```

Should return:
```json
{
  "status": "ok",
  "service": "grocery-api",
  "version": "1.0.0",
  "timestamp": "2025-12-03T..."
}
```

## 📋 What's Next

### Routes to Copy (from home-meals-db):
1. ✅ `routes/auth.js` - Login, register (copy 100%)
2. ✅ `routes/supplierStaff.js` → `routes/staff.js` (copy 100%)
3. ✅ `routes/drivingServices.js` → `routes/drivers.js` (copy 100%)
4. ✅ `routes/chat.js` (copy 100%)
5. ✅ `routes/notifications.js` (copy 100%)
6. ✅ `routes/payments.js` (copy 100%)

### Routes to Create (grocery-specific):
7. 🆕 `routes/products.js` - Product CRUD
8. 🆕 `routes/orders.js` - Order management
9. 🆕 `routes/suppliers.js` - Supplier management

## 🎯 Current Status

**Backend: 40% Complete**
- ✅ Foundation (database, server, utils)
- ⏳ Routes (0/9 complete)
- ⏳ Seed data
- ⏳ Testing

**Next Session:**
- Copy auth route
- Copy driver route
- Copy chat route
- Create products route

## 📝 Notes

- All security fixes included (error sanitization, graceful degradation)
- Staff impersonation ready to use
- Database optimized for grocery delivery
- Ready to copy proven routes from home-meals-db

## 🔧 Troubleshooting

### Database Connection Error
```bash
# Check PostgreSQL is running
pg_isready

# Check credentials in .env
# Make sure DB_NAME, DB_USER, DB_PASSWORD are correct
```

### Migration Error
```bash
# Rollback and retry
npm run migrate:rollback
npm run migrate
```

### Port Already in Use
```bash
# Change PORT in .env
PORT=3008
```

---

**Created:** December 3, 2025
**Status:** Backend foundation complete! Ready for routes. 🚀
