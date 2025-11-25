import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';

const PhysicalInspection = () => {
  const { user } = useAuth();
  const [inspectionTasks, setInspectionTasks] = useState([]);
  const [selectedInspection, setSelectedInspection] = useState(null);
  const [inspectionData, setInspectionData] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchBids = async () => {
      setLoading(true);
      try {
        // Fetch bids that need physical inspection
        const [bidsRes, tendersRes] = await Promise.all([
          fetch('http://localhost:5000/api/bids'),
          fetch('http://localhost:5000/api/tenders')
        ]);

        const bidsJson = await bidsRes.json();
        const tendersJson = await tendersRes.json();

        if (bidsJson.success && tendersJson.success) {
          const bids = bidsJson.data || [];
          const tenders = tendersJson.data || [];

          // Filter bids that need physical inspection (submitted or under_review)
          const pendingBids = bids
            .filter(bid => bid.status === 'submitted' || bid.status === 'under_review')
            .map(bid => {
              const tender = tenders.find(t => t._id === (bid.tender?._id || bid.tender));
              return {
                id: bid._id,
                bidId: bid._id,
                tenderTitle: tender?.title || 'Unknown Tender',
                tenderId: tender?._id || bid.tender,
                bidderName: bid.bidderName || 'Unknown Bidder',
                deliveryDate: tender?.closingDate ? new Date(tender.closingDate).toLocaleDateString() : new Date().toLocaleDateString(),
                inspectionType: tender?.category?.toLowerCase().includes('medical') ? 'medical_equipment' : 
                              tender?.category?.toLowerCase().includes('chemical') ? 'chemicals' : 'food_supplies',
                location: "WSU Main Campus",
                items: [
                  {
                    id: 1,
                    name: tender?.category || "Item",
                    brand: "N/A",
                    model: "N/A",
                    serialNumber: "N/A",
                    manufacturingDate: new Date().toISOString().split('T')[0],
                    expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                    quantity: 1,
                    safetyChecks: {
                      electricalSafety: "pending",
                      mechanicalSafety: "pending",
                      calibration: "pending"
                    },
                    complianceStatus: "pending",
                    safetyRemarks: ""
                  }
                ],
                requiredCertificates: ["Safety Certificate", "Quality Certificate"],
                status: bid.status
              };
            });

          setInspectionTasks(pendingBids);
        } else {
          setInspectionTasks([]);
        }
      } catch (error) {
        console.error('Error fetching bids for inspection:', error);
        setInspectionTasks([]);
      } finally {
        setLoading(false);
      }
    };

    fetchBids();
  }, []);

  const startInspection = (taskId) => {
    const task = inspectionTasks.find(t => t.id === taskId);
    setSelectedInspection(task);
    setInspectionData({
      ...inspectionData,
      [taskId]: {
        inspectionDate: new Date().toISOString().split('T')[0],
        inspector: user?.profile?.fullName,
        findings: [],
        overallSafety: 'pending'
      }
    });
  };

  const handleSafetyCheck = (taskId, itemId, checkType, status) => {
    const updatedTasks = inspectionTasks.map(task =>
      task.id === taskId
        ? {
            ...task,
            items: task.items.map(item =>
              item.id === itemId
                ? {
                    ...item,
                    safetyChecks: {
                      ...item.safetyChecks,
                      [checkType]: status
                    }
                  }
                : item
            )
          }
        : task
    );
    setInspectionTasks(updatedTasks);
  };

  const handleComplianceStatus = (taskId, itemId, status) => {
    const updatedTasks = inspectionTasks.map(task =>
      task.id === taskId
        ? {
            ...task,
            items: task.items.map(item =>
              item.id === itemId
                ? { ...item, complianceStatus: status }
                : item
            )
          }
        : task
    );
    setInspectionTasks(updatedTasks);
  };

  const handleSafetyRemarks = (taskId, itemId, remarks) => {
    const updatedTasks = inspectionTasks.map(task =>
      task.id === taskId
        ? {
            ...task,
            items: task.items.map(item =>
              item.id === itemId
                ? { ...item, safetyRemarks: remarks }
                : item
            )
          }
        : task
    );
    setInspectionTasks(updatedTasks);
  };

  const calculateSafetyScore = (item) => {
    const checks = Object.values(item.safetyChecks);
    const passed = checks.filter(status => status === 'passed').length;
    const total = checks.length;
    return total > 0 ? Math.round((passed / total) * 100) : 0;
  };

  const submitInspection = async (taskId) => {
    const task = inspectionTasks.find(t => t.id === taskId);
    if (!task) {
      alert("Task not found");
      return;
    }
    
    // Calculate overall safety
    const safetyScores = task.items.map(item => calculateSafetyScore(item));
    const averageScore = safetyScores.length > 0 
      ? safetyScores.reduce((sum, score) => sum + score, 0) / safetyScores.length 
      : 70;
    
    let overallSafety;
    if (averageScore >= 90) overallSafety = 'excellent';
    else if (averageScore >= 75) overallSafety = 'good';
    else if (averageScore >= 60) overallSafety = 'fair';
    else overallSafety = 'poor';

    // Convert safety score to technical score (optional, can also be stored separately)
    const technicalScore = Math.round(averageScore);

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/evaluations/${task.bidId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({
          technicalScore,
          status: 'under_review'
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to submit inspection');
      }

      alert(`✅ Safety inspection completed! Overall safety: ${overallSafety}`);

      // Remove the task from the list (it's been inspected)
      const updatedTasks = inspectionTasks.filter(t => t.id !== taskId);
      setInspectionTasks(updatedTasks);
      setSelectedInspection(null);
    } catch (error) {
      console.error('Error submitting inspection:', error);
      alert(`❌ Error: ${error.message || 'Failed to submit inspection'}`);
    } finally {
      setLoading(false);
    }
  };

  const getInspectionTypeIcon = (type) => {
    switch (type) {
      case 'medical_equipment': return '🏥';
      case 'chemicals': return '🧪';
      case 'food_supplies': return '🍽️';
      default: return '📦';
    }
  };

  const getSafetyColor = (score) => {
    if (score >= 90) return '#059669';
    if (score >= 75) return '#d97706';
    if (score >= 60) return '#f59e0b';
    return '#dc2626';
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
            backgroundColor: '#dc2626',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.5rem',
            color: 'white'
          }}>
            🏥
          </div>
          <div>
            <h1 style={{ 
              fontSize: '2rem', 
              fontWeight: 'bold', 
              color: '#1e293b',
              margin: 0
            }}>
              Physical Safety Inspection
            </h1>
            <p style={{ 
              fontSize: '1rem', 
              color: '#64748b',
              margin: '4px 0 0 0'
            }}>
              Verify safety, quality, and compliance of delivered goods and equipment
            </p>
          </div>
        </div>

        {/* Inspection Tasks List */}
        {!selectedInspection && (
          <div>
            <h2 style={{ 
              fontSize: '1.5rem', 
              fontWeight: '600', 
              color: '#1e293b',
              marginBottom: '24px'
            }}>
              Pending Safety Inspections
            </h2>

            {loading ? (
              <div style={{ 
                textAlign: 'center', 
                padding: '60px 20px',
                color: '#64748b'
              }}>
                <div style={{ fontSize: '2rem', marginBottom: '16px' }}>⏳</div>
                <p>Loading bids for physical inspection...</p>
              </div>
            ) : inspectionTasks.length === 0 ? (
              <div style={{ 
                textAlign: 'center', 
                padding: '60px 20px',
                color: '#64748b'
              }}>
                <div style={{ fontSize: '4rem', marginBottom: '16px' }}>✅</div>
                <h3 style={{ 
                  fontSize: '1.25rem', 
                  fontWeight: '600', 
                  color: '#374151',
                  marginBottom: '8px'
                }}>
                  No Pending Safety Inspections
                </h3>
                <p>All delivered items have been inspected for safety and compliance.</p>
              </div>
            ) : (
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))', 
                gap: '20px' 
              }}>
                {inspectionTasks.map(task => (
                  <div key={task.id} style={{
                    backgroundColor: '#fef2f2',
                    border: '2px solid #fecaca',
                    borderRadius: '12px',
                    padding: '24px',
                    transition: 'all 0.2s ease-in-out'
                  }}>
                    <div style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: '16px'
                    }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                          <span style={{ fontSize: '1.5rem' }}>
                            {getInspectionTypeIcon(task.inspectionType)}
                          </span>
                          <h3 style={{ 
                            fontSize: '1.25rem', 
                            fontWeight: '600', 
                            color: '#1e293b',
                            margin: 0
                          }}>
                            {task.tenderTitle}
                          </h3>
                        </div>
                        <p style={{ 
                          fontSize: '0.875rem', 
                          color: '#64748b',
                          margin: '0 0 4px 0'
                        }}>
                          <strong>Supplier:</strong> {task.bidderName}
                        </p>
                        <p style={{ 
                          fontSize: '0.875rem', 
                          color: '#64748b',
                          margin: '0 0 4px 0'
                        }}>
                          <strong>Location:</strong> {task.location}
                        </p>
                        <p style={{ 
                          fontSize: '0.875rem', 
                          color: '#64748b',
                          margin: 0
                        }}>
                          <strong>Delivery Date:</strong> {task.deliveryDate}
                        </p>
                      </div>
                      <span style={{
                        backgroundColor: '#dc2626',
                        color: 'white',
                        padding: '4px 12px',
                        borderRadius: '20px',
                        fontSize: '0.75rem',
                        fontWeight: '500',
                        textTransform: 'capitalize'
                      }}>
                        Safety Inspection Required
                      </span>
                    </div>

                    <div style={{ marginBottom: '20px' }}>
                      <h4 style={{ 
                        fontSize: '0.875rem', 
                        fontWeight: '600', 
                        color: '#374151',
                        marginBottom: '8px'
                      }}>
                        Items for Safety Check:
                      </h4>
                      <ul style={{ 
                        margin: 0, 
                        paddingLeft: '20px',
                        fontSize: '0.875rem',
                        color: '#64748b'
                      }}>
                        {task.items.map(item => (
                          <li key={item.id}>
                            {item.name} - {item.brand} ({item.quantity} units)
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div style={{ marginBottom: '20px' }}>
                      <h4 style={{ 
                        fontSize: '0.875rem', 
                        fontWeight: '600', 
                        color: '#374151',
                        marginBottom: '8px'
                      }}>
                        Required Safety Certificates:
                      </h4>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {task.requiredCertificates.map((cert, index) => (
                          <span key={index} style={{
                            backgroundColor: '#f3f4f6',
                            color: '#374151',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '0.75rem'
                          }}>
                            📄 {cert}
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={() => startInspection(task.id)}
                      style={{
                        width: '100%',
                        backgroundColor: '#dc2626',
                        color: 'white',
                        border: 'none',
                        padding: '12px',
                        borderRadius: '8px',
                        fontSize: '0.875rem',
                        fontWeight: '500',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px'
                      }}
                    >
                      🔍 Start Safety Inspection
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Safety Inspection Form */}
        {selectedInspection && (
          <div>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '24px'
            }}>
              <div>
                <h2 style={{ 
                  fontSize: '1.5rem', 
                  fontWeight: '600', 
                  color: '#1e293b',
                  margin: '0 0 8px 0'
                }}>
                  Safety Inspection: {selectedInspection.tenderTitle}
                </h2>
                <p style={{ 
                  fontSize: '1rem', 
                  color: '#64748b',
                  margin: 0
                }}>
                  Supplier: {selectedInspection.bidderName} | Type: {selectedInspection.inspectionType.replace('_', ' ')}
                </p>
              </div>
              <button
                onClick={() => setSelectedInspection(null)}
                style={{
                  backgroundColor: '#6b7280',
                  color: 'white',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  fontSize: '0.875rem',
                  cursor: 'pointer'
                }}
              >
                ← Back to Tasks
              </button>
            </div>

            {/* Inspection Details */}
            <div style={{ 
              backgroundColor: '#fef2f2',
              padding: '20px',
              borderRadius: '8px',
              marginBottom: '24px',
              border: '1px solid #fecaca'
            }}>
              <h3 style={{ 
                fontSize: '1.125rem', 
                fontWeight: '600', 
                color: '#dc2626',
                marginBottom: '12px'
              }}>
                🔬 Safety Inspection Details
              </h3>
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
                gap: '16px',
                fontSize: '0.875rem'
              }}>
                <div>
                  <strong>Inspector:</strong> {user?.profile?.fullName}
                </div>
                <div>
                  <strong>Inspection Date:</strong> {new Date().toLocaleDateString()}
                </div>
                <div>
                  <strong>Location:</strong> {selectedInspection.location}
                </div>
                <div>
                  <strong>Inspection Type:</strong> {selectedInspection.inspectionType.replace('_', ' ')}
                </div>
              </div>
            </div>

            {/* Items Safety Inspection */}
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{ 
                fontSize: '1.25rem', 
                fontWeight: '600', 
                color: '#1e293b',
                marginBottom: '16px'
              }}>
                Items Safety Verification
              </h3>

              {selectedInspection.items.map((item, index) => {
                const safetyScore = calculateSafetyScore(item);
                return (
                  <div key={item.id} style={{
                    backgroundColor: 'white',
                    border: '2px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '20px',
                    marginBottom: '20px'
                  }}>
                    <div style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: '16px'
                    }}>
                      <div>
                        <h4 style={{ 
                          fontSize: '1rem', 
                          fontWeight: '600', 
                          color: '#1e293b',
                          margin: '0 0 8px 0'
                        }}>
                          {item.name}
                        </h4>
                        <div style={{ 
                          display: 'grid', 
                          gridTemplateColumns: '1fr 1fr', 
                          gap: '8px',
                          fontSize: '0.875rem',
                          color: '#64748b'
                        }}>
                          <div><strong>Brand:</strong> {item.brand}</div>
                          <div><strong>Model:</strong> {item.model}</div>
                          <div><strong>Serial No:</strong> {item.serialNumber}</div>
                          <div><strong>Manufactured:</strong> {item.manufacturingDate}</div>
                          <div><strong>Expiry:</strong> {item.expiryDate}</div>
                          <div><strong>Quantity:</strong> {item.quantity} {item.unit}</div>
                        </div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ 
                          fontSize: '2rem', 
                          fontWeight: 'bold', 
                          color: getSafetyColor(safetyScore)
                        }}>
                          {safetyScore}%
                        </div>
                        <div style={{ 
                          fontSize: '0.75rem', 
                          color: '#64748b'
                        }}>
                          Safety Score
                        </div>
                      </div>
                    </div>

                    {/* Safety Checks */}
                    <div style={{ marginBottom: '16px' }}>
                      <h5 style={{ 
                        fontSize: '0.875rem', 
                        fontWeight: '600', 
                        color: '#374151',
                        marginBottom: '12px'
                      }}>
                        Safety Checks:
                      </h5>
                      <div style={{ 
                        display: 'grid', 
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
                        gap: '12px'
                      }}>
                        {Object.entries(item.safetyChecks).map(([check, status]) => (
                          <div key={check} style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '8px',
                            backgroundColor: '#f8fafc',
                            borderRadius: '4px'
                          }}>
                            <span style={{ 
                              fontSize: '0.75rem', 
                              fontWeight: '500',
                              textTransform: 'capitalize'
                            }}>
                              {check.replace(/([A-Z])/g, ' $1')}:
                            </span>
                            <select
                              value={status}
                              onChange={(e) => handleSafetyCheck(selectedInspection.id, item.id, check, e.target.value)}
                              style={{
                                padding: '4px 8px',
                                border: '1px solid #d1d5db',
                                borderRadius: '4px',
                                fontSize: '0.75rem'
                              }}
                            >
                              <option value="pending">Pending</option>
                              <option value="passed">Passed</option>
                              <option value="failed">Failed</option>
                              <option value="na">N/A</option>
                            </select>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Compliance Status */}
                    <div style={{ marginBottom: '12px' }}>
                      <label style={{ 
                        display: 'block', 
                        fontSize: '0.875rem', 
                        fontWeight: '500',
                        color: '#374151',
                        marginBottom: '8px'
                      }}>
                        Compliance Status:
                      </label>
                      <select
                        value={item.complianceStatus}
                        onChange={(e) => handleComplianceStatus(selectedInspection.id, item.id, e.target.value)}
                        style={{
                          width: '100%',
                          padding: '8px',
                          border: '1px solid #d1d5db',
                          borderRadius: '4px',
                          fontSize: '0.875rem'
                        }}
                      >
                        <option value="pending">Pending Review</option>
                        <option value="compliant">Compliant - Safe to Use</option>
                        <option value="non_compliant">Non-Compliant - Do Not Use</option>
                        <option value="conditional">Conditional - Requires Attention</option>
                      </select>
                    </div>

                    {/* Safety Remarks */}
                    <div>
                      <label style={{ 
                        display: 'block', 
                        fontSize: '0.875rem', 
                        fontWeight: '500',
                        color: '#374151',
                        marginBottom: '8px'
                      }}>
                        Safety Remarks & Recommendations:
                      </label>
                      <textarea
                        value={item.safetyRemarks}
                        onChange={(e) => handleSafetyRemarks(selectedInspection.id, item.id, e.target.value)}
                        placeholder="Enter safety observations, issues found, and recommendations..."
                        rows="3"
                        style={{
                          width: '100%',
                          padding: '8px',
                          border: '1px solid #d1d5db',
                          borderRadius: '4px',
                          fontSize: '0.875rem',
                          resize: 'vertical'
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Submit Inspection */}
            <div style={{ 
              display: 'flex', 
              justifyContent: 'flex-end',
              gap: '12px',
              paddingTop: '24px',
              borderTop: '2px solid #f1f5f9'
            }}>
              <button
                onClick={() => setSelectedInspection(null)}
                style={{
                  backgroundColor: '#6b7280',
                  color: 'white',
                  border: 'none',
                  padding: '12px 24px',
                  borderRadius: '8px',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => submitInspection(selectedInspection.id)}
                disabled={loading}
                style={{
                  backgroundColor: loading ? '#9ca3af' : '#059669',
                  color: 'white',
                  border: 'none',
                  padding: '12px 24px',
                  borderRadius: '8px',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                {loading ? '⏳ Submitting...' : '✅ Complete Safety Inspection'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PhysicalInspection;