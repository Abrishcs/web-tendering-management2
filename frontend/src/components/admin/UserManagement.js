import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';

const UserManagement = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('table'); // table or card

  const roles = [
    { value: 'admin', label: 'Administrator', icon: '👑', color: '#dc2626' },
    { value: 'purchasing_officer', label: 'Purchasing Officer', icon: '📝', color: '#059669' },
    { value: 'finance_officer', label: 'Finance Officer', icon: '💰', color: '#d97706' },
    { value: 'tender_committee', label: 'Tender Committee', icon: '⭐', color: '#7c3aed' },
    { value: 'it_professional', label: 'IT Professional', icon: '🔧', color: '#0369a1' },
    { value: 'bidder', label: 'Bidder/Vendor', icon: '🏢', color: '#2563eb' }
  ];

  const statuses = [
    { value: 'active', label: 'Active', icon: '✅', color: '#10b981' },
    { value: 'approved', label: 'Approved', icon: '✅', color: '#10b981' },
    { value: 'pending', label: 'Pending', icon: '⏳', color: '#f59e0b' },
    { value: 'suspended', label: 'Suspended', icon: '🚫', color: '#ef4444' },
    { value: 'inactive', label: 'Inactive', icon: '⚫', color: '#6b7280' }
  ];

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('http://localhost:5000/api/users', { headers });
      const result = await response.json();
      
      if (result.success) {
        const transformedUsers = result.data.map(user => ({
          id: user._id,
          _id: user._id,
          email: user.email,
          role: user.role,
          status: user.status || 'active',
          profile: user.profile || {
            fullName: user.email,
            company: '',
            phone: '',
            address: ''
          },
          registeredAt: user.registeredAt || user.createdAt,
          registrationDate: user.registeredAt || user.createdAt,
          lastLogin: user.lastLogin || null
        }));
        setUsers(transformedUsers);
      } else {
        console.error('Error fetching users:', result.message);
        setUsers([]);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    filterUsers();
  }, [searchTerm, filterRole, filterStatus, users]);

  const filterUsers = () => {
    let filtered = users;

    if (searchTerm) {
      filtered = filtered.filter(user =>
        (user.profile?.fullName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.profile?.company || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterRole !== 'all') {
      filtered = filtered.filter(user => user.role === filterRole);
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter(user => user.status === filterStatus);
    }

    setFilteredUsers(filtered);
  };

  const getRoleColor = (role) => {
    const roleObj = roles.find(r => r.value === role);
    return roleObj ? roleObj.color : '#6b7280';
  };

  const getRoleGradient = (role) => {
    const gradients = {
      admin: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
      purchasing_officer: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
      finance_officer: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
      tender_committee: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
      it_professional: 'linear-gradient(135deg, #0369a1 0%, #075985 100%)',
      bidder: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)'
    };
    return gradients[role] || 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)';
  };

  const getStatusColor = (status) => {
    const statusObj = statuses.find(s => s.value === status);
    return statusObj ? statusObj.color : '#6b7280';
  };

  const getStatusGradient = (status) => {
    const gradients = {
      active: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      approved: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      pending: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
      suspended: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
      inactive: 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)'
    };
    return gradients[status] || 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)';
  };

  const getRoleLabel = (role) => {
    const roleObj = roles.find(r => r.value === role);
    return roleObj ? roleObj.label : role;
  };

  const getStatusLabel = (status) => {
    const statusObj = statuses.find(s => s.value === status);
    return statusObj ? statusObj.label : status;
  };

  const handleEditUser = (user) => {
    setSelectedUser(user);
    setShowUserModal(true);
  };

  const handleDeleteUser = (user) => {
    setUserToDelete(user);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!userToDelete) return;
    
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`http://localhost:5000/api/users/${userToDelete._id || userToDelete.id}`, {
        method: 'DELETE',
        headers
      });
      
      const result = await response.json();
      
      if (result.success) {
        setUsers(prev => prev.filter(u => (u._id || u.id) !== (userToDelete._id || userToDelete.id)));
        setShowDeleteModal(false);
        setUserToDelete(null);
        alert(`✅ User ${userToDelete.profile?.fullName || userToDelete.email} has been deleted.`);
        // Remove from local mock store so login cannot succeed with stale account
        try {
          const createdUsersRaw = localStorage.getItem('wsu_created_users');
          if (createdUsersRaw) {
            const createdUsers = JSON.parse(createdUsersRaw);
            const updated = Array.isArray(createdUsers)
              ? createdUsers.filter(u => u.email !== (userToDelete.email || userToDelete?.profile?.email))
              : [];
            localStorage.setItem('wsu_created_users', JSON.stringify(updated));
          }
        } catch (e) {
          console.warn('Failed to update local created users after deletion:', e);
        }
      } else {
        alert(`❌ Error: ${result.message || 'Failed to delete user'}`);
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      alert('❌ Failed to delete user. Please try again.');
    }
  };

  const updateUserStatus = async (userId, newStatus) => {
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`http://localhost:5000/api/users/${userId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status: newStatus })
      });
      
      const result = await response.json();
      
      if (result.success) {
        setUsers(prev => prev.map(user =>
          (user._id || user.id) === userId ? { ...user, status: newStatus } : user
        ));
        alert(`✅ User status updated to ${getStatusLabel(newStatus)}`);
      } else {
        alert(`❌ Error: ${result.message || 'Failed to update status'}`);
      }
    } catch (error) {
      console.error('Error updating user status:', error);
      alert('❌ Failed to update user status. Please try again.');
    }
  };

  const updateUserRole = async (userId, newRole) => {
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`http://localhost:5000/api/users/${userId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ role: newRole })
      });
      
      const result = await response.json();
      
      if (result.success) {
        setUsers(prev => prev.map(user =>
          (user._id || user.id) === userId ? { ...user, role: newRole } : user
        ));
        alert(`✅ User role updated to ${getRoleLabel(newRole)}`);
      } else {
        alert(`❌ Error: ${result.message || 'Failed to update role'}`);
      }
    } catch (error) {
      console.error('Error updating user role:', error);
      alert('❌ Failed to update user role. Please try again.');
    }
  };

  const saveUserChanges = async (updatedUser) => {
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const updateData = {
        email: updatedUser.email,
        role: updatedUser.role,
        status: updatedUser.status,
        profile: updatedUser.profile
      };

      // Include password only if admin entered a new one (min 6 chars)
      if (updatedUser.password && String(updatedUser.password).length >= 6) {
        updateData.password = updatedUser.password;
      }

      const userId = updatedUser._id || updatedUser.id;
      const response = await fetch(`http://localhost:5000/api/users/${userId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(updateData)
      });
      
      const result = await response.json();
      
      if (result.success) {
        await fetchUsers();
        setShowUserModal(false);
        setSelectedUser(null);
        alert('✅ User information updated successfully!');

        // Keep local demo store in sync so login works with the new password
        try {
          const createdUsersRaw = localStorage.getItem('wsu_created_users');
          if (createdUsersRaw) {
            const createdUsers = JSON.parse(createdUsersRaw);
            const userEmail = updatedUser.email;
            const updated = Array.isArray(createdUsers)
              ? createdUsers.map(u => u.email === userEmail ? { ...u, role: updateData.role, profile: updateData.profile, password: updateData.password || u.password } : u)
              : [];
            localStorage.setItem('wsu_created_users', JSON.stringify(updated));
          }
        } catch (e) {
          console.warn('Failed to sync local created users after update:', e);
        }
      } else {
        alert(`❌ Error: ${result.message || 'Failed to update user'}`);
      }
    } catch (error) {
      console.error('Error updating user:', error);
      alert('❌ Failed to update user. Please try again.');
    }
  };

  const UserStats = () => {
    const stats = {
      total: users.length,
      active: users.filter(u => u.status === 'active' || u.status === 'approved').length,
      pending: users.filter(u => u.status === 'pending').length,
      bidders: users.filter(u => u.role === 'bidder').length,
      staff: users.filter(u => u.role !== 'bidder' && u.role !== 'admin').length
    };

    const statCards = [
      { title: 'Total Users', value: stats.total, icon: '👥', gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
      { title: 'Active Users', value: stats.active, icon: '✅', gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' },
      { title: 'Pending Approval', value: stats.pending, icon: '⏳', gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' },
      { title: 'Bidders', value: stats.bidders, icon: '🏢', gradient: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)' },
      { title: 'Staff Members', value: stats.staff, icon: '👨‍💼', gradient: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)' }
    ];

    return (
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        style={{ 
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '24px',
          marginBottom: '32px'
        }}
      >
        {statCards.map((stat, index) => (
          <motion.div
            key={stat.title}
            variants={statCardVariants}
            whileHover={{ scale: 1.05, y: -5 }}
            style={{
              background: stat.gradient,
              padding: '28px',
              borderRadius: '20px',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.15)',
              color: 'white',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '100px', height: '100px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }}></div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
              <div>
                <div style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '8px' }}>
                  {stat.value}
                </div>
                <div style={{ fontSize: '1rem', opacity: 0.95, fontWeight: '500' }}>
                  {stat.title}
                </div>
              </div>
              <div style={{ fontSize: '3rem', opacity: 0.3 }}>{stat.icon}</div>
            </div>
          </motion.div>
        ))}
      </motion.div>
    );
  };

  const UserModal = () => {
    const [formData, setFormData] = useState(selectedUser || {});

    useEffect(() => {
      setFormData(selectedUser || {});
    }, [selectedUser]);

    const handleInputChange = (field, value) => {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    };

    const handleProfileChange = (field, value) => {
      setFormData(prev => ({
        ...prev,
        profile: {
          ...prev.profile,
          [field]: value
        }
      }));
    };

    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setShowUserModal(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
          }}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'linear-gradient(135deg, #ffffff 0%, #f9fafb 100%)',
              padding: '36px',
              borderRadius: '24px',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
              width: '100%',
              maxWidth: '700px',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
              <h2 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#111827', margin: 0 }}>
                {selectedUser?._id || selectedUser?.id ? `✏️ Edit User` : '➕ Add New User'}
              </h2>
              <motion.button
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setShowUserModal(false)}
                style={{
                  backgroundColor: 'transparent',
                  border: 'none',
                  fontSize: '1.75rem',
                  cursor: 'pointer',
                  color: '#6b7280',
                  width: '40px',
                  height: '40px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '10px',
                  transition: 'background 0.3s'
                }}
                onMouseEnter={(e) => e.target.style.background = '#f3f4f6'}
                onMouseLeave={(e) => e.target.style.background = 'transparent'}
              >
                ✕
              </motion.button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                  📧 Email *
                </label>
                <input
                  type="email"
                  value={formData.email || ''}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  disabled={!!(selectedUser?._id || selectedUser?.id)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    border: '2px solid #e5e7eb',
                    borderRadius: '12px',
                    fontSize: '0.9375rem',
                    backgroundColor: (selectedUser?._id || selectedUser?.id) ? '#f3f4f6' : 'white',
                    transition: 'all 0.3s ease'
                  }}
                  onFocus={(e) => {
                    if (!(selectedUser?._id || selectedUser?.id)) {
                      e.target.style.borderColor = '#667eea';
                      e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                    }
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#e5e7eb';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                    👤 Full Name *
                  </label>
                  <input
                    type="text"
                    value={formData.profile?.fullName || ''}
                    onChange={(e) => handleProfileChange('fullName', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '2px solid #e5e7eb',
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      transition: 'all 0.3s ease'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#667eea';
                      e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                    🏢 Company/Organization *
                  </label>
                  <input
                    type="text"
                    value={formData.profile?.company || ''}
                    onChange={(e) => handleProfileChange('company', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '2px solid #e5e7eb',
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      transition: 'all 0.3s ease'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#667eea';
                      e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                    📞 Phone Number
                  </label>
                  <input
                    type="tel"
                    value={formData.profile?.phone || ''}
                    onChange={(e) => handleProfileChange('phone', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '2px solid #e5e7eb',
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      transition: 'all 0.3s ease'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#667eea';
                      e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                    🎭 Role
                  </label>
                  <select
                    value={formData.role || ''}
                    onChange={(e) => handleInputChange('role', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '2px solid #e5e7eb',
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#667eea';
                      e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.boxShadow = 'none';
                    }}
                  >
                    {roles.map(role => (
                      <option key={role.value} value={role.value}>{role.icon} {role.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Optional password change field */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                  🔒 New Password (optional, min 6 chars)
                </label>
                <input
                  type="password"
                  placeholder="Enter new password"
                  value={formData.password || ''}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    border: '2px solid #e5e7eb',
                    borderRadius: '12px',
                    fontSize: '0.9375rem',
                    transition: 'all 0.3s ease'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#667eea';
                    e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#e5e7eb';
                    e.target.style.boxShadow = 'none';
                  }}
                />
                <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '6px' }}>
                  Leave blank to keep the current password.
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                    📊 Status
                  </label>
                  <select
                    value={formData.status || ''}
                    onChange={(e) => handleInputChange('status', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '2px solid #e5e7eb',
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#667eea';
                      e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.boxShadow = 'none';
                    }}
                  >
                    {statuses.map(status => (
                      <option key={status.value} value={status.value}>{status.icon} {status.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                    📅 Registration Date
                  </label>
                  <input
                    type="date"
                    value={formData.registrationDate || ''}
                    onChange={(e) => handleInputChange('registrationDate', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '2px solid #e5e7eb',
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      transition: 'all 0.3s ease'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#667eea';
                      e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                  📍 Address
                </label>
                <textarea
                  value={formData.profile?.address || ''}
                  onChange={(e) => handleProfileChange('address', e.target.value)}
                  rows="3"
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    border: '2px solid #e5e7eb',
                    borderRadius: '12px',
                    fontSize: '0.9375rem',
                    resize: 'vertical',
                    transition: 'all 0.3s ease'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#667eea';
                    e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#e5e7eb';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '32px', paddingTop: '24px', borderTop: '2px solid #e5e7eb' }}>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowUserModal(false)}
                style={{
                  backgroundColor: '#6b7280',
                  color: 'white',
                  padding: '12px 24px',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '0.9375rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(107, 114, 128, 0.3)'
                }}
              >
                Cancel
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  if (selectedUser?._id || selectedUser?.id) {
                    saveUserChanges(formData);
                  } else {
                    alert('Please use the Employee Registration page to create new users.');
                    setShowUserModal(false);
                  }
                }}
                style={{
                  background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                  color: 'white',
                  padding: '12px 24px',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '0.9375rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)'
                }}
              >
                {selectedUser?._id || selectedUser?.id ? '💾 Save Changes' : '➕ Create User'}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    );
  };

  const DeleteModal = () => (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => setShowDeleteModal(false)}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          style={{
            background: 'linear-gradient(135deg, #ffffff 0%, #f9fafb 100%)',
            padding: '32px',
            borderRadius: '24px',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
            width: '100%',
            maxWidth: '450px'
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div style={{ fontSize: '4rem', marginBottom: '16px' }}>⚠️</div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', margin: '0 0 12px 0' }}>
              Confirm Deletion
            </h3>
            <p style={{ color: '#6b7280', margin: 0, fontSize: '0.9375rem', lineHeight: '1.6' }}>
              Are you sure you want to delete user <strong style={{ color: '#111827' }}>{userToDelete?.profile?.fullName || userToDelete?.email}</strong>? This action cannot be undone.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowDeleteModal(false)}
              style={{
                backgroundColor: '#6b7280',
                color: 'white',
                padding: '12px 24px',
                border: 'none',
                borderRadius: '12px',
                fontSize: '0.9375rem',
                fontWeight: '600',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(107, 114, 128, 0.3)'
              }}
            >
              Cancel
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={confirmDelete}
              style={{
                background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
                color: 'white',
                padding: '12px 24px',
                border: 'none',
                borderRadius: '12px',
                fontSize: '0.9375rem',
                fontWeight: '600',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(220, 38, 38, 0.3)'
              }}
            >
              🗑️ Delete User
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const statCardVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.4,
        ease: "easeOut"
      }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5
      }
    },
    hover: {
      y: -5,
      scale: 1.02,
      transition: {
        duration: 0.3
      }
    }
  };

  if (loading) {
    return (
      <div style={{ maxWidth: '1600px', margin: '0 auto', padding: '80px', textAlign: 'center', background: '#f8fafc', minHeight: '100vh' }}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          style={{
            width: '60px',
            height: '60px',
            border: '4px solid #e5e7eb',
            borderTop: '4px solid #667eea',
            borderRadius: '50%',
            margin: '0 auto 24px'
          }}
        ></motion.div>
        <p style={{ color: '#6b7280', fontSize: '1.125rem', fontWeight: '500' }}>Loading users...</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1600px', margin: '0 auto', padding: '32px', background: '#f8fafc', minHeight: '100vh' }}>
      {/* Enhanced Header */}
      <motion.div 
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          borderRadius: '24px',
          padding: '40px',
          marginBottom: '32px',
          boxShadow: '0 10px 40px rgba(102, 126, 234, 0.3)',
          color: 'white',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <div style={{
          position: 'absolute',
          top: '-50%',
          right: '-10%',
          width: '500px',
          height: '500px',
          background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)',
          borderRadius: '50%'
        }}></div>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '12px' }}>
            <div style={{
              width: '70px',
              height: '70px',
              background: 'rgba(255, 255, 255, 0.2)',
              backdropFilter: 'blur(10px)',
              borderRadius: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2rem',
              border: '1px solid rgba(255, 255, 255, 0.3)'
            }}>
              👥
            </div>
            <div>
              <h1 style={{ fontSize: '2.5rem', fontWeight: '800', margin: 0, letterSpacing: '-0.5px' }}>
                User Management
              </h1>
              <p style={{ fontSize: '1.125rem', margin: '8px 0 0 0', opacity: 0.95, fontWeight: '300' }}>
                Manage all system users, roles, and permissions
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* User Statistics */}
      <UserStats />

      {/* Enhanced Filters and Search */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          background: 'white',
          borderRadius: '20px',
          padding: '28px',
          marginBottom: '32px',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
          border: '1px solid #e5e7eb'
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: '20px', alignItems: 'end', flexWrap: 'wrap' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
              🔍 Search Users
            </label>
            <input
              type="text"
              placeholder="Search by name, email, company..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '14px 18px',
                border: '2px solid #e5e7eb',
                borderRadius: '12px',
                fontSize: '0.9375rem',
                background: '#f9fafb',
                transition: 'all 0.3s ease'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#667eea';
                e.target.style.background = 'white';
                e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#e5e7eb';
                e.target.style.background = '#f9fafb';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
              🎭 Role
            </label>
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              style={{
                width: '100%',
                padding: '14px 18px',
                border: '2px solid #e5e7eb',
                borderRadius: '12px',
                fontSize: '0.9375rem',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#667eea';
                e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#e5e7eb';
                e.target.style.boxShadow = 'none';
              }}
            >
              <option value="all">All Roles</option>
              {roles.map(role => (
                <option key={role.value} value={role.value}>{role.icon} {role.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
              📊 Status
            </label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{
                width: '100%',
                padding: '14px 18px',
                border: '2px solid #e5e7eb',
                borderRadius: '12px',
                fontSize: '0.9375rem',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#667eea';
                e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#e5e7eb';
                e.target.style.boxShadow = 'none';
              }}
            >
              <option value="all">All Status</option>
              {statuses.map(status => (
                <option key={status.value} value={status.value}>{status.icon} {status.label}</option>
              ))}
            </select>
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setSearchTerm('');
              setFilterRole('all');
              setFilterStatus('all');
            }}
            style={{
              backgroundColor: '#6b7280',
              color: 'white',
              padding: '14px 20px',
              border: 'none',
              borderRadius: '12px',
              fontSize: '0.9375rem',
              fontWeight: '600',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(107, 114, 128, 0.3)',
              whiteSpace: 'nowrap'
            }}
          >
            🔄 Clear
          </motion.button>
        </div>
      </motion.div>

      {/* Users Display */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        style={{
          background: 'white',
          borderRadius: '20px',
          padding: '32px',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
          border: '1px solid #e5e7eb'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#111827', margin: 0 }}>
            👥 Users ({filteredUsers.length})
          </h2>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              alert('Please use the Employee Registration page to create new users.');
            }}
            style={{
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              color: 'white',
              padding: '12px 24px',
              border: 'none',
              borderRadius: '12px',
              fontSize: '0.9375rem',
              fontWeight: '600',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(5, 150, 105, 0.3)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            ➕ Add New User
          </motion.button>
        </div>

        {filteredUsers.length === 0 ? (
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            style={{ padding: '80px', textAlign: 'center' }}
          >
            <div style={{ fontSize: '5rem', marginBottom: '24px' }}>🔍</div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#374151', margin: '0 0 12px 0' }}>
              No users found
            </h3>
            <p style={{ color: '#6b7280', margin: 0, fontSize: '1rem' }}>
              Try adjusting your search criteria or filters
            </p>
          </motion.div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 12px' }}>
              <thead>
                <tr>
                  <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.875rem', fontWeight: '700', color: '#374151', backgroundColor: '#f9fafb', borderRadius: '12px 0 0 12px' }}>User</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.875rem', fontWeight: '700', color: '#374151', backgroundColor: '#f9fafb' }}>Role</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.875rem', fontWeight: '700', color: '#374151', backgroundColor: '#f9fafb' }}>Status</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.875rem', fontWeight: '700', color: '#374151', backgroundColor: '#f9fafb' }}>Registration</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.875rem', fontWeight: '700', color: '#374151', backgroundColor: '#f9fafb' }}>Last Login</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.875rem', fontWeight: '700', color: '#374151', backgroundColor: '#f9fafb', borderRadius: '0 12px 12px 0' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {filteredUsers.map((user, index) => (
                    <motion.tr
                      key={user._id || user.id}
                      variants={cardVariants}
                      initial="hidden"
                      animate="visible"
                      whileHover="hover"
                      style={{
                        backgroundColor: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '12px',
                        marginBottom: '12px',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)'
                      }}
                    >
                      <td style={{ padding: '20px', borderTopLeftRadius: '12px', borderBottomLeftRadius: '12px' }}>
                        <div>
                          <div style={{ fontWeight: '600', color: '#111827', fontSize: '0.9375rem', marginBottom: '4px' }}>
                            {user.profile?.fullName || user.email}
                          </div>
                          <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginBottom: '2px' }}>{user.email}</div>
                          {user.profile?.company && (
                            <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{user.profile.company}</div>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: '20px' }}>
                        <span style={{
                          background: getRoleGradient(user.role),
                          color: 'white',
                          padding: '6px 14px',
                          borderRadius: '20px',
                          fontSize: '0.75rem',
                          fontWeight: '700',
                          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)'
                        }}>
                          {getRoleLabel(user.role)}
                        </span>
                      </td>
                      <td style={{ padding: '20px' }}>
                        <span style={{
                          background: getStatusGradient(user.status),
                          color: 'white',
                          padding: '6px 14px',
                          borderRadius: '20px',
                          fontSize: '0.75rem',
                          fontWeight: '700',
                          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)'
                        }}>
                          {getStatusLabel(user.status)}
                        </span>
                      </td>
                      <td style={{ padding: '20px', fontSize: '0.875rem', color: '#374151' }}>
                        {user.registrationDate || user.registeredAt 
                          ? new Date(user.registrationDate || user.registeredAt).toLocaleDateString() 
                          : 'N/A'}
                      </td>
                      <td style={{ padding: '20px', fontSize: '0.875rem', color: '#374151' }}>
                        {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : <span style={{ color: '#9ca3af' }}>Never</span>}
                      </td>
                      <td style={{ padding: '20px', borderTopRightRadius: '12px', borderBottomRightRadius: '12px' }}>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => handleEditUser(user)}
                            style={{
                              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                              color: 'white',
                              padding: '8px 14px',
                              border: 'none',
                              borderRadius: '8px',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              cursor: 'pointer',
                              boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)'
                            }}
                          >
                            ✏️ Edit
                          </motion.button>
                          
                          {user.status === 'pending' && (
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => updateUserStatus(user._id || user.id, 'approved')}
                              style={{
                                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                color: 'white',
                                padding: '8px 14px',
                                border: 'none',
                                borderRadius: '8px',
                                fontSize: '0.75rem',
                                fontWeight: '600',
                                cursor: 'pointer',
                                boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)'
                              }}
                            >
                              ✅ Approve
                            </motion.button>
                          )}
                          
                          {(user.status === 'active' || user.status === 'approved') && (
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => updateUserStatus(user._id || user.id, 'suspended')}
                              style={{
                                background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                                color: 'white',
                                padding: '8px 14px',
                                border: 'none',
                                borderRadius: '8px',
                                fontSize: '0.75rem',
                                fontWeight: '600',
                                cursor: 'pointer',
                                boxShadow: '0 2px 8px rgba(245, 158, 11, 0.3)'
                              }}
                            >
                              🚫 Suspend
                            </motion.button>
                          )}
                          
                          {(user.status === 'suspended' || user.status === 'inactive') && (
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => updateUserStatus(user._id || user.id, 'active')}
                              style={{
                                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                color: 'white',
                                padding: '8px 14px',
                                border: 'none',
                                borderRadius: '8px',
                                fontSize: '0.75rem',
                                fontWeight: '600',
                                cursor: 'pointer',
                                boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)'
                              }}
                            >
                              ✅ Activate
                            </motion.button>
                          )}

                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => handleDeleteUser(user)}
                            style={{
                              background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
                              color: 'white',
                              padding: '8px 14px',
                              border: 'none',
                              borderRadius: '8px',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              cursor: 'pointer',
                              boxShadow: '0 2px 8px rgba(220, 38, 38, 0.3)'
                            }}
                          >
                            🗑️ Delete
                          </motion.button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* Modals */}
      {showUserModal && <UserModal />}
      {showDeleteModal && <DeleteModal />}
    </div>
  );
};

export default UserManagement;
