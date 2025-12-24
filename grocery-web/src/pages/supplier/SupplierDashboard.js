import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  Alert
} from '@mui/material';
import {
  Inventory,
  ShoppingBag,
  People,
  TrendingUp,
  ArrowForward
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import ApiService from '../../services/api.service';

function SupplierDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [supplier, setSupplier] = useState(null);
  const [stats, setStats] = useState({
    totalProducts: 0,
    activeProducts: 0,
    pendingOrders: 0,
    todayOrders: 0
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [recentProducts, setRecentProducts] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch supplier info
      if (user?.supplier_id) {
        const supplierData = await ApiService.getSupplier(user.supplier_id);
        setSupplier(supplierData);
      }

      // Fetch products
      const productsData = await ApiService.getSupplierProducts();
      const allProducts = productsData.products || productsData || [];
      setRecentProducts(allProducts.slice(0, 5));
      
      // Fetch orders
      const ordersData = await ApiService.getSupplierOrders({ limit: 5 });
      setRecentOrders(ordersData.orders || ordersData || []);

      // Calculate stats
      const allProductsData = await ApiService.getSupplierProducts();
      const allOrders = await ApiService.getSupplierOrders();
      
      const products = allProductsData.products || allProductsData || [];
      const orders = allOrders.orders || allOrders || [];
      
      const today = new Date().toISOString().split('T')[0];
      
      setStats({
        totalProducts: products.length,
        activeProducts: products.filter(p => p.is_available).length,
        pendingOrders: orders.filter(o => o.status === 'pending').length,
        todayOrders: orders.filter(o => o.created_at?.startsWith(today)).length
      });
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Failed to load dashboard data');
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

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header with Supplier Name */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          {supplier?.business_name || 'Supplier Dashboard'}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Welcome back, {user?.first_name}! Here's your business overview.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Total Products
              </Typography>
              <Typography variant="h4">{stats.totalProducts}</Typography>
              <Typography variant="body2" color="success.main">
                {stats.activeProducts} active
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Pending Orders
              </Typography>
              <Typography variant="h4">{stats.pendingOrders}</Typography>
              <Typography variant="body2" color="text.secondary">
                Needs attention
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Today's Orders
              </Typography>
              <Typography variant="h4">{stats.todayOrders}</Typography>
              <Typography variant="body2" color="text.secondary">
                Last 24 hours
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Quick Actions
              </Typography>
              <Button
                size="small"
                onClick={() => navigate('/supplier/products/new')}
                sx={{ mt: 1 }}
              >
                Add Product
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Recent Orders */}
      <Paper sx={{ mb: 4 }}>
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6">Recent Orders</Typography>
          <Button
            endIcon={<ArrowForward />}
            onClick={() => navigate('/supplier/orders')}
          >
            View All
          </Button>
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Order ID</TableCell>
                <TableCell>Customer</TableCell>
                <TableCell>Items</TableCell>
                <TableCell>Total</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Date</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {recentOrders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    No orders yet
                  </TableCell>
                </TableRow>
              ) : (
                recentOrders.slice(0, 5).map((order) => (
                  <TableRow
                    key={order.id}
                    hover
                    sx={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/supplier/orders/${order.id}`)}
                  >
                    <TableCell>#{order.id}</TableCell>
                    <TableCell>{order.customer_name || 'Customer'}</TableCell>
                    <TableCell>{order.item_count || 0} items</TableCell>
                    <TableCell>${order.total_amount?.toFixed(2) || '0.00'}</TableCell>
                    <TableCell>
                      <Chip
                        label={order.status}
                        color={getStatusColor(order.status)}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      {order.created_at ? new Date(order.created_at).toLocaleDateString() : 'N/A'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Recent Products */}
      <Paper sx={{ mb: 4 }}>
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6">Recent Products</Typography>
          <Button
            endIcon={<ArrowForward />}
            onClick={() => navigate('/supplier/products')}
          >
            View All
          </Button>
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Price</TableCell>
                <TableCell>Stock</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {recentProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center">
                    No products yet
                  </TableCell>
                </TableRow>
              ) : (
                recentProducts.slice(0, 5).map((product) => (
                  <TableRow
                    key={product.id}
                    hover
                    sx={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/supplier/products/${product.id}`)}
                  >
                    <TableCell>{product.name}</TableCell>
                    <TableCell>{product.category_name || 'N/A'}</TableCell>
                    <TableCell>${product.price?.toFixed(2) || '0.00'}</TableCell>
                    <TableCell>{product.stock_quantity || 0}</TableCell>
                    <TableCell>
                      <Chip
                        label={product.is_available ? 'Available' : 'Unavailable'}
                        color={product.is_available ? 'success' : 'default'}
                        size="small"
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Container>
  );
}

export default SupplierDashboard;
