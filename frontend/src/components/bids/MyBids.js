import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FaBriefcase, FaTrophy, FaClock, FaCheckCircle, 
  FaTimesCircle, FaFileAlt, FaChartLine, FaArrowRight
} from 'react-icons/fa';
import { HiTrendingUp } from 'react-icons/hi';

const MyBids = () => {
  const { user } = useAuth();
  const [myBids, setMyBids] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBids = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/bids');
        const result = await response.json();
        if (result.success) {
          const onlyMyBids = result.data.filter(
            bid => bid.bidderName === (user?.profile?.fullName || user?.username)
          );
          setMyBids(onlyMyBids);
        } else {
          setMyBids([]);
        }
      } catch (error) {
        setMyBids([]);
      }
    setLoading(false);
    };
    fetchBids();
  }, [user]);

  const stats = {
    total: myBids.length,
    awarded: myBids.filter(bid => bid.status === 'awarded').length,
    underEvaluation: myBids.filter(bid => bid.status === 'under_evaluation').length,
    submitted: myBids.filter(bid => bid.status === 'submitted').length,
    rejected: myBids.filter(bid => bid.status === 'rejected').length
  };

  const getStatusColor = (status) => {
    const colors = {
      awarded: '#10b981',
      under_evaluation: '#f59e0b',
      rejected: '#ef4444',
      submitted: '#2563eb'
    };
    return colors[status] || '#6b7280';
  };

  const getStatusIcon = (status) => {
    const icons = {
      awarded: <FaTrophy />,
      under_evaluation: <FaClock />,
      rejected: <FaTimesCircle />,
      submitted: <FaFileAlt />
    };
    return icons[status] || <FaBriefcase />;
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
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '40px',
          borderRadius: '20px',
          boxShadow: '0 20px 60px rgba(102, 126, 234, 0.3)',
          color: 'white',
          marginBottom: '32px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        <div style={{ 
            width: '64px',
            height: '64px',
            borderRadius: '16px',
            background: 'rgba(255, 255, 255, 0.2)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '32px'
          }}>
            💼
          </div>
          <div>
            <h1 style={{ fontSize: '36px', fontWeight: 'bold', margin: '0 0 8px 0' }}>
              My Bids
            </h1>
            <p style={{ fontSize: '18px', opacity: 0.95, margin: 0 }}>
              Track all your submitted bids and their current status
            </p>
          </div>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '32px' }}>
        {[
          { label: 'Total Bids', value: stats.total, color: '#667eea', icon: <FaBriefcase /> },
          { label: 'Awarded', value: stats.awarded, color: '#10b981', icon: <FaTrophy /> },
          { label: 'Under Review', value: stats.underEvaluation, color: '#f59e0b', icon: <FaClock /> },
          { label: 'Submitted', value: stats.submitted, color: '#2563eb', icon: <FaFileAlt /> }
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

      {/* Bids List */}
      <AnimatePresence>
        {loading ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              background: 'white',
              padding: '60px',
              borderRadius: '16px',
              textAlign: 'center',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)'
            }}
          >
          <div style={{
              width: '48px',
              height: '48px',
              border: '4px solid #e5e7eb',
              borderTop: '4px solid #667eea',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 16px'
            }}></div>
            <p style={{ color: '#6b7280', fontWeight: '500' }}>Loading your bids...</p>
          </motion.div>
        ) : myBids.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            style={{
              background: 'white',
              padding: '60px',
              borderRadius: '16px',
            textAlign: 'center',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)'
            }}
          >
            <div style={{ fontSize: '64px', marginBottom: '16px' }}>💼</div>
            <h3 style={{ fontSize: '24px', fontWeight: '700', color: '#111827', margin: '0 0 8px 0' }}>
              No Bids Submitted Yet
            </h3>
            <p style={{ color: '#6b7280', marginBottom: '24px' }}>
              Start by browsing available tenders and submitting your first bid
            </p>
            <Link to="/dashboard/tenders">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  padding: '14px 28px',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '16px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 10px 30px rgba(102, 126, 234, 0.4)'
                }}
              >
                Browse Available Tenders <FaArrowRight style={{ display: 'inline', marginLeft: '8px' }} />
              </motion.button>
            </Link>
          </motion.div>
        ) : (
          <div style={{ display: 'grid', gap: '16px' }}>
            {myBids.map((bid, idx) => (
              <motion.div
                key={bid._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                whileHover={{ scale: 1.01, y: -5 }}
                style={{
                  background: 'white',
                  padding: '28px',
                  borderRadius: '16px',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
                  border: '2px solid #e5e7eb'
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '20px', alignItems: 'start' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                      <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#111827', margin: 0 }}>
                        {bid.tender?.title || 'Unknown Tender'}
                      </h3>
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        style={{
                          background: `linear-gradient(135deg, ${getStatusColor(bid.status)} 0%, ${getStatusColor(bid.status)}dd 100%)`,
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
                        {getStatusIcon(bid.status)} {(bid.status || 'submitted').replace('_', ' ')}
                      </motion.span>
            </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '16px' }}>
                      <div>
                        <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Bid Amount</div>
                        <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#10b981' }}>
                          ETB {(bid.proposedAmount || 0).toLocaleString()}
            </div>
          </div>
                      <div>
                        <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Submitted</div>
                        <div style={{ fontSize: '14px', color: '#374151', fontWeight: '500' }}>
                          {bid.createdAt ? new Date(bid.createdAt).toLocaleDateString() : 'N/A'}
                        </div>
            </div>
                      <div>
                        <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Bid ID</div>
                        <div style={{ fontSize: '12px', color: '#6b7280', fontFamily: 'monospace' }}>
                          {bid._id?.substring(0, 8)}...
            </div>
          </div>
        </div>

                    {bid.overallScore && (
        <div style={{ 
                        background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
                  padding: '16px', 
                        borderRadius: '12px',
                        marginTop: '16px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                            <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Evaluation Score</div>
                      <div style={{ 
                              fontSize: '24px', 
                              fontWeight: 'bold',
                              color: bid.overallScore >= 70 ? '#10b981' : '#ef4444'
                            }}>
                              {bid.overallScore}/100
                      </div>
                    </div>
                    <div style={{ 
                            background: 'white',
                            padding: '16px',
                            borderRadius: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            color: bid.overallScore >= 70 ? '#10b981' : '#ef4444'
                          }}>
                            <FaChartLine /> <span style={{ fontWeight: '600' }}>{bid.overallScore >= 70 ? 'Excellent' : 'Review Required'}</span>
                          </div>
                      </div>
          </div>
        )}
      </div>
    </div>
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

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

export default MyBids;
