import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import { motion } from 'framer-motion';
import { FaMoneyBillWave, FaFileInvoiceDollar, FaClipboardCheck, FaShieldAlt, FaChartPie, FaFileAlt, FaCheckCircle } from 'react-icons/fa';

const Stat = ({ label, value, icon, color, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4, delay }}
    style={{
      background: 'white',
      borderRadius: '12px',
      padding: '18px',
      border: '1px solid #e5e7eb',
      boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between'
    }}
  >
    <div>
      <div style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827' }}>{value}</div>
    </div>
    <div style={{ width: 44, height: 44, borderRadius: 10, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color }}>
      {icon}
    </div>
  </motion.div>
);

const BudgetGauge = ({ amount = 0, budget = 0 }) => {
  const pct = budget > 0 ? Math.min(100, Math.round((amount / budget) * 100)) : 0;
  const color = pct <= 100 ? '#059669' : pct <= 120 ? '#f59e0b' : '#dc2626';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ flex: 1, height: 10, background: '#eef2ff', borderRadius: 999, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color }} />
      </div>
      <div style={{ fontWeight: 700, color }}>{pct}%</div>
    </div>
  );
};

const FinancialReview = () => {
  const { user } = useAuth();
  const [tenders, setTenders] = useState([]);
  const [selectedTender, setSelectedTender] = useState(null);
  const [bids, setBids] = useState([]);
  const [filter, setFilter] = useState('all');
  const [reviewData, setReviewData] = useState({});
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedBid, setSelectedBid] = useState(null);
  const [loadingTenders, setLoadingTenders] = useState(true);
  const [loadingBids, setLoadingBids] = useState(false);
  const [pendingPayments, setPendingPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [activeTab, setActiveTab] = useState('reviews'); // 'reviews' or 'payments'

  // Fetch tenders from backend on mount
  useEffect(() => {
    setLoadingTenders(true);
    fetch('http://localhost:5000/api/tenders')
      .then(res => res.json())
      .then(data => {
        if (data.success) setTenders(data.data);
        else setTenders([]);
        setLoadingTenders(false);
      })
      .catch(() => { setTenders([]); setLoadingTenders(false); });
    
    // Fetch pending payments for approval
    fetchPendingPayments();
  }, []);

  const fetchPendingPayments = async () => {
    setLoadingPayments(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/payments', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const result = await response.json();
      
      if (result.success) {
        // Filter for pending payments (especially document download fees)
        const pending = result.data.filter(p => p.status === 'pending');
        setPendingPayments(pending);
      }
    } catch (error) {
      console.error('Error fetching pending payments:', error);
      setPendingPayments([]);
    } finally {
      setLoadingPayments(false);
    }
  };

  const approveDocumentPayment = async (paymentId, bidderName, tenderId) => {
    setLoadingPayments(true);
    try {
      const token = localStorage.getItem('token');
      const tender = tenders.find(t => t._id === tenderId);
      
      const response = await fetch(`http://localhost:5000/api/payments/${paymentId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({
          status: 'approved',
          financeOfficerResponse: `Document download payment approved for tender: ${tender?.title || tenderId}`,
          transactionId: paymentId
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to approve payment');
      }

      alert(`✅ Payment approved for ${bidderName}. They can now download documents.`);
      fetchPendingPayments(); // Refresh list
    } catch (error) {
      console.error('Error approving payment:', error);
      alert(`❌ Error: ${error.message || 'Failed to approve payment'}`);
    } finally {
      setLoadingPayments(false);
    }
  };

  // When a new tender is selected, load its bids from backend
  useEffect(() => {
    if (!selectedTender) return setBids([]);
    setLoadingBids(true);
    fetch('http://localhost:5000/api/bids')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          const thisTenderBids = data.data.filter(bid => {
            // Bid -> tender is either object (populated) or id string
            const tId = bid.tender?._id || bid.tender;
            return tId === selectedTender._id;
          });
          // Enforce: Only technical_pass bids go to Finance
          const passedBids = thisTenderBids.filter(b => (b.technicalStatus || 'pending') === 'technical_pass');
          setBids(passedBids);

          // Initialize review data for each bid
      const initialReview = {};
          thisTenderBids.forEach(bid => {
            initialReview[bid._id] = {
          financialScore: bid.financialScore || 0,
              budgetCompliance: bid.budgetCompliance || '',
              taxCompliance: bid.taxCompliance || '',
              financialStrength: bid.financialStrength || '',
          comments: '',
          recommendations: ''
        };
      });
      setReviewData(initialReview);
        } else {
          setBids([]);
    }
        setLoadingBids(false);
      })
      .catch(() => { setBids([]); setLoadingBids(false); });
  }, [selectedTender]);

  const handleTenderSelect = (tender) => {
    setSelectedTender(tender);
    setFilter('all');
  };

  const handleReviewChange = (bidId, field, value) => {
    setReviewData(prev => {
      const existing = prev[bidId] || {};
      return {
        ...prev,
        [bidId]: {
          ...existing,
          [field]: value
        }
      };
    });
  };

  const calculateFinancialScore = (bidId) => {
    const review = reviewData[bidId];
    if (!review) return 0;
    let score = 0;
    if (review.budgetCompliance === 'compliant') score += 40;
    else if (review.budgetCompliance === 'minor_issues') score += 25;
    if (review.taxCompliance === 'compliant') score += 30;
    if (review.financialStrength === 'excellent') score += 30;
    else if (review.financialStrength === 'strong') score += 25;
    else if (review.financialStrength === 'moderate') score += 15;
    else if (review.financialStrength === 'weak') score += 5;
    return score;
  };

  // Submit financial review to backend
  const submitFinancialReview = async (bidId) => {
    const review = reviewData[bidId];
    if (!review.budgetCompliance || !review.taxCompliance || !review.financialStrength) {
      alert('❌ Please complete all financial assessment fields');
      return;
    }
    
    const financialScore = calculateFinancialScore(bidId);
    setLoadingBids(true);
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/evaluations/${bidId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({
          financialScore,
          budgetCompliance: review.budgetCompliance,
          taxCompliance: review.taxCompliance,
          financialStrength: review.financialStrength,
          comments: review.comments || '',
          status: 'under_review'
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to submit financial review');
      }

      // Update local state
      setBids(prevBids => prevBids.map(bid =>
        bid._id === bidId
          ? { ...bid, financialScore, status: 'under_review', budgetCompliance: review.budgetCompliance, taxCompliance: review.taxCompliance, financialStrength: review.financialStrength }
          : bid
      ));
      
      alert(`✅ Financial review submitted for ${bids.find(b => b._id === bidId)?.bidderName}\nFinancial Score: ${financialScore}/100`);
    } catch (error) {
      console.error('Error submitting financial review:', error);
      alert(`❌ Error: ${error.message || 'Failed to submit financial review'}`);
    } finally {
      setLoadingBids(false);
    }
  };

  // Approve payment request - use case: approve payment request
  const approvePayment = async () => {
    if (!selectedBid) return;
    
    setLoadingBids(true);
    try {
      // First, check if there's a payment record for this bid
      const token = localStorage.getItem('token');
      
      // Fetch payments for this bidder/tender
      const paymentsRes = await fetch('http://localhost:5000/api/payments', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const paymentsJson = await paymentsRes.json();
      
      if (paymentsJson.success) {
        const payments = paymentsJson.data || [];
        const relevantPayment = payments.find(p => 
          (p.tenderId === selectedTender?._id || p.tenderId === selectedTender?._id.toString()) &&
          (p.bidderId === selectedBid.bidderId || p.bidderEmail === selectedBid.bidderEmail) &&
          p.status === 'pending'
        );

        if (relevantPayment) {
          // Update payment status to approved
          const updateRes = await fetch(`http://localhost:5000/api/payments/${relevantPayment._id}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              ...(token && { Authorization: `Bearer ${token}` })
            },
            body: JSON.stringify({
              status: 'approved',
              financeOfficerResponse: `Payment approved for tender: ${selectedTender?.title}`,
              transactionId: `TXN-${Date.now()}`
            })
          });

          const updateResult = await updateRes.json();

          if (!updateRes.ok) {
            throw new Error(updateResult.message || 'Failed to approve payment');
          }

          alert(`✅ Payment approved for ${selectedBid.bidderName}`);
        } else {
          // No payment record found, just update local state
          setBids(prevBids => prevBids.map(bid =>
            bid._id === selectedBid._id ? { ...bid, paymentStatus: 'approved' } : bid
          ));
          alert(`✅ Payment approval recorded for ${selectedBid.bidderName}`);
        }
      } else {
        // If payments API fails, still allow local approval
        setBids(prevBids => prevBids.map(bid =>
          bid._id === selectedBid._id ? { ...bid, paymentStatus: 'approved' } : bid
        ));
        alert(`✅ Payment approval recorded for ${selectedBid.bidderName}`);
      }

      setShowPaymentModal(false);
      setSelectedBid(null);
    } catch (error) {
      console.error('Error approving payment:', error);
      alert(`❌ Error: ${error.message || 'Failed to approve payment'}`);
    } finally {
      setLoadingBids(false);
    }
  };

  // Helper functions for colors/text
  const getStatusColor = (status) => {
    const colors = {
      under_financial_review: '#f59e0b',
      financially_approved: '#10b981',
      rejected: '#ef4444',
      pending: '#6b7280'
    };
    return colors[status] || '#6b7280';
  };

  const getStatusText = (status) => {
    const texts = {
      under_financial_review: 'Under Review',
      financially_approved: 'Approved',
      rejected: 'Rejected',
      pending: 'Pending',
      submitted: 'Submitted'
    };
    return texts[status] || status || 'pending';
  };

  const filteredBids = bids.filter(bid => {
    if (filter === 'all') return true;
    if (filter === 'pending') return bid.status === 'under_financial_review' || !bid.status;
    if (filter === 'approved') return bid.status === 'financially_approved';
    return true;
  });

  const FinancialReviewCard = ({ bid }) => {
    const review = reviewData[bid._id] || {};
    const financialScore = calculateFinancialScore(bid._id);
    const docChecklist = [
      'Tax clearance certificate',
      'Audited financial statements',
      'Bank statement / proof of funds',
      'Business license (renewed)',
    ];

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          backgroundColor: 'white',
          padding: '24px',
          borderRadius: '12px',
          boxShadow: '0 1px 8px rgba(0, 0, 0, 0.08)',
          border: '1px solid #e5e7eb',
          marginBottom: '16px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: '700', color: '#111827', margin: '0 0 6px 0' }}>
              {bid.bidderName || 'Unknown'}
            </h3>
            <div style={{ color: '#6b7280', margin: 0, fontSize: '0.9rem' }}>
              Amount: <strong>ETB {(bid.proposedAmount || 0).toLocaleString()}</strong>
            </div>
            <div style={{ color: '#6b7280', marginTop: 6, fontSize: '0.85rem' }}>
              Budget compliance {/* Use case: validate budget compliance */}
              <div style={{ marginTop: 6 }}>
                <BudgetGauge amount={bid.proposedAmount || 0} budget={selectedTender?.budget || 0} />
                {bid.proposedAmount && selectedTender?.budget && (
                  <div style={{ fontSize: '0.75rem', marginTop: 4, color: bid.proposedAmount <= selectedTender.budget ? '#10b981' : '#dc2626' }}>
                    {bid.proposedAmount <= selectedTender.budget ? '✅ Within Budget' : '⚠️ Exceeds Budget'}
                  </div>
                )}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
            <span style={{
              backgroundColor: getStatusColor(bid.status),
              color: 'white', padding: '6px 12px', borderRadius: 999, fontSize: '0.75rem', fontWeight: 600
            }}>
              {getStatusText(bid.status)}
            </span>
            {bid.financialScore > 0 && (
              <span style={{ fontSize: '0.95rem', fontWeight: 700, color: '#059669' }}>
                Financial: {bid.financialScore}/100
              </span>
            )}
          </div>
        </div>

        {/* Document Verification */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12,
          padding: '12px', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 12
        }}>
          {docChecklist.map((label, idx) => (
            <label key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#374151', fontSize: '0.85rem' }}>
              <input
                type="checkbox"
                checked={(review.verifiedDocs || {})[label] || false}
                onChange={(e) => {
                  const verifiedDocs = { ...(review.verifiedDocs || {}), [label]: e.target.checked };
                  handleReviewChange(bid._id, 'verifiedDocs', verifiedDocs);
                  // Use case: verify financial document - store verification status
                  console.log(`Financial document verified: ${label}`, e.target.checked);
                }}
              />
              <FaFileAlt style={{ color: (review.verifiedDocs || {})[label] ? '#10b981' : '#2563eb' }} /> 
              <span style={{ textDecoration: (review.verifiedDocs || {})[label] ? 'line-through' : 'none', opacity: (review.verifiedDocs || {})[label] ? 0.7 : 1 }}>
                {label}
              </span>
            </label>
          ))}
        </div>

        {/* Assessment */}
        <div style={{ 
          display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16,
          padding: 16, background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb', marginBottom: 12
        }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: 8 }}>Budget Compliance *</label>
            <select value={review.budgetCompliance || ''} onChange={(e) => handleReviewChange(bid._id, 'budgetCompliance', e.target.value)} style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 6 }}>
              <option value="">Select Status</option>
              <option value="compliant">Compliant</option>
              <option value="minor_issues">Minor Issues</option>
              <option value="non_compliant">Non-Compliant</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: 8 }}>Tax Compliance *</label>
            <select value={review.taxCompliance || ''} onChange={(e) => handleReviewChange(bid._id, 'taxCompliance', e.target.value)} style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 6 }}>
              <option value="">Select Status</option>
              <option value="compliant">Compliant</option>
              <option value="non_compliant">Non-Compliant</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: 8 }}>Financial Strength *</label>
            <select value={review.financialStrength || ''} onChange={(e) => handleReviewChange(bid._id, 'financialStrength', e.target.value)} style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 6 }}>
              <option value="">Select Rating</option>
              <option value="excellent">Excellent</option>
              <option value="strong">Strong</option>
              <option value="moderate">Moderate</option>
              <option value="weak">Weak</option>
            </select>
          </div>
        </div>

        {/* Score & Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FaChartPie color={financialScore >= 70 ? '#059669' : financialScore >= 50 ? '#f59e0b' : '#dc2626'} />
            <span style={{ fontSize: '0.9rem', color: '#374151', fontWeight: 600 }}>Calculated Financial Score:</span>
            <span style={{ fontSize: '1.15rem', fontWeight: 800, color: financialScore >= 70 ? '#059669' : financialScore >= 50 ? '#f59e0b' : '#dc2626' }}>{financialScore}/100</span>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            {(bid.status === 'under_financial_review' || !bid.status || bid.status === 'submitted') && (
              <button 
                onClick={() => submitFinancialReview(bid._id)} 
                disabled={loadingBids || !review.budgetCompliance || !review.taxCompliance || !review.financialStrength}
                style={{ 
                  backgroundColor: (loadingBids || !review.budgetCompliance || !review.taxCompliance || !review.financialStrength) ? '#9ca3af' : '#10b981', 
                  color: 'white', 
                  padding: '10px 16px', 
                  border: 'none', 
                  borderRadius: 8, 
                  fontSize: '0.875rem', 
                  fontWeight: 600, 
                  cursor: (loadingBids || !review.budgetCompliance || !review.taxCompliance || !review.financialStrength) ? 'not-allowed' : 'pointer' 
                }}>
                <FaClipboardCheck style={{ marginRight: 6 }} /> 
                {loadingBids ? 'Submitting...' : 'Submit Review'}
              </button>
            )}
            {(bid.status === 'financially_approved' || bid.status === 'under_review' || bid.financialScore > 0) && bid.paymentStatus !== 'approved' && (
              <button 
                onClick={() => { setSelectedBid(bid); setShowPaymentModal(true); }} 
                disabled={loadingBids}
                style={{ 
                  backgroundColor: loadingBids ? '#9ca3af' : '#3b82f6', 
                  color: 'white', 
                  padding: '10px 16px', 
                  border: 'none', 
                  borderRadius: 8, 
                  fontSize: '0.875rem', 
                  fontWeight: 600, 
                  cursor: loadingBids ? 'not-allowed' : 'pointer' 
                }}>
                <FaMoneyBillWave style={{ marginRight: 6 }} /> 
                {loadingBids ? 'Processing...' : 'Approve Payment'}
              </button>
            )}
            {bid.paymentStatus === 'approved' && (
              <span style={{ backgroundColor: '#10b981', color: 'white', padding: '10px 16px', borderRadius: 8, fontSize: '0.875rem', fontWeight: 600 }}>
                <FaCheckCircle style={{ marginRight: 6 }} /> Payment Approved
              </span>
            )}
          </div>
        </div>

        {/* Comments */}
        <div style={{ marginTop: 12 }}>
          <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: 8 }}>Review Comments</label>
          <textarea value={review.comments || ''} onChange={(e) => handleReviewChange(bid._id, 'comments', e.target.value)} placeholder="Enter financial review comments and observations..." rows={2} style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 6, fontSize: '0.875rem', resize: 'vertical' }} />
        </div>
      </motion.div>
    );
  };

  // Payment Approval Modal
  const PaymentApprovalModal = () => (
    <div style={{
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
    }}>
      <div style={{
        backgroundColor: 'white',
        padding: '24px',
        borderRadius: '8px',
        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
        width: '100%',
        maxWidth: '500px'
      }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#111827', margin: '0 0 16px 0' }}>
          Approve Payment
        </h3>
        
        <div style={{ marginBottom: '20px' }}>
          <p style={{ color: '#6b7280', margin: '0 0 12px 0' }}>
            Company: <strong>{selectedBid?.bidderName}</strong>
          </p>
          <p style={{ color: '#6b7280', margin: '0 0 12px 0' }}>
            Tender: <strong>{selectedTender?.title}</strong>
          </p>
          <p style={{ color: '#6b7280', margin: '0 0 12px 0' }}>
            Amount: <strong>ETB {(selectedBid?.proposedAmount || 0).toLocaleString()}</strong>
          </p>
          <p style={{ color: '#6b7280', margin: '0 0 16px 0' }}>
            Payment will be processed through the university's financial system.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button
            onClick={() => setShowPaymentModal(false)}
            style={{
              backgroundColor: '#6b7280',
              color: 'white',
              padding: '8px 16px',
              border: 'none',
              borderRadius: '6px',
              fontSize: '0.875rem',
              fontWeight: '500',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            onClick={approvePayment}
            style={{
              backgroundColor: '#10b981',
              color: 'white',
              padding: '8px 16px',
              border: 'none',
              borderRadius: '6px',
              fontSize: '0.875rem',
              fontWeight: '500',
              cursor: 'pointer'
            }}
          >
            Approve Payment
          </button>
        </div>
      </div>
    </div>
  );

  const totalPending = bids.filter(b => b.status === 'under_financial_review' || !b.status).length;
  const totalApproved = bids.filter(b => b.status === 'financially_approved').length;
  const totalPaymentsApproved = bids.filter(b => b.paymentStatus === 'approved').length;

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        style={{
          background: 'linear-gradient(135deg, #0ea5e9 0%, #22c55e 100%)',
          padding: '32px',
          borderRadius: '16px',
          boxShadow: '0 16px 40px rgba(14,165,233,0.25)',
          color: 'white',
          marginBottom: '24px'
        }}
      >
        <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', margin: '0 0 8px 0', letterSpacing: '-0.02em' }}>
          💰 Financial Review
        </h1>
        <p style={{ opacity: 0.95, margin: 0 }}>
          Verify financial documents • Validate budget compliance • Review financial evaluation • Approve payment requests
        </p>
      </motion.div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 20 }}>
        <Stat label="Tenders Loaded" value={tenders.length} icon={<FaFileInvoiceDollar />} color="#ffffff" delay={0.05} />
        <Stat label="Bids Pending Review" value={totalPending} icon={<FaShieldAlt />} color="#f59e0b" delay={0.1} />
        <Stat label="Financially Approved" value={totalApproved} icon={<FaClipboardCheck />} color="#10b981" delay={0.15} />
        <Stat label="Pending Payments" value={pendingPayments.length} icon={<FaMoneyBillWave />} color="#f59e0b" delay={0.2} />
      </div>

      {/* Tabs for Reviews and Payments */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '2px solid #e5e7eb' }}>
        <button
          onClick={() => setActiveTab('reviews')}
          style={{
            padding: '12px 24px',
            border: 'none',
            background: 'transparent',
            borderBottom: activeTab === 'reviews' ? '3px solid #2563eb' : '3px solid transparent',
            color: activeTab === 'reviews' ? '#2563eb' : '#6b7280',
            fontWeight: activeTab === 'reviews' ? '600' : '500',
            cursor: 'pointer',
            fontSize: '0.875rem'
          }}
        >
          📊 Financial Reviews
        </button>
        <button
          onClick={() => {
            setActiveTab('payments');
            fetchPendingPayments();
          }}
          style={{
            padding: '12px 24px',
            border: 'none',
            background: 'transparent',
            borderBottom: activeTab === 'payments' ? '3px solid #2563eb' : '3px solid transparent',
            color: activeTab === 'payments' ? '#2563eb' : '#6b7280',
            fontWeight: activeTab === 'payments' ? '600' : '500',
            cursor: 'pointer',
            fontSize: '0.875rem'
          }}
        >
          💰 Payment Approvals {pendingPayments.length > 0 && `(${pendingPayments.length})`}
        </button>
      </div>

      {/* Payment Approvals Tab */}
      {activeTab === 'payments' && (
        <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', margin: '0 0 20px 0' }}>
            Pending Payment Approvals
          </h2>
          
          {loadingPayments ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
              <div style={{ fontSize: '2rem', marginBottom: '12px' }}>⏳</div>
              <p>Loading pending payments...</p>
            </div>
          ) : pendingPayments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>✅</div>
              <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#374151', margin: '0 0 8px 0' }}>
                No Pending Payments
              </h3>
              <p>All payments have been processed.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '16px' }}>
              {pendingPayments.map(payment => {
                const relatedTender = tenders.find(t => t._id === payment.tenderId);
                return (
                  <div key={payment._id} style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    padding: '20px',
                    backgroundColor: '#f9fafb'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                      <div>
                        <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#111827', margin: '0 0 8px 0' }}>
                          {payment.purpose.replace('_', ' ').toUpperCase()}
                        </h4>
                        <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '4px 0' }}>
                          <strong>Bidder:</strong> {payment.bidderName}
                        </p>
                        <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '4px 0' }}>
                          <strong>Email:</strong> {payment.bidderEmail}
                        </p>
                        {relatedTender && (
                          <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '4px 0' }}>
                            <strong>Tender:</strong> {relatedTender.title}
                          </p>
                        )}
                        <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '4px 0' }}>
                          <strong>Method:</strong> {payment.paymentMethod === 'telebirr' ? '📱 Telebirr' : payment.paymentMethod.replace('_', ' ')}
                        </p>
                        {payment.transactionId && (
                          <p style={{ fontSize: '0.75rem', color: '#9ca3af', margin: '4px 0' }}>
                            Transaction ID: {payment.transactionId}
                          </p>
                        )}
                        <p style={{ fontSize: '0.75rem', color: '#9ca3af', margin: '8px 0 0 0' }}>
                          Submitted: {new Date(payment.submittedAt).toLocaleString()}
                        </p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#059669', marginBottom: '8px' }}>
                          ETB {payment.amount?.toLocaleString()}
                        </div>
                        <span style={{
                          backgroundColor: '#f59e0b',
                          color: 'white',
                          padding: '4px 12px',
                          borderRadius: '20px',
                          fontSize: '0.75rem',
                          fontWeight: '500'
                        }}>
                          PENDING
                        </span>
                      </div>
                    </div>
                    
                    {payment.description && (
                      <p style={{ fontSize: '0.875rem', color: '#374151', margin: '0 0 12px 0', padding: '12px', backgroundColor: '#f0f9ff', borderRadius: '6px' }}>
                        {payment.description}
                      </p>
                    )}

                    {payment.purpose === 'document_download_fee' && (
                      <div style={{ 
                        backgroundColor: '#fef3c7', 
                        border: '1px solid #fde68a', 
                        borderRadius: '6px', 
                        padding: '12px', 
                        marginBottom: '12px' 
                      }}>
                        <p style={{ fontSize: '0.875rem', color: '#92400e', margin: 0, fontWeight: '500' }}>
                          ⚠️ This payment is for document download access. Approve to grant the bidder access to download tender documents.
                        </p>
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => {
                          if (window.confirm(`Reject payment of ETB ${payment.amount} from ${payment.bidderName}?`)) {
                            // Handle rejection
                            alert('Rejection functionality to be implemented');
                          }
                        }}
                        style={{
                          backgroundColor: '#ef4444',
                          color: 'white',
                          padding: '10px 20px',
                          border: 'none',
                          borderRadius: '6px',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          cursor: 'pointer'
                        }}
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => approveDocumentPayment(payment._id, payment.bidderName, payment.tenderId)}
                        disabled={loadingPayments}
                        style={{
                          backgroundColor: loadingPayments ? '#9ca3af' : '#10b981',
                          color: 'white',
                          padding: '10px 20px',
                          border: 'none',
                          borderRadius: '6px',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          cursor: loadingPayments ? 'not-allowed' : 'pointer'
                        }}
                      >
                        {loadingPayments ? 'Processing...' : '✅ Approve Payment'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Financial Reviews Tab */}
      {activeTab === 'reviews' && (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '24px' }}>
        {/* Tender List */}
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', margin: '0 0 16px 0' }}>
            Tenders for Financial Review
          </h2>
          <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 1px 8px rgba(0,0,0,0.08)', maxHeight: '600px', overflowY: 'auto' }}>
            {loadingTenders ? (
              <div style={{ color: '#9ca3af', textAlign: 'center', padding: '30px 0' }}>Loading tenders…</div>
            ) : tenders.length > 0 ? (
              tenders.map(tender => (
                <div
                  key={tender._id}
                style={{
                    backgroundColor: selectedTender?._id === tender._id ? '#eff6ff' : 'white',
                  padding: '16px',
                  borderRadius: '6px',
                    border: selectedTender?._id === tender._id ? '2px solid #2563eb' : '1px solid #e5e7eb',
                  marginBottom: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onClick={() => handleTenderSelect(tender)}
              >
                  <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#111827', margin: '0 0 8px 0' }}>{tender.title}</h4>
                <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                  <div><strong>Reference:</strong> {tender.referenceNumber}</div>
                    <div><strong>Budget:</strong> ETB {(tender.budget || 0).toLocaleString()}</div>
                    <div><strong>Status:</strong> {getStatusText(tender.status)}</div>
                    <div><strong>Closing Date:</strong> {tender.closingDate ? new Date(tender.closingDate).toLocaleDateString() : 'N/A'}</div>
                </div>
              </div>
              ))
            ) : (
              <div style={{ color: '#9ca3af', textAlign: 'center', padding: '30px 0' }}>No tenders available.</div>
            )}
          </div>
          <div style={{ marginTop: 12, display: 'flex', justifyContent: 'center' }}>
            <a href="/dashboard/financial-reports" style={{ textDecoration: 'none' }}>
              <button style={{ backgroundColor: '#111827', color: 'white', padding: '10px 16px', border: 'none', borderRadius: 8, fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer' }}>
                View Financial Reports
              </button>
            </a>
          </div>
        </div>

        {/* Financial Review Section */}
        <div>
          {selectedTender ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', margin: 0 }}>
                  Financial Review: {selectedTender.title}
                </h2>
                {/* Filters */}
                <div style={{ display: 'flex', gap: '8px' }}>
                  {['all', 'pending', 'approved'].map(status => (
                    <button
                      key={status}
                      onClick={() => setFilter(status)}
                      style={{
                        backgroundColor: filter === status ? '#2563eb' : 'white',
                        color: filter === status ? 'white' : '#374151',
                        padding: '6px 12px',
                        border: `1px solid ${filter === status ? '#2563eb' : '#d1d5db'}`,
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '500',
                        cursor: 'pointer',
                        textTransform: 'capitalize'
                      }}
                    >
                      {status === 'all' ? 'All Bids' : status}
                    </button>
                  ))}
                </div>
              </div>

              {loadingBids ? (
                <div style={{ color: '#9ca3af', textAlign: 'center', padding: '30px' }}>Loading bids…</div>
              ) : filteredBids.length === 0 ? (
                <div style={{ backgroundColor: 'white', padding: '48px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)', textAlign: 'center' }}>
                  <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📊</div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', margin: '0 0 8px 0' }}>No bids to review</h3>
                  <p style={{ color: '#6b7280', margin: 0 }}>There are no submitted bids for this tender yet.</p>
                </div>
              ) : (
                <div>
                  {filteredBids.map(bid => (
                    <FinancialReviewCard key={bid._id} bid={bid} />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ backgroundColor: 'white', padding: '48px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', textAlign: 'center' }}>
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🔍</div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', margin: '0 0 8px 0' }}>Select a Tender</h3>
              <p style={{ color: '#6b7280', margin: 0 }}>Choose a tender from the list to start financial review</p>
            </div>
          )}
        </div>
      </div>
      )}
      {/* Payment Modal */}
      {showPaymentModal && selectedBid && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '8px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)', width: '100%', maxWidth: '500px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#111827', margin: '0 0 16px 0' }}>
              Approve Payment
            </h3>
            <div style={{ marginBottom: '20px' }}>
              <p style={{ color: '#6b7280', margin: '0 0 12px 0' }}><strong>Bidder:</strong> {selectedBid.bidderName}</p>
              <p style={{ color: '#6b7280', margin: '0 0 12px 0' }}><strong>Tender:</strong> {selectedTender?.title}</p>
              <p style={{ color: '#6b7280', margin: '0 0 12px 0' }}><strong>Amount:</strong> ETB {(selectedBid.proposedAmount || 0).toLocaleString()}</p>
              <p style={{ color: '#6b7280', margin: '0 0 16px 0' }}>Payment will be processed through the university's financial system.</p>
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowPaymentModal(false)} style={{ backgroundColor: '#6b7280', color: 'white', padding: '8px 16px', border: 'none', borderRadius: '6px', fontSize: '0.875rem', fontWeight: '500', cursor: 'pointer' }}>Cancel</button>
              <button onClick={approvePayment} style={{ backgroundColor: '#10b981', color: 'white', padding: '8px 16px', border: 'none', borderRadius: '6px', fontSize: '0.875rem', fontWeight: '500', cursor: 'pointer' }}>Approve Payment</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FinancialReview;