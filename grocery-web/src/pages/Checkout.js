import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Button,
  Box,
  Paper,
  TextField,
  Alert,
  Divider,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  FormLabel,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import { Add } from '@mui/icons-material';
import ApiService from '../services/api.service';
import { useCart } from '../context/CartContext';

function Checkout() {
  const { cart, getCartTotal, clearCart } = useCart();
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState('');
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [customerNotes, setCustomerNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const [newAddress, setNewAddress] = useState({
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'Australia'
  });

  useEffect(() => {
    if (cart.length === 0) {
      navigate('/cart');
      return;
    }
    loadAddresses();
  }, []);

  const loadAddresses = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getAddresses();
      setAddresses(data.addresses || []);
      if (data.addresses && data.addresses.length > 0) {
        setSelectedAddress(data.addresses[0].id.toString());
      }
    } catch (err) {
      setError('Failed to load addresses');
    } finally {
      setLoading(false);
    }
  };

  const handleAddAddress = async () => {
    try {
      await ApiService.addAddress(newAddress);
      await loadAddresses();
      setShowAddAddress(false);
      setNewAddress({
        address_line1: '',
        address_line2: '',
        city: '',
        state: '',
        postal_code: '',
        country: 'Australia'
      });
    } catch (err) {
      setError('Failed to add address');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddress) {
      setError('Please select a delivery address');
      return;
    }

    // Group cart items by supplier
    const itemsBySupplier = cart.reduce((acc, item) => {
      if (!acc[item.supplier_id]) {
        acc[item.supplier_id] = [];
      }
      acc[item.supplier_id].push(item);
      return acc;
    }, {});

    try {
      setSubmitting(true);
      setError('');

      // Create an order for each supplier
      const orderPromises = Object.entries(itemsBySupplier).map(([supplierId, items]) =>
        ApiService.createOrder({
          supplier_id: parseInt(supplierId),
          delivery_address_id: parseInt(selectedAddress),
          customer_notes: customerNotes
        })
      );

      const orders = await Promise.all(orderPromises);
      
      // Clear cart after successful order
      await clearCart();

      // Navigate to confirmation page with first order ID
      if (orders.length > 0) {
        navigate(`/order-confirmation/${orders[0].order.id}`);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to place order. Please try again.');
    } finally {
      setSubmitting(false);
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
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        Checkout
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Delivery Address */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">Delivery Address</Typography>
          <Button
            startIcon={<Add />}
            onClick={() => setShowAddAddress(true)}
          >
            Add New Address
          </Button>
        </Box>

        {addresses.length === 0 ? (
          <Alert severity="info">
            No addresses found. Please add a delivery address.
          </Alert>
        ) : (
          <FormControl component="fieldset">
            <RadioGroup value={selectedAddress} onChange={(e) => setSelectedAddress(e.target.value)}>
              {addresses.map((address) => (
                <FormControlLabel
                  key={address.id}
                  value={address.id.toString()}
                  control={<Radio />}
                  label={
                    <Box>
                      <Typography variant="body1">
                        {address.address_line1}
                        {address.address_line2 && `, ${address.address_line2}`}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {address.city}, {address.state} {address.postal_code}
                      </Typography>
                    </Box>
                  }
                />
              ))}
            </RadioGroup>
          </FormControl>
        )}
      </Paper>

      {/* Order Notes */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Order Notes (Optional)
        </Typography>
        <TextField
          fullWidth
          multiline
          rows={3}
          placeholder="Add any special instructions for your order..."
          value={customerNotes}
          onChange={(e) => setCustomerNotes(e.target.value)}
        />
      </Paper>

      {/* Order Summary */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Order Summary
        </Typography>
        <Divider sx={{ my: 2 }} />
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <Typography>Subtotal:</Typography>
          <Typography>${getCartTotal().toFixed(2)}</Typography>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <Typography>Delivery Fee:</Typography>
          <Typography>$0.00</Typography>
        </Box>
        <Divider sx={{ my: 2 }} />
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6">Total:</Typography>
          <Typography variant="h6" color="primary">
            ${getCartTotal().toFixed(2)}
          </Typography>
        </Box>
        <Button
          variant="contained"
          fullWidth
          size="large"
          onClick={handlePlaceOrder}
          disabled={submitting || !selectedAddress}
        >
          {submitting ? 'Placing Order...' : 'Place Order'}
        </Button>
      </Paper>

      {/* Add Address Dialog */}
      <Dialog open={showAddAddress} onClose={() => setShowAddAddress(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Address</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <TextField
              label="Address Line 1"
              value={newAddress.address_line1}
              onChange={(e) => setNewAddress({ ...newAddress, address_line1: e.target.value })}
              required
              fullWidth
            />
            <TextField
              label="Address Line 2 (Optional)"
              value={newAddress.address_line2}
              onChange={(e) => setNewAddress({ ...newAddress, address_line2: e.target.value })}
              fullWidth
            />
            <TextField
              label="City"
              value={newAddress.city}
              onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
              required
              fullWidth
            />
            <TextField
              label="State"
              value={newAddress.state}
              onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
              required
              fullWidth
            />
            <TextField
              label="Postal Code"
              value={newAddress.postal_code}
              onChange={(e) => setNewAddress({ ...newAddress, postal_code: e.target.value })}
              required
              fullWidth
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowAddAddress(false)}>Cancel</Button>
          <Button onClick={handleAddAddress} variant="contained">
            Add Address
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default Checkout;
