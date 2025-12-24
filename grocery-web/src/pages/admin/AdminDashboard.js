import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  CardActions,
  Button,
  Tabs,
  Tab
} from '@mui/material';
import {
  Store as StoreIcon,
  Category as CategoryIcon,
  People as PeopleIcon,
  ShoppingCart as OrderIcon,
  Assessment as ReportIcon,
  Inventory as ProductIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ApiService from '../../services/api.service';

function AdminDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalSuppliers: 0,
    totalCategories: 0,
    totalUsers: 0
  });

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      
      // Fetch all stats in parallel
      const [suppliersData, usersData, categoriesData] = await Promise.allSettled([
        ApiService.getSuppliers(),
        ApiService.getUsers({ limit: 1 }), // Just get count
        ApiService.getCategories() // Get categories
      ]);

      setStats({
        totalSuppliers: suppliersData.status === 'fulfilled' 
          ? (suppliersData.value?.suppliers?.length || suppliersData.value?.length || 0)
          : 0,
        totalUsers: usersData.status === 'fulfilled'
          ? (usersData.value?.pagination?.total || usersData.value?.users?.length || 0)
          : 0,
        totalCategories: categoriesData.status === 'fulfilled'
          ? (categoriesData.value?.categories?.length || categoriesData.value?.length || 0)
          : 0
      });
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const dashboardCards = [
    {
      title: 'Suppliers',
      icon: <StoreIcon sx={{ fontSize: 40 }} />,
      count: stats.totalSuppliers,
      color: '#1976d2',
      route: '/admin/suppliers'
    },
    {
      title: 'Users',
      icon: <PeopleIcon sx={{ fontSize: 40 }} />,
      count: stats.totalUsers,
      color: '#ed6c02',
      route: '/admin/users'
    },
    {
      title: 'Categories',
      icon: <CategoryIcon sx={{ fontSize: 40 }} />,
      count: stats.totalCategories,
      color: '#2e7d32',
      route: '/admin/categories'
    }
  ];

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Admin Dashboard
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Welcome back, {user?.first_name}! Manage your platform from here.
        </Typography>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {dashboardCards.map((card, index) => (
          <Grid item xs={12} sm={6} md={4} key={index}>
            <Card
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                cursor: 'pointer',
                transition: 'transform 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 4
                }
              }}
              onClick={() => navigate(card.route)}
            >
              <CardContent sx={{ flexGrow: 1, textAlign: 'center' }}>
                <Box
                  sx={{
                    color: card.color,
                    mb: 2
                  }}
                >
                  {card.icon}
                </Box>
                <Typography variant="h4" component="div" gutterBottom>
                  {loading ? '...' : card.count}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {card.title}
                </Typography>
              </CardContent>
              <CardActions sx={{ justifyContent: 'center', pb: 2 }}>
                <Button size="small" color="primary">
                  Manage
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Quick Actions */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Quick Actions
        </Typography>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
          <Tabs value={activeTab} onChange={handleTabChange}>
            <Tab label="Overview" />
            <Tab label="Recent Activity" />
            <Tab label="Reports" />
          </Tabs>
        </Box>

        {/* Tab Panels */}
        {activeTab === 0 && (
          <Box sx={{ py: 2 }}>
            <Typography variant="body1" paragraph>
              Platform Overview
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<StoreIcon />}
                  onClick={() => navigate('/admin/suppliers')}
                  sx={{ mb: 2 }}
                >
                  Manage Suppliers
                </Button>
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<CategoryIcon />}
                  onClick={() => navigate('/admin/categories')}
                  sx={{ mb: 2 }}
                >
                  Manage Categories
                </Button>
              </Grid>
              <Grid item xs={12} md={6}>
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<PeopleIcon />}
                  onClick={() => navigate('/admin/users')}
                  sx={{ mb: 2 }}
                >
                  Manage Users
                </Button>
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<ReportIcon />}
                  onClick={() => navigate('/admin/reports')}
                  sx={{ mb: 2 }}
                >
                  View Reports
                </Button>
              </Grid>
            </Grid>
          </Box>
        )}

        {activeTab === 1 && (
          <Box sx={{ py: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Recent activity will be displayed here
            </Typography>
          </Box>
        )}

        {activeTab === 2 && (
          <Box sx={{ py: 2 }}>
            <Typography variant="body2" color="text.secondary">
              System reports and analytics will be displayed here
            </Typography>
          </Box>
        )}
      </Paper>
    </Container>
  );
}

export default AdminDashboard;
