import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';

const Tenders = () => {
  const { user } = useAuth();
  const [tenders, setTenders] = useState([]);
  const [filteredTenders, setFilteredTenders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [sortBy, setSortBy] = useState('latest');

  useEffect(() => {
    fetch('http://localhost:5000/api/tenders')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setTenders(data.data);
          setFilteredTenders(data.data);
        } else {
          setTenders([]);
          setFilteredTenders([]);
        }
        setLoading(false);
      })
      .catch(() => {
        setTenders([]);
        setFilteredTenders([]);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    let filtered = tenders;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(tender =>
        tender.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tender.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tender.referenceNumber?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(tender => tender.status === statusFilter);
    }

    // Apply category filter
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(tender => tender.category === categoryFilter);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'latest':
          return new Date(b.createdAt || b.publishedAt) - new Date(a.createdAt || a.publishedAt);
        case 'budget':
          return (b.budget || 0) - (a.budget || 0);
        case 'closing':
          return new Date(a.closingDate) - new Date(b.closingDate);
        default:
          return 0;
      }
    });

    setFilteredTenders(filtered);
  }, [searchTerm, statusFilter, categoryFilter, sortBy, tenders]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'open': return '#10b981';
      case 'closed': return '#6b7280';
      case 'under_evaluation': return '#f59e0b';
      case 'draft': return '#6366f1';
      default: return '#6b7280';
    }
  };

  const getStatusGradient = (status) => {
    switch (status) {
      case 'open': return 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
      case 'closed': return 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)';
      case 'under_evaluation': return 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)';
      case 'draft': return 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)';
      default: return 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)';
    }
  };

  const getStatusBackground = (status) => {
    switch (status) {
      case 'open': return '#dcfce7';
      case 'closed': return '#f3f4f6';
      case 'under_evaluation': return '#fffbeb';
      case 'draft': return '#eef2ff';
      default: return '#f3f4f6';
    }
  };

  const getDaysRemaining = (closingDate) => {
    const today = new Date();
    const closing = new Date(closingDate);
    const diffTime = closing - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const downloadDocument = (doc) => {
    const url = (typeof doc === 'string') ? null : (doc.url || doc.fileUrl || doc.path || doc.secure_url || null);
    if (url) {
      const a = document.createElement('a');
      a.href = url;
      try { a.download = doc.name || '' } catch (e) {}
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else if (typeof doc === 'string') {
      alert(`No URL for document: ${doc}`);
    } else {
      alert('Document URL not available');
    }
  };

  const getCategories = () => {
    const categories = [...new Set(tenders.map(tender => tender.category).filter(Boolean))];
    return categories;
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08
      }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 30, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.5,
        ease: "easeOut"
      }
    },
    hover: {
      y: -10,
      scale: 1.02,
      transition: {
        duration: 0.3
      }
    }
  };

  const stats = {
    total: tenders.length,
    open: tenders.filter(t => t.status === 'open').length,
    evaluating: tenders.filter(t => t.status === 'under_evaluation').length,
    closed: tenders.filter(t => t.status === 'closed').length
  };

  return (
    <div style={{ padding: '32px', maxWidth: '1600px', margin: '0 auto', background: '#f8fafc', minHeight: '100vh' }}>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '16px' }}>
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
              📋
            </div>
            <div>
              <h1 style={{ 
                fontSize: '2.5rem', 
                fontWeight: '800', 
                margin: 0,
                letterSpacing: '-0.5px'
              }}>
                Available Tenders
              </h1>
              <p style={{ 
                fontSize: '1.125rem', 
                margin: '8px 0 0 0',
                opacity: 0.95,
                fontWeight: '300'
              }}>
                Browse and apply for available tenders at Wolaita Sodo University
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Statistics Cards */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
          gap: '24px',
          marginBottom: '32px'
        }}
      >
        <motion.div 
          variants={cardVariants}
          whileHover={{ scale: 1.05 }}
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
              <div style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '8px' }}>
                {stats.total}
              </div>
              <div style={{ fontSize: '1rem', opacity: 0.9, fontWeight: '500' }}>
                Total Tenders
              </div>
            </div>
            <div style={{ fontSize: '3rem', opacity: 0.3 }}>📋</div>
          </div>
        </motion.div>

        <motion.div 
          variants={cardVariants}
          whileHover={{ scale: 1.05 }}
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
              <div style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '8px' }}>
                {stats.open}
              </div>
              <div style={{ fontSize: '1rem', opacity: 0.9, fontWeight: '500' }}>
                Open Tenders
              </div>
            </div>
            <div style={{ fontSize: '3rem', opacity: 0.3 }}>🟢</div>
          </div>
        </motion.div>

        <motion.div 
          variants={cardVariants}
          whileHover={{ scale: 1.05 }}
          style={{
            background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
            padding: '28px',
            borderRadius: '20px',
            boxShadow: '0 10px 30px rgba(245, 158, 11, 0.3)',
            color: 'white',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '100px', height: '100px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }}></div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
            <div>
              <div style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '8px' }}>
                {stats.evaluating}
              </div>
              <div style={{ fontSize: '1rem', opacity: 0.9, fontWeight: '500' }}>
                Under Evaluation
              </div>
            </div>
            <div style={{ fontSize: '3rem', opacity: 0.3 }}>⏳</div>
          </div>
        </motion.div>

        <motion.div 
          variants={cardVariants}
          whileHover={{ scale: 1.05 }}
          style={{
            background: 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)',
            padding: '28px',
            borderRadius: '20px',
            boxShadow: '0 10px 30px rgba(107, 114, 128, 0.3)',
            color: 'white',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '100px', height: '100px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }}></div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
            <div>
              <div style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '8px' }}>
                {stats.closed}
              </div>
              <div style={{ fontSize: '1rem', opacity: 0.9, fontWeight: '500' }}>
                Closed Tenders
              </div>
            </div>
            <div style={{ fontSize: '3rem', opacity: 0.3 }}>⚫</div>
          </div>
        </motion.div>
      </motion.div>

      {/* Advanced Filters */}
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
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '20px' }}>
          {/* Search */}
          <div style={{ gridColumn: 'span 2' }}>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
              🔍 Search Tenders
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by title, description, or reference number..."
              style={{
                width: '100%',
                padding: '14px 18px',
                border: '2px solid #e5e7eb',
                borderRadius: '12px',
                fontSize: '0.9375rem',
                background: '#f9fafb',
                transition: 'all 0.3s ease',
                outline: 'none'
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

          {/* Status Filter */}
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
              📊 Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{
                width: '100%',
                padding: '14px 18px',
                border: '2px solid #e5e7eb',
                borderRadius: '12px',
                fontSize: '0.9375rem',
                background: '#f9fafb',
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
              <option value="open">🟢 Open</option>
              <option value="closed">⚫ Closed</option>
              <option value="under_evaluation">⏳ Under Evaluation</option>
              <option value="draft">📝 Draft</option>
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
              🏷️ Category
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={{
                width: '100%',
                padding: '14px 18px',
                border: '2px solid #e5e7eb',
                borderRadius: '12px',
                fontSize: '0.9375rem',
                background: '#f9fafb',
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
              <option value="all">All Categories</option>
              {getCategories().map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
              🔄 Sort By
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{
                width: '100%',
                padding: '14px 18px',
                border: '2px solid #e5e7eb',
                borderRadius: '12px',
                fontSize: '0.9375rem',
                background: '#f9fafb',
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
              <option value="latest">📅 Latest First</option>
              <option value="budget">💰 Highest Budget</option>
              <option value="closing">⏰ Closing Soon</option>
            </select>
          </div>
        </div>

        {/* View Mode Toggle */}
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
          <button
            onClick={() => setViewMode('grid')}
            style={{
              padding: '10px 16px',
              borderRadius: '10px',
              border: 'none',
              background: viewMode === 'grid' ? '#667eea' : '#f3f4f6',
              color: viewMode === 'grid' ? 'white' : '#6b7280',
              cursor: 'pointer',
              fontWeight: '600',
              transition: 'all 0.3s ease'
            }}
          >
            ⊞ Grid
          </button>
          <button
            onClick={() => setViewMode('list')}
            style={{
              padding: '10px 16px',
              borderRadius: '10px',
              border: 'none',
              background: viewMode === 'list' ? '#667eea' : '#f3f4f6',
              color: viewMode === 'list' ? 'white' : '#6b7280',
              cursor: 'pointer',
              fontWeight: '600',
              transition: 'all 0.3s ease'
            }}
          >
            ☰ List
          </button>
        </div>
      </motion.div>

      {/* Tenders Grid */}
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
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: '28px'
        }}>
          <h2 style={{ 
            fontSize: '1.75rem', 
            fontWeight: '800', 
            color: '#111827', 
            margin: 0
          }}>
            📋 Tender List
          </h2>
          <div style={{ 
            fontSize: '0.9375rem', 
            color: '#6b7280',
            fontWeight: '500'
          }}>
            Showing {filteredTenders.length} of {tenders.length}
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px', color: '#6b7280' }}>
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
            <p style={{ fontSize: '1.125rem', fontWeight: '600' }}>Loading tenders...</p>
          </div>
        ) : filteredTenders.length === 0 ? (
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            style={{ textAlign: 'center', padding: '80px', color: '#6b7280' }}
          >
            <div style={{ fontSize: '5rem', marginBottom: '24px' }}>🔍</div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#374151', margin: '0 0 12px 0' }}>
              No Tenders Found
            </h3>
            <p style={{ fontSize: '1rem' }}>Try adjusting your search criteria or filters.</p>
          </motion.div>
        ) : (
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            style={{ 
              display: viewMode === 'grid' ? 'grid' : 'flex',
              gridTemplateColumns: viewMode === 'grid' ? 'repeat(auto-fill, minmax(400px, 1fr))' : '1fr',
              flexDirection: viewMode === 'list' ? 'column' : 'unset',
              gap: '24px'
            }}
          >
            <AnimatePresence>
              {filteredTenders.map(tender => {
                const daysRemaining = getDaysRemaining(tender.closingDate);
                const isUrgent = daysRemaining > 0 && daysRemaining <= 7;
                
                return (
                  <motion.div
                    key={tender._id}
                    variants={cardVariants}
                    whileHover="hover"
                    layout
                    style={{
                      background: 'linear-gradient(135deg, #ffffff 0%, #f9fafb 100%)',
                      border: isUrgent && tender.status === 'open' ? '2px solid #f59e0b' : '1px solid #e5e7eb',
                      borderRadius: '20px',
                      padding: '28px',
                      boxShadow: '0 4px 15px rgba(0, 0, 0, 0.08)',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                  >
                    {/* Urgent Badge */}
                    {isUrgent && tender.status === 'open' && (
                      <div style={{
                        position: 'absolute',
                        top: '20px',
                        right: '20px',
                        background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                        color: 'white',
                        padding: '6px 14px',
                        borderRadius: '20px',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        zIndex: 10,
                        boxShadow: '0 4px 12px rgba(245, 158, 11, 0.4)'
                      }}>
                        ⚡ URGENT
                      </div>
                    )}

                    {/* Status Badge */}
                    <div style={{
                      position: 'absolute',
                      top: '20px',
                      right: isUrgent && tender.status === 'open' ? '100px' : '20px',
                      background: getStatusGradient(tender.status),
                      color: 'white',
                      padding: '8px 18px',
                      borderRadius: '20px',
                      fontSize: '0.75rem',
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                      zIndex: 10
                    }}>
                      {tender.status.replace('_', ' ')}
                    </div>

                    <div style={{ marginTop: '50px' }}>
                      <h3 style={{ 
                        fontSize: '1.375rem', 
                        fontWeight: '700', 
                        color: '#111827', 
                        margin: '0 0 12px 0',
                        lineHeight: '1.4',
                        paddingRight: '140px'
                      }}>
                        {tender.title}
                      </h3>
                      <p style={{ 
                        fontSize: '0.9375rem', 
                        color: '#6b7280', 
                        margin: '0 0 20px 0',
                        lineHeight: '1.6',
                        display: '-webkit-box',
                        WebkitLineClamp: viewMode === 'grid' ? 3 : 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}>
                        {tender.description}
                      </p>

                      {/* Key Information Grid */}
                      <div style={{ 
                        display: 'grid', 
                        gridTemplateColumns: viewMode === 'grid' ? '1fr 1fr' : 'repeat(4, 1fr)',
                        gap: '16px',
                        marginBottom: '20px',
                        padding: '16px',
                        background: '#f8fafc',
                        borderRadius: '12px'
                      }}>
                        {tender.referenceNumber && (
                          <div>
                            <div style={{ fontSize: '0.75rem', color: '#9ca3af', fontWeight: '600', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                              📋 Reference
                            </div>
                            <div style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#374151' }}>
                              {tender.referenceNumber}
                            </div>
                          </div>
                        )}
                        {tender.category && (
                          <div>
                            <div style={{ fontSize: '0.75rem', color: '#9ca3af', fontWeight: '600', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                              🏷️ Category
                            </div>
                            <div style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#374151' }}>
                              {tender.category}
                            </div>
                          </div>
                        )}
                        <div>
                          <div style={{ fontSize: '0.75rem', color: '#9ca3af', fontWeight: '600', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            💰 Budget
                          </div>
                          <div style={{ fontSize: '1.125rem', fontWeight: '700', color: '#059669' }}>
                            ETB {tender.budget?.toLocaleString() || 'N/A'}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.75rem', color: '#9ca3af', fontWeight: '600', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            ⏰ Closing Date
                          </div>
                          <div style={{ fontSize: '1.125rem', fontWeight: '700', color: isUrgent && tender.status === 'open' ? '#f59e0b' : '#374151' }}>
                            {new Date(tender.closingDate).toLocaleDateString('en-US', { 
                              year: 'numeric', 
                              month: 'short', 
                              day: 'numeric' 
                            })}
                          </div>
                          {tender.status === 'open' && daysRemaining > 0 && (
                            <div style={{ fontSize: '0.8125rem', color: isUrgent ? '#f59e0b' : '#6b7280', marginTop: '4px', fontWeight: '600' }}>
                              {daysRemaining} day{daysRemaining !== 1 ? 's' : ''} remaining
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Documents */}
                      {tender.documents && tender.documents.length > 0 && (
                        <div style={{ marginBottom: '20px' }}>
                          <h4 style={{ 
                            fontSize: '0.875rem', 
                            fontWeight: '600', 
                            color: '#374151',
                            marginBottom: '12px'
                          }}>
                            📄 Documents:
                          </h4>
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            {tender.documents.map((doc, index) => (
                              <button
                                key={index}
                                onClick={() => downloadDocument(doc)}
                                style={{
                                  background: '#f8fafc',
                                  color: '#374151',
                                  border: '1px solid #e2e8f0',
                                  padding: '8px 14px',
                                  borderRadius: '8px',
                                  fontSize: '0.8125rem',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  fontWeight: '500',
                                  transition: 'all 0.3s ease'
                                }}
                                onMouseEnter={(e) => {
                                  e.target.style.background = '#f1f5f9';
                                  e.target.style.borderColor = '#667eea';
                                  e.target.style.transform = 'translateY(-2px)';
                                }}
                                onMouseLeave={(e) => {
                                  e.target.style.background = '#f8fafc';
                                  e.target.style.borderColor = '#e2e8f0';
                                  e.target.style.transform = 'translateY(0)';
                                }}
                              >
                                📄 {typeof doc === 'string' ? doc : (doc.name || 'Document')}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Actions */}
                      <div style={{ 
                        display: 'flex', 
                        gap: '12px',
                        justifyContent: 'flex-end',
                        borderTop: '1px solid #f1f5f9',
                        paddingTop: '20px',
                        marginTop: '20px'
                      }}>
                        {user && tender.status === 'open' && (
                          <Link to={`/dashboard/place-bid/${tender._id}`}>
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              style={{
                                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                                color: 'white',
                                border: 'none',
                                padding: '12px 24px',
                                borderRadius: '10px',
                                fontSize: '0.9375rem',
                                fontWeight: '700',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)'
                              }}
                            >
                              💼 Place Bid
                            </motion.button>
                          </Link>
                        )}
                        
                        {user?.role === 'purchasing_officer' && (
                          <Link to={`/manage-tenders`}>
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              style={{
                                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                color: 'white',
                                border: 'none',
                                padding: '12px 24px',
                                borderRadius: '10px',
                                fontSize: '0.9375rem',
                                fontWeight: '700',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                              }}
                            >
                              ⚙️ Manage
                            </motion.button>
                          </Link>
                        )}

                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => {
                            alert(`Viewing details for: ${tender.title}`);
                          }}
                          style={{
                            background: 'transparent',
                            color: '#374151',
                            border: '2px solid #d1d5db',
                            padding: '12px 24px',
                            borderRadius: '10px',
                            fontSize: '0.9375rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            transition: 'all 0.3s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.target.style.borderColor = '#667eea';
                            e.target.style.color = '#667eea';
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.borderColor = '#d1d5db';
                            e.target.style.color = '#374151';
                          }}
                        >
                          👁️ View Details
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default Tenders;
