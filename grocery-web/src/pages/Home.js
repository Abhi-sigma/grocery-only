import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Button,
  Box,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Paper,
  Chip,
  CircularProgress
} from '@mui/material';
import {
  ShoppingCart,
  LocalShipping,
  Store,
  Verified,
  Inventory,
  Receipt
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import ApiService from '../services/api.service';

function Home() {
  const navigate = useNavigate();
  const { user, isSupplier, isAdmin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [recentOrders, setRecentOrders] = useState([]);
  const [recentProducts, setRecentProducts] = useState([]);

  useEffect(() => {
    // Only fetch supplier data if user is supplier but NOT superadmin
    if (isSupplier && !isAdmin) {
      fetchSupplierData();
    }
  }, [isSupplier, isAdmin]);

  const fetchSupplierData = async () => {
    try {
      setLoading(true);
      
      // Fetch recent orders - handle errors gracefully
      try {
        const ordersData = await ApiService.getSupplierOrders({ limit: 6 });
        setRecentOrders(ordersData.orders || ordersData || []);
      } catch (orderErr) {
        console.error('Error fetching orders:', orderErr);
        setRecentOrders([]);
      }
      
      // Fetch recent products - handle errors gracefully
      try {
        const productsData = await ApiService.getSupplierProducts();
        const allProducts = productsData.products || productsData || [];
        // Get only the first 6 products
        setRecentProducts(allProducts.slice(0, 6));
      } catch (productErr) {
        console.error('Error fetching products:', productErr);
        setRecentProducts([]);
      }
    } catch (err) {
      console.error('Error fetching supplier data:', err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'warning',
      confirmed: 'info',
      preparing: 'primary',
      ready_for_pickup: 'success',
      completed: 'success',
      cancelled: 'error'
    };
    return colors[status] || 'default';
  };

  const features = [
    {
      icon: <ShoppingCart sx={{ fontSize: 60, color: 'primary.main' }} />,
      title: 'Wide Selection',
      description: 'Browse thousands of products from local suppliers'
    },
    {
      icon: <LocalShipping sx={{ fontSize: 60, color: 'primary.main' }} />,
      title: 'Fast Delivery',
      description: 'Get your groceries delivered to your doorstep'
    },
    {
      icon: <Store sx={{ fontSize: 60, color: 'primary.main' }} />,
      title: 'Local Suppliers',
      description: 'Support local businesses in your community'
    },
    {
      icon: <Verified sx={{ fontSize: 60, color: 'primary.main' }} />,
      title: 'Quality Guaranteed',
      description: 'Fresh products with quality assurance'
    }
  ];

  // Supplier Admin/Staff View (but NOT superadmin)
  if (isSupplier && !isAdmin) {
    if (loading) {
      return (
        <Container maxWidth="lg" sx={{ py: 8, textAlign: 'center' }}>
          <CircularProgress />
        </Container>
      );
    }

    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Typography variant="h4" gutterBottom>
          Welcome back, {user?.first_name}!
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
          Here's a quick overview of your business
        </Typography>

        {/* Recent Orders Section */}
        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h5">
              <Receipt sx={{ mr: 1, verticalAlign: 'middle' }} />
              Recent Orders
            </Typography>
            <Button onClick={() => navigate('/supplier/orders')}>
              View All Orders
            </Button>
          </Box>
          <Grid container spacing={3}>
            {recentOrders.length === 0 ? (
              <Grid item xs={12}>
                <Paper sx={{ p: 4, textAlign: 'center' }}>
                  <Typography color="text.secondary">No orders yet</Typography>
                </Paper>
              </Grid>
            ) : (
              recentOrders.map((order) => (
                <Grid item xs={12} sm={6} md={4} key={order.id}>
                  <Card
                    sx={{
                      cursor: 'pointer',
                      height: '100%',
                      transition: 'all 0.3s ease-in-out',
                      '&:hover': {
                        boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                        transform: 'translateY(-4px)'
                      }
                    }}
                    onClick={() => navigate(`/supplier/orders/${order.id}`)}
                  >
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="h6">Order #{order.id}</Typography>
                        <Chip
                          label={order.status}
                          color={getStatusColor(order.status)}
                          size="small"
                        />
                      </Box>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        {order.customer_name || 'Customer'}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {order.item_count || 0} items
                      </Typography>
                      <Typography variant="h6" sx={{ mt: 1 }}>
                        ${order.total_amount?.toFixed(2) || '0.00'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {order.created_at ? new Date(order.created_at).toLocaleDateString() : 'N/A'}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))
            )}
          </Grid>
        </Box>

        {/* Recent Products Section */}
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h5">
              <Inventory sx={{ mr: 1, verticalAlign: 'middle' }} />
              Recent Products
            </Typography>
            <Button onClick={() => navigate('/supplier/products')}>
              View All Products
            </Button>
          </Box>
          <Grid container spacing={3}>
            {recentProducts.length === 0 ? (
              <Grid item xs={12}>
                <Paper sx={{ p: 4, textAlign: 'center' }}>
                  <Typography color="text.secondary">No products yet</Typography>
                  <Button
                    variant="contained"
                    sx={{ mt: 2 }}
                    onClick={() => navigate('/supplier/products/new')}
                  >
                    Add Your First Product
                  </Button>
                </Paper>
              </Grid>
            ) : (
              recentProducts.map((product) => (
                <Grid item xs={12} sm={6} md={4} key={product.id}>
                  <Card
                    sx={{
                      cursor: 'pointer',
                      height: '100%',
                      transition: 'all 0.3s ease-in-out',
                      '&:hover': {
                        boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                        transform: 'translateY(-4px)'
                      }
                    }}
                    onClick={() => navigate(`/supplier/products/${product.id}`)}
                  >
                    <CardContent>
                      <Typography variant="h6" gutterBottom noWrap>
                        {product.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        {product.category_name || 'Uncategorized'}
                      </Typography>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2 }}>
                        <Typography variant="h6" color="primary">
                          ${product.price?.toFixed(2) || '0.00'}
                        </Typography>
                        <Chip
                          label={product.is_available ? 'Available' : 'Unavailable'}
                          color={product.is_available ? 'success' : 'default'}
                          size="small"
                        />
                      </Box>
                      <Typography variant="caption" color="text.secondary">
                        Stock: {product.stock_quantity || 0}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))
            )}
          </Grid>
        </Box>
      </Container>
    );
  }

  // Regular Customer View
  return (
    <Box>
      {/* Hero Section */}
      <Box
        sx={{
          bgcolor: 'primary.main',
          color: 'white',
          py: 8,
          textAlign: 'center'
        }}
      >
        <Container maxWidth="md">
          <Typography variant="h2" component="h1" gutterBottom fontWeight="bold">
            Fresh Groceries Delivered
          </Typography>
          <Typography variant="h5" sx={{ mb: 4 }}>
            Shop from local suppliers and get fresh products delivered to your door
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
            <Button
              variant="contained"
              size="large"
              onClick={() => navigate('/products')}
              sx={{
                bgcolor: 'white',
                color: 'primary.main',
                '&:hover': { bgcolor: 'grey.100' }
              }}
            >
              Start Shopping
            </Button>
            <Button
              variant="outlined"
              size="large"
              onClick={() => navigate('/suppliers')}
              sx={{
                borderColor: 'white',
                color: 'white',
                '&:hover': { borderColor: 'grey.100', bgcolor: 'rgba(255,255,255,0.1)' }
              }}
            >
              View Suppliers
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Features Section */}
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Typography variant="h3" align="center" gutterBottom sx={{ mb: 6 }}>
          Why Choose Us
        </Typography>
        <Grid container spacing={4}>
          {features.map((feature, index) => (
            <Grid item xs={12} sm={6} md={3} key={index}>
              <Card
                sx={{
                  height: '100%',
                  textAlign: 'center',
                  p: 2,
                  boxShadow: 3,
                  '&:hover': { boxShadow: 6 }
                }}
              >
                <CardContent>
                  <Box sx={{ mb: 2 }}>{feature.icon}</Box>
                  <Typography variant="h6" gutterBottom>
                    {feature.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {feature.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* CTA Section */}
      <Box sx={{ bgcolor: 'grey.100', py: 8 }}>
        <Container maxWidth="md" sx={{ textAlign: 'center' }}>
          <Typography variant="h4" gutterBottom>
            Ready to Get Started?
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Join thousands of satisfied customers shopping for fresh groceries
          </Typography>
          <Button
            variant="contained"
            size="large"
            onClick={() => navigate('/register')}
          >
            Create Account
          </Button>
        </Container>
      </Box>
    </Box>
  );
}

export default Home;
