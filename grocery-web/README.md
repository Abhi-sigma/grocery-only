# Grocery Delivery Web Application

Modern React-based web application for the Grocery Delivery platform.

## 🚀 Features

### Customer Features
- **Product Browsing**: Search, filter by category and supplier
- **Shopping Cart**: Add, update, remove items
- **Checkout**: Multiple delivery addresses, order notes
- **Order Tracking**: View order history and status
- **User Profile**: Manage account information

### Supplier Features
- **Product Management**: Create, edit, delete products
- **Order Management**: View and update order status
- **Staff Management**: Add and manage team members
- **Dashboard**: Overview of business operations

### Driver Features
- **Delivery Dashboard**: View available deliveries
- **Order Tracking**: Update delivery status

## 📦 Tech Stack

- **React 18**: Modern React with hooks
- **Material-UI (MUI)**: Beautiful, responsive UI components
- **React Router**: Client-side routing
- **Axios**: HTTP client for API calls
- **Webpack**: Module bundler

## 🛠️ Installation

### Prerequisites
- Node.js 16+ and npm
- Backend API running on port 3007

### Steps

1. **Install dependencies:**
```bash
cd d:\homemeal\grocery\grocery-web
npm install
```

2. **Configure environment:**
Edit `.env` file:
```env
REACT_APP_API_URL=http://localhost:3007
REACT_APP_STRIPE_PUBLIC_KEY=YOUR_STRIPE_PUBLIC_KEY
```

3. **Start development server:**
```bash
npm start
```

The app will open at `http://localhost:3008`

## 📁 Project Structure

```
grocery-web/
├── public/
│   ├── index.html
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── Header.js
│   │   └── ProtectedRoute.js
│   ├── context/
│   │   ├── AuthContext.js
│   │   └── CartContext.js
│   ├── pages/
│   │   ├── Home.js
│   │   ├── Login.js
│   │   ├── Register.js
│   │   ├── Products.js
│   │   ├── ProductDetail.js
│   │   ├── Cart.js
│   │   ├── Checkout.js
│   │   ├── OrderConfirmation.js
│   │   ├── MyOrders.js
│   │   ├── OrderDetail.js
│   │   ├── Suppliers.js
│   │   ├── SupplierDetail.js
│   │   ├── Profile.js
│   │   ├── supplier/
│   │   │   ├── SupplierDashboard.js
│   │   │   ├── SupplierProducts.js
│   │   │   ├── SupplierOrders.js
│   │   │   └── SupplierStaff.js
│   │   └── driver/
│   │       └── DriverDashboard.js
│   ├── services/
│   │   └── api.service.js
│   ├── App.js
│   ├── App.css
│   └── index.js
├── .env
├── .gitignore
├── package.json
├── webpack.config.js
└── README.md
```

## 🔑 Key Components

### Authentication
- **AuthContext**: Manages user authentication state
- **Login/Register**: User authentication pages
- **ProtectedRoute**: Route protection for authenticated users

### Shopping
- **Products**: Browse and search products
- **ProductDetail**: Detailed product view
- **Cart**: Shopping cart management
- **Checkout**: Order placement

### Context Providers
- **AuthContext**: User authentication and session
- **CartContext**: Shopping cart state management

## 🎨 Styling

Uses Material-UI's theming system with custom colors:
- Primary: Green (#4CAF50)
- Secondary: Orange (#FF9800)

## 🔐 Authentication Flow

1. User registers or logs in
2. JWT token stored in localStorage
3. Token included in all API requests
4. Automatic logout on 401 responses

## 🛒 Shopping Flow

1. Browse products (public)
2. Add to cart (requires login)
3. View cart
4. Checkout with delivery address
5. Order confirmation
6. Track order status

## 📱 Responsive Design

- Mobile-first approach
- Responsive grid layouts
- Touch-friendly interface
- Optimized for all screen sizes

## 🚀 Build for Production

```bash
npm run build
```

Creates optimized production build in `dist/` folder.

## 🔧 Available Scripts

- `npm start`: Start development server
- `npm run build`: Build for production
- `npm run dev`: Start dev server without opening browser

## 🌐 API Integration

All API calls go through `ApiService` which:
- Handles authentication tokens
- Manages base URL configuration
- Provides error handling
- Auto-logout on 401 errors

## 📝 Environment Variables

- `REACT_APP_API_URL`: Backend API URL (default: http://localhost:3007)
- `REACT_APP_STRIPE_PUBLIC_KEY`: Stripe publishable key (optional)

## 🎯 Next Steps

1. **Testing**: Add unit and integration tests
2. **Payment Integration**: Complete Stripe checkout
3. **Real-time Updates**: Add WebSocket for order updates
4. **Image Upload**: Add product image upload functionality
5. **Reviews**: Add product reviews and ratings
6. **Favorites**: Add favorite products feature
7. **Notifications**: Add push notifications
8. **PWA**: Convert to Progressive Web App

## 🐛 Troubleshooting

### CORS Errors
Make sure backend API has correct CORS configuration for `http://localhost:3008`

### API Connection Failed
1. Check backend is running on port 3007
2. Verify `REACT_APP_API_URL` in `.env`
3. Check browser console for errors

### Build Errors
1. Delete `node_modules` and `package-lock.json`
2. Run `npm install` again
3. Clear webpack cache: `rm -rf dist/`

## 📄 License

MIT

## 👥 Support

For issues or questions, please check the main project documentation.

---

**Created**: December 4, 2025
**Status**: Frontend Complete ✅
**Version**: 1.0.0
