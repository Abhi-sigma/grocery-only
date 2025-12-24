import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  Button,
  Checkbox,
  FormControlLabel,
  Chip,
  Grid,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Autocomplete,
  Alert,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress
} from '@mui/material';
import {
  ArrowBack,
  SwapHoriz,
  Delete,
  Search,
  CheckCircle,
  Cancel,
  AttachMoney,
  Upload
} from '@mui/icons-material';
import ApiService from '../../services/api.service';

const OrderFulfillment = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Item management state
  const [itemStates, setItemStates] = useState({});
  const [replaceDialog, setReplaceDialog] = useState({ open: false, item: null });
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [replacementQuantity, setReplacementQuantity] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  
  // Order completion state
  const [invoiceFile, setInvoiceFile] = useState(null);
  const [refundMethod, setRefundMethod] = useState('absorb'); // 'absorb', 'refund', 'store_credit'
  const [isProcessingOrder, setIsProcessingOrder] = useState(false);
  
  // Supplier settings (would come from API in real implementation)
  const [supplierSettings] = useState({
    maxAbsorbableAmount: 10.00 // $10 max difference supplier can absorb
  });

  useEffect(() => {
    fetchOrderDetails();
  }, [orderId]);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      const response = await ApiService.getOrder(orderId);
      setOrder(response);
      
      // Initialize item states
      const states = {};
      response.items?.forEach(item => {
        states[item.id] = {
          packed: false,
          replaced: false,
          replacedWith: null,
          removed: false,
          priceDifference: 0
        };
      });
      setItemStates(states);
    } catch (err) {
      setError(err.message || 'Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  const searchProducts = async (query) => {
    if (!query || query.trim().length < 2) {
      setProducts([]);
      return;
    }

    try {
      setIsSearching(true);
      const response = await ApiService.searchProducts({ 
        search: query,
        supplier_id: order.supplier_id 
      });
      setProducts(response.data || []);
    } catch (err) {
      console.error('Failed to search products:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleItemCheck = (itemId, checked) => {
    setItemStates(prev => ({
      ...prev,
      [itemId]: { ...prev[itemId], packed: checked }
    }));
  };

  const handleReplaceItem = (item) => {
    setReplaceDialog({ open: true, item });
    setSelectedProduct(null);
    setReplacementQuantity(item.quantity);
    setSearchQuery('');
    setProducts([]);
  };

  const confirmReplacement = () => {
    if (!selectedProduct || !replaceDialog.item) return;

    const item = replaceDialog.item;
    const originalPrice = item.unit_price * item.quantity;
    const newPrice = selectedProduct.base_price * replacementQuantity;
    const priceDifference = newPrice - originalPrice;

    setItemStates(prev => ({
      ...prev,
      [item.id]: {
        ...prev[item.id],
        replaced: true,
        replacedWith: {
          product_id: selectedProduct.id,
          name: selectedProduct.name,
          unit_price: selectedProduct.base_price,
          quantity: replacementQuantity,
          image_url: selectedProduct.images?.[0] || null
        },
        priceDifference,
        packed: true // Auto-mark as packed when replaced
      }
    }));

    setReplaceDialog({ open: false, item: null });
  };

  const handleRemoveItem = (itemId) => {
    const item = order.items.find(i => i.id === itemId);
    if (!item) return;

    const priceDifference = -(item.unit_price * item.quantity);

    setItemStates(prev => ({
      ...prev,
      [itemId]: { 
        ...prev[itemId], 
        removed: true,
        priceDifference
      }
    }));
  };

  const undoRemoveItem = (itemId) => {
    setItemStates(prev => ({
      ...prev,
      [itemId]: { 
        ...prev[itemId], 
        removed: false,
        priceDifference: 0
      }
    }));
  };

  const calculateTotalAdjustment = () => {
    return Object.values(itemStates).reduce((total, state) => {
      return total + state.priceDifference;
    }, 0);
  };

  const getStatusColor = (status) => {
    const statusColors = {
      pending: 'warning',
      pending_accept: 'warning',
      accepted: 'info',
      confirmed: 'info',
      preparing: 'primary',
      ready_for_pickup: 'success',
      out_for_delivery: 'secondary',
      delivered: 'success',
      completed: 'success',
      cancelled: 'error'
    };
    return statusColors[status] || 'default';
  };

  const getStatusLabel = (status) => {
    const labels = {
      pending: 'Pending',
      pending_accept: 'Pending Accept',
      accepted: 'Accepted',
      confirmed: 'Confirmed',
      preparing: 'Preparing',
      ready_for_pickup: 'Ready for Pickup',
      out_for_delivery: 'Out for Delivery',
      delivered: 'Delivered',
      completed: 'Completed',
      cancelled: 'Cancelled'
    };
    return labels[status] || status;
  };

  const canProcessOrder = () => {
    // All items must be handled (packed, replaced, or removed)
    const allItemsHandled = Object.keys(itemStates).every(itemId => {
      const state = itemStates[itemId];
      return state.packed || state.replaced || state.removed;
    });
    
    // Check if price difference is within acceptable limits
    const totalAdjustment = calculateTotalAdjustment();
    const priceDifference = Math.abs(totalAdjustment);
    const exceedsLimit = priceDifference > supplierSettings.maxAbsorbableAmount;
    
    return allItemsHandled && (!exceedsLimit || refundMethod !== 'absorb');
  };

  const handleAcceptOrder = async () => {
    try {
      setIsProcessingOrder(true);
      await ApiService.acceptOrder(orderId);
      await fetchOrderDetails();
      alert('Order accepted and payment processed!');
    } catch (error) {
      console.error('Failed to accept order:', error);
      alert('Failed to accept order: ' + (error.message || 'Unknown error'));
    } finally {
      setIsProcessingOrder(false);
    }
  };

  const handleMarkReadyToDeliver = async () => {
    if (!canProcessOrder()) {
      alert('Please handle all items before marking as ready');
      return;
    }
    
    try {
      setIsProcessingOrder(true);
      
      // Upload invoice if provided
      let invoiceUrl = null;
      if (invoiceFile) {
        // TODO: Implement file upload to your storage service
        console.log('Uploading invoice:', invoiceFile);
        // invoiceUrl = await uploadInvoice(invoiceFile);
      }
      
      // Update order status with adjustments
      await ApiService.updateOrderStatus(orderId, 'ready_for_pickup', {
        invoice_url: invoiceUrl,
        refund_method: refundMethod,
        refund_amount: calculateTotalAdjustment() < 0 ? Math.abs(calculateTotalAdjustment()) : 0,
        item_adjustments: itemStates
      });
      
      // Refresh order data
      await fetchOrderDetails();
      
      alert('Order marked as ready to deliver!');
    } catch (error) {
      console.error('Failed to process order:', error);
      alert('Failed to process order. Please try again.');
    } finally {
      setIsProcessingOrder(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      setIsProcessingOrder(true);
      await ApiService.updateOrderStatus(orderId, newStatus);
      await fetchOrderDetails();
    } catch (error) {
      console.error('Failed to update status:', error);
      alert('Failed to update status: ' + (error.message || 'Unknown error'));
    } finally {
      setIsProcessingOrder(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !order) {
    return (
      <Box p={3}>
        <Alert severity="error">{error || 'Order not found'}</Alert>
        <Button onClick={() => navigate('/supplier/orders')} sx={{ mt: 2 }}>
          Back to Orders
        </Button>
      </Box>
    );
  }

  const totalAdjustment = calculateTotalAdjustment();
  const adjustedTotal = (order.total || 0) + totalAdjustment;
  const isPreparing = ['pending', 'pending_accept', 'accepted', 'confirmed', 'preparing'].includes(order.status);

  return (
    <Box p={3}>
      {/* Header */}
      <Box display="flex" alignItems="center" mb={3}>
        <IconButton onClick={() => navigate('/supplier/orders')} sx={{ mr: 2 }}>
          <ArrowBack />
        </IconButton>
        <Typography variant="h4">
          Order #{order.order_number || order.id}
        </Typography>
        <Chip 
          label={getStatusLabel(order.status)} 
          color={getStatusColor(order.status)}
          sx={{ ml: 2 }}
        />
      </Box>

      {/* Order Actions */}
      {order.status === 'pending' && (
        <Paper sx={{ p: 2, mb: 3, bgcolor: 'warning.light' }}>
          <Typography variant="h6" gutterBottom>Action Required</Typography>
          <Typography variant="body2" gutterBottom>
            This order is awaiting acceptance. Accept to charge the customer and start preparing.
          </Typography>
          <Button 
            variant="contained" 
            color="primary"
            onClick={handleAcceptOrder}
            disabled={isProcessingOrder}
            startIcon={isProcessingOrder ? <CircularProgress size={20} /> : <CheckCircle />}
          >
            Accept Order & Charge Customer
          </Button>
        </Paper>
      )}

      {/* Order Information Section */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h5" gutterBottom>Order Information</Typography>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Typography><strong>Customer:</strong> {order.first_name} {order.last_name}</Typography>
            <Typography><strong>Phone:</strong> {order.customer_phone || 'N/A'}</Typography>
            <Typography><strong>Type:</strong> {order.fulfillment_type || 'delivery'}</Typography>
            {order.delivery_address_text && (
              <Typography><strong>Address:</strong> {order.delivery_address_text}</Typography>
            )}
            {order.customer_notes && (
              <Typography><strong>Notes:</strong> {order.customer_notes}</Typography>
            )}
            <Typography><strong>Created:</strong> {new Date(order.created_at).toLocaleString()}</Typography>
          </Grid>
          <Grid item xs={12} md={6}>
            <Typography variant="h6" gutterBottom>Price Summary</Typography>
            
            {/* Original Order Breakdown */}
            <Box sx={{ mb: 2 }}>
              <Typography>Subtotal: ${(order.subtotal || 0).toFixed(2)}</Typography>
              {order.delivery_fee > 0 && (
                <Typography>Delivery Fee: ${order.delivery_fee.toFixed(2)}</Typography>
              )}
              {order.tax > 0 && (
                <Typography>Tax: ${order.tax.toFixed(2)}</Typography>
              )}
              <Divider sx={{ my: 1 }} />
              <Typography><strong>Original Total: ${(order.total || 0).toFixed(2)}</strong></Typography>
            </Box>
            
            {/* Adjustments from replacements/removals */}
            {totalAdjustment !== 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="subtitle2" color="text.secondary">Staff Adjustments:</Typography>
                <Typography color={totalAdjustment > 0 ? 'error' : 'success'}>
                  Item Changes: {totalAdjustment > 0 ? '+' : ''}${totalAdjustment.toFixed(2)}
                </Typography>
                <Divider sx={{ my: 1 }} />
                <Typography variant="h6" color="primary">
                  Final Total: ${adjustedTotal.toFixed(2)}
                </Typography>
              </Box>
            )}
          </Grid>
        </Grid>
      </Paper>

      {/* Order Items Table */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h5">Order Items</Typography>
          {/* Only show controls for orders being prepared */}
          {isPreparing && (
            <Box display="flex" gap={2}>
              <Button
                variant="outlined"
                onClick={() => {
                  const allPacked = Object.values(itemStates).every(state => state.packed || state.removed);
                  Object.keys(itemStates).forEach(itemId => {
                    if (!itemStates[itemId].removed) {
                      handleItemCheck(parseInt(itemId), !allPacked);
                    }
                  });
                }}
                startIcon={<CheckCircle />}
              >
                {Object.values(itemStates).every(state => state.packed || state.removed) ? 'Unmark All' : 'Mark All Packed'}
              </Button>
            </Box>
          )}
        </Box>
        
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                {isPreparing && <TableCell>Packed</TableCell>}
                <TableCell>Item</TableCell>
                <TableCell>Quantity</TableCell>
                <TableCell>Unit Price</TableCell>
                <TableCell>Total</TableCell>
                {isPreparing && <TableCell>Actions</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {order.items?.map((item) => {
                const state = itemStates[item.id] || {};
                const isRemoved = state.removed;
                const isReplaced = state.replaced;

                return (
                  <React.Fragment key={item.id}>
                    <TableRow sx={{ opacity: isRemoved ? 0.5 : 1 }}>
                      {isPreparing && (
                        <TableCell>
                          {!isRemoved && (
                            <Checkbox
                              checked={state.packed || false}
                              onChange={(e) => handleItemCheck(item.id, e.target.checked)}
                              disabled={isReplaced}
                            />
                          )}
                        </TableCell>
                      )}
                      <TableCell>
                        <Box>
                          <Typography variant="body1">
                            {item.name || item.product_name}
                            {isRemoved && <Chip label="REMOVED" size="small" color="error" sx={{ ml: 1 }} />}
                            {isReplaced && <Chip label="REPLACED" size="small" color="warning" sx={{ ml: 1 }} />}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>${(item.unit_price || 0).toFixed(2)}</TableCell>
                      <TableCell>${(item.total_price || 0).toFixed(2)}</TableCell>
                      {isPreparing && (
                        <TableCell>
                          {!isRemoved && !isReplaced && (
                            <Box display="flex" gap={1}>
                              <IconButton
                                size="small"
                                onClick={() => handleReplaceItem(item)}
                                title="Replace item"
                              >
                                <SwapHoriz />
                              </IconButton>
                              <IconButton
                                size="small"
                                onClick={() => handleRemoveItem(item.id)}
                                title="Remove item"
                                color="error"
                              >
                                <Delete />
                              </IconButton>
                            </Box>
                          )}
                          {isRemoved && (
                            <Button
                              size="small"
                              onClick={() => undoRemoveItem(item.id)}
                            >
                              Undo
                            </Button>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                    
                    {/* Show replacement details */}
                    {isReplaced && state.replacedWith && (
                      <TableRow sx={{ bgcolor: 'warning.light' }}>
                        {isPreparing && <TableCell />}
                        <TableCell colSpan={4}>
                          <Typography variant="body2" color="text.secondary">
                            → Replaced with: <strong>{state.replacedWith.name}</strong> × {state.replacedWith.quantity} @ ${state.replacedWith.unit_price.toFixed(2)}
                            {state.priceDifference !== 0 && (
                              <span style={{ marginLeft: 8, color: state.priceDifference > 0 ? 'red' : 'green' }}>
                                ({state.priceDifference > 0 ? '+' : ''}${state.priceDifference.toFixed(2)})
                              </span>
                            )}
                          </Typography>
                        </TableCell>
                        {isPreparing && <TableCell />}
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Order Completion Section */}
      {isPreparing && order.status !== 'pending' && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h5" gutterBottom>Complete Order</Typography>
          
          {/* Refund Method Selection */}
          {totalAdjustment < 0 && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle1" gutterBottom>
                Refund Required: ${Math.abs(totalAdjustment).toFixed(2)}
              </Typography>
              <FormControl fullWidth>
                <InputLabel>Refund Method</InputLabel>
                <Select
                  value={refundMethod}
                  onChange={(e) => setRefundMethod(e.target.value)}
                  label="Refund Method"
                >
                  {Math.abs(totalAdjustment) <= supplierSettings.maxAbsorbableAmount && (
                    <MenuItem value="absorb">Absorb Cost (Supplier covers difference)</MenuItem>
                  )}
                  <MenuItem value="refund">Refund to Payment Method</MenuItem>
                  <MenuItem value="store_credit">Issue Store Credit</MenuItem>
                </Select>
              </FormControl>
            </Box>
          )}

          {/* Invoice Upload */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle1" gutterBottom>
              Upload Invoice (Optional)
            </Typography>
            <Button
              variant="outlined"
              component="label"
              startIcon={<Upload />}
            >
              {invoiceFile ? invoiceFile.name : 'Choose File'}
              <input
                type="file"
                hidden
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setInvoiceFile(e.target.files[0])}
              />
            </Button>
          </Box>

          {/* Mark Ready Button */}
          <Button
            variant="contained"
            color="primary"
            size="large"
            onClick={handleMarkReadyToDeliver}
            disabled={!canProcessOrder() || isProcessingOrder}
            startIcon={isProcessingOrder ? <CircularProgress size={20} /> : <CheckCircle />}
          >
            Mark as Ready for {order.fulfillment_type === 'pickup' ? 'Pickup' : 'Delivery'}
          </Button>

          {!canProcessOrder() && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              Please handle all items (pack, replace, or remove) before marking as ready.
              {totalAdjustment < 0 && Math.abs(totalAdjustment) > supplierSettings.maxAbsorbableAmount && refundMethod === 'absorb' && (
                <> Also, the price difference exceeds the absorbable limit. Please select a refund method.</>
              )}
            </Alert>
          )}
        </Paper>
      )}

      {/* Status Update Buttons */}
      {!isPreparing && order.status !== 'completed' && order.status !== 'cancelled' && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h5" gutterBottom>Update Status</Typography>
          <Box display="flex" gap={2} flexWrap="wrap">
            {order.status === 'ready_for_pickup' && order.fulfillment_type === 'delivery' && (
              <Button
                variant="contained"
                onClick={() => handleStatusChange('out_for_delivery')}
                disabled={isProcessingOrder}
              >
                Mark as Out for Delivery
              </Button>
            )}
            {(order.status === 'ready_for_pickup' || order.status === 'out_for_delivery') && (
              <Button
                variant="contained"
                color="success"
                onClick={() => handleStatusChange('delivered')}
                disabled={isProcessingOrder}
              >
                Mark as Delivered
              </Button>
            )}
          </Box>
        </Paper>
      )}

      {/* Replace Item Dialog */}
      <Dialog 
        open={replaceDialog.open} 
        onClose={() => setReplaceDialog({ open: false, item: null })}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Replace Item: {replaceDialog.item?.name || replaceDialog.item?.product_name}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Autocomplete
              options={products}
              getOptionLabel={(option) => `${option.name} - $${option.base_price}`}
              loading={isSearching}
              onInputChange={(e, value) => {
                setSearchQuery(value);
                searchProducts(value);
              }}
              onChange={(e, value) => setSelectedProduct(value)}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Search for replacement product"
                  variant="outlined"
                  InputProps={{
                    ...params.InputProps,
                    startAdornment: <Search />,
                    endAdornment: (
                      <>
                        {isSearching ? <CircularProgress size={20} /> : null}
                        {params.InputProps.endAdornment}
                      </>
                    ),
                  }}
                />
              )}
            />

            {selectedProduct && (
              <Box sx={{ mt: 3 }}>
                <Typography variant="subtitle1" gutterBottom>
                  Selected: {selectedProduct.name}
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Price: ${selectedProduct.base_price}
                </Typography>
                
                <TextField
                  label="Quantity"
                  type="number"
                  value={replacementQuantity}
                  onChange={(e) => setReplacementQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  inputProps={{ min: 1 }}
                  sx={{ mt: 2, width: 150 }}
                />

                {replaceDialog.item && (
                  <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
                    <Typography variant="subtitle2">Price Comparison:</Typography>
                    <Typography variant="body2">
                      Original: ${(replaceDialog.item.unit_price * replaceDialog.item.quantity).toFixed(2)}
                    </Typography>
                    <Typography variant="body2">
                      Replacement: ${(selectedProduct.base_price * replacementQuantity).toFixed(2)}
                    </Typography>
                    <Typography 
                      variant="body2" 
                      color={
                        (selectedProduct.base_price * replacementQuantity) > (replaceDialog.item.unit_price * replaceDialog.item.quantity)
                          ? 'error'
                          : 'success'
                      }
                      fontWeight="bold"
                    >
                      Difference: {
                        ((selectedProduct.base_price * replacementQuantity) - (replaceDialog.item.unit_price * replaceDialog.item.quantity)) > 0 
                          ? '+' 
                          : ''
                      }${((selectedProduct.base_price * replacementQuantity) - (replaceDialog.item.unit_price * replaceDialog.item.quantity)).toFixed(2)}
                    </Typography>
                  </Box>
                )}
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReplaceDialog({ open: false, item: null })}>
            Cancel
          </Button>
          <Button 
            onClick={confirmReplacement} 
            variant="contained"
            disabled={!selectedProduct}
          >
            Confirm Replacement
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default OrderFulfillment;
