import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Button,
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Grid
} from '@mui/material';
import { Add, Edit, Delete } from '@mui/icons-material';
import ApiService from '../../services/api.service';
import { useAuth } from '../../context/AuthContext';

function SupplierStaff() {
  const { user } = useAuth();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDialog, setShowDialog] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [formData, setFormData] = useState({
    user_email: '',
    role: 'staff'
  });

  useEffect(() => {
    loadStaff();
  }, [user?.supplier_id]);

  const loadStaff = async () => {
    try {
      if (!user?.supplier_id) {
        setError('No supplier selected for this account. Please ensure your user is assigned to a supplier.');
        setStaff([]);
        return;
      }
      setLoading(true);
      const data = await ApiService.getStaff(user.supplier_id);
      setStaff(data?.data || []);
    } catch (err) {
      setError('Failed to load staff');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (staffMember = null) => {
    if (staffMember) {
      setEditingStaff(staffMember);
      setFormData({
        user_email: staffMember.user_email,
        role: staffMember.role
      });
    } else {
      setEditingStaff(null);
      setFormData({
        user_email: '',
        role: 'staff'
      });
    }
    setShowDialog(true);
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    setEditingStaff(null);
  };

  const handleSave = async () => {
    try {
      if (editingStaff) {
        await ApiService.updateStaff(editingStaff.id, { role: formData.role });
      } else {
        if (!user?.supplier_id) {
          setError('No supplier selected for this account. Please ensure your user is assigned to a supplier.');
          return;
        }
        await ApiService.addStaff(user.supplier_id, {
          user_email: formData.user_email,
          role: formData.role
        });
      }
      await loadStaff();
      handleCloseDialog();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save staff member');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to remove this staff member?')) {
      return;
    }
    try {
      await ApiService.deleteStaff(id);
      await loadStaff();
    } catch (err) {
      setError('Failed to delete staff member');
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
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Staff Management</Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => handleOpenDialog()}
        >
          Add Staff
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Role</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {staff.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} align="center">
                  No staff members yet. Click "Add Staff" to get started.
                </TableCell>
              </TableRow>
            ) : (
              staff.map((member) => (
                <TableRow key={member.id}>
                  <TableCell>{member.user_name || member.name || member.email || '-'}</TableCell>
                  <TableCell>{member.user_email || member.email || '-'}</TableCell>
                  <TableCell>{member.role}</TableCell>
                  <TableCell align="right">
                    <IconButton onClick={() => handleOpenDialog(member)}>
                      <Edit />
                    </IconButton>
                    <IconButton color="error" onClick={() => handleDelete(member.id)}>
                      <Delete />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add/Edit Dialog */}
      <Dialog open={showDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingStaff ? 'Edit Staff Member' : 'Add New Staff Member'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="User Email"
                value={formData.user_email}
                onChange={(e) => setFormData({ ...formData, user_email: e.target.value })}
                required
                disabled={!!editingStaff}
                helperText="Email of existing user account"
              />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Role</InputLabel>
                <Select
                  value={formData.role}
                  label="Role"
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                >
                  <MenuItem value="staff">Staff</MenuItem>
                  <MenuItem value="manager">Manager</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSave} variant="contained">
            {editingStaff ? 'Update' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default SupplierStaff;
