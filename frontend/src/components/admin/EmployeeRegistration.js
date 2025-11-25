import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';

const EmployeeRegistration = () => {
  const { user } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [showRegistrationForm, setShowRegistrationForm] = useState(false);
  const [employeeData, setEmployeeData] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'purchasing_officer',
    department: '',
    company: '',
    phone: '',
    address: '',
    status: 'active'
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');

  const roles = [
    { value: 'purchasing_officer', label: 'Purchasing Officer', icon: '📝', color: '#059669' },
    { value: 'finance_officer', label: 'Finance Officer', icon: '💰', color: '#d97706' },
    { value: 'tender_committee', label: 'Tender Committee', icon: '⭐', color: '#7c3aed' },
    { value: 'technical_evaluator', label: 'Technical Evaluator', icon: '🔧', color: '#0369a1' },
    { value: 'admin', label: 'Administrator', icon: '👑', color: '#dc2626' }
  ];

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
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
        setEmployees(result.data);
      } else {
        console.error('Error fetching employees:', result.message);
        setEmployees([]);
      }
    } catch (error) {
      console.error('Error fetching employees:', error);
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  const submitRegistration = async (e) => {
    e.preventDefault();
    
    if (!employeeData.password || employeeData.password.length < 6) {
      alert('❌ Password must be at least 6 characters long');
      return;
    }

    if (!employeeData.fullName || !employeeData.email || !employeeData.company) {
      alert('❌ Please fill in all required fields (Full Name, Email, Company)');
      return;
    }

    setSubmitting(true);
    
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const normalizedRole = employeeData.role === 'purchase_officer' ? 'purchasing_officer' : employeeData.role;

      const requestBody = {
        email: employeeData.email,
        password: employeeData.password,
        role: normalizedRole,
        status: employeeData.status,
        profile: {
          fullName: employeeData.fullName,
          company: employeeData.company,
          department: employeeData.department || '',
          phone: employeeData.phone || '',
          address: employeeData.address || ''
        },
        registeredAt: new Date().toISOString()
      };

      const response = await fetch('http://localhost:5000/api/users', {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody)
      });

      const result = await response.json();
      
      if (!response.ok || !result.success) {
        let errorMessage = result.error || result.message || 'Unknown error occurred';
        
        if (result.error && typeof result.error === 'string') {
          if (result.error.includes('duplicate key') || result.error.includes('already exists')) {
            errorMessage = 'An employee with this email already exists. Please use a different email address or check the user list to see existing employees.';
          } else if (result.error.includes('validation failed')) {
            errorMessage = 'Validation error: ' + result.error;
          } else if (result.error.includes('required')) {
            errorMessage = 'Missing required fields: ' + result.error;
          }
        }
        
        if (errorMessage.includes('already exists')) {
          alert(`❌ ${errorMessage}\n\nPlease use a different email address.\n\nIf this is the same person, you can find them in the employees list below.`);
        } else {
          alert(`❌ ${errorMessage}`);
        }
        return;
      }
      
      // Persist created user locally for mock login to pick correct role
      try {
        const createdUsersRaw = localStorage.getItem('wsu_created_users');
        const createdUsers = createdUsersRaw ? JSON.parse(createdUsersRaw) : [];
        const entry = {
          email: employeeData.email,
          password: employeeData.password,
          role: normalizedRole,
          profile: {
            fullName: employeeData.fullName,
            company: employeeData.company,
            department: employeeData.department || ''
          }
        };
        const updated = Array.isArray(createdUsers) ? [...createdUsers.filter(u => u.email !== entry.email), entry] : [entry];
        localStorage.setItem('wsu_created_users', JSON.stringify(updated));
      } catch (e) {
        console.warn('Failed to save created user locally:', e);
      }

      alert('✅ Employee registered successfully!');
      setShowRegistrationForm(false);
      setEmployeeData({
        fullName: '',
        email: '',
        password: '',
        role: 'purchasing_officer',
        department: '',
        company: '',
        phone: '',
        address: '',
        status: 'active'
      });
      await fetchEmployees();
    } catch (error) {
      console.error('Error registering employee:', error);
      alert('❌ Failed to register employee. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const updateEmployeeStatus = async (employeeId, newStatus) => {
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`http://localhost:5000/api/users/${employeeId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status: newStatus })
      });

      const result = await response.json();
      
      if (result.success) {
        alert(`✅ Employee status updated to ${newStatus}!`);
        await fetchEmployees();
      } else {
        alert(`❌ Failed to update status: ${result.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error updating employee status:', error);
      alert('❌ Failed to update status. Please try again.');
    }
  };

  const getRoleColor = (role) => {
    const roleObj = roles.find(r => r.value === role);
    return roleObj ? roleObj.color : '#6b7280';
  };

  const getRoleGradient = (role) => {
    const gradients = {
      purchasing_officer: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
      finance_officer: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
      tender_committee: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
      technical_evaluator: 'linear-gradient(135deg, #0369a1 0%, #075985 100%)',
      admin: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)'
    };
    return gradients[role] || 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)';
  };

  const getRoleIcon = (role) => {
    const roleObj = roles.find(r => r.value === role);
    return roleObj ? roleObj.icon : '👤';
  };

  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = searchTerm === '' || 
      (emp.profile?.fullName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (emp.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (emp.profile?.company || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === 'all' || emp.role === filterRole;
    return matchesSearch && matchesRole;
  });

  const stats = {
    total: employees.length,
    active: employees.filter(e => e.status === 'active' || e.status === 'approved').length,
    inactive: employees.filter(e => e.status === 'inactive' || e.status === 'suspended').length,
    byRole: employees.reduce((acc, emp) => {
      acc[emp.role] = (acc[emp.role] || 0) + 1;
      return acc;
    }, {})
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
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

  return (
    <div style={{ padding: '32px', maxWidth: '1600px', margin: '0 auto', background: '#f8fafc', minHeight: '100vh' }}>
      {/* Enhanced Header */}
      <motion.div 
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        style={{
          background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
          borderRadius: '24px',
          padding: '40px',
          marginBottom: '32px',
          boxShadow: '0 10px 40px rgba(5, 150, 105, 0.3)',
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
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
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
                Employee Registration
              </h1>
              <p style={{ fontSize: '1.125rem', margin: '8px 0 0 0', opacity: 0.95, fontWeight: '300' }}>
                Register internal staff members only. Bidders should register themselves.
              </p>
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowRegistrationForm(true)}
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              backdropFilter: 'blur(10px)',
              color: 'white',
              padding: '14px 28px',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '12px',
              fontSize: '0.9375rem',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.target.style.background = 'rgba(255, 255, 255, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'rgba(255, 255, 255, 0.2)';
            }}
          >
            ➕ Register New Employee
          </motion.button>
        </div>
      </motion.div>

      {/* Statistics Cards */}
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
        <motion.div
          variants={cardVariants}
          whileHover={{ scale: 1.05, y: -5 }}
          style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            padding: '28px',
            borderRadius: '20px',
            boxShadow: '0 10px 30px rgba(102, 126, 234, 0.3)',
            color: 'white',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '100px', height: '100px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }}></div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
            <div>
              <div style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '8px' }}>{stats.total}</div>
              <div style={{ fontSize: '1rem', opacity: 0.95, fontWeight: '500' }}>Total Employees</div>
            </div>
            <div style={{ fontSize: '3rem', opacity: 0.3 }}>👥</div>
          </div>
        </motion.div>

        <motion.div
          variants={cardVariants}
          whileHover={{ scale: 1.05, y: -5 }}
          style={{
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            padding: '28px',
            borderRadius: '20px',
            boxShadow: '0 10px 30px rgba(16, 185, 129, 0.3)',
            color: 'white',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '100px', height: '100px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }}></div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
            <div>
              <div style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '8px' }}>{stats.active}</div>
              <div style={{ fontSize: '1rem', opacity: 0.95, fontWeight: '500' }}>Active Employees</div>
            </div>
            <div style={{ fontSize: '3rem', opacity: 0.3 }}>✅</div>
          </div>
        </motion.div>

        <motion.div
          variants={cardVariants}
          whileHover={{ scale: 1.05, y: -5 }}
          style={{
            background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
            padding: '28px',
            borderRadius: '20px',
            boxShadow: '0 10px 30px rgba(239, 68, 68, 0.3)',
            color: 'white',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '100px', height: '100px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }}></div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
            <div>
              <div style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '8px' }}>{stats.inactive}</div>
              <div style={{ fontSize: '1rem', opacity: 0.95, fontWeight: '500' }}>Inactive Employees</div>
            </div>
            <div style={{ fontSize: '3rem', opacity: 0.3 }}>⚫</div>
          </div>
        </motion.div>
      </motion.div>

      {/* Role Distribution */}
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
        <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', margin: '0 0 20px 0' }}>
          📊 Role Distribution
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
          {Object.entries(stats.byRole).map(([role, count]) => {
            const roleObj = roles.find(r => r.value === role);
            return (
              <motion.div
                key={role}
                whileHover={{ scale: 1.05, y: -5 }}
                style={{
                  background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
                  padding: '20px',
                  borderRadius: '16px',
                  border: `2px solid ${getRoleColor(role)}20`,
                  textAlign: 'center',
                  transition: 'all 0.3s ease'
                }}
              >
                <div style={{ fontSize: '2rem', marginBottom: '8px' }}>{getRoleIcon(role)}</div>
                <div style={{ fontSize: '1.75rem', fontWeight: '800', color: getRoleColor(role), marginBottom: '8px' }}>{count}</div>
                <div style={{ fontSize: '0.8125rem', color: '#6b7280', fontWeight: '600', textTransform: 'capitalize' }}>
                  {roleObj ? roleObj.label : role.replace('_', ' ')}
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* Registration Form Modal */}
      <AnimatePresence>
        {showRegistrationForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowRegistrationForm(false)}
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
                width: '90%',
                maxWidth: '700px',
                maxHeight: '90vh',
                overflowY: 'auto'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
                <h2 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#111827', margin: 0 }}>
                  ➕ Register New Employee
                </h2>
                <motion.button
                  whileHover={{ scale: 1.1, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setShowRegistrationForm(false)}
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
                    borderRadius: '10px'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#f3f4f6'}
                  onMouseLeave={(e) => e.target.style.background = 'transparent'}
                >
                  ✕
                </motion.button>
              </div>
              
              <form onSubmit={submitRegistration}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                      👤 Full Name *
                    </label>
                    <input
                      type="text"
                      value={employeeData.fullName}
                      onChange={(e) => setEmployeeData({ ...employeeData, fullName: e.target.value })}
                      required
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        border: '2px solid #e5e7eb',
                        borderRadius: '12px',
                        fontSize: '0.9375rem',
                        transition: 'all 0.3s ease'
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = '#059669';
                        e.target.style.boxShadow = '0 0 0 3px rgba(5, 150, 105, 0.1)';
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = '#e5e7eb';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                      📧 Email *
                    </label>
                    <input
                      type="email"
                      value={employeeData.email}
                      onChange={(e) => setEmployeeData({ ...employeeData, email: e.target.value })}
                      required
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        border: '2px solid #e5e7eb',
                        borderRadius: '12px',
                        fontSize: '0.9375rem',
                        transition: 'all 0.3s ease'
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = '#059669';
                        e.target.style.boxShadow = '0 0 0 3px rgba(5, 150, 105, 0.1)';
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = '#e5e7eb';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                    🔒 Password * (minimum 6 characters)
                  </label>
                  <input
                    type="password"
                    value={employeeData.password}
                    onChange={(e) => setEmployeeData({ ...employeeData, password: e.target.value })}
                    required
                    minLength={6}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '2px solid #e5e7eb',
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      transition: 'all 0.3s ease'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#059669';
                      e.target.style.boxShadow = '0 0 0 3px rgba(5, 150, 105, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                      🎭 Role *
                    </label>
                    <select
                      value={employeeData.role}
                      onChange={(e) => setEmployeeData({ ...employeeData, role: e.target.value })}
                      required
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
                        e.target.style.borderColor = '#059669';
                        e.target.style.boxShadow = '0 0 0 3px rgba(5, 150, 105, 0.1)';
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
                    <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '4px 0 0 0' }}>
                      Note: Bidders must register themselves.
                    </p>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                      🏢 Department *
                    </label>
                    <input
                      type="text"
                      value={employeeData.department}
                      onChange={(e) => setEmployeeData({ ...employeeData, department: e.target.value })}
                      required
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        border: '2px solid #e5e7eb',
                        borderRadius: '12px',
                        fontSize: '0.9375rem',
                        transition: 'all 0.3s ease'
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = '#059669';
                        e.target.style.boxShadow = '0 0 0 3px rgba(5, 150, 105, 0.1)';
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = '#e5e7eb';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                      🏢 Company *
                    </label>
                    <input
                      type="text"
                      value={employeeData.company}
                      onChange={(e) => setEmployeeData({ ...employeeData, company: e.target.value })}
                      required
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        border: '2px solid #e5e7eb',
                        borderRadius: '12px',
                        fontSize: '0.9375rem',
                        transition: 'all 0.3s ease'
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = '#059669';
                        e.target.style.boxShadow = '0 0 0 3px rgba(5, 150, 105, 0.1)';
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = '#e5e7eb';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                      📞 Phone
                    </label>
                    <input
                      type="tel"
                      value={employeeData.phone}
                      onChange={(e) => setEmployeeData({ ...employeeData, phone: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        border: '2px solid #e5e7eb',
                        borderRadius: '12px',
                        fontSize: '0.9375rem',
                        transition: 'all 0.3s ease'
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = '#059669';
                        e.target.style.boxShadow = '0 0 0 3px rgba(5, 150, 105, 0.1)';
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = '#e5e7eb';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                    📍 Address
                  </label>
                  <textarea
                    value={employeeData.address}
                    onChange={(e) => setEmployeeData({ ...employeeData, address: e.target.value })}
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
                      e.target.style.borderColor = '#059669';
                      e.target.style.boxShadow = '0 0 0 3px rgba(5, 150, 105, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>

                <div style={{ marginBottom: '24px' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                    📊 Status
                  </label>
                  <select
                    value={employeeData.status}
                    onChange={(e) => setEmployeeData({ ...employeeData, status: e.target.value })}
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
                      e.target.style.borderColor = '#059669';
                      e.target.style.boxShadow = '0 0 0 3px rgba(5, 150, 105, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.boxShadow = 'none';
                    }}
                  >
                    <option value="active">✅ Active</option>
                    <option value="inactive">⚫ Inactive</option>
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', borderTop: '2px solid #e5e7eb', paddingTop: '24px' }}>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowRegistrationForm(false)}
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
                    type="submit"
                    disabled={submitting}
                    whileHover={!submitting ? { scale: 1.05 } : {}}
                    whileTap={!submitting ? { scale: 0.95 } : {}}
                    style={{
                      background: submitting ? '#9ca3af' : 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                      color: 'white',
                      padding: '12px 24px',
                      border: 'none',
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      fontWeight: '600',
                      cursor: submitting ? 'not-allowed' : 'pointer',
                      boxShadow: submitting ? 'none' : '0 4px 12px rgba(5, 150, 105, 0.3)'
                    }}
                  >
                    {submitting ? '⏳ Registering...' : '✅ Register Employee'}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Enhanced Search and Filter */}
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
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: '20px', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
              🔍 Search Employees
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
                e.target.style.borderColor = '#059669';
                e.target.style.background = 'white';
                e.target.style.boxShadow = '0 0 0 3px rgba(5, 150, 105, 0.1)';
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
              🎭 Filter by Role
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
                e.target.style.borderColor = '#059669';
                e.target.style.boxShadow = '0 0 0 3px rgba(5, 150, 105, 0.1)';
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
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setSearchTerm('');
              setFilterRole('all');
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

      {/* Employees List */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        id="employees-list"
        style={{
          background: 'white',
          borderRadius: '20px',
          padding: '32px',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
          border: '1px solid #e5e7eb'
        }}
      >
        <h3 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#111827', margin: '0 0 24px 0' }}>
          👥 Registered Employees ({filteredEmployees.length})
        </h3>
        
        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px', color: '#6b7280' }}>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              style={{
                width: '60px',
                height: '60px',
                border: '4px solid #e5e7eb',
                borderTop: '4px solid #059669',
                borderRadius: '50%',
                margin: '0 auto 24px'
              }}
            ></motion.div>
            <p style={{ fontSize: '1.125rem', fontWeight: '500' }}>Loading employees...</p>
          </div>
        ) : filteredEmployees.length === 0 ? (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            style={{ textAlign: 'center', padding: '80px', color: '#6b7280' }}
          >
            <div style={{ fontSize: '5rem', marginBottom: '24px' }}>👥</div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#374151', margin: '0 0 12px 0' }}>
              No employees found
            </h3>
            <p style={{ fontSize: '1rem' }}>Click "Register New Employee" to get started.</p>
          </motion.div>
        ) : (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            style={{ display: 'grid', gap: '20px' }}
          >
            {filteredEmployees.map((employee) => (
              <motion.div
                key={employee._id}
                variants={cardVariants}
                whileHover="hover"
                style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: '20px',
                  padding: '24px',
                  background: 'linear-gradient(135deg, #ffffff 0%, #f9fafb 100%)',
                  boxShadow: '0 4px 15px rgba(0, 0, 0, 0.08)',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
                    <div style={{
                      width: '60px',
                      height: '60px',
                      background: getRoleGradient(employee.role),
                      borderRadius: '16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.75rem',
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
                    }}>
                      {getRoleIcon(employee.role)}
                    </div>
                    <div style={{ flex: 1 }}>
                      <h4 style={{ fontSize: '1.125rem', fontWeight: '700', color: '#111827', margin: '0 0 6px 0' }}>
                        {employee.profile?.fullName || employee.fullName}
                      </h4>
                      <p style={{ fontSize: '0.8125rem', color: '#6b7280', margin: '0 0 4px 0' }}>
                        {employee.email}
                      </p>
                      <p style={{ fontSize: '0.75rem', color: '#9ca3af', margin: 0 }}>
                        {employee.profile?.department || employee.department} • {employee.profile?.company || employee.company}
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{
                      background: getRoleGradient(employee.role),
                      color: 'white',
                      padding: '8px 16px',
                      borderRadius: '20px',
                      fontSize: '0.75rem',
                      fontWeight: '700',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)'
                    }}>
                      {getRoleIcon(employee.role)} {(employee.role || '').replace('_', ' ')}
                    </span>
                    <span style={{
                      background: employee.status === 'active' || employee.status === 'approved' 
                        ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' 
                        : 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)',
                      color: 'white',
                      padding: '8px 16px',
                      borderRadius: '20px',
                      fontSize: '0.75rem',
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)'
                    }}>
                      {employee.status}
                    </span>
                  </div>
                </div>
                
                {(employee.profile?.phone || employee.phone) && (
                  <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>📞</span> {employee.profile?.phone || employee.phone}
                  </div>
                )}
                
                {(employee.profile?.address || employee.address) && (
                  <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>📍</span> {employee.profile?.address || employee.address}
                  </div>
                )}
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '0.8125rem', color: '#9ca3af' }}>
                    Registered: {employee.registeredAt || employee.createdAt ? new Date(employee.registeredAt || employee.createdAt).toLocaleDateString() : 'N/A'}
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      const newStatus = (employee.status === 'active' || employee.status === 'approved') ? 'inactive' : 'active';
                      updateEmployeeStatus(employee._id, newStatus);
                    }}
                    style={{
                      background: (employee.status === 'active' || employee.status === 'approved') 
                        ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' 
                        : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                      color: 'white',
                      padding: '10px 20px',
                      border: 'none',
                      borderRadius: '10px',
                      fontSize: '0.8125rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
                    }}
                  >
                    {(employee.status === 'active' || employee.status === 'approved') ? '🚫 Deactivate' : '✅ Activate'}
                  </motion.button>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default EmployeeRegistration;
