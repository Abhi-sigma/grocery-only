import React, { useEffect, useState } from 'react';
import {
  Container,
  Typography,
  Paper,
  Box,
  Switch,
  FormControlLabel,
  CircularProgress,
  Alert,
  Button
} from '@mui/material';
import ApiService from '../../services/api.service';

function SupplierSettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [allowOutOfStockProducts, setAllowOutOfStockProducts] = useState(false);

  const loadSettings = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');
      const data = await ApiService.getSupplierSettings();
      setAllowOutOfStockProducts(!!data?.settings?.allow_out_of_stock_products);
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async () => {
    try {
      setSaving(true);
      setError('');
      setSuccess('');
      await ApiService.updateSupplierSettings({
        allow_out_of_stock_products: allowOutOfStockProducts
      });
      setSuccess('Settings saved');
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to save settings');
    } finally {
      setSaving(false);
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
        Settings
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Inventory
        </Typography>

        <FormControlLabel
          control={
            <Switch
              checked={allowOutOfStockProducts}
              onChange={(e) => setAllowOutOfStockProducts(e.target.checked)}
            />
          }
          label="Allow out of stock products"
        />

        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          When disabled, customers cannot add products to cart if stock is 0. Backend will also reject bypass attempts.
        </Typography>

        <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
          <Button variant="outlined" onClick={loadSettings} disabled={saving}>
            Reload
          </Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </Box>
      </Paper>
    </Container>
  );
}

export default SupplierSettings;
