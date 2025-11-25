import React, { useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const Layout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  const isActive = (path) => {
    if (path === '/dashboard') {
      return location.pathname === '/dashboard';
    }
    return location.pathname.startsWith(path);
  };

  const getNavItems = () => {
    const baseItems = [
      { path: '/dashboard', label: 'Dashboard', icon: '📊', roles: ['admin', 'purchasing_officer', 'finance_officer', 'tender_committee', 'technical_evaluator', 'bidder'] },
      { path: '/dashboard/tenders', label: 'Browse Tenders', icon: '📋', roles: ['admin', 'purchasing_officer', 'finance_officer', 'tender_committee', 'technical_evaluator', 'bidder'] },
    ];

    // Bidder specific items (based on use case diagram)
    if (user?.role === 'bidder') {
      baseItems.push(
        { path: '/dashboard/my-bids', label: 'My Bids', icon: '💼', roles: ['bidder'] },
        { path: '/dashboard/complaints', label: 'Submit Complaint', icon: '📝', roles: ['bidder'] },
        { path: '/dashboard/payments', label: 'Make Payment', icon: '💳', roles: ['bidder'] },
        { path: '/dashboard/download-documents', label: 'Download Documents', icon: '📁', roles: ['bidder'] }
      );
    }

    // Purchase Officer specific items
    if (user?.role === 'purchasing_officer') {
      baseItems.push(
        { path: '/dashboard/create-tender', label: 'Create Tender', icon: '📝', roles: ['purchasing_officer'] },
        { path: '/dashboard/manage-tenders', label: 'Manage Tenders', icon: '⚙️', roles: ['purchasing_officer'] },
        { path: '/dashboard/tender-lifecycle', label: 'Tender Lifecycle', icon: '🔄', roles: ['purchasing_officer'] },
        // Complaint management removed from admin; link removed for purchasing officer
      );
    }

    // Tender Committee specific items ✅ (updated version)
    if (user?.role === 'tender_committee') {
      baseItems.push(
        { path: '/dashboard/committee-dashboard', label: 'Evaluation Dashboard', icon: '📊', roles: ['tender_committee'] },
        { path: '/dashboard/evaluations', label: 'Bid Evaluation', icon: '⭐', roles: ['tender_committee'] },
        { path: '/dashboard/bid-comparison', label: 'Bid Comparison', icon: '📋', roles: ['tender_committee'] },
        { path: '/dashboard/financial-reports', label: 'Financial Reports', icon: '📈', roles: ['tender_committee'] }
      );
    }

    // Finance Officer specific items
    if (user?.role === 'finance_officer') {
      baseItems.push(
        { path: '/dashboard/financial-review', label: 'Financial Review', icon: '💰', roles: ['finance_officer'] }
      );
    }
    // Technical Evaluator specific items
    if (user?.role === 'technical_evaluator') {
      baseItems.push(
        { path: '/dashboard/technical-dashboard', label: 'Tech Dashboard', icon: '💻', roles: ['technical_evaluator'] },
        { path: '/dashboard/physical-inspection', label: 'Physical Inspection', icon: '🏥', roles: ['technical_evaluator'] },
        { path: '/dashboard/technical-evaluation', label: 'Technical Eval', icon: '🔧', roles: ['technical_evaluator'] }
      );
    }

    // Admin specific items
    if (user?.role === 'admin') {
      baseItems.push(
        { path: '/dashboard/admin', label: 'Admin Dashboard', icon: '👑', roles: ['admin'] },
        { path: '/dashboard/admin/users', label: 'User Management', icon: '👥', roles: ['admin'] },
        { path: '/dashboard/admin/employees', label: 'Employee Registration', icon: '👤', roles: ['admin'] },
        { path: '/dashboard/admin/bidder-approvals', label: 'Bidder Approvals', icon: '✅', roles: ['admin'] }
      );
    }

    return baseItems.filter(item => item.roles.includes(user?.role));
  };

  const NavItem = ({ item }) => (
    <Link
      to={item.path}
      onClick={() => setMobileMenuOpen(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        color: isActive(item.path) ? '#2563eb' : '#374151',
        textDecoration: 'none',
        fontSize: '0.875rem',
        fontWeight: '500',
        padding: '12px 16px',
        borderRadius: '8px',
        backgroundColor: isActive(item.path) ? '#eff6ff' : 'transparent',
        border: isActive(item.path) ? '1px solid #dbeafe' : '1px solid transparent',
        transition: 'all 0.2s ease-in-out',
        marginBottom: '4px'
      }}
      onMouseEnter={(e) => {
        if (!isActive(item.path)) {
          e.target.style.backgroundColor = '#f8fafc';
          e.target.style.borderColor = '#e2e8f0';
        }
      }}
      onMouseLeave={(e) => {
        if (!isActive(item.path)) {
          e.target.style.backgroundColor = 'transparent';
          e.target.style.borderColor = 'transparent';
        }
      }}
    >
      <span style={{ fontSize: '1.1rem' }}>{item.icon}</span>
      <span>{item.label}</span>
    </Link>
  );

  const UserRoleBadge = ({ role }) => {
    const roleConfig = {
      admin: { color: '#dc2626', label: 'Administrator', icon: '👑' },
      purchasing_officer: { color: '#059669', label: 'Purchase Officer', icon: '📝' },
      finance_officer: { color: '#d97706', label: 'Finance Officer', icon: '💰' },
      tender_committee: { color: '#7c3aed', label: 'Tender Committee', icon: '⭐' },
      technical_evaluator: { color: '#0369a1', label: 'Technical Evaluator', icon: '🔧' },
      bidder: { color: '#2563eb', label: 'Bidder/Vendor', icon: '🏢' }
    };

    const config = roleConfig[role] || { color: '#6b7280', label: role, icon: '👤' };

    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        backgroundColor: `${config.color}15`,
        color: config.color,
        padding: '4px 8px',
        borderRadius: '12px',
        fontSize: '0.75rem',
        fontWeight: '500',
        border: `1px solid ${config.color}30`
      }}>
        <span>{config.icon}</span>
        <span>{config.label}</span>
      </div>
    );
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      backgroundColor: '#f8fafc',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Header */}
      <header style={{
        backgroundColor: 'white',
        borderBottom: '1px solid #e2e8f0',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{
          maxWidth: '1400px',
          margin: '0 auto',
          padding: '0 20px'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            height: '70px'
          }}>
            {/* Logo and Mobile Menu */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
              {/* Mobile Menu Button */}
              <button
                onClick={toggleMobileMenu}
                style={{
                  display: 'none',
                  backgroundColor: 'transparent',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  color: '#374151',
                  padding: '8px',
                  borderRadius: '6px'
                }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = '#f3f4f6';
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = 'transparent';
                }}
              >
                ☰
              </button>

              {/* Logo */}
              <Link to="/" style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                textDecoration: 'none',
                color: '#1e293b'
              }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  backgroundColor: '#2563eb',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.25rem',
                  color: 'white',
                  fontWeight: 'bold'
                }}>
                  🏛️
                </div>
                <div>
                  <div style={{
                    fontSize: '1.25rem',
                    fontWeight: 'bold',
                    color: '#2563eb',
                    lineHeight: '1.2'
                  }}>
                    WSU Tendering
                  </div>
                  <div style={{
                    fontSize: '0.75rem',
                    color: '#6b7280',
                    fontWeight: '500'
                  }}>
                    Management System
                  </div>
                </div>
              </Link>
            </div>

            {/* Desktop Navigation */}
            <nav style={{ display: 'flex', gap: '8px' }}>
              {getNavItems().map((item, index) => (
                <NavItem key={index} item={item} />
              ))}
            </nav>

            {/* User Info + Logout */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ 
                display: 'flex', alignItems: 'center', gap: '12px',
                padding: '8px 12px', borderRadius: '8px',
                backgroundColor: '#f8fafc', border: '1px solid #e2e8f0'
              }}>
                <div style={{
                  width: '40px', height: '40px',
                  backgroundColor: '#2563eb', borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'white', fontWeight: 'bold', fontSize: '1rem'
                }}>
                  {user?.profile?.fullName?.charAt(0) || 'U'}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#1e293b' }}>
                    {user?.profile?.fullName}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    {user?.profile?.company}
                  </div>
                  <UserRoleBadge role={user?.role} />
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                    Role: {user?.role}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
                    Email: {user?.email}
                  </div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                style={{
                  backgroundColor: '#ef4444',
                  color: 'white',
                  padding: '10px 16px',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <span>🚪</span>
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{
        flex: 1,
        maxWidth: '1400px',
        margin: '0 auto',
        padding: '32px 20px',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
