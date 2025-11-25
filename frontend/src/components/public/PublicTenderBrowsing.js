import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const PublicTenderBrowsing = () => {
  const [tenders, setTenders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // grid or list
  const [sortBy, setSortBy] = useState('latest'); // latest, budget, closing

  useEffect(() => {
    fetchTenders();
  }, []);

  const fetchTenders = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/tenders');
      const result = await response.json();
      if (result.success) {
        setTenders(result.data);
      }
    } catch (error) {
      console.error('Error fetching tenders:', error);
    }
    setLoading(false);
  };

  const getStatusColor = (status) => {
    const colors = {
      open: '#10b981',
      closed: '#6b7280',
      cancelled: '#ef4444',
      draft: '#f59e0b'
    };
    return colors[status] || '#6b7280';
  };

  const getStatusGradient = (status) => {
    const gradients = {
      open: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      closed: 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)',
      cancelled: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
      draft: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
    };
    return gradients[status] || gradients.closed;
  };

  const getDaysRemaining = (closingDate) => {
    const today = new Date();
    const closing = new Date(closingDate);
    const diffTime = closing - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const filteredAndSortedTenders = tenders
    .filter(tender => {
      const matchesFilter = filter === 'all' || tender.status === filter;
      const matchesSearch = tender.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           tender.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           tender.referenceNumber?.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesFilter && matchesSearch;
    })
    .sort((a, b) => {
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

  const stats = {
    total: tenders.length,
    open: tenders.filter(t => t.status === 'open').length,
    closed: tenders.filter(t => t.status === 'closed').length,
    cancelled: tenders.filter(t => t.status === 'cancelled').length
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
        duration: 0.5,
        ease: "easeOut"
      }
    },
    hover: {
      y: -8,
      transition: {
        duration: 0.3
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

  return (
    <div style={{ 
      minHeight: '100vh', 
      backgroundColor: '#f8fafc',
      padding: '0'
    }}>
      {/* Enhanced Header with Gradient */}
      <motion.header 
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6 }}
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          padding: '24px 0',
          boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)',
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
        <div style={{
          position: 'absolute',
          bottom: '-30%',
          left: '-5%',
          width: '400px',
          height: '400px',
          background: 'radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%)',
          borderRadius: '50%'
        }}></div>
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 20px', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
            <motion.div 
              initial={{ x: -50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              style={{ display: 'flex', alignItems: 'center', gap: '20px' }}
            >
              <div style={{
                width: '60px',
                height: '60px',
                background: 'rgba(255, 255, 255, 0.2)',
                backdropFilter: 'blur(10px)',
                borderRadius: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '2rem',
                border: '1px solid rgba(255, 255, 255, 0.3)'
              }}>
                🏛️
              </div>
              <div>
                <h1 style={{ fontSize: '2.25rem', fontWeight: '800', margin: '0 0 4px 0', letterSpacing: '-0.5px' }}>
                  WSU Tendering System
                </h1>
                <p style={{ fontSize: '1rem', margin: 0, opacity: 0.95, fontWeight: '300' }}>
                  Wolaita Sodo University - Public Tender Portal
                </p>
              </div>
            </motion.div>
            <motion.div 
              initial={{ x: 50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              <Link
                to="/login"
                style={{
                  background: 'rgba(255, 255, 255, 0.2)',
                  backdropFilter: 'blur(10px)',
                  color: 'white',
                  padding: '14px 28px',
                  borderRadius: '12px',
                  textDecoration: 'none',
                  fontWeight: '600',
                  transition: 'all 0.3s ease',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  display: 'inline-block'
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = 'rgba(255, 255, 255, 0.3)';
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 8px 20px rgba(0, 0, 0, 0.2)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = 'rgba(255, 255, 255, 0.2)';
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = 'none';
                }}
              >
                🔐 Login to Bid
              </Link>
            </motion.div>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <main style={{ maxWidth: '1400px', margin: '0 auto', padding: '40px 20px' }}>
        {/* Enhanced Statistics Cards */}
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
            gap: '24px', 
            marginBottom: '40px' 
          }}
        >
          <motion.div variants={statCardVariants} style={{ 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            padding: '28px', 
            borderRadius: '20px', 
            boxShadow: '0 10px 30px rgba(102, 126, 234, 0.3)',
            color: 'white',
            position: 'relative',
            overflow: 'hidden'
          }}>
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

          <motion.div variants={statCardVariants} style={{ 
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            padding: '28px', 
            borderRadius: '20px', 
            boxShadow: '0 10px 30px rgba(16, 185, 129, 0.3)',
            color: 'white',
            position: 'relative',
            overflow: 'hidden'
          }}>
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

          <motion.div variants={statCardVariants} style={{ 
            background: 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)',
            padding: '28px', 
            borderRadius: '20px', 
            boxShadow: '0 10px 30px rgba(107, 114, 128, 0.3)',
            color: 'white',
            position: 'relative',
            overflow: 'hidden'
          }}>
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

        {/* Advanced Search and Filter Panel */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          style={{ 
            background: 'white',
            padding: '28px', 
            borderRadius: '20px', 
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
            border: '1px solid #e5e7eb',
            marginBottom: '32px'
          }}
        >
          <div style={{ display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Search */}
            <div style={{ flex: '1', minWidth: '300px' }}>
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
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                style={{
                  padding: '14px 18px',
                  border: '2px solid #e5e7eb',
                  borderRadius: '12px',
                  fontSize: '0.9375rem',
                  background: '#f9fafb',
                  minWidth: '160px',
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
                <option value="all">All Tenders</option>
                <option value="open">🟢 Open</option>
                <option value="closed">⚫ Closed</option>
                <option value="cancelled">🔴 Cancelled</option>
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
                  padding: '14px 18px',
                  border: '2px solid #e5e7eb',
                  borderRadius: '12px',
                  fontSize: '0.9375rem',
                  background: '#f9fafb',
                  minWidth: '160px',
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

            {/* View Mode Toggle */}
            <div style={{ display: 'flex', gap: '8px', marginTop: '32px' }}>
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
          </div>
        </motion.div>

        {/* Tenders Display */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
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
              📋 Available Tenders
            </h2>
            <div style={{ 
              fontSize: '0.9375rem', 
              color: '#6b7280',
              fontWeight: '500'
            }}>
              Showing {filteredAndSortedTenders.length} of {tenders.length}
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
          ) : filteredAndSortedTenders.length === 0 ? (
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              style={{ textAlign: 'center', padding: '80px', color: '#6b7280' }}
            >
              <div style={{ fontSize: '5rem', marginBottom: '24px' }}>🔍</div>
              <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#374151', margin: '0 0 12px 0' }}>
                No tenders found
              </h3>
              <p style={{ fontSize: '1rem' }}>Try adjusting your search or filter criteria.</p>
            </motion.div>
          ) : (
            <motion.div 
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              style={{ 
                display: viewMode === 'grid' ? 'grid' : 'flex',
                gridTemplateColumns: viewMode === 'grid' ? 'repeat(auto-fill, minmax(380px, 1fr))' : '1fr',
                flexDirection: viewMode === 'list' ? 'column' : 'unset',
                gap: '24px'
              }}
            >
              <AnimatePresence>
                {filteredAndSortedTenders.map((tender) => {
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
                        transition: 'all 0.3s ease',
                        cursor: 'pointer',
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
                        {tender.status}
                      </div>

                      <div style={{ marginTop: '50px' }}>
                        <h3 style={{ 
                          fontSize: '1.375rem', 
                          fontWeight: '700', 
                          color: '#111827', 
                          margin: '0 0 12px 0',
                          lineHeight: '1.4',
                          paddingRight: '120px'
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

                        {/* Key Information */}
                        <div style={{ 
                          display: 'grid', 
                          gridTemplateColumns: viewMode === 'grid' ? '1fr' : '1fr 1fr',
                          gap: '16px',
                          marginBottom: '20px',
                          padding: '16px',
                          background: '#f8fafc',
                          borderRadius: '12px'
                        }}>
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
                        </div>

                        {/* Call to Action */}
                        {tender.status === 'open' && (
                          <div style={{ 
                            padding: '16px', 
                            background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)', 
                            borderRadius: '12px',
                            border: '1px solid #86efac',
                            marginTop: '20px'
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div>
                                <p style={{ 
                                  fontSize: '0.9375rem', 
                                  fontWeight: '700', 
                                  color: '#166534', 
                                  margin: 0 
                                }}>
                                  🟢 Open for Bidding
                                </p>
                                <p style={{ 
                                  fontSize: '0.8125rem', 
                                  color: '#15803d', 
                                  margin: '4px 0 0 0' 
                                }}>
                                  {daysRemaining > 0 
                                    ? `${daysRemaining} day${daysRemaining !== 1 ? 's' : ''} left to submit your bid`
                                    : 'Closing today'}
                                </p>
                              </div>
                              <Link
                                to="/login"
                                style={{
                                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                  color: 'white',
                                  padding: '12px 24px',
                                  borderRadius: '10px',
                                  textDecoration: 'none',
                                  fontWeight: '700',
                                  fontSize: '0.9375rem',
                                  boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                                  transition: 'all 0.3s ease',
                                  display: 'inline-block'
                                }}
                                onMouseEnter={(e) => {
                                  e.target.style.transform = 'translateY(-2px)';
                                  e.target.style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.4)';
                                }}
                                onMouseLeave={(e) => {
                                  e.target.style.transform = 'translateY(0)';
                                  e.target.style.boxShadow = '0 4px 12px rgba(16, 185, 129, 0.3)';
                                }}
                              >
                                Place Bid →
                              </Link>
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </motion.div>
      </main>

      {/* Enhanced Footer */}
      <motion.footer 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        style={{
          background: 'linear-gradient(135deg, #1f2937 0%, #111827 100%)',
          color: 'white',
          padding: '50px 0',
          marginTop: '80px'
        }}
      >
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 20px', textAlign: 'center' }}>
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.7, type: "spring" }}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', marginBottom: '24px' }}
          >
            <div style={{
              width: '50px',
              height: '50px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.5rem'
            }}>
              🏛️
            </div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: '700', margin: 0 }}>
              Wolaita Sodo University
            </h3>
          </motion.div>
          <p style={{ fontSize: '1rem', color: '#9ca3af', margin: '0 0 24px 0', fontWeight: '300' }}>
            Transparent and Fair Tendering Process
          </p>
          <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
            © 2024 WSU Tendering System. All rights reserved.
          </div>
        </div>
      </motion.footer>
    </div>
  );
};

export default PublicTenderBrowsing;
