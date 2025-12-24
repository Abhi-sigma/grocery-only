import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Container,
  Grid,
  Card,
  CardContent,
  CardMedia,
  CardActions,
  Typography,
  Button,
  TextField,
  Box,
  CircularProgress,
  Alert,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  IconButton
} from '@mui/material';
import { Add, Search } from '@mui/icons-material';
import ApiService from '../services/api.service';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSupplier, setSelectedSupplier] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, [selectedCategory, selectedSupplier]);

  useEffect(() => {
    // Load from URL params
    const category = searchParams.get('category');
    const supplier = searchParams.get('supplier');
    if (category) setSelectedCategory(category);
    if (supplier) setSelectedSupplier(supplier);
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');

      const params = {};
      if (selectedCategory) params.category_id = selectedCategory;
      if (selectedSupplier) params.supplier_id = selectedSupplier;

      const [productsData, categoriesData, suppliersData] = await Promise.all([
        ApiService.getProducts(params),
        ApiService.getCategories(),
        ApiService.getSuppliers()
      ]);

      // Handle both old format (direct array) and new format (wrapped in key)
      setProducts(productsData.products || productsData || []);
      setCategories(categoriesData.categories || categoriesData || []);
      setSuppliers(suppliersData.suppliers || suppliersData || []);
    } catch (err) {
      setError('Failed to load products. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      loadData();
      return;
    }

    try {
      setLoading(true);
      const data = await ApiService.searchProducts(searchQuery);
      // Handle both old format (direct array) and new format (wrapped in products key)
      setProducts(data.products || data || []);
    } catch (err) {
      setError('Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async (productId) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      await addToCart(productId, 1);
      // Show success feedback
    } catch (err) {
      setError('Failed to add to cart');
    }
  };

  const handleCategoryChange = (e) => {
    const value = e.target.value;
    setSelectedCategory(value);
    if (value) {
      searchParams.set('category', value);
    } else {
      searchParams.delete('category');
    }
    setSearchParams(searchParams);
  };

  const handleSupplierChange = (e) => {
    const value = e.target.value;
    setSelectedSupplier(value);
    if (value) {
      searchParams.set('supplier', value);
    } else {
      searchParams.delete('supplier');
    }
    setSearchParams(searchParams);
  };

  const clearFilters = () => {
    setSelectedCategory('');
    setSelectedSupplier('');
    setSearchQuery('');
    setSearchParams({});
    loadData();
  };

  if (loading && products.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        Browse Products
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Search and Filters */}
      <Box sx={{ mb: 4 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              inputProps={{ 'data-testid': 'product-search-input' }}
              InputProps={{
                endAdornment: (
                  <IconButton onClick={handleSearch} aria-label="search" data-testid="product-search-button">
                    <Search />
                  </IconButton>
                )
              }}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth>
              <InputLabel>Category</InputLabel>
              <Select
                value={selectedCategory}
                onChange={handleCategoryChange}
                label="Category"
              >
                <MenuItem value="">All Categories</MenuItem>
                {categories.map((cat) => (
                  <MenuItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth>
              <InputLabel>Supplier</InputLabel>
              <Select
                value={selectedSupplier}
                onChange={handleSupplierChange}
                label="Supplier"
                data-testid="supplier-filter"
              >
                <MenuItem value="">All Suppliers</MenuItem>
                {suppliers.map((sup) => (
                  <MenuItem key={sup.id} value={sup.id}>
                    {sup.business_name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={2}>
            <Button fullWidth variant="outlined" onClick={clearFilters}>
              Clear Filters
            </Button>
          </Grid>
        </Grid>

        {/* Active Filters */}
        {(selectedCategory || selectedSupplier) && (
          <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {selectedCategory && (
              <Chip
                label={`Category: ${categories.find(c => c.id == selectedCategory)?.name}`}
                onDelete={() => handleCategoryChange({ target: { value: '' } })}
              />
            )}
            {selectedSupplier && (
              <Chip
                label={`Supplier: ${suppliers.find(s => s.id == selectedSupplier)?.business_name}`}
                onDelete={() => handleSupplierChange({ target: { value: '' } })}
              />
            )}
          </Box>
        )}
      </Box>

      {/* Products Grid */}
      {products.length === 0 ? (
        <Alert severity="info">No products found. Try adjusting your filters.</Alert>
      ) : (
        <Grid container spacing={3}>
          {products.map((product) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={product.id}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }} data-testid="product-card">
                <CardMedia
                  component="div"
                  sx={{
                    height: 200,
                    bgcolor: 'grey.200',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                  onClick={() => navigate(`/products/${product.id}`)}
                >
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <Typography color="text.secondary">No Image</Typography>
                  )}
                </CardMedia>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Typography
                    variant="h6"
                    gutterBottom
                    sx={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/products/${product.id}`)}
                    data-testid="product-name"
                  >
                    {product.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    {product.supplier_name}
                  </Typography>
                  <Typography variant="h6" color="primary" data-testid="product-price">
                    ${parseFloat(product.price).toFixed(2)}
                  </Typography>
                  {product.stock_quantity !== null && (
                    <Typography variant="caption" color={product.stock_quantity > 0 ? 'success.main' : 'error.main'}>
                      {product.stock_quantity > 0 ? `${product.stock_quantity} in stock` : 'Out of stock'}
                    </Typography>
                  )}
                </CardContent>
                <CardActions>
                  <Button
                    fullWidth
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => handleAddToCart(product.id)}
                    disabled={product.stock_quantity === 0}
                    data-testid="add-to-cart-btn"
                  >
                    Add to Cart
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
}

export default Products;
