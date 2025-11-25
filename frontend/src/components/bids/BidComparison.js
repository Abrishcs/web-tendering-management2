import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';

const BidComparison = () => {
  const { user } = useAuth();
  const [tenders, setTenders] = useState([]);
  const [selectedTender, setSelectedTender] = useState(null);
  const [bids, setBids] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Mock tenders data
    const mockTenders = [
      {
        id: 1,
        title: "Medical Equipment Supply",
        description: "Supply of medical equipment for WSU Health Center",
        openingDate: "2024-01-15",
        closingDate: "2024-02-15",
        status: "under_evaluation",
        budget: 500000,
        category: "Medical Supplies"
      },
      {
        id: 2,
        title: "ICT Equipment Procurement",
        description: "Procurement of computers and networking equipment",
        openingDate: "2024-01-20",
        closingDate: "2024-02-20",
        status: "under_evaluation",
        budget: 300000,
        category: "ICT Equipment"
      }
    ];
    setTenders(mockTenders);
  }, []);

  const loadBidsForComparison = (tenderId) => {
    setLoading(true);
    
    // Mock bids data for comparison
    const mockBids = [
      {
        id: 1,
        bidderName: "MedTech Solutions PLC",
        company: "MedTech Solutions PLC",
        bidAmount: 485000,
        technicalScore: 85,
        financialScore: 90,
        complianceStatus: "compliant",
        totalScore: 86.5,
        deliveryTime: "30 days",
        warranty: "5 years",
        paymentTerms: "30% advance, 70% on delivery",
        strengths: ["ISO Certified", "Local Support", "5-year Warranty", "Quick Delivery"],
        weaknesses: ["Slightly higher price", "Limited customization"],
        evaluationDate: "2024-02-16",
        evaluator: user?.profile?.fullName || "Committee Member"
      },
      {
        id: 2,
        bidderName: "HealthCare Equipment Ltd",
        company: "HealthCare Equipment Ltd",
        bidAmount: 520000,
        technicalScore: 78,
        financialScore: 85,
        complianceStatus: "compliant",
        totalScore: 80.1,
        deliveryTime: "45 days",
        warranty: "3 years",
        paymentTerms: "40% advance, 60% on delivery",
        strengths: ["International Brand", "Training Included", "Comprehensive Support"],
        weaknesses: ["Limited local support", "Higher price", "Longer delivery"],
        evaluationDate: "2024-02-16",
        evaluator: user?.profile?.fullName || "Committee Member"
      },
      {
        id: 3,
        bidderName: "Global Medical Supplies",
        company: "Global Medical Supplies Inc",
        bidAmount: 450000,
        technicalScore: 72,
        financialScore: 95,
        complianceStatus: "conditional",
        totalScore: 78.9,
        deliveryTime: "60 days",
        warranty: "2 years",
        paymentTerms: "50% advance, 50% on delivery",
        strengths: ["Lowest Price", "International Experience"],
        weaknesses: ["Long delivery time", "Short warranty", "No local office"],
        evaluationDate: "2024-02-16",
        evaluator: user?.profile?.fullName || "Committee Member"
      }
    ];

    setBids(mockBids);
    setSelectedTender(tenders.find(t => t.id === tenderId));
    setLoading(false);
  };

  const getScoreColor = (score) => {
    if (score >= 80) return '#059669'; // Green
    if (score >= 70) return '#d97706'; // Amber
    return '#dc2626'; // Red
  };

  const getComplianceColor = (status) => {
    switch (status) {
      case 'compliant': return '#059669';
      case 'non_compliant': return '#dc2626';
      case 'conditional': return '#d97706';
      default: return '#6b7280';
    }
  };

  const getComplianceBackground = (status) => {
    switch (status) {
      case 'compliant': return '#dcfce7';
      case 'non_compliant': return '#fef2f2';
      case 'conditional': return '#fffbeb';
      default: return '#f3f4f6';
    }
  };

  const getRanking = (bid) => {
    const sortedBids = [...bids].sort((a, b) => b.totalScore - a.totalScore);
    return sortedBids.findIndex(b => b.id === bid.id) + 1;
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      <div style={{ 
        backgroundColor: 'white', 
        borderRadius: '12px', 
        padding: '32px',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
        border: '1px solid #e2e8f0'
      }}>
        {/* Header */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '16px', 
          marginBottom: '32px',
          paddingBottom: '24px',
          borderBottom: '2px solid #f1f5f9'
        }}>
          <div style={{
            width: '60px',
            height: '60px',
            backgroundColor: '#7c3aed',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.5rem',
            color: 'white'
          }}>
            📊
          </div>
          <div>
            <h1 style={{ 
              fontSize: '2rem', 
              fontWeight: 'bold', 
              color: '#1e293b',
              margin: 0
            }}>
              Bid Comparison
            </h1>
            <p style={{ 
              fontSize: '1rem', 
              color: '#64748b',
              margin: '4px 0 0 0'
            }}>
              Compare and analyze all submitted bids for better decision making
            </p>
          </div>
        </div>

        {/* Tender Selection */}
        <div style={{ marginBottom: '32px' }}>
          <h2 style={{ 
            fontSize: '1.25rem', 
            fontWeight: '600', 
            color: '#374151',
            marginBottom: '16px'
          }}>
            Select Tender for Comparison
          </h2>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
            gap: '16px' 
          }}>
            {tenders.filter(t => t.status === 'under_evaluation').map(tender => (
              <div
                key={tender.id}
                onClick={() => loadBidsForComparison(tender.id)}
                style={{
                  backgroundColor: selectedTender?.id === tender.id ? '#f8fafc' : 'white',
                  border: selectedTender?.id === tender.id ? '2px solid #7c3aed' : '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '20px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease-in-out'
                }}
                onMouseEnter={(e) => {
                  if (selectedTender?.id !== tender.id) {
                    e.target.style.borderColor = '#7c3aed';
                    e.target.style.transform = 'translateY(-2px)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedTender?.id !== tender.id) {
                    e.target.style.borderColor = '#e2e8f0';
                    e.target.style.transform = 'translateY(0)';
                  }
                }}
              >
                <h3 style={{ 
                  fontSize: '1.125rem', 
                  fontWeight: '600', 
                  color: '#1e293b',
                  margin: '0 0 8px 0'
                }}>
                  {tender.title}
                </h3>
                <p style={{ 
                  fontSize: '0.875rem', 
                  color: '#64748b',
                  margin: '0 0 12px 0'
                }}>
                  {tender.description}
                </p>
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between',
                  fontSize: '0.75rem',
                  color: '#6b7280'
                }}>
                  <span>Budget: ETB {tender.budget?.toLocaleString()}</span>
                  <span>Category: {tender.category}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Comparison Table */}
        {selectedTender && (
          <div>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '24px'
            }}>
              <h2 style={{ 
                fontSize: '1.5rem', 
                fontWeight: '600', 
                color: '#1e293b',
                margin: 0
              }}>
                Comparing Bids for: {selectedTender.title}
              </h2>
              <div style={{ 
                backgroundColor: '#f0f9ff', 
                color: '#0369a1',
                padding: '8px 16px',
                borderRadius: '20px',
                fontSize: '0.875rem',
                fontWeight: '500'
              }}>
                {bids.length} Bids Available for Comparison
              </div>
            </div>

            {loading ? (
              <div style={{ 
                textAlign: 'center', 
                padding: '40px',
                color: '#64748b'
              }}>
                Loading bid data for comparison...
              </div>
            ) : (
              <>
                {/* Comparison Grid */}
                <div style={{ 
                  overflowX: 'auto',
                  marginBottom: '32px'
                }}>
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: `250px repeat(${bids.length}, 1fr)`, 
                    gap: '1px',
                    backgroundColor: '#e2e8f0',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    minWidth: '800px'
                  }}>
                    {/* Header Row */}
                    <div style={{ 
                      backgroundColor: '#1e293b', 
                      color: 'white',
                      padding: '20px',
                      fontWeight: '600',
                      fontSize: '0.875rem'
                    }}>
                      Evaluation Criteria
                    </div>
                    {bids.map((bid, index) => (
                      <div key={bid.id} style={{ 
                        backgroundColor: '#1e293b', 
                        color: 'white',
                        padding: '20px',
                        fontWeight: '600',
                        textAlign: 'center',
                        fontSize: '0.875rem'
                      }}>
                        <div style={{ marginBottom: '8px' }}>{bid.bidderName}</div>
                        <div style={{ 
                          fontSize: '0.75rem',
                          opacity: 0.8
                        }}>
                          Rank: #{getRanking(bid)}
                        </div>
                      </div>
                    ))}

                    {/* Bid Amount */}
                    <div style={{ backgroundColor: '#f8fafc', padding: '16px', fontWeight: '500', fontSize: '0.875rem' }}>
                      Bid Amount (ETB)
                    </div>
                    {bids.map(bid => (
                      <div key={bid.id} style={{ 
                        backgroundColor: 'white', 
                        padding: '16px',
                        textAlign: 'center',
                        fontWeight: '600',
                        color: '#059669',
                        fontSize: '0.875rem'
                      }}>
                        {bid.bidAmount?.toLocaleString()}
                      </div>
                    ))}

                    {/* Technical Score */}
                    <div style={{ backgroundColor: '#f8fafc', padding: '16px', fontWeight: '500', fontSize: '0.875rem' }}>
                      Technical Score
                    </div>
                    {bids.map(bid => (
                      <div key={bid.id} style={{ 
                        backgroundColor: 'white', 
                        padding: '16px',
                        textAlign: 'center',
                        fontWeight: '600',
                        color: getScoreColor(bid.technicalScore),
                        fontSize: '0.875rem'
                      }}>
                        {bid.technicalScore}/100
                      </div>
                    ))}

                    {/* Financial Score */}
                    <div style={{ backgroundColor: '#f8fafc', padding: '16px', fontWeight: '500', fontSize: '0.875rem' }}>
                      Financial Score
                    </div>
                    {bids.map(bid => (
                      <div key={bid.id} style={{ 
                        backgroundColor: 'white', 
                        padding: '16px',
                        textAlign: 'center',
                        fontWeight: '600',
                        color: getScoreColor(bid.financialScore),
                        fontSize: '0.875rem'
                      }}>
                        {bid.financialScore}/100
                      </div>
                    ))}

                    {/* Total Score */}
                    <div style={{ backgroundColor: '#f8fafc', padding: '16px', fontWeight: '500', fontSize: '0.875rem' }}>
                      Total Score
                    </div>
                    {bids.map(bid => (
                      <div key={bid.id} style={{ 
                        backgroundColor: 'white', 
                        padding: '16px',
                        textAlign: 'center',
                        fontWeight: '600',
                        color: getScoreColor(bid.totalScore),
                        fontSize: '0.875rem'
                      }}>
                        {bid.totalScore.toFixed(1)}
                      </div>
                    ))}

                    {/* Compliance Status */}
                    <div style={{ backgroundColor: '#f8fafc', padding: '16px', fontWeight: '500', fontSize: '0.875rem' }}>
                      Compliance Status
                    </div>
                    {bids.map(bid => (
                      <div key={bid.id} style={{ 
                        backgroundColor: 'white', 
                        padding: '16px',
                        textAlign: 'center',
                        fontSize: '0.875rem'
                      }}>
                        <span style={{
                          backgroundColor: getComplianceBackground(bid.complianceStatus),
                          color: getComplianceColor(bid.complianceStatus),
                          padding: '6px 12px',
                          borderRadius: '20px',
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          textTransform: 'capitalize',
                          display: 'inline-block'
                        }}>
                          {bid.complianceStatus.replace('_', ' ')}
                        </span>
                      </div>
                    ))}

                    {/* Delivery Time */}
                    <div style={{ backgroundColor: '#f8fafc', padding: '16px', fontWeight: '500', fontSize: '0.875rem' }}>
                      Delivery Time
                    </div>
                    {bids.map(bid => (
                      <div key={bid.id} style={{ 
                        backgroundColor: 'white', 
                        padding: '16px',
                        textAlign: 'center',
                        fontSize: '0.875rem'
                      }}>
                        {bid.deliveryTime}
                      </div>
                    ))}

                    {/* Warranty */}
                    <div style={{ backgroundColor: '#f8fafc', padding: '16px', fontWeight: '500', fontSize: '0.875rem' }}>
                      Warranty Period
                    </div>
                    {bids.map(bid => (
                      <div key={bid.id} style={{ 
                        backgroundColor: 'white', 
                        padding: '16px',
                        textAlign: 'center',
                        fontSize: '0.875rem'
                      }}>
                        {bid.warranty}
                      </div>
                    ))}

                    {/* Payment Terms */}
                    <div style={{ backgroundColor: '#f8fafc', padding: '16px', fontWeight: '500', fontSize: '0.875rem' }}>
                      Payment Terms
                    </div>
                    {bids.map(bid => (
                      <div key={bid.id} style={{ 
                        backgroundColor: 'white', 
                        padding: '16px',
                        textAlign: 'center',
                        fontSize: '0.75rem'
                      }}>
                        {bid.paymentTerms}
                      </div>
                    ))}

                    {/* Strengths */}
                    <div style={{ backgroundColor: '#f8fafc', padding: '16px', fontWeight: '500', fontSize: '0.875rem' }}>
                      Key Strengths
                    </div>
                    {bids.map(bid => (
                      <div key={bid.id} style={{ 
                        backgroundColor: 'white', 
                        padding: '16px',
                        fontSize: '0.75rem'
                      }}>
                        <ul style={{ margin: 0, paddingLeft: '16px', textAlign: 'left' }}>
                          {bid.strengths.map((strength, index) => (
                            <li key={index} style={{ color: '#059669', marginBottom: '4px' }}>
                              {strength}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}

                    {/* Weaknesses */}
                    <div style={{ backgroundColor: '#f8fafc', padding: '16px', fontWeight: '500', fontSize: '0.875rem' }}>
                      Areas of Concern
                    </div>
                    {bids.map(bid => (
                      <div key={bid.id} style={{ 
                        backgroundColor: 'white', 
                        padding: '16px',
                        fontSize: '0.75rem'
                      }}>
                        <ul style={{ margin: 0, paddingLeft: '16px', textAlign: 'left' }}>
                          {bid.weaknesses.map((weakness, index) => (
                            <li key={index} style={{ color: '#dc2626', marginBottom: '4px' }}>
                              {weakness}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recommendation Section */}
                <div style={{ 
                  marginTop: '32px',
                  padding: '24px',
                  backgroundColor: '#f0f9ff',
                  borderRadius: '8px',
                  border: '1px solid #bae6fd'
                }}>
                  <h3 style={{ 
                    fontSize: '1.25rem', 
                    fontWeight: '600', 
                    color: '#0369a1',
                    marginBottom: '16px'
                  }}>
                    📋 Evaluation Summary & Recommendation
                  </h3>
                  
                  {bids.length > 0 && (
                    <div>
                      <div style={{ 
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '16px',
                        marginBottom: '20px'
                      }}>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: '0.875rem', color: '#64748b' }}>Highest Score</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#059669' }}>
                            {Math.max(...bids.map(b => b.totalScore)).toFixed(1)}
                          </div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: '0.875rem', color: '#64748b' }}>Lowest Score</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#dc2626' }}>
                            {Math.min(...bids.map(b => b.totalScore)).toFixed(1)}
                          </div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: '0.875rem', color: '#64748b' }}>Average Score</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#d97706' }}>
                            {(bids.reduce((sum, bid) => sum + bid.totalScore, 0) / bids.length).toFixed(1)}
                          </div>
                        </div>
                      </div>

                      <div style={{ 
                        backgroundColor: 'white',
                        padding: '20px',
                        borderRadius: '8px',
                        border: '2px solid #7c3aed'
                      }}>
                        <h4 style={{ 
                          color: '#7c3aed', 
                          fontWeight: '600',
                          marginBottom: '12px',
                          fontSize: '1.125rem'
                        }}>
                          🏆 Recommended Bidder: {bids[0]?.bidderName}
                        </h4>
                        <p style={{ 
                          color: '#374151',
                          margin: '0 0 12px 0',
                          fontSize: '0.875rem'
                        }}>
                          <strong>Reason:</strong> This bidder achieved the highest total score of {bids[0]?.totalScore.toFixed(1)} 
                          with excellent technical compliance ({bids[0]?.technicalScore}/100) and competitive pricing.
                        </p>
                        <div style={{ 
                          display: 'flex',
                          gap: '16px',
                          fontSize: '0.75rem',
                          color: '#64748b'
                        }}>
                          <span>✅ Technical: {bids[0]?.technicalScore}/100</span>
                          <span>✅ Financial: {bids[0]?.financialScore}/100</span>
                          <span>✅ Compliance: {bids[0]?.complianceStatus}</span>
                          <span>✅ Price: ETB {bids[0]?.bidAmount?.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {!selectedTender && (
          <div style={{ 
            textAlign: 'center', 
            padding: '60px 20px',
            color: '#64748b'
          }}>
            <div style={{ fontSize: '4rem', marginBottom: '16px' }}>📊</div>
            <h3 style={{ 
              fontSize: '1.25rem', 
              fontWeight: '600', 
              color: '#374151',
              marginBottom: '8px'
            }}>
              No Tender Selected for Comparison
            </h3>
            <p>Please select a tender from the list above to start bid comparison.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default BidComparison;