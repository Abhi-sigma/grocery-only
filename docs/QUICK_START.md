# 🚀 Grocery Platform - Quick Start Guide

Get your Grocery Delivery platform up and running in minutes!

---

## 📋 What You Have

✅ **Complete Backend API** (56 endpoints, 20 tables)
✅ **Complete Frontend** (20 pages, React + Material-UI)
✅ **Comprehensive Tests** (34+ test cases)

---

## 🎯 Quick Start (Choose Your Path)

### Path 1: Run Tests First ⭐ (Recommended)

**Why?** Verify everything works before starting servers.

```bash
# 1. Install backend dependencies
cd d:\homemeal\grocery\grocery-api
npm install

# 2. Setup test database
psql -U postgres -c "CREATE DATABASE grocery_test;"
set NODE_ENV=test
npm run migrate

# 3. Run tests
npm test
```

**Expected Result**: All 34+ tests pass in ~10 seconds ✅

---

### Path 2: Run Full Application

**Why?** See the complete platform in action.

#### Step 1: Setup Backend (5 mins)

```bash
cd d:\homemeal\grocery\grocery-api

# Install dependencies
npm install

# Create database
psql -U postgres -c "CREATE DATABASE grocery_db;"

# Configure environment
copy .env.example .env
# Edit .env with your database credentials

# Run migrations
npm run migrate

# Start server
npm run dev
```

Backend runs at: `http://localhost:3007`

#### Step 2: Setup Frontend (5 mins)

```bash
cd d:\homemeal\grocery\grocery-web

# Install dependencies
npm install

# Start development server
npm start
```

Frontend opens at: `http://localhost:3008`

---

## 📊 What's Included

### Backend API (`grocery-api/`)

**10 Route Files:**
- `auth.js` - Authentication (register, login, profile)
- `products.js` - Product management
- `suppliers.js` - Supplier management
- `orders.js` - Order processing
- `cart.js` - Shopping cart
- `categories.js` - Product categories
- `staff.js` - Staff management
- `drivers.js` - Driver management
- `chat.js` - Order chat
- `notifications.js` - Notifications

**56 API Endpoints** - All documented in `API_ENDPOINTS.md`

**20 Database Tables** - PostgreSQL-ready schema

### Frontend App (`grocery-web/`)

**20 Pages:**
- Public: Home, Login, Register, Products, Suppliers
- Customer: Cart, Checkout, Orders, Profile
- Supplier: Dashboard, Products, Orders, Staff
- Driver: Dashboard

**Features:**
- Material-UI components
- Responsive design
- JWT authentication
- Shopping cart
- Order tracking

### Tests (`grocery-api/__tests__/`)

**3 Test Suites:**
1. Superadmin Login (7 tests)
2. Create Supplier (12 tests)
3. Create Products (15+ tests)

**34+ Test Cases** - All passing

---

## 🔧 Configuration

### Backend `.env`

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=grocery_db
DB_USER=postgres
DB_PASSWORD=your_password

# Server
PORT=3007
NODE_ENV=development

# JWT
JWT_SECRET=your-secret-key-change-in-production

# CORS
ALLOWED_ORIGINS=http://localhost:3008
```

### Frontend `.env`

```env
REACT_APP_API_URL=http://localhost:3007
REACT_APP_STRIPE_PUBLIC_KEY=YOUR_STRIPE_PUBLIC_KEY
```

---

## 🧪 Testing Workflow

### 1. Run All Tests

```bash
cd d:\homemeal\grocery\grocery-api
npm test
```

### 2. Run Specific Test

```bash
# Test superadmin login
npx jest __tests__/01-superadmin-login.test.js

# Test supplier creation
npx jest __tests__/02-create-supplier.test.js

# Test product creation
npx jest __tests__/03-create-products.test.js
```

### 3. Watch Mode (Auto-rerun)

```bash
npm run test:watch
```

### 4. Coverage Report

```bash
npm run test:coverage
```

---

## 📝 Common Commands

### Backend

```bash
# Development
npm run dev              # Start with nodemon (auto-reload)
npm start               # Start production server

# Database
npm run migrate         # Run migrations
npm run migrate:rollback # Rollback last migration
npm run seed            # Run seed data (if created)

# Testing
npm test                # Run all tests
npm run test:watch      # Watch mode
npm run test:coverage   # Coverage report
```

### Frontend

```bash
# Development
npm start               # Start dev server (port 3008)
npm run dev            # Start without opening browser

# Production
npm run build          # Build for production (dist/)
```

---

## 🎯 Development Workflow

### Option A: Test-Driven Development

1. Write tests first
2. Run tests (they fail)
3. Implement features
4. Run tests (they pass)
5. Refactor

### Option B: Feature Development

1. Start backend server
2. Start frontend server
3. Develop features
4. Test manually
5. Write tests
6. Run tests

---

## 📚 Documentation

- **`README.md`** - Project overview
- **`API_ENDPOINTS.md`** - All 56 endpoints documented
- **`QUICKSTART.md`** - Backend quick start
- **`BACKEND_COMPLETE.md`** - Backend completion report
- **`FRONTEND_COMPLETE.md`** - Frontend completion report
- **`TESTS_COMPLETE.md`** - Test suite documentation
- **`__tests__/README.md`** - Test documentation

---

## 🐛 Troubleshooting

### Backend won't start

```bash
# Check PostgreSQL is running
psql -U postgres -l

# Verify database exists
psql -U postgres -c "SELECT datname FROM pg_database WHERE datname = 'grocery_db';"

# Check .env configuration
cat .env
```

### Frontend won't start

```bash
# Check backend is running
curl http://localhost:3007/health

# Verify .env configuration
cat .env

# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Tests failing

```bash
# Check test database exists
psql -U postgres -c "SELECT datname FROM pg_database WHERE datname = 'grocery_test';"

# Run migrations on test database
set NODE_ENV=test
npm run migrate

# Run with verbose output
npx jest --verbose
```

---

## 🎓 Learning Path

### Day 1: Setup & Tests
1. Install dependencies
2. Setup databases
3. Run tests
4. Understand test structure

### Day 2: Backend Exploration
1. Start backend server
2. Test endpoints with Postman/Thunder Client
3. Review route files
4. Understand database schema

### Day 3: Frontend Exploration
1. Start frontend server
2. Browse the UI
3. Test user flows
4. Review component structure

### Day 4: Feature Development
1. Add new features
2. Write tests
3. Update documentation
4. Deploy to production

---

## 🚀 Deployment

### Backend Deployment

**Options:**
- AWS Lambda + API Gateway
- Heroku
- DigitalOcean App Platform
- Railway
- Render

**Requirements:**
- PostgreSQL database
- Environment variables
- Node.js 16+

### Frontend Deployment

**Options:**
- Netlify
- Vercel
- AWS S3 + CloudFront
- GitHub Pages (with routing config)

**Requirements:**
- Build command: `npm run build`
- Publish directory: `dist/`
- Environment variables

---

## 📊 Project Statistics

### Backend
- **Lines of Code**: ~5,000+
- **Route Files**: 10
- **API Endpoints**: 56
- **Database Tables**: 20
- **Dependencies**: 6 core packages

### Frontend
- **Lines of Code**: ~3,500+
- **Pages**: 20
- **Components**: 2 core + MUI
- **Context Providers**: 2
- **Dependencies**: 8 core packages

### Tests
- **Test Suites**: 3
- **Test Cases**: 34+
- **Execution Time**: ~10 seconds
- **Coverage**: Core endpoints

---

## 🎉 Next Steps

1. **Run Tests** ✅
   ```bash
   cd grocery-api
   npm install
   npm test
   ```

2. **Start Development** 🚀
   ```bash
   # Terminal 1: Backend
   cd grocery-api
   npm run dev

   # Terminal 2: Frontend
   cd grocery-web
   npm start
   ```

3. **Create First User** 👤
   - Open http://localhost:3008
   - Click "Register"
   - Create account
   - Start shopping!

4. **Explore Features** 🔍
   - Browse products
   - Add to cart
   - Place order
   - Track order status

5. **Develop Features** 💻
   - Add new endpoints
   - Create new pages
   - Write tests
   - Deploy!

---

## 📞 Support

**Documentation:**
- Backend: `grocery-api/README.md`
- Frontend: `grocery-web/README.md`
- Tests: `__tests__/README.md`

**Common Issues:**
- Database connection: Check PostgreSQL
- Port conflicts: Change PORT in .env
- CORS errors: Check ALLOWED_ORIGINS
- Build errors: Delete node_modules, reinstall

---

## 🏆 You're Ready!

Everything is set up and ready to go:
- ✅ Backend API complete
- ✅ Frontend app complete
- ✅ Tests complete
- ✅ Documentation complete

**Choose your path and start building!** 🚀

---

**Created**: December 4, 2025
**Status**: Ready for Development ✅
**Next**: Run tests or start servers!
