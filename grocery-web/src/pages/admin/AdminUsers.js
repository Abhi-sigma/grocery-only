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
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
  Grid,
  Pagination,
  InputAdornment
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  PersonAdd as AssignIcon,
  Search as SearchIcon
} from '@mui/icons-material';
import ApiService from '../../services/api.service';

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [recentProducts, setRecentProducts] = useState([]);
  const [supplierStaff, setSupplierStaff] = useState({});
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [openAssignDialog, setOpenAssignDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0,
    hasMore: false
  });
  const [formData, setFormData] = useState({
    email: '',
    first_name: '',
    last_name: '',
    phone: '',
    role: 'customer',
    password: ''
  });
  const [assignData, setAssignData] = useState({
    user_id: null,
    supplier_id: '',
    role: 'supplier_admin'
  });
  const [openConfirmDialog, setOpenConfirmDialog] = useState(false);
  const [existingAssignment, setExistingAssignment] = useState(null);
  const [userSuppliers, setUserSuppliers] = useState({});

  useEffect(() => {
    fetchUsers();
    fetchSuppliers();
  }, [page, searchTerm, roleFilter, statusFilter]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 20,
        search: searchTerm,
        role: roleFilter,
        status: statusFilter
      };
      const data = await ApiService.getUsers(params);
      const usersData = data.users || [];
      setUsers(usersData);
      
      // Fetch supplier assignments for supplier_admin users
      await fetchUserSupplierAssignments(usersData);
      
      if (data.pagination) {
        setPagination(data.pagination);
      }
    } catch (err) {
      setError('Failed to load users');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    try {
      const data = await ApiService.getSuppliers();
      const allSuppliers = data.suppliers || data || [];
      // Filter to only show active suppliers for assignment
      const activeSuppliers = allSuppliers.filter(s => s.status === 'active');
      setSuppliers(activeSuppliers);
    } catch (err) {
      console.error('Failed to load suppliers:', err);
    }
  };

  const fetchUserSupplierAssignments = async (users) => {
    // Fetch supplier assignments for supplier_admin users
    const supplierMap = {};
    
    for (const user of users) {
      if (user.role === 'supplier_admin') {
        try {
          // Fetch all suppliers and check which ones this user is assigned to
          const allSuppliers = await ApiService.getSuppliers();
          const suppliersList = allSuppliers.suppliers || allSuppliers || [];
          
          // For each supplier, check if this user is in their staff
          const userSuppliersList = [];
          for (const supplier of suppliersList) {
            try {
              const staffData = await ApiService.getSupplierStaff(supplier.id);
              const staff = staffData.data || staffData || [];
              const userStaff = staff.find(s => s.user_id === user.id);
              if (userStaff) {
                userSuppliersList.push({
                  supplier_id: supplier.id,
                  supplier_name: supplier.business_name,
                  role: userStaff.role
                });
              }
            } catch (err) {
              // Supplier might not have staff endpoint accessible
              console.error(`Error fetching staff for supplier ${supplier.id}:`, err);
            }
          }
          
          if (userSuppliersList.length > 0) {
            supplierMap[user.id] = userSuppliersList;
          }
        } catch (err) {
          console.error('Error fetching supplier assignments:', err);
        }
      }
    }
    
    setUserSuppliers(supplierMap);
  };

  const handleOpenDialog = (user = null) => {
    if (user) {
      setSelectedUser(user);
      setFormData({
        email: user.email || '',
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        phone: user.phone || '',
        role: user.role || 'customer',
        password: ''
      });
    } else {
      setSelectedUser(null);
      setFormData({
        email: '',
        first_name: '',
        last_name: '',
        phone: '',
        role: 'customer',
        password: ''
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedUser(null);
    setFormData({
      email: '',
      first_name: '',
      last_name: '',
      phone: '',
      role: 'customer',
      password: ''
    });
  };

  const handleOpenAssignDialog = (user) => {
    setSelectedUser(user);
    setAssignData({
      user_id: user.id,
      supplier_id: '',
      role: 'owner'
    });
    setOpenAssignDialog(true);
  };

  const handleCloseAssignDialog = () => {
    setOpenAssignDialog(false);
    setSelectedUser(null);
    setAssignData({
      user_id: null,
      supplier_id: '',
      role: 'supplier_admin'
    });
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleAssignChange = (e) => {
    setAssignData({
      ...assignData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async () => {
    try {
      if (selectedUser) {
        // Update existing user
        await ApiService.updateUser(selectedUser.id, formData);
      } else {
        // Create new user
        await ApiService.createUser(formData);
      }
      handleCloseDialog();
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save user');
    }
  };

  const checkExistingAssignment = async () => {
    try {
      // Validate that supplier is selected
      if (!assignData.supplier_id) {
        setError('Please select a supplier');
        return;
      }

      // Check if this user is already assigned to this supplier with this role
      const staffData = await ApiService.getSupplierStaff(assignData.supplier_id);
      const staff = staffData.data || staffData || [];
      const existing = staff.find(
        s => s.user_id === assignData.user_id && s.role === assignData.role
      );

      if (existing) {
        // Found existing assignment - show confirmation dialog
        const supplier = suppliers.find(s => s.id === Number(assignData.supplier_id));
        setExistingAssignment({
          user: selectedUser,
          supplier: supplier,
          role: assignData.role
        });
        setOpenConfirmDialog(true);
      } else {
        // No existing assignment - proceed directly
        await performAssignment();
      }
    } catch (err) {
      // If error fetching staff, proceed with assignment
      console.error('Error checking existing assignment:', err);
      await performAssignment();
    }
  };

  const performAssignment = async () => {
    try {
      await ApiService.assignUserToSupplier(assignData);
      setError(''); // Clear any previous errors
      handleCloseAssignDialog();
      setOpenConfirmDialog(false);
      fetchUsers(); // Refresh the user list
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to assign supplier');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        await ApiService.deleteUser(id);
        fetchUsers();
      } catch (err) {
        setError('Failed to delete user');
      }
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'superadmin':
        return 'error';
      case 'supplier_admin':
        return 'primary';
      case 'driver':
        return 'warning';
      default:
        return 'default';
    }
  };

  const getRoleLabel = (role) => {
    switch (role) {
      case 'superadmin':
        return 'Superadmin';
      case 'supplier_admin':
        return 'Supplier Admin';
      case 'driver':
        return 'Driver';
      case 'customer':
        return 'Customer';
      default:
        return role;
    }
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">
          Manage Users
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          data-testid="add-user-button"
        >
          Add User
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Search and Filters */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              placeholder="Search by name, email, or phone..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
              data-testid="user-search-input"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth>
              <InputLabel>Role</InputLabel>
              <Select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setPage(1);
                }}
                label="Role"
                data-testid="role-filter-select"
              >
                <MenuItem value="">All Roles</MenuItem>
                <MenuItem value="customer">Customer</MenuItem>
                <MenuItem value="supplier_admin">Supplier Admin</MenuItem>
                <MenuItem value="driver">Driver</MenuItem>
                <MenuItem value="superadmin">Superadmin</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                label="Status"
                data-testid="status-filter-select"
              >
                <MenuItem value="">All Status</MenuItem>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={2}>
            <Typography variant="body2" color="text.secondary">
              Total: {pagination.total} users
            </Typography>
          </Grid>
        </Grid>
      </Paper>

      <TableContainer component={Paper}>
        <Table data-testid="users-table">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Phone</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Assigned Supplier</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  No users found
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.id} data-testid="user-row">
                  <TableCell>
                    {user.first_name} {user.last_name}
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.phone || 'N/A'}</TableCell>
                  <TableCell>
                    <Chip
                      label={getRoleLabel(user.role)}
                      color={getRoleColor(user.role)}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    {user.role === 'supplier_admin' && userSuppliers[user.id] ? (
                      <Box>
                        {userSuppliers[user.id].map((assignment, idx) => (
                          <Chip
                            key={idx}
                            label={`${assignment.supplier_name} (${assignment.role})`}
                            color="info"
                            size="small"
                            icon={<AssignIcon />}
                            sx={{ mb: 0.5, mr: 0.5 }}
                          />
                        ))}
                      </Box>
                    ) : user.role === 'supplier_admin' ? (
                      <Chip
                        label="Assigned"
                        color="info"
                        size="small"
                        icon={<AssignIcon />}
                      />
                    ) : (
                      <Typography variant="body2" color="text.secondary">N/A</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={user.is_active ? 'Active' : 'Inactive'}
                      color={user.is_active ? 'success' : 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="right">
                    {user.role !== 'superadmin' && (
                      <IconButton
                        size="small"
                        onClick={() => handleOpenAssignDialog(user)}
                        title="Assign to Supplier"
                        data-testid="assign-supplier-button"
                        color={user.role === 'supplier_admin' ? 'primary' : 'default'}
                      >
                        <AssignIcon />
                      </IconButton>
                    )}
                    <IconButton
                      size="small"
                      onClick={() => handleOpenDialog(user)}
                      data-testid="edit-user-button"
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(user.id)}
                      data-testid="delete-user-button"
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

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <Pagination
            count={pagination.totalPages}
            page={page}
            onChange={(event, value) => setPage(value)}
            color="primary"
            showFirstButton
            showLastButton
            data-testid="users-pagination"
          />
        </Box>
      )}

      {/* Add/Edit User Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {selectedUser ? 'Edit User' : 'Add New User'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="First Name"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
                required
                inputProps={{ 'data-testid': 'user-firstname-input' }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Last Name"
                name="last_name"
                value={formData.last_name}
                onChange={handleChange}
                required
                inputProps={{ 'data-testid': 'user-lastname-input' }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                required
                disabled={!!selectedUser}
                inputProps={{ 'data-testid': 'user-email-input' }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                inputProps={{ 'data-testid': 'user-phone-input' }}
              />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Role</InputLabel>
                <Select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  label="Role"
                  data-testid="user-role-select"
                >
                  <MenuItem value="customer">Customer</MenuItem>
                  <MenuItem value="supplier_admin">Supplier Admin</MenuItem>
                  <MenuItem value="driver">Driver</MenuItem>
                  <MenuItem value="superadmin">Superadmin</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            {!selectedUser && (
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  required={!selectedUser}
                  helperText="Leave blank to keep current password"
                  inputProps={{ 'data-testid': 'user-password-input' }}
                />
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            data-testid="save-user-button"
          >
            {selectedUser ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Assign to Supplier Dialog */}
      <Dialog open={openAssignDialog} onClose={handleCloseAssignDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          Assign User to Supplier
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Assign {selectedUser?.first_name} {selectedUser?.last_name} as admin to a supplier
          </Typography>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Supplier</InputLabel>
            <Select
              name="supplier_id"
              value={assignData.supplier_id}
              onChange={handleAssignChange}
              label="Supplier"
              data-testid="assign-supplier-select"
            >
              <MenuItem value="">
                <em>None (Remove assignment)</em>
              </MenuItem>
              {suppliers.map((supplier) => (
                <MenuItem key={supplier.id} value={supplier.id}>
                  {supplier.business_name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Role at Supplier</InputLabel>
            <Select
              name="role"
              value={assignData.role}
              onChange={handleAssignChange}
              label="Role at Supplier"
              data-testid="assign-role-select"
            >
              <MenuItem value="supplier_admin">Supplier Admin</MenuItem>
              <MenuItem value="owner">Owner</MenuItem>
              <MenuItem value="manager">Manager</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseAssignDialog}>Cancel</Button>
          <Button
            onClick={checkExistingAssignment}
            variant="contained"
            disabled={!assignData.supplier_id}
            data-testid="save-assignment-button"
          >
            Assign
          </Button>
        </DialogActions>
      </Dialog>

      {/* Confirmation Dialog for Existing Assignment */}
      <Dialog open={openConfirmDialog} onClose={() => setOpenConfirmDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Assignment Already Exists
        </DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2 }}>
            This user is already assigned to this supplier with this role!
          </Alert>
          {existingAssignment && (
            <Box>
              <Typography variant="body1" gutterBottom>
                <strong>User:</strong> {existingAssignment.user?.first_name} {existingAssignment.user?.last_name}
              </Typography>
              <Typography variant="body1" gutterBottom>
                <strong>Supplier:</strong> {existingAssignment.supplier?.business_name}
              </Typography>
              <Typography variant="body1" gutterBottom>
                <strong>Role:</strong> {existingAssignment.role}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                Do you want to proceed anyway? This will update the existing assignment.
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenConfirmDialog(false)}>
            Cancel
          </Button>
          <Button
            onClick={performAssignment}
            variant="contained"
            color="warning"
          >
            Proceed Anyway
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default AdminUsers;
