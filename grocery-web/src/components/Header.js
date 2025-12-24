import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Badge,
  Menu,
  MenuItem,
  Box,
  Container
} from '@mui/material';
import {
  ShoppingCart,
  AccountCircle,
  Store,
  LocalShipping,
  Notifications as NotificationsIcon
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useNotifications } from '../context/NotificationContext';

function Header() {
  const { user, isAuthenticated, isSupplier, isDriver, isAdmin, logout } = useAuth();
  const { getCartCount } = useCart();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);

  const handleMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    handleClose();
    navigate('/');
  };

  const handleProfile = () => {
    handleClose();
    navigate('/profile');
  };

  const handleNotifications = () => {
    navigate('/notifications');
  };

  const handleMyOrders = () => {
    handleClose();
    navigate('/my-orders');
  };

  const handleDashboard = () => {
    handleClose();
    if (isAdmin) {
      navigate('/admin/dashboard');
    } else if (isSupplier) {
      navigate('/supplier/dashboard');
    } else if (isDriver) {
      navigate('/driver/dashboard');
    }
  };

  return (
    <AppBar position="fixed">
      <Container maxWidth="xl">
        <Toolbar disableGutters>
          <Store sx={{ mr: 1 }} />
          <Typography
            variant="h6"
            component={Link}
            to="/"
            sx={{
              flexGrow: 1,
              textDecoration: 'none',
              color: 'inherit',
              fontWeight: 700
            }}
          >
            Grocery Delivery
          </Typography>

          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            {/* Only show Products and Suppliers links for customers and non-authenticated users */}
            {!isSupplier && !isDriver && !isAdmin && (
              <>
                <Button color="inherit" component={Link} to="/products">
                  Products
                </Button>
                <Button color="inherit" component={Link} to="/suppliers">
                  Suppliers
                </Button>
              </>
            )}

            {/* Supplier portal navigation */}
            {isSupplier && (
              <>
                <Button color="inherit" component={Link} to="/supplier/dashboard">
                  Dashboard
                </Button>
                <Button color="inherit" component={Link} to="/supplier/products">
                  Products
                </Button>
                <Button color="inherit" component={Link} to="/supplier/orders">
                  Orders
                </Button>
                <Button color="inherit" component={Link} to="/supplier/staff">
                  Drivers
                </Button>
                <Button color="inherit" component={Link} to="/supplier/settings">
                  Settings
                </Button>
              </>
            )}

            {isAuthenticated ? (
              <>
                {!isSupplier && !isDriver && (
                  <IconButton
                    color="inherit"
                    component={Link}
                    to="/cart"
                    aria-label="cart"
                    data-testid="cart-icon"
                  >
                    <Badge badgeContent={getCartCount()} color="secondary" data-testid="cart-count">
                      <ShoppingCart />
                    </Badge>
                  </IconButton>
                )}

                <IconButton
                  color="inherit"
                  onClick={handleNotifications}
                  aria-label="notifications"
                  data-testid="notifications-icon"
                >
                  <Badge badgeContent={unreadCount} color="error">
                    <NotificationsIcon />
                  </Badge>
                </IconButton>

                {(isAdmin || isSupplier || isDriver) && (
                  <IconButton
                    color="inherit"
                    onClick={handleDashboard}
                    aria-label="dashboard"
                    data-testid="dashboard-icon"
                  >
                    {isDriver ? <LocalShipping /> : <Store />}
                  </IconButton>
                )}

                <IconButton
                  color="inherit"
                  onClick={handleMenu}
                  aria-label="account"
                >
                  <AccountCircle />
                </IconButton>
                <Menu
                  anchorEl={anchorEl}
                  open={Boolean(anchorEl)}
                  onClose={handleClose}
                >
                  <MenuItem disabled>
                    <Typography variant="body2">
                      {user?.first_name} {user?.last_name}
                    </Typography>
                  </MenuItem>
                  <MenuItem onClick={handleProfile}>Profile</MenuItem>
                  {!isSupplier && !isDriver && !isAdmin && (
                    <MenuItem onClick={handleMyOrders}>My Orders</MenuItem>
                  )}
                  {(isAdmin || isSupplier || isDriver) && (
                    <MenuItem onClick={handleDashboard} data-testid="dashboard-menu-item">Dashboard</MenuItem>
                  )}
                  <MenuItem onClick={handleLogout} data-testid="logout-button">Logout</MenuItem>
                </Menu>
              </>
            ) : (
              <>
                <Button color="inherit" component={Link} to="/login" data-testid="login-link">
                  Login
                </Button>
                <Button
                  color="inherit"
                  component={Link}
                  to="/register"
                  variant="outlined"
                  sx={{ borderColor: 'white' }}
                  data-testid="register-link"
                >
                  Register
                </Button>
              </>
            )}
          </Box>
        </Toolbar>
      </Container>
    </AppBar>
  );
}

export default Header;
