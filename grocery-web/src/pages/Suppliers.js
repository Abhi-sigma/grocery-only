import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  CircularProgress,
  Alert,
  Chip
} from '@mui/material';
import { Store } from '@mui/icons-material';
import ApiService from '../services/api.service';

function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    loadSuppliers();
  }, []);

  const loadSuppliers = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getSuppliers();
      // Handle both old format (direct array) and new format (wrapped in suppliers key)
      setSuppliers(data.suppliers || data || []);
    } catch (err) {
      setError('Failed to load suppliers');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        Our Suppliers
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {suppliers.map((supplier) => (
          <Grid item xs={12} sm={6} md={4} key={supplier.id}>
            <Card
              sx={{
                height: '100%',
                cursor: 'pointer',
                '&:hover': { boxShadow: 6 }
              }}
              onClick={() => navigate(`/suppliers/${supplier.id}`)}
              data-testid="supplier-card"
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <Store color="primary" />
                  <Typography variant="h6" data-testid="supplier-name">
                    {supplier.business_name}
                  </Typography>
                </Box>
                {supplier.description && (
                  <Typography variant="body2" color="text.secondary" gutterBottom data-testid="supplier-description">
                    {supplier.description}
                  </Typography>
                )}
                {supplier.is_active && (
                  <Chip label="Active" color="success" size="small" sx={{ mt: 1 }} />
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}

export default Suppliers;
