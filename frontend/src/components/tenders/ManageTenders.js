import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { FaFileAlt, FaClock, FaCheckCircle, FaTimesCircle, FaCalendarAlt, FaUsers, FaDollarSign, FaFilter, FaPlus } from 'react-icons/fa';
import { FiEdit, FiTrash2, FiMoreVertical } from 'react-icons/fi';
import { IoMdRefresh } from 'react-icons/io';

const ManageTenders = () => {
  const { user } = useAuth();
  const [tenders, setTenders] = useState([]);
  const [filter, setFilter] = useState('all');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [tenderToCancel, setTenderToCancel] = useState(null);
  const [showExtendModal, setShowExtendModal] = useState(false);
  const [tenderToExtend, setTenderToExtend] = useState(null);
  const [newEndDate, setNewEndDate] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTenders();
  }, []);

  const parseJsonSafe = async (res) => {
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      try {
        return await res.json();
      } catch (e) {
        return { success: false, message: 'Invalid JSON response' };
      }
    }
    const text = await res.text();
    return { success: false, message: text?.slice(0, 200) || res.statusText };
  };

  // Helper: try multiple endpoints to update tender status
  const updateTenderStatus = async (tenderId, targetStatus) => {
    const token = localStorage.getItem('token');
    const headers = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    };

    // 1) Preferred explicit endpoints
    const explicitEndpoint = targetStatus === 'closed' ?
      `http://localhost:5000/api/tenders/${tenderId}/close` :
      `http://localhost:5000/api/tenders/${tenderId}/open`;
    let res = await fetch(explicitEndpoint, { method: 'POST', headers });
    if (res.status !== 404) return parseJsonSafe(res);

    // 2) Fallback: generic status endpoint (common pattern)
    res = await fetch(`http://localhost:5000/api/tenders/${tenderId}/status`, {
      method: 'PATCH', headers, body: JSON.stringify({ status: targetStatus })
    });
    if (res.status !== 404) return parseJsonSafe(res);

    // 3) Fallback: PATCH tender by id with status
    res = await fetch(`http://localhost:5000/api/tenders/${tenderId}`, {
      method: 'PATCH', headers, body: JSON.stringify({ status: targetStatus })
    });
    return parseJsonSafe(res);
  };

  const fetchTenders = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/tenders', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await parseJsonSafe(response);
      if (data.success) {
        setTenders(data.data);
      }
    } catch (error) {
      console.error('Error fetching tenders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenTender = async (tenderId) => {
    try {
      const result = await updateTenderStatus(tenderId, 'open');
      if (result && result.success === false) throw new Error(result.message || 'Failed to open tender');
      alert(`✅ Tender ${tenderId} has been opened for bidding`);
      fetchTenders();
    } catch (error) {
      alert(error.message || 'Failed to open tender');
    }
  };

  const handleCloseTender = async (tenderId) => {
    try {
      const result = await updateTenderStatus(tenderId, 'closed');
      if (result.success === false) throw new Error(result.message || 'Failed to close tender');
      alert(`✅ Tender ${tenderId} has been closed`);
      fetchTenders();
    } catch (error) {
      alert(error.message || 'Failed to close tender');
    }
  };

  const handleExtendTenderClick = (tenderId) => {
    const tender = tenders.find(t => t._id === tenderId);
    setTenderToExtend(tender);
    setNewEndDate(tender.closingDate ? tender.closingDate.split('T')[0] : '');
    setShowExtendModal(true);
  };

  const handleExtendTender = async () => {
    if (tenderToExtend && newEndDate) {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`http://localhost:5000/api/tenders/${tenderToExtend._id}/extend`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` })
          },
          body: JSON.stringify({ newClosingDate: newEndDate })
        });
        const result = await parseJsonSafe(res);
        if (!res.ok || result.success === false) throw new Error(result.message || 'Failed to extend tender');
        alert(`✅ Tender deadline extended to ${newEndDate}`);
      setShowExtendModal(false);
      setTenderToExtend(null);
      setNewEndDate('');
        fetchTenders();
      } catch (error) {
        alert(error.message || 'Failed to extend tender');
      }
    }
  };

  const handleCancelTenderClick = (tenderId) => {
    const tender = tenders.find(t => t._id === tenderId);
    setTenderToCancel(tender);
    setShowCancelModal(true);
  };

  const handleCancelTender = async () => {
    if (tenderToCancel) {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`http://localhost:5000/api/tenders/${tenderToCancel._id}/cancel`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` })
          },
          body: JSON.stringify({ reason: 'Cancelled by purchasing officer' })
        });
        const result = await parseJsonSafe(res);
        if (!res.ok || result.success === false) throw new Error(result.message || 'Failed to cancel tender');
        alert(`✅ Tender has been cancelled`);
      setShowCancelModal(false);
      setTenderToCancel(null);
        fetchTenders();
      } catch (error) {
        alert(error.message || 'Failed to cancel tender');
      }
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      draft: '#8b5cf6',
      published: '#10b981',
      upcoming: '#3b82f6',
      open: '#f59e0b',
      closed: '#ef4444',
      cancelled: '#6b7280'
    };
    return colors[status] || '#6b7280';
  };

  const getStatusIcon = (status) => {
    const icons = {
      draft: <FaFileAlt />,
      published: <FaCheckCircle />,
      upcoming: <FaClock />,
      open: <FaCheckCircle />,
      closed: <FaTimesCircle />,
      cancelled: <FaTimesCircle />
    };
    return icons[status] || <FaFileAlt />;
  };

  const filteredTenders = tenders.filter(tender => 
    filter === 'all' || tender.status === filter
  );

  // Statistics
  const stats = {
    total: tenders.length,
    published: tenders.filter(t => t.status === 'published').length,
    open: tenders.filter(t => t.status === 'open').length,
    closed: tenders.filter(t => t.status === 'closed').length
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      style={{ maxWidth: '1400px', margin: '0 auto', padding: '24px' }}
    >
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '32px',
          borderRadius: '20px',
          boxShadow: '0 20px 60px rgba(102, 126, 234, 0.3)',
          color: 'white'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h1 style={{ fontSize: '32px', fontWeight: 'bold', margin: '0 0 8px 0' }}>
                📋 Manage Tenders
              </h1>
              <p style={{ fontSize: '16px', opacity: 0.9, margin: 0 }}>
                Control your tender lifecycle with powerful tools
              </p>
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={fetchTenders}
              style={{
                background: 'rgba(255, 255, 255, 0.2)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                color: 'white',
                padding: '12px 24px',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <IoMdRefresh /> Refresh
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* Statistics Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '32px' }}>
        {[
          { label: 'Total Tenders', value: stats.total, color: '#667eea', icon: <FaFileAlt /> },
          { label: 'Published', value: stats.published, color: '#10b981', icon: <FaCheckCircle /> },
          { label: 'Open', value: stats.open, color: '#f59e0b', icon: <FaClock /> },
          { label: 'Closed', value: stats.closed, color: '#ef4444', icon: <FaTimesCircle /> }
        ].map((stat, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.1 }}
            whileHover={{ scale: 1.05, y: -5 }}
            style={{
              background: 'white',
              padding: '24px',
              borderRadius: '16px',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
              border: `2px solid ${stat.color}20`,
              display: 'flex',
              alignItems: 'center',
              gap: '16px'
            }}
          >
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              background: `linear-gradient(135deg, ${stat.color} 0%, ${stat.color}dd 100%)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: '24px'
            }}>
              {stat.icon}
            </div>
            <div>
              <div style={{ fontSize: '32px', fontWeight: 'bold', color: stat.color }}>
                {stat.value}
              </div>
              <div style={{ fontSize: '14px', color: '#6b7280', fontWeight: '500' }}>
                {stat.label}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        style={{
          background: 'white',
          padding: '20px',
          borderRadius: '16px',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
          marginBottom: '24px'
        }}
      >
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <FaFilter style={{ color: '#6b7280', fontSize: '20px' }} />
          {['all', 'published', 'open', 'closed', 'cancelled'].map((status, idx) => (
            <motion.button
              key={status}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setFilter(status)}
              style={{
                background: filter === status ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'white',
                color: filter === status ? 'white' : '#6b7280',
                padding: '10px 20px',
                border: `2px solid ${filter === status ? '#667eea' : '#e5e7eb'}`,
                borderRadius: '10px',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                textTransform: 'capitalize',
                transition: 'all 0.3s ease'
              }}
            >
              {status === 'all' ? 'All' : status}
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* Tenders List */}
      <AnimatePresence>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px' }}>
    <div style={{
              width: '48px',
              height: '48px',
              border: '4px solid #e5e7eb',
              borderTop: '4px solid #667eea',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto'
            }}></div>
            <p style={{ color: '#6b7280', marginTop: '16px' }}>Loading tenders...</p>
          </div>
        ) : filteredTenders.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              background: 'white',
              padding: '60px',
              borderRadius: '16px',
              textAlign: 'center'
            }}
          >
            <div style={{ fontSize: '64px', marginBottom: '16px' }}>📭</div>
            <h3 style={{ fontSize: '20px', fontWeight: '600', color: '#111827', margin: '0 0 8px 0' }}>
              No Tenders Found
            </h3>
            <p style={{ color: '#6b7280' }}>Get started by creating your first tender</p>
          </motion.div>
        ) : (
          filteredTenders.map((tender, idx) => (
            <motion.div
              key={tender._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              whileHover={{ scale: 1.01, y: -5 }}
              style={{
                background: 'white',
                padding: '24px',
                borderRadius: '16px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
                border: '1px solid #e5e7eb',
                marginBottom: '16px'
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '20px', alignItems: 'start' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                    <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#111827', margin: 0 }}>
                      {tender.title}
                    </h3>
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      style={{
                        background: getStatusColor(tender.status),
                        color: 'white',
                        padding: '6px 16px',
                        borderRadius: '20px',
                        fontSize: '12px',
                        fontWeight: '600',
                        textTransform: 'uppercase',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      {getStatusIcon(tender.status)} {tender.status}
                    </motion.span>
                  </div>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#6b7280', fontSize: '14px' }}>
                      <FaCalendarAlt /> <span>{tender.openingDate ? new Date(tender.openingDate).toLocaleDateString() : 'N/A'}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#6b7280', fontSize: '14px' }}>
                      <FaClock /> <span>{tender.closingDate ? new Date(tender.closingDate).toLocaleDateString() : 'N/A'}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#6b7280', fontSize: '14px' }}>
                      <FaDollarSign /> <span>ETB {tender.budget?.toLocaleString() || '0'}</span>
                    </div>
                  </div>

                  {tender.description && (
                    <p style={{ color: '#6b7280', fontSize: '14px', lineHeight: '1.6', margin: '0 0 16px 0' }}>
                      {tender.description.substring(0, 150)}...
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '16px', borderTop: '2px solid #f3f4f6' }}>
                {tender.status === 'upcoming' || tender.status === 'draft' ? (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleOpenTender(tender._id)}
                    style={{
                      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                      color: 'white',
                      padding: '10px 20px',
                      border: 'none',
                      borderRadius: '10px',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <FaCheckCircle /> Open Tender
                  </motion.button>
                ) : null}
                
                {tender.status === 'open' && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleCloseTender(tender._id)}
                    style={{
                      background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                      color: 'white',
                      padding: '10px 20px',
                      border: 'none',
                      borderRadius: '10px',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <FaTimesCircle /> Close Tender
                  </motion.button>
                )}

                {tender.status === 'open' && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleExtendTenderClick(tender._id)}
                    style={{
                      background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                      color: 'white',
                      padding: '10px 20px',
                      border: 'none',
                      borderRadius: '10px',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <FaClock /> Extend
                  </motion.button>
                )}

                {tender.status !== 'closed' && tender.status !== 'cancelled' && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleCancelTenderClick(tender._id)}
                    style={{
                      background: 'white',
                      color: '#ef4444',
                      padding: '10px 20px',
                      border: '2px solid #ef4444',
                      borderRadius: '10px',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <FiTrash2 /> Cancel
                  </motion.button>
                )}
              </div>
            </motion.div>
          ))
        )}
      </AnimatePresence>

      {/* Modals */}
      {showCancelModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
          }}
          onClick={() => setShowCancelModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            style={{
              background: 'white',
              padding: '32px',
              borderRadius: '20px',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
              maxWidth: '500px',
              width: '90%'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: '24px', fontWeight: '700', color: '#111827', margin: '0 0 8px 0' }}>
              ⚠️ Confirm Cancellation
        </h3>
            <p style={{ color: '#6b7280', margin: '0 0 24px 0', lineHeight: '1.6' }}>
              Are you sure you want to cancel <strong>"{tenderToCancel?.title}"</strong>? This action cannot be undone.
        </p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
            onClick={() => setShowCancelModal(false)}
            style={{
                  background: '#f3f4f6',
                  color: '#374151',
                  padding: '12px 24px',
              border: 'none',
                  borderRadius: '10px',
                  fontSize: '14px',
                  fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Cancel
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
            onClick={handleCancelTender}
            style={{
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
              color: 'white',
                  padding: '12px 24px',
              border: 'none',
                  borderRadius: '10px',
                  fontSize: '14px',
                  fontWeight: '600',
              cursor: 'pointer'
            }}
          >
                Confirm Cancellation
              </motion.button>
        </div>
          </motion.div>
        </motion.div>
      )}

      {showExtendModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
          }}
          onClick={() => setShowExtendModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            style={{
              background: 'white',
              padding: '32px',
              borderRadius: '20px',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
              maxWidth: '500px',
              width: '90%'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: '24px', fontWeight: '700', color: '#111827', margin: '0 0 8px 0' }}>
              📅 Extend Tender Deadline
        </h3>
            <p style={{ color: '#6b7280', margin: '0 0 24px 0' }}>
          Extend deadline for: <strong>"{tenderToExtend?.title}"</strong>
        </p>
        
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
            New End Date
          </label>
          <input
            type="date"
            value={newEndDate}
            onChange={(e) => setNewEndDate(e.target.value)}
            style={{
              width: '100%',
                  padding: '12px 16px',
                  border: '2px solid #e5e7eb',
                  borderRadius: '10px',
                  fontSize: '14px',
                  outline: 'none',
                  transition: 'border-color 0.3s'
                }}
                onFocus={(e) => e.target.style.borderColor = '#667eea'}
                onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
          />
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
            onClick={() => setShowExtendModal(false)}
            style={{
                  background: '#f3f4f6',
                  color: '#374151',
                  padding: '12px 24px',
              border: 'none',
                  borderRadius: '10px',
                  fontSize: '14px',
                  fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Cancel
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
            onClick={handleExtendTender}
            disabled={!newEndDate}
            style={{
                  background: !newEndDate ? '#d1d5db' : 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
              color: 'white',
                  padding: '12px 24px',
              border: 'none',
                  borderRadius: '10px',
                  fontSize: '14px',
                  fontWeight: '600',
              cursor: !newEndDate ? 'not-allowed' : 'pointer'
            }}
          >
            Extend Deadline
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}

      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </motion.div>
  );
};

export default ManageTenders;
