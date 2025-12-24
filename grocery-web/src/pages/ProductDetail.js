import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Grid,
  Typography,
  Button,
  Box,
  CircularProgress,
  Alert,
  Paper,
  Chip,
  TextField
} from '@mui/material';
import { Add, Remove, ShoppingCart, Store } from '@mui/icons-material';
import ApiService from '../services/api.service';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    loadProduct();
  }, [id]);

  const loadProduct = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getProduct(id);
      setProduct(data.product);
    } catch (err) {
      setError('Failed to load product details');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      await addToCart(product.id, quantity);
      navigate('/cart');
    } catch (err) {
      setError('Failed to add to cart');
    }
  };

  const incrementQuantity = () => {
    if (product.stock_quantity && quantity < product.stock_quantity) {
      setQuantity(quantity + 1);
    } else if (!product.stock_quantity) {
      setQuantity(quantity + 1);
    }
  };

  const decrementQuantity = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !product) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error">{error || 'Product not found'}</Alert>
        <Button onClick={() => navigate('/products')} sx={{ mt: 2 }}>
          Back to Products
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Button onClick={() => navigate('/products')} sx={{ mb: 2 }}>
        ← Back to Products
      </Button>

      <Grid container spacing={4}>
        {/* Product Image */}
        <Grid item xs={12} md={6}>
          <Paper
            elevation={2}
            sx={{
              height: 400,
              bgcolor: 'grey.200',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden'
            }}
          >
            {product.image_url ? (
              <img
                src={product.image_url}
                alt={product.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <Typography color="text.secondary">No Image Available</Typography>
            )}
          </Paper>
        </Grid>

        {/* Product Details */}
        <Grid item xs={12} md={6}>
          <Typography variant="h4" gutterBottom>
            {product.name}
          </Typography>

          {/* Supplier */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <Store fontSize="small" color="action" />
            <Typography
              variant="body1"
              color="primary"
              sx={{ cursor: 'pointer' }}
              onClick={() => navigate(`/suppliers/${product.supplier_id}`)}
            >
              {product.supplier_name}
            </Typography>
          </Box>

          {/* Category */}
          {product.category_name && (
            <Chip label={product.category_name} sx={{ mb: 2 }} />
          )}

          {/* Price */}
          <Typography variant="h3" color="primary" gutterBottom>
            ${parseFloat(product.price).toFixed(2)}
          </Typography>

          {/* Stock Status */}
          {product.stock_quantity !== null && (
            <Typography
              variant="body1"
              color={product.stock_quantity > 0 ? 'success.main' : 'error.main'}
              gutterBottom
            >
              {product.stock_quantity > 0
                ? `${product.stock_quantity} in stock`
                : 'Out of stock'}
            </Typography>
          )}

          {/* Description */}
          {product.description && (
            <Box sx={{ my: 3 }}>
              <Typography variant="h6" gutterBottom>
                Description
              </Typography>
              <Typography variant="body1" color="text.secondary">
                {product.description}
              </Typography>
            </Box>
          )}

          {/* Unit */}
          {product.unit && (
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Unit: {product.unit}
            </Typography>
          )}

          {/* Quantity Selector */}
          <Box sx={{ my: 3 }}>
            <Typography variant="body1" gutterBottom>
              Quantity
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Button
                variant="outlined"
                onClick={decrementQuantity}
                disabled={quantity <= 1}
              >
                <Remove />
              </Button>
              <TextField
                value={quantity}
                onChange={(e) => {
                  const val = parseInt(e.target.value) || 1;
                  if (product.stock_quantity) {
                    setQuantity(Math.min(val, product.stock_quantity));
                  } else {
                    setQuantity(val);
                  }
                }}
                sx={{ width: 80 }}
                inputProps={{ style: { textAlign: 'center' } }}
              />
              <Button
                variant="outlined"
                onClick={incrementQuantity}
                disabled={product.stock_quantity && quantity >= product.stock_quantity}
              >
                <Add />
              </Button>
            </Box>
          </Box>

          {/* Add to Cart Button */}
          <Button
            variant="contained"
            size="large"
            fullWidth
            startIcon={<ShoppingCart />}
            onClick={handleAddToCart}
            disabled={product.stock_quantity === 0}
            sx={{ py: 1.5 }}
          >
            Add to Cart - ${(parseFloat(product.price) * quantity).toFixed(2)}
          </Button>

          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
        </Grid>
      </Grid>
    </Container>
  );
}

export default ProductDetail;
