import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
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
  Link
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Add as AddIcon,
  Settings as ManageIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import ApiService from '../../services/api.service';

function AdminSuppliers() {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [formData, setFormData] = useState({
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
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getSuppliers();
      setSuppliers(data.suppliers || data || []);
    } catch (err) {
      setError('Failed to load suppliers');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (supplier = null) => {
    if (supplier) {
      setSelectedSupplier(supplier);
      setFormData({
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
    } else {
      setSelectedSupplier(null);
      setFormData({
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
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedSupplier(null);
    setFormData({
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
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async () => {
    try {
      if (selectedSupplier) {
        // Update existing supplier
        await ApiService.updateSupplier(selectedSupplier.id, formData);
      } else {
        // Create new supplier
        await ApiService.createSupplier(formData);
      }
      handleCloseDialog();
      fetchSuppliers();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save supplier');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this supplier?')) {
      try {
        await ApiService.deleteSupplier(id);
        fetchSuppliers();
      } catch (err) {
        setError('Failed to delete supplier');
      }
    }
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">
          Manage Suppliers
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          data-testid="add-supplier-button"
        >
          Add Supplier
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <TableContainer component={Paper}>
        <Table data-testid="suppliers-table">
          <TableHead>
            <TableRow>
              <TableCell>Business Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Phone</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : suppliers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  No suppliers found
                </TableCell>
              </TableRow>
            ) : (
              suppliers.map((supplier) => (
                <TableRow key={supplier.id} data-testid="supplier-row">
                  <TableCell>
                    <Link
                      component="button"
                      variant="body1"
                      onClick={() => navigate(`/admin/suppliers/${supplier.id}`)}
                      sx={{ textDecoration: 'none', cursor: 'pointer', fontWeight: 500 }}
                    >
                      {supplier.business_name}
                    </Link>
                  </TableCell>
                  <TableCell>{supplier.email || 'N/A'}</TableCell>
                  <TableCell>{supplier.phone || 'N/A'}</TableCell>
                  <TableCell>
                    <Chip
                      label={supplier.status === 'active' ? 'Active' : supplier.status === 'pending' ? 'Pending' : supplier.status === 'suspended' ? 'Suspended' : 'Inactive'}
                      color={supplier.status === 'active' ? 'success' : supplier.status === 'pending' ? 'warning' : supplier.status === 'suspended' ? 'error' : 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<ManageIcon />}
                      onClick={() => navigate(`/admin/suppliers/${supplier.id}`)}
                      data-testid="manage-supplier-button"
                      sx={{ mr: 1 }}
                    >
                      Manage
                    </Button>
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(supplier.id)}
                      data-testid="delete-supplier-button"
                      color="error"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add/Edit Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {selectedSupplier ? 'Edit Supplier' : 'Add New Supplier'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            {/* Basic Information */}
            <Grid item xs={12}>
              <Typography variant="subtitle2" color="primary" gutterBottom>
                Basic Information
              </Typography>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Business Name"
                name="business_name"
                value={formData.business_name}
                onChange={handleChange}
                required
                inputProps={{ 'data-testid': 'supplier-name-input' }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                multiline
                rows={3}
                inputProps={{ 'data-testid': 'supplier-description-input' }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                inputProps={{ 'data-testid': 'supplier-email-input' }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                inputProps={{ 'data-testid': 'supplier-phone-input' }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="ABN"
                name="abn"
                value={formData.abn}
                onChange={handleChange}
                inputProps={{ 'data-testid': 'supplier-abn-input' }}
              />
            </Grid>

            {/* Address Information */}
            <Grid item xs={12}>
              <Typography variant="subtitle2" color="primary" gutterBottom sx={{ mt: 2 }}>
                Address
              </Typography>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Street Address"
                name="street_address"
                value={formData.street_address}
                onChange={handleChange}
                inputProps={{ 'data-testid': 'supplier-street-input' }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Suburb"
                name="suburb"
                value={formData.suburb}
                onChange={handleChange}
                inputProps={{ 'data-testid': 'supplier-suburb-input' }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="City"
                name="city"
                value={formData.city}
                onChange={handleChange}
                inputProps={{ 'data-testid': 'supplier-city-input' }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="State"
                name="state"
                value={formData.state}
                onChange={handleChange}
                inputProps={{ 'data-testid': 'supplier-state-input' }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Postcode"
                name="postcode"
                value={formData.postcode}
                onChange={handleChange}
                inputProps={{ 'data-testid': 'supplier-postcode-input' }}
              />
            </Grid>

            {/* Business Settings */}
            <Grid item xs={12}>
              <Typography variant="subtitle2" color="primary" gutterBottom sx={{ mt: 2 }}>
                Business Settings
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Status</InputLabel>
                <Select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  label="Status"
                  data-testid="supplier-status-select"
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
                    checked={formData.is_featured}
                    onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                    name="is_featured"
                    data-testid="supplier-featured-checkbox"
                  />
                }
                label="Featured Supplier"
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Delivery Fee ($)"
                name="delivery_fee"
                type="number"
                value={formData.delivery_fee}
                onChange={handleChange}
                inputProps={{ 'data-testid': 'supplier-delivery-fee-input', step: '0.01', min: '0' }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Delivery Time (minutes)"
                name="delivery_time_minutes"
                type="number"
                value={formData.delivery_time_minutes}
                onChange={handleChange}
                inputProps={{ 'data-testid': 'supplier-delivery-time-input', min: '0' }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Minimum Order ($)"
                name="minimum_order"
                type="number"
                value={formData.minimum_order}
                onChange={handleChange}
                inputProps={{ 'data-testid': 'supplier-min-order-input', step: '0.01', min: '0' }}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            data-testid="save-supplier-button"
          >
            {selectedSupplier ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default AdminSuppliers;
