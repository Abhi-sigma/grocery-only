import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  Grid,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Checkbox,
  FormControlLabel,
  Card,
  CardContent
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  ArrowBack as BackIcon,
  Store as StoreIcon,
  Inventory as ProductIcon,
  ShoppingCart as OrderIcon,
  People as PeopleIcon
} from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import ApiService from '../../services/api.service';

function SupplierManagement() {
  const navigate = useNavigate();
  const { supplierId } = useParams();
  const [activeTab, setActiveTab] = useState(0);
  const [supplier, setSupplier] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [staff, setStaff] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Product dialog state
  const [openProductDialog, setOpenProductDialog] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productFormData, setProductFormData] = useState({
    category_id: '',
    name: '',
    slug: '',
    description: '',
    base_price: '',
    unit: 'kg',
    unit_size: '1',
    sku: '',
    barcode: '',
    stock_quantity: '',
    track_stock: true,
    is_available: true,
    is_active: true,
    sort_order: '0'
  });

  // Supplier edit dialog state
  const [openSupplierDialog, setOpenSupplierDialog] = useState(false);
  const [supplierFormData, setSupplierFormData] = useState({
    business_name: '',
    description: '',
    email: '',
    phone: '',
    abn: '',
    street_address: '',
    suburb: '',
    city: '',
    state: '',
    postcode: '',
    status: 'pending',
    is_featured: false,
    delivery_fee: '',
    delivery_time_minutes: '',
    minimum_order: ''
  });

  useEffect(() => {
    if (supplierId) {
      fetchSupplierData();
      fetchProducts(); // Load products immediately for stats card
      fetchOrders(); // Load orders immediately for stats card
      fetchStaff(); // Load staff immediately for stats card
    }
  }, [supplierId]);

  useEffect(() => {
    // Refresh data when switching tabs
    if (activeTab === 1) {
      fetchProducts();
    } else if (activeTab === 2) {
      fetchOrders();
    } else if (activeTab === 3) {
      fetchStaff();
    }
  }, [activeTab]);

  const fetchSupplierData = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getSuppliers();
      const suppliers = data.suppliers || data || [];
      const foundSupplier = suppliers.find(s => s.id === parseInt(supplierId));
      
      if (!foundSupplier) {
        setError('Supplier not found');
        return;
      }
      
      setSupplier(foundSupplier);
      
      // Fetch categories for product form
      const categoriesData = await ApiService.getCategories();
      setCategories(categoriesData.categories || categoriesData || []);
    } catch (err) {
      setError('Failed to load supplier data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      // Use the public products endpoint with supplier filter for admin
      const data = await ApiService.getProducts({ supplier: supplierId });
      const allProducts = data.products || data || [];
      setProducts(allProducts);
    } catch (err) {
      console.error('Failed to load products:', err);
      setProducts([]);
    }
  };

  const fetchOrders = async () => {
    try {
      // Fetch orders for this specific supplier using the supplier-specific endpoint
      const response = await ApiService.api.get(`/api/orders/supplier/${supplierId}`);
      const allOrders = response.data?.data || response.data?.orders || response.data || [];
      setOrders(allOrders);
    } catch (err) {
      console.error('Failed to load orders:', err);
      setOrders([]);
    }
  };

  const fetchStaff = async () => {
    try {
      const data = await ApiService.getSupplierStaff(supplierId);
      setStaff(data.staff || data || []);
    } catch (err) {
      console.error('Failed to load staff:', err);
    }
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  // Supplier Edit Functions
  const handleOpenSupplierDialog = () => {
    if (supplier) {
      setSupplierFormData({
        business_name: supplier.business_name || '',
        description: supplier.description || '',
        email: supplier.email || '',
        phone: supplier.phone || '',
        abn: supplier.abn || '',
        street_address: supplier.street_address || '',
        suburb: supplier.suburb || '',
        city: supplier.city || '',
        state: supplier.state || '',
        postcode: supplier.postcode || '',
        status: supplier.status || 'pending',
        is_featured: supplier.is_featured || false,
        delivery_fee: supplier.delivery_fee || '',
        delivery_time_minutes: supplier.delivery_time_minutes || '',
        minimum_order: supplier.minimum_order || ''
      });
      setOpenSupplierDialog(true);
    }
  };

  const handleSupplierChange = (e) => {
    setSupplierFormData({
      ...supplierFormData,
      [e.target.name]: e.target.value
    });
  };

  const handleSupplierSubmit = async () => {
    try {
      await ApiService.updateSupplier(supplier.id, supplierFormData);
      setOpenSupplierDialog(false);
      fetchSupplierData();
    } catch (err) {
      setError('Failed to update supplier');
    }
  };

  // Product Functions
  const handleOpenProductDialog = (product = null) => {
    if (product) {
      setSelectedProduct(product);
      setProductFormData({
        category_id: product.category_id || '',
        name: product.name || '',
        slug: product.slug || '',
        description: product.description || '',
        base_price: product.base_price || product.price || '',
        unit: product.unit || 'kg',
        unit_size: product.unit_size || '1',
        sku: product.sku || '',
        barcode: product.barcode || '',
        stock_quantity: product.stock_quantity || '',
        track_stock: product.track_stock !== undefined ? product.track_stock : true,
        is_available: product.is_available !== undefined ? product.is_available : true,
        is_active: product.is_active !== undefined ? product.is_active : true,
        sort_order: product.sort_order || '0'
      });
    } else {
      setSelectedProduct(null);
      setProductFormData({
        category_id: '',
        name: '',
        slug: '',
        description: '',
        base_price: '',
        unit: 'kg',
        unit_size: '1',
        sku: '',
        barcode: '',
        stock_quantity: '',
        track_stock: true,
        is_available: true,
        is_active: true,
        sort_order: '0'
      });
    }
    setOpenProductDialog(true);
  };

  const handleProductChange = (e) => {
    setProductFormData({
      ...productFormData,
      [e.target.name]: e.target.value
    });
  };

  const handleProductSubmit = async () => {
    try {
      const dataToSubmit = {
        ...productFormData,
        supplier_id: parseInt(supplierId)
      };
      
      if (selectedProduct) {
        await ApiService.updateProduct(selectedProduct.id, dataToSubmit);
      } else {
        await ApiService.createProduct(dataToSubmit);
      }
      setOpenProductDialog(false);
      fetchProducts();
    } catch (err) {
      setError('Failed to save product');
    }
  };

  const handleDeleteProduct = async (id) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await ApiService.deleteProduct(id);
        fetchProducts();
      } catch (err) {
        setError('Failed to delete product');
      }
    }
  };

  const getCategoryName = (categoryId) => {
    const category = categories.find(c => c.id === categoryId);
    return category ? category.name : 'Uncategorized';
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Typography>Loading...</Typography>
      </Container>
    );
  }

  if (!supplier) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Alert severity="error">Supplier not found</Alert>
        <Button startIcon={<BackIcon />} onClick={() => navigate('/admin/suppliers')} sx={{ mt: 2 }}>
          Back to Suppliers
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Button startIcon={<BackIcon />} onClick={() => navigate('/admin/suppliers')} sx={{ mb: 2 }}>
          Back to Suppliers
        </Button>
        
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography variant="h4" gutterBottom>
              {supplier.business_name}
            </Typography>
            <Chip
              label={supplier.status === 'active' ? 'Active' : supplier.status === 'pending' ? 'Pending' : supplier.status === 'suspended' ? 'Suspended' : 'Inactive'}
              color={supplier.status === 'active' ? 'success' : supplier.status === 'pending' ? 'warning' : supplier.status === 'suspended' ? 'error' : 'default'}
              size="small"
            />
          </Box>
          <Button
            variant="outlined"
            startIcon={<EditIcon />}
            onClick={handleOpenSupplierDialog}
          >
            Edit Supplier Details
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography color="text.secondary" gutterBottom>
                    Products
                  </Typography>
                  <Typography variant="h4">
                    {products.length}
                  </Typography>
                </Box>
                <ProductIcon sx={{ fontSize: 40, color: '#00897b' }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography color="text.secondary" gutterBottom>
                    Orders
                  </Typography>
                  <Typography variant="h4">
                    {orders.length}
                  </Typography>
                </Box>
                <OrderIcon sx={{ fontSize: 40, color: '#9c27b0' }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography color="text.secondary" gutterBottom>
                    Staff
                  </Typography>
                  <Typography variant="h4">
                    {staff.length}
                  </Typography>
                </Box>
                <PeopleIcon sx={{ fontSize: 40, color: '#ed6c02' }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Tabs */}
      <Paper sx={{ mb: 3 }}>
        <Tabs value={activeTab} onChange={handleTabChange}>
          <Tab label="Overview" />
          <Tab label="Products" />
          <Tab label="Orders" />
          <Tab label="Staff" />
        </Tabs>
      </Paper>

      {/* Tab Content */}
      {activeTab === 0 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Supplier Information
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">Email</Typography>
              <Typography variant="body1">{supplier.email || 'N/A'}</Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">Phone</Typography>
              <Typography variant="body1">{supplier.phone || 'N/A'}</Typography>
            </Grid>
            <Grid item xs={12}>
              <Typography variant="body2" color="text.secondary">Address</Typography>
              <Typography variant="body1">
                {[supplier.street_address, supplier.suburb, supplier.city, supplier.state, supplier.postcode]
                  .filter(Boolean)
                  .join(', ') || 'N/A'}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Typography variant="body2" color="text.secondary">Delivery Fee</Typography>
              <Typography variant="body1">${supplier.delivery_fee || '0.00'}</Typography>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Typography variant="body2" color="text.secondary">Delivery Time</Typography>
              <Typography variant="body1">{supplier.delivery_time_minutes || 'N/A'} minutes</Typography>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Typography variant="body2" color="text.secondary">Minimum Order</Typography>
              <Typography variant="body1">${supplier.minimum_order || '0.00'}</Typography>
            </Grid>
            <Grid item xs={12}>
              <Typography variant="body2" color="text.secondary">Description</Typography>
              <Typography variant="body1">{supplier.description || 'No description'}</Typography>
            </Grid>
          </Grid>
        </Paper>
      )}

      {activeTab === 1 && (
        <Paper>
          <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">Products</Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpenProductDialog()}
            >
              Add Product
            </Button>
          </Box>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Product Name</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Price</TableCell>
                  <TableCell>Stock</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {products.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center">
                      No products found. Click "Add Product" to create one.
                    </TableCell>
                  </TableRow>
                ) : (
                  products.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>{product.name}</TableCell>
                      <TableCell>{getCategoryName(product.category_id)}</TableCell>
                      <TableCell>${parseFloat(product.base_price || product.price || 0).toFixed(2)}</TableCell>
                      <TableCell>{product.stock_quantity || 0} {product.unit || 'kg'}</TableCell>
                      <TableCell>
                        <Chip
                          label={product.is_active ? 'Active' : 'Inactive'}
                          color={product.is_active ? 'success' : 'default'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell align="right">
                        <IconButton size="small" onClick={() => handleOpenProductDialog(product)}>
                          <EditIcon />
                        </IconButton>
                        <IconButton size="small" onClick={() => handleDeleteProduct(product.id)}>
                          <DeleteIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {activeTab === 2 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>Orders</Typography>
          <Typography color="text.secondary">
            Order management coming soon...
          </Typography>
        </Paper>
      )}

      {activeTab === 3 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>Staff</Typography>
          <Typography color="text.secondary">
            Staff management coming soon...
          </Typography>
        </Paper>
      )}

      {/* Product Dialog */}
      <Dialog open={openProductDialog} onClose={() => setOpenProductDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {selectedProduct ? 'Edit Product' : 'Add New Product'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Category</InputLabel>
                <Select
                  name="category_id"
                  value={productFormData.category_id}
                  onChange={handleProductChange}
                  label="Category"
                >
                  <MenuItem value="">
                    <em>Uncategorized</em>
                  </MenuItem>
                  {categories.map((category) => (
                    <MenuItem key={category.id} value={category.id}>
                      {category.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Product Name"
                name="name"
                value={productFormData.name}
                onChange={handleProductChange}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                name="description"
                value={productFormData.description}
                onChange={handleProductChange}
                multiline
                rows={3}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Price ($)"
                name="base_price"
                type="number"
                value={productFormData.base_price}
                onChange={handleProductChange}
                required
                inputProps={{ step: '0.01', min: '0' }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Stock Quantity"
                name="stock_quantity"
                type="number"
                value={productFormData.stock_quantity}
                onChange={handleProductChange}
                inputProps={{ min: '0' }}
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <FormControl fullWidth>
                <InputLabel>Unit</InputLabel>
                <Select
                  name="unit"
                  value={productFormData.unit}
                  onChange={handleProductChange}
                  label="Unit"
                >
                  <MenuItem value="kg">Kilogram (kg)</MenuItem>
                  <MenuItem value="g">Gram (g)</MenuItem>
                  <MenuItem value="l">Liter (l)</MenuItem>
                  <MenuItem value="ml">Milliliter (ml)</MenuItem>
                  <MenuItem value="piece">Piece</MenuItem>
                  <MenuItem value="pack">Pack</MenuItem>
                  <MenuItem value="box">Box</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                label="Unit Size"
                name="unit_size"
                type="number"
                value={productFormData.unit_size}
                onChange={handleProductChange}
                inputProps={{ step: '0.01', min: '0' }}
                helperText="e.g., 500 (for 500g)"
              />
            </Grid>

            {/* Product Identifiers */}
            <Grid item xs={12}>
              <Typography variant="subtitle2" color="primary" gutterBottom sx={{ mt: 2 }}>
                Product Identifiers
              </Typography>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Slug"
                name="slug"
                value={productFormData.slug}
                onChange={handleProductChange}
                helperText="URL-friendly name"
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="SKU"
                name="sku"
                value={productFormData.sku}
                onChange={handleProductChange}
                helperText="Stock Keeping Unit"
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Barcode"
                name="barcode"
                value={productFormData.barcode}
                onChange={handleProductChange}
              />
            </Grid>

            {/* Display & Availability */}
            <Grid item xs={12}>
              <Typography variant="subtitle2" color="primary" gutterBottom sx={{ mt: 2 }}>
                Display & Availability
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Sort Order"
                name="sort_order"
                type="number"
                value={productFormData.sort_order}
                onChange={handleProductChange}
                inputProps={{ min: '0' }}
                helperText="Lower numbers appear first"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={productFormData.track_stock}
                    onChange={(e) => setProductFormData({ ...productFormData, track_stock: e.target.checked })}
                    name="track_stock"
                  />
                }
                label="Track Stock"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={productFormData.is_available}
                    onChange={(e) => setProductFormData({ ...productFormData, is_available: e.target.checked })}
                    name="is_available"
                  />
                }
                label="Available for Purchase"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={productFormData.is_active}
                    onChange={(e) => setProductFormData({ ...productFormData, is_active: e.target.checked })}
                    name="is_active"
                  />
                }
                label="Active (Visible to Customers)"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenProductDialog(false)}>Cancel</Button>
          <Button
            onClick={handleProductSubmit}
            variant="contained"
            disabled={!productFormData.name || !productFormData.base_price}
          >
            {selectedProduct ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Supplier Edit Dialog */}
      <Dialog open={openSupplierDialog} onClose={() => setOpenSupplierDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Supplier Details</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Business Name"
                name="business_name"
                value={supplierFormData.business_name}
                onChange={handleSupplierChange}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                name="description"
                value={supplierFormData.description}
                onChange={handleSupplierChange}
                multiline
                rows={3}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Email"
                name="email"
                type="email"
                value={supplierFormData.email}
                onChange={handleSupplierChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Phone"
                name="phone"
                value={supplierFormData.phone}
                onChange={handleSupplierChange}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="ABN"
                name="abn"
                value={supplierFormData.abn}
                onChange={handleSupplierChange}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Street Address"
                name="street_address"
                value={supplierFormData.street_address}
                onChange={handleSupplierChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Suburb"
                name="suburb"
                value={supplierFormData.suburb}
                onChange={handleSupplierChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="City"
                name="city"
                value={supplierFormData.city}
                onChange={handleSupplierChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="State"
                name="state"
                value={supplierFormData.state}
                onChange={handleSupplierChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Postcode"
                name="postcode"
                value={supplierFormData.postcode}
                onChange={handleSupplierChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Status</InputLabel>
                <Select
                  name="status"
                  value={supplierFormData.status}
                  onChange={handleSupplierChange}
                  label="Status"
                >
                  <MenuItem value="pending">Pending</MenuItem>
                  <MenuItem value="active">Active</MenuItem>
                  <MenuItem value="suspended">Suspended</MenuItem>
                  <MenuItem value="inactive">Inactive</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={supplierFormData.is_featured}
                    onChange={(e) => setSupplierFormData({ ...supplierFormData, is_featured: e.target.checked })}
                    name="is_featured"
                  />
                }
                label="Featured"
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Delivery Fee ($)"
                name="delivery_fee"
                type="number"
                value={supplierFormData.delivery_fee}
                onChange={handleSupplierChange}
                inputProps={{ step: '0.01', min: '0' }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Delivery Time (min)"
                name="delivery_time_minutes"
                type="number"
                value={supplierFormData.delivery_time_minutes}
                onChange={handleSupplierChange}
                inputProps={{ min: '0' }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Min Order ($)"
                name="minimum_order"
                type="number"
                value={supplierFormData.minimum_order}
                onChange={handleSupplierChange}
                inputProps={{ step: '0.01', min: '0' }}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenSupplierDialog(false)}>Cancel</Button>
          <Button onClick={handleSupplierSubmit} variant="contained">
            Update
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default SupplierManagement;
