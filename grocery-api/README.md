# Grocery Delivery API

Clean, focused backend for grocery delivery platform.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Setup environment
cp .env.example .env
# Edit .env with your database credentials

# Run migrations
npm run migrate

# Seed initial data
npm run seed

# Start development server
npm run dev
```

## 📁 Project Structure

```
grocery-api/
├── routes/           # API endpoints
│   ├── auth.js      # Login, register
│   ├── products.js  # Product CRUD
│   ├── orders.js    # Order management
│   ├── suppliers.js # Supplier management
│   ├── drivers.js   # Driver system
│   ├── chat.js      # Real-time chat
│   ├── notifications.js # Push/email/SMS
│   ├── staff.js     # Staff impersonation
│   └── payments.js  # Stripe integration
├── utils/           # Utilities
│   ├── errorHandler.js    # Sanitized errors
│   └── tableHelpers.js    # Safe queries
├── lib/             # Libraries
│   └── authHelpers.js     # JWT & impersonation
├── migrations/      # Database migrations
├── seeds/           # Seed data
├── config/          # Configuration
├── server.js        # Main server file
└── package.json
```

## 🗄️ Database

**PostgreSQL 14+**
**Tables:** 21 core tables

See `migrations/` for schema details.

## 🔐 Authentication

- JWT tokens
- Staff impersonation support
- Role-based access control

## 📡 API Endpoints

### Auth
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Products
- `GET /api/products` - List products
- `GET /api/products/:id` - Get product
- `POST /api/products` - Create product (supplier)
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

### Orders
- `POST /api/orders` - Create order
- `GET /api/orders` - List user's orders
- `GET /api/orders/:id` - Get order details
- `PUT /api/orders/:id/status` - Update status

### Drivers
- `POST /api/drivers/register` - Register as driver
- `GET /api/deliveries/available` - Available deliveries
- `POST /api/deliveries/:id/accept` - Accept delivery
- `PUT /api/deliveries/:id/status` - Update status

### Chat
- `GET /api/chat/rooms` - List chat rooms
- `POST /api/chat/rooms/:id/messages` - Send message
- `GET /api/chat/rooms/:id/messages` - Get messages

### Notifications
- `GET /api/notifications` - Get notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `PUT /api/notifications/preferences` - Update preferences

## 🔧 Environment Variables

```env
# Database
DB_TYPE=postgres
DB_HOST=localhost
DB_PORT=5432
DB_NAME=grocery_db
DB_USER=postgres
DB_PASSWORD=your_password

# Server
PORT=3007
NODE_ENV=development

# JWT
JWT_SECRET=your_secret_key

# Stripe
STRIPE_SECRET_KEY=YOUR_STRIPE_SECRET_KEY

# Firebase (Push Notifications)
FIREBASE_PROJECT_ID=your_project
FIREBASE_PRIVATE_KEY=...
FIREBASE_CLIENT_EMAIL=...

# Optional: SMS
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
```

## 🧪 Testing

```bash
npm test
```

## 📦 Deployment

```bash
npm run build
npm start
```

## 📝 License

MIT
