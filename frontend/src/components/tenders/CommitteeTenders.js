import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';

const CommitteeTenders = () => {
  const { user } = useAuth();
  const [tenders, setTenders] = useState([]);
  const [bidsByTender, setBidsByTender] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedTender, setSelectedTender] = useState(null);
  const [showEvaluationModal, setShowEvaluationModal] = useState(false);
  const [selectedBid, setSelectedBid] = useState(null);
  const [evaluationData, setEvaluationData] = useState({
    technicalScore: 0,
    financialScore: 0,
    complianceScore: 0,
    qualityScore: 0,
    deliveryScore: 0,
    overallScore: 0,
    comments: '',
    technicalDecision: 'technical_fail', // technical_pass | technical_fail
    recommendation: 'pending',
    strengths: '',
    weaknesses: '',
    risks: ''
  });
  const [filter, setFilter] = useState('all'); // all, open, closed, evaluating
  const [sortBy, setSortBy] = useState('submissionDate'); // submissionDate, amount, score
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch all tenders and all bids, then group bids by tender
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [tenderRes, bidsRes] = await Promise.all([
          fetch('http://localhost:5000/api/tenders'),
          fetch('http://localhost:5000/api/bids'),
        ]);
        const tendersJson = await tenderRes.json();
        const bidsJson = await bidsRes.json();
        
        if (tendersJson.success && bidsJson.success) {
          setTenders(tendersJson.data);
          // Group bids by tender _id
          const bidsMap = {};
          bidsJson.data.forEach(bid => {
            const tId = bid.tender?._id || bid.tender;
            if (!bidsMap[tId]) bidsMap[tId] = [];
            bidsMap[tId].push(bid);
          });
          setBidsByTender(bidsMap);
        } else {
          setTenders([]);
          setBidsByTender({});
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        setTenders([]);
        setBidsByTender({});
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  const handleTenderSelect = (tender) => {
    setSelectedTender(tender);
  };

  const handleBidEvaluation = (bid) => {
    setSelectedBid(bid);
    setEvaluationData({
      technicalScore: bid.technicalScore || 0,
      financialScore: bid.financialScore || 0,
      complianceScore: bid.complianceScore || 0,
      qualityScore: bid.qualityScore || 0,
      deliveryScore: bid.deliveryScore || 0,
      overallScore: bid.overallScore || 0,
      comments: bid.comments || '',
      technicalDecision: (bid.technicalStatus === 'technical_pass') ? 'technical_pass' : 'technical_fail',
      recommendation: bid.recommendation || 'pending',
      strengths: bid.strengths || '',
      weaknesses: bid.weaknesses || '',
      risks: bid.risks || ''
    });
    setShowEvaluationModal(true);
  };

  const handleEvaluationChange = (field, value) => {
    setEvaluationData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const calculateOverallScore = () => {
    const { technicalScore, financialScore, complianceScore, qualityScore, deliveryScore } = evaluationData;
    return Math.round(
      (technicalScore * 0.25) + 
      (financialScore * 0.25) + 
      (complianceScore * 0.20) + 
      (qualityScore * 0.15) + 
      (deliveryScore * 0.15)
    );
  };

  const submitEvaluation = async () => {
    if (!selectedBid) return;
    
    const overallScore = calculateOverallScore();
    const updatedEvaluation = {
      ...evaluationData,
      overallScore,
      evaluatedBy: user?.profile?.fullName || user?.username || 'Committee Member',
      evaluatedAt: new Date().toISOString()
    };

    try {
      // Save evaluation to database
      const response = await fetch(`http://localhost:5000/api/evaluations/${selectedBid._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          technicalScore: updatedEvaluation.technicalScore,
          comments: updatedEvaluation.comments,
          technicalStatus: updatedEvaluation.technicalDecision === 'technical_pass' ? 'technical_pass' : 'technical_fail',
          status: 'evaluated'
        })
      });

      const result = await response.json();

      if (result.success) {
        // Update local state with the saved data
        setBidsByTender(prev => {
          const updated = { ...prev };
          const tenderId = selectedBid.tender?._id || selectedBid.tender;
          if (updated[tenderId]) {
            updated[tenderId] = updated[tenderId].map(bid => 
              bid._id === selectedBid._id 
                ? { ...bid, ...result.data }
                : bid
            );
          }
          return updated;
        });

        setShowEvaluationModal(false);
        setSelectedBid(null);
        setEvaluationData({});
        alert(`✅ Technical evaluation saved for ${selectedBid.bidderName}\nDecision: ${updatedEvaluation.technicalDecision.replace('_',' ').toUpperCase()}\nScore: ${updatedEvaluation.technicalScore}/100`);
      } else {
        alert(`❌ Failed to save evaluation: ${result.message}`);
      }
    } catch (error) {
      console.error('Error saving evaluation:', error);
      alert('❌ Failed to save evaluation. Please try again.');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      open: '#10b981',
      closed: '#6b7280',
      evaluating: '#f59e0b',
      awarded: '#3b82f6',
      cancelled: '#ef4444'
    };
    return colors[status] || '#6b7280';
  };

  const getBidStatusColor = (status) => {
    const colors = {
      submitted: '#6b7280',
      under_review: '#f59e0b',
      evaluated: '#3b82f6',
      accepted: '#10b981',
      rejected: '#ef4444'
    };
    return colors[status] || '#6b7280';
  };

  const filteredTenders = tenders.filter(tender => {
    if (filter === 'all') return true;
    return tender.status === filter;
  });

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
        <div style={{ fontSize: '2rem', marginBottom: '16px' }}>⏳</div>
        <p>Loading committee dashboard...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '32px', boxShadow: '0 1px 3px rgba(0,0,0,0.07)', marginBottom: '28px' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 'bold', color: '#1e293b', margin: 0 }}>
          🧑‍⚖️ Tender Committee Dashboard
        </h1>
        <p style={{ color: '#64748b', margin: '8px 0 0 0' }}>
          Comprehensive tender evaluation and bid assessment for committee members
        </p>
      </div>

      {/* Filter Tabs */}
      <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.07)', marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <span style={{ fontWeight: '600', color: '#374151' }}>Filter by Status:</span>
          {['all', 'open', 'closed', 'evaluating'].map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              style={{
                backgroundColor: filter === status ? '#2563eb' : 'white',
                color: filter === status ? 'white' : '#374151',
                padding: '8px 16px',
                border: `1px solid ${filter === status ? '#2563eb' : '#d1d5db'}`,
                borderRadius: '6px',
                fontSize: '0.875rem',
                fontWeight: '500',
                cursor: 'pointer',
                textTransform: 'capitalize'
              }}
            >
              {status === 'all' ? 'All Tenders' : status}
            </button>
          ))}
        </div>
      </div>

      {/* Tenders List */}
      {filteredTenders.length === 0 ? (
        <div style={{ padding: '48px', textAlign: 'center', color: '#9ca3af' }}>
          <div style={{ fontSize: '3.5rem', marginBottom: 16 }}>📋</div>
          <h2 style={{ fontSize: '1.5rem', color: '#374151', margin: 0 }}>No Tenders Found</h2>
          <p>No tenders match the current filter criteria.</p>
        </div>
      ) : (
        filteredTenders.map(tender => {
          const tenderBids = bidsByTender[tender._id] || [];
          const totalBids = tenderBids.length;
          const evaluatedBids = tenderBids.filter(bid => bid.status === 'evaluated').length;
          
          return (
            <div key={tender._id} style={{ 
              backgroundColor: 'white', 
              border: '1px solid #e5e7eb', 
              borderRadius: '12px', 
              marginBottom: '24px', 
              boxShadow: '0 1px 3px rgba(0,0,0,0.07)',
              overflow: 'hidden'
            }}>
              {/* Tender Header */}
              <div style={{ padding: '24px', borderBottom: '1px solid #f3f4f6' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ fontSize: '1.5rem', color: '#1e293b', fontWeight: '700', margin: '0 0 8px 0' }}>
                      {tender.title}
                    </h3>
                    <p style={{ color: '#6b7280', fontSize: '1rem', margin: '0 0 12px 0', lineHeight: '1.5' }}>
                      {tender.description}
                    </p>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                    <span style={{ 
                      backgroundColor: getStatusColor(tender.status), 
                      color: 'white', 
                      padding: '8px 16px', 
                      borderRadius: '20px', 
                      fontSize: '0.875rem', 
                      fontWeight: '600',
                      textTransform: 'capitalize'
                    }}>
                      {tender.status || 'unknown'}
                    </span>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280', textAlign: 'right' }}>
                      {totalBids} bid{totalBids !== 1 ? 's' : ''} • {evaluatedBids} evaluated
                    </div>
                  </div>
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', fontSize: '0.95rem' }}>
                  <div><strong>Category:</strong> {tender.category}</div>
                  <div><strong>Budget:</strong> ETB {(tender.budget || 0).toLocaleString()}</div>
                  <div><strong>Opening Date:</strong> {tender.openingDate ? new Date(tender.openingDate).toLocaleDateString() : 'N/A'}</div>
                  <div><strong>Closing Date:</strong> {tender.closingDate ? new Date(tender.closingDate).toLocaleDateString() : 'N/A'}</div>
                </div>
              </div>

              {/* Bids Section */}
              <div style={{ padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h4 style={{ margin: 0, color: '#1e3a8a', fontSize: '1.25rem', fontWeight: '700' }}>
                    Submitted Bids ({totalBids})
                  </h4>
                  {totalBids > 0 && (
                    <button
                      onClick={() => handleTenderSelect(tender)}
                      disabled={tender.status !== 'closed'}
                      style={{
                        backgroundColor: tender.status !== 'closed' ? '#9ca3af' : '#3b82f6',
                        color: 'white',
                        padding: '8px 16px',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '0.875rem',
                        fontWeight: '500',
                        cursor: tender.status !== 'closed' ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {tender.status !== 'closed' ? '🔒 Available after closing' : '📊 View Detailed Analysis'}
                    </button>
                  )}
                </div>

                {totalBids > 0 ? (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', fontSize: '0.95rem', background: 'white', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#f8fafc' }}>
                          <th style={{ textAlign: 'left', padding: '12px', color: '#374151', fontWeight: '600' }}>Bidder</th>
                          <th style={{ textAlign: 'left', padding: '12px', color: '#374151', fontWeight: '600' }}>Amount (ETB)</th>
                          <th style={{ textAlign: 'left', padding: '12px', color: '#374151', fontWeight: '600' }}>Status</th>
                          <th style={{ textAlign: 'left', padding: '12px', color: '#374151', fontWeight: '600' }}>Tech Score</th>
                          <th style={{ textAlign: 'left', padding: '12px', color: '#374151', fontWeight: '600' }}>Finance</th>
                          <th style={{ textAlign: 'left', padding: '12px', color: '#374151', fontWeight: '600' }}>Submitted</th>
                          <th style={{ textAlign: 'center', padding: '12px', color: '#374151', fontWeight: '600' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tenderBids.map(bid => (
                          <tr key={bid._id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                            <td style={{ padding: '12px', fontWeight: '500' }}>{bid.bidderName || 'Unknown'}</td>
                            <td style={{ padding: '12px', color: '#059669', fontWeight: '600' }}>
                              {bid.proposedAmount ? bid.proposedAmount.toLocaleString() : 'N/A'}
                            </td>
                            <td style={{ padding: '12px' }}>
                              <span style={{ 
                                backgroundColor: getBidStatusColor(bid.status), 
                                color: 'white', 
                                padding: '4px 8px', 
                                borderRadius: '12px', 
                                fontSize: '0.75rem',
                                fontWeight: '500',
                                textTransform: 'capitalize'
                              }}>
                                {(bid.status || 'submitted').replace('_', ' ')}
                              </span>
                            </td>
                            <td style={{ padding: '12px' }}>
                              {bid.technicalScore ? (
                                <span style={{ 
                                  color: bid.technicalScore >= 80 ? '#059669' : bid.technicalScore >= 60 ? '#f59e0b' : '#ef4444',
                                  fontWeight: '600'
                                }}>
                                  {bid.technicalScore}/100
                                </span>
                              ) : (
                                <span style={{ color: '#9ca3af' }}>Not evaluated</span>
                              )}
                            </td>
                            <td style={{ padding: '12px' }}>
                              {bid.financialScore > 0 ? (
                                <div>
                                  <div style={{ fontWeight: 600, color: '#065f46' }}>Finance: {bid.financialScore}/100</div>
                                  <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                                    {bid.budgetCompliance && (<span>Budget: {bid.budgetCompliance.replace('_',' ')}</span>)}{bid.taxCompliance && (<span> • Tax: {bid.taxCompliance.replace('_',' ')}</span>)}{bid.financialStrength && (<span> • Strength: {bid.financialStrength}</span>)}
                                  </div>
                                </div>
                              ) : (
                                <span style={{ color: '#9ca3af' }}>No financial review</span>
                              )}
                            </td>
                            <td style={{ padding: '12px', color: '#6b7280' }}>
                              {bid.createdAt ? new Date(bid.createdAt).toLocaleDateString() : 'N/A'}
                            </td>
                            <td style={{ padding: '12px', textAlign: 'center' }}>
                              <button
                                onClick={() => handleBidEvaluation(bid)}
                                disabled={bid.status === 'evaluated' || tender.status !== 'closed'}
                                style={{
                                  backgroundColor: (bid.status === 'evaluated' || tender.status !== 'closed') ? '#6b7280' : '#3b82f6',
                                  color: 'white',
                                  padding: '6px 12px',
                                  border: 'none',
                                  borderRadius: '4px',
                                  fontSize: '0.75rem',
                                  fontWeight: '500',
                                  cursor: (bid.status === 'evaluated' || tender.status !== 'closed') ? 'not-allowed' : 'pointer',
                                  opacity: (bid.status === 'evaluated' || tender.status !== 'closed') ? 0.7 : 1
                                }}
                              >
                                {(tender.status !== 'closed') ? '🔒 After Closing' : (bid.status === 'evaluated' ? '✅ Evaluated' : '📝 Evaluate')}
                              >
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div style={{ 
                    textAlign: 'center', 
                    padding: '40px', 
                    color: '#9ca3af',
                    backgroundColor: '#f8fafc',
                    borderRadius: '8px',
                    border: '1px dashed #d1d5db'
                  }}>
                    <div style={{ fontSize: '2rem', marginBottom: '12px' }}>📝</div>
                    <p style={{ margin: 0, fontSize: '1rem' }}>No bids submitted for this tender yet.</p>
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}

      {/* Evaluation Modal */}
      {showEvaluationModal && selectedBid && (
        <div style={{ 
          position: 'fixed', 
          top: 0, 
          left: 0, 
          right: 0, 
          bottom: 0, 
          backgroundColor: 'rgba(0,0,0,0.5)', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{ 
            backgroundColor: 'white', 
            padding: '32px', 
            borderRadius: '12px', 
            boxShadow: '0 20px 25px rgba(0,0,0,0.2)', 
            width: '100%', 
            maxWidth: '600px',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', margin: '0 0 8px 0' }}>
              📊 Comprehensive Bid Evaluation
            </h3>
            <p style={{ color: '#6b7280', margin: '0 0 24px 0' }}>
              Evaluating bid from <strong>{selectedBid.bidderName}</strong> for <strong>{selectedTender?.title}</strong>
            </p>

            {/* Bid Information Summary */}
            <div style={{ backgroundColor: '#f8fafc', padding: '16px', borderRadius: '8px', marginBottom: '24px', border: '1px solid #e2e8f0' }}>
              <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#374151', margin: '0 0 12px 0' }}>Bid Summary</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.875rem' }}>
                <div><strong>Bidder:</strong> {selectedBid.bidderName}</div>
                <div><strong>Amount:</strong> ETB {(selectedBid.proposedAmount || 0).toLocaleString()}</div>
                <div><strong>Tender Budget:</strong> ETB {(selectedTender?.budget || 0).toLocaleString()}</div>
                <div><strong>Submitted:</strong> {selectedBid.createdAt ? new Date(selectedBid.createdAt).toLocaleDateString() : 'N/A'}</div>
              </div>
            </div>

            {/* Evaluation Criteria */}
            <div style={{ marginBottom: '24px' }}>
              <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#374151', margin: '0 0 16px 0' }}>Evaluation Criteria</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                    Technical Capability (0-100) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={evaluationData.technicalScore}
                    onChange={(e) => handleEvaluationChange('technicalScore', parseInt(e.target.value) || 0)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem' }}
                    placeholder="Rate technical expertise"
                  />
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '4px' }}>
                    Experience, expertise, technical approach
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                    Financial Competitiveness (0-100) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={evaluationData.financialScore}
                    onChange={(e) => handleEvaluationChange('financialScore', parseInt(e.target.value) || 0)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem' }}
                    placeholder="Rate financial value"
                  />
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '4px' }}>
                    Price competitiveness, value for money
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                    Compliance & Requirements (0-100) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={evaluationData.complianceScore}
                    onChange={(e) => handleEvaluationChange('complianceScore', parseInt(e.target.value) || 0)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem' }}
                    placeholder="Rate compliance"
                  />
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '4px' }}>
                    Meeting specifications, documentation
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                    Quality Assurance (0-100) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={evaluationData.qualityScore}
                    onChange={(e) => handleEvaluationChange('qualityScore', parseInt(e.target.value) || 0)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem' }}
                    placeholder="Rate quality standards"
                  />
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '4px' }}>
                    Quality standards, certifications
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                    Delivery & Timeline (0-100) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={evaluationData.deliveryScore}
                    onChange={(e) => handleEvaluationChange('deliveryScore', parseInt(e.target.value) || 0)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem' }}
                    placeholder="Rate delivery capability"
                  />
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '4px' }}>
                    Delivery timeline, project management
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                    Committee Recommendation
                  </label>
                  <select
                    value={evaluationData.recommendation}
                    onChange={(e) => handleEvaluationChange('recommendation', e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem' }}
                  >
                    <option value="pending">Pending Review</option>
                    <option value="accept">Accept Bid</option>
                    <option value="conditional">Accept with Conditions</option>
                    <option value="reject">Reject Bid</option>
                  </select>
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '4px' }}>
                    Final committee decision
                  </div>
                </div>
              </div>
            </div>

            {/* Detailed Analysis */}
            <div style={{ marginBottom: '24px' }}>
              <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#374151', margin: '0 0 16px 0' }}>Detailed Analysis</h4>
              {/* Read-only Finance Results */}
              <div style={{ backgroundColor: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e5e7eb', marginBottom: '16px' }}>
                <div style={{ fontWeight: 700, color: '#111827', marginBottom: 6 }}>Finance Review (read-only)</div>
                {selectedBid.financialScore > 0 ? (
                  <div style={{ fontSize: '0.875rem', color: '#374151' }}>
                    <div><strong>Financial Score:</strong> {selectedBid.financialScore}/100</div>
                    <div><strong>Budget Compliance:</strong> {(selectedBid.budgetCompliance || '').replace('_',' ') || 'N/A'}</div>
                    <div><strong>Tax Compliance:</strong> {(selectedBid.taxCompliance || '').replace('_',' ') || 'N/A'}</div>
                    <div><strong>Financial Strength:</strong> {selectedBid.financialStrength || 'N/A'}</div>
                    {selectedBid.financialComments && (
                      <div style={{ marginTop: 6 }}><strong>Finance Comments:</strong> {selectedBid.financialComments}</div>
                    )}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>No financial review submitted for this bid yet.</div>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                    Bid Strengths
                  </label>
                  <textarea
                    value={evaluationData.strengths}
                    onChange={(e) => handleEvaluationChange('strengths', e.target.value)}
                    placeholder="List key strengths of this bid..."
                    rows="3"
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem', resize: 'vertical' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                    Identified Weaknesses
                  </label>
                  <textarea
                    value={evaluationData.weaknesses}
                    onChange={(e) => handleEvaluationChange('weaknesses', e.target.value)}
                    placeholder="List areas of concern or weaknesses..."
                    rows="3"
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem', resize: 'vertical' }}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Risk Assessment
                </label>
                <textarea
                  value={evaluationData.risks}
                  onChange={(e) => handleEvaluationChange('risks', e.target.value)}
                  placeholder="Identify potential risks and mitigation strategies..."
                  rows="3"
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem', resize: 'vertical' }}
                />
              </div>
            </div>

            {/* Committee Comments */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                Committee Evaluation Comments
              </label>
              <textarea
                value={evaluationData.comments}
                onChange={(e) => handleEvaluationChange('comments', e.target.value)}
                placeholder="Enter comprehensive evaluation comments, observations, and recommendations..."
                rows="4"
                style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem', resize: 'vertical' }}
              />
            </div>

            {/* Overall Score Display */}
            <div style={{ 
              backgroundColor: '#f0f9ff', 
              padding: '20px', 
              borderRadius: '8px', 
              marginBottom: '24px',
              border: '2px solid #0ea5e9'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '1.125rem', fontWeight: '700', color: '#0c4a6e' }}>Calculated Overall Score:</span>
                <span style={{ 
                  fontSize: '2rem', 
                  fontWeight: '800', 
                  color: calculateOverallScore() >= 80 ? '#059669' : calculateOverallScore() >= 60 ? '#f59e0b' : '#ef4444'
                }}>
                  {calculateOverallScore()}/100
                </span>
              </div>
              <div style={{ fontSize: '0.875rem', color: '#0369a1', marginBottom: '8px' }}>
                Formula: (Technical × 0.25) + (Financial × 0.25) + (Compliance × 0.20) + (Quality × 0.15) + (Delivery × 0.15)
              </div>
              <div style={{ fontSize: '0.875rem', color: '#0369a1' }}>
                Evaluated by: <strong>{user?.profile?.fullName || user?.username || 'Committee Member'}</strong> • 
                Date: <strong>{new Date().toLocaleDateString()}</strong>
              </div>
            </div>

            {/* Technical Decision: Pass / Fail */}
            <div style={{
              backgroundColor: '#f9fafb',
              padding: '16px',
              borderRadius: '8px',
              border: '1px solid #e5e7eb',
              marginBottom: '24px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: '#111827' }}>Technical Decision</div>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: '#065f46' }}>
                    <input
                      type="radio"
                      name="technicalDecision"
                      value="technical_pass"
                      checked={evaluationData.technicalDecision === 'technical_pass'}
                      onChange={(e) => handleEvaluationChange('technicalDecision', e.target.value)}
                    />
                    ✅ Pass
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: '#991b1b' }}>
                    <input
                      type="radio"
                      name="technicalDecision"
                      value="technical_fail"
                      checked={evaluationData.technicalDecision === 'technical_fail'}
                      onChange={(e) => handleEvaluationChange('technicalDecision', e.target.value)}
                    />
                    ❌ Fail
                  </label>
                </div>
              </div>
              <div style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: 8 }}>
                Note: Only bids marked as "Pass" proceed to Finance for review.
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowEvaluationModal(false)}
                style={{
                  backgroundColor: '#6b7280',
                  color: 'white',
                  padding: '12px 24px',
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
                onClick={submitEvaluation}
                disabled={!evaluationData.technicalScore || !evaluationData.financialScore || !evaluationData.complianceScore || !evaluationData.qualityScore || !evaluationData.deliveryScore}
                style={{
                  backgroundColor: (!evaluationData.technicalScore || !evaluationData.financialScore || !evaluationData.complianceScore || !evaluationData.qualityScore || !evaluationData.deliveryScore) ? '#9ca3af' : '#10b981',
                  color: 'white',
                  padding: '12px 24px',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  cursor: (!evaluationData.technicalScore || !evaluationData.financialScore || !evaluationData.complianceScore || !evaluationData.qualityScore || !evaluationData.deliveryScore) ? 'not-allowed' : 'pointer'
                }}
              >
                Submit Committee Evaluation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CommitteeTenders;
