import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';

const TechnicalEvaluation = () => {
  const { user } = useAuth();
  const [inspectionTasks, setInspectionTasks] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [evaluationData, setEvaluationData] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchBids = async () => {
      setLoading(true);
      try {
        // Fetch bids that need technical evaluation
        const [bidsRes, tendersRes] = await Promise.all([
          fetch('http://localhost:5000/api/bids'),
          fetch('http://localhost:5000/api/tenders')
        ]);

        const bidsJson = await bidsRes.json();
        const tendersJson = await tendersRes.json();

        if (bidsJson.success && tendersJson.success) {
          const bids = bidsJson.data || [];
          const tenders = tendersJson.data || [];

          // Filter bids that need technical evaluation (submitted or under_review, and technicalScore is 0 or null)
          const pendingBids = bids
            .filter(bid => (bid.status === 'submitted' || bid.status === 'under_review') && (!bid.technicalScore || bid.technicalScore === 0))
            .map(bid => {
              const tender = tenders.find(t => t._id === (bid.tender?._id || bid.tender));
              return {
                id: bid._id,
                bidId: bid._id,
                tenderTitle: tender?.title || 'Unknown Tender',
                tenderId: tender?._id || bid.tender,
                bidderName: bid.bidderName || 'Unknown Bidder',
                proposedAmount: bid.proposedAmount || 0,
                currency: bid.currency || 'ETB',
                deliveryDate: tender?.closingDate ? new Date(tender.closingDate).toLocaleDateString() : 'N/A',
                inspectionDate: new Date().toLocaleDateString(),
                location: "WSU Main Campus", // Default location
                items: [
                  {
                    id: 1,
                    name: tender?.category || "Item",
                    specification: tender?.description || "No specification provided",
                    quantity: 1,
                    deliveredQuantity: 1,
                    condition: bid.technicalScore > 0 ? "good" : "pending",
                    compliance: bid.technicalScore > 0 ? (bid.technicalScore >= 70 ? "compliant" : "conditional") : "pending"
                  }
                ],
                technicalDocuments: tender?.documents?.map(doc => doc.name || doc) || [],
                status: bid.status,
                technicalScore: bid.technicalScore || 0
              };
            });

          setInspectionTasks(pendingBids);
        } else {
          setInspectionTasks([]);
        }
      } catch (error) {
        console.error('Error fetching bids for evaluation:', error);
        setInspectionTasks([]);
      } finally {
        setLoading(false);
      }
    };

    fetchBids();
  }, []);

  const handleInspectionStart = (taskId) => {
    const task = inspectionTasks.find(t => t.id === taskId);
    setSelectedTask(task);
    setEvaluationData({
      ...evaluationData,
      [taskId]: {
        inspectionDate: new Date().toISOString().split('T')[0],
        inspector: user?.profile?.fullName,
        findings: [],
        overallCompliance: 'pending'
      }
    });
  };

  const handleItemEvaluation = (taskId, itemId, field, value) => {
    setEvaluationData(prev => ({
      ...prev,
      [taskId]: {
        ...prev[taskId],
        findings: prev[taskId]?.findings?.map(finding => 
          finding.itemId === itemId 
            ? { ...finding, [field]: value }
            : finding
        ) || []
      }
    }));
  };

  const addFinding = (taskId, itemId) => {
    const newFinding = {
      id: Date.now(),
      itemId,
      description: '',
      severity: 'low',
      recommendation: '',
      photoEvidence: null
    };

    setEvaluationData(prev => ({
      ...prev,
      [taskId]: {
        ...prev[taskId],
        findings: [...(prev[taskId]?.findings || []), newFinding]
      }
    }));
  };

  const handleComplianceChange = (taskId, itemId, compliance) => {
    const updatedTasks = inspectionTasks.map(task => 
      task.id === taskId 
        ? {
            ...task,
            items: task.items.map(item =>
              item.id === itemId
                ? { ...item, compliance }
                : item
            )
          }
        : task
    );
    setInspectionTasks(updatedTasks);
  };

  const handleConditionChange = (taskId, itemId, condition) => {
    const updatedTasks = inspectionTasks.map(task => 
      task.id === taskId 
        ? {
            ...task,
            items: task.items.map(item =>
              item.id === itemId
                ? { ...item, condition }
                : item
            )
          }
        : task
    );
    setInspectionTasks(updatedTasks);
  };

  const submitEvaluation = async (taskId) => {
    const task = inspectionTasks.find(t => t.id === taskId);
    if (!task) {
      alert("Task not found");
      return;
    }

    // Calculate technical score based on compliance
    const compliantItems = task.items.filter(item => item.compliance === 'compliant').length;
    const totalItems = task.items.length;
    const complianceRate = totalItems > 0 ? (compliantItems / totalItems) * 100 : 0;
    
    // Calculate score based on condition as well
    let technicalScore = 0;
    if (complianceRate >= 80) {
      technicalScore = task.items.every(item => item.condition === 'excellent' || item.condition === 'good') ? 90 : 75;
    } else if (complianceRate >= 60) {
      technicalScore = 60;
    } else {
      technicalScore = 40;
    }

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
        throw new Error(result.message || 'Failed to submit evaluation');
      }

      alert("✅ Technical evaluation submitted successfully!");

      // Remove the task from the list (it's been evaluated)
      const updatedTasks = inspectionTasks.filter(t => t.id !== taskId);
      setInspectionTasks(updatedTasks);
      setSelectedTask(null);
    } catch (error) {
      console.error('Error submitting evaluation:', error);
      alert(`❌ Error: ${error.message || 'Failed to submit evaluation'}`);
    } finally {
      setLoading(false);
    }
  };

  const downloadDocument = (documentName) => {
    alert(`Downloading document: ${documentName}`);
    // In real implementation, this would trigger file download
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
            backgroundColor: '#0369a1',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.5rem',
            color: 'white'
          }}>
            🔧
          </div>
          <div>
            <h1 style={{ 
              fontSize: '2rem', 
              fontWeight: 'bold', 
              color: '#1e293b',
              margin: 0
            }}>
              Technical Evaluation
            </h1>
            <p style={{ 
              fontSize: '1rem', 
              color: '#64748b',
              margin: '4px 0 0 0'
            }}>
              Physical inspection and technical compliance verification of delivered goods
            </p>
          </div>
        </div>

        {/* Inspection Tasks List */}
        {!selectedTask && (
          <div>
            <h2 style={{ 
              fontSize: '1.5rem', 
              fontWeight: '600', 
              color: '#1e293b',
              marginBottom: '24px'
            }}>
              Pending Inspection Tasks
            </h2>

            {loading ? (
              <div style={{ 
                textAlign: 'center', 
                padding: '60px 20px',
                color: '#64748b'
              }}>
                <div style={{ fontSize: '2rem', marginBottom: '16px' }}>⏳</div>
                <p>Loading bids for technical evaluation...</p>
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
                  No Pending Inspections
                </h3>
                <p>All delivered items have been inspected and evaluated.</p>
              </div>
            ) : (
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', 
                gap: '20px' 
              }}>
                {inspectionTasks.map(task => (
                  <div key={task.id} style={{
                    backgroundColor: '#f8fafc',
                    border: '2px solid #e2e8f0',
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
                        <h3 style={{ 
                          fontSize: '1.25rem', 
                          fontWeight: '600', 
                          color: '#1e293b',
                          margin: '0 0 8px 0'
                        }}>
                          {task.tenderTitle}
                        </h3>
                        <p style={{ 
                          fontSize: '0.875rem', 
                          color: '#64748b',
                          margin: '0 0 4px 0'
                        }}>
                          <strong>Bidder:</strong> {task.bidderName}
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
                          margin: '0 0 4px 0'
                        }}>
                          <strong>Proposed Amount:</strong> {task.proposedAmount?.toLocaleString()} {task.currency}
                        </p>
                        <p style={{ 
                          fontSize: '0.875rem', 
                          color: '#64748b',
                          margin: 0
                        }}>
                          <strong>Status:</strong> {task.status.replace('_', ' ')}
                        </p>
                      </div>
                      <span style={{
                        backgroundColor: '#f59e0b',
                        color: 'white',
                        padding: '4px 12px',
                        borderRadius: '20px',
                        fontSize: '0.75rem',
                        fontWeight: '500'
                      }}>
                        Pending Inspection
                      </span>
                    </div>

                    <div style={{ marginBottom: '20px' }}>
                      <h4 style={{ 
                        fontSize: '0.875rem', 
                        fontWeight: '600', 
                        color: '#374151',
                        marginBottom: '8px'
                      }}>
                        Items to Inspect:
                      </h4>
                      <ul style={{ 
                        margin: 0, 
                        paddingLeft: '20px',
                        fontSize: '0.875rem',
                        color: '#64748b'
                      }}>
                        {task.items.map(item => (
                          <li key={item.id}>
                            {item.name} ({item.quantity} units)
                          </li>
                        ))}
                      </ul>
                    </div>

                    {task.technicalDocuments && task.technicalDocuments.length > 0 && (
                      <div style={{ marginBottom: '20px' }}>
                        <h4 style={{ 
                          fontSize: '0.875rem', 
                          fontWeight: '600', 
                          color: '#374151',
                          marginBottom: '8px'
                        }}>
                          Technical Documents:
                        </h4>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          {task.technicalDocuments.map((doc, index) => (
                            <button
                              key={index}
                              onClick={() => downloadDocument(typeof doc === 'string' ? doc : doc.name || doc.url)}
                              style={{
                                backgroundColor: '#3b82f6',
                                color: 'white',
                                border: 'none',
                                padding: '6px 12px',
                                borderRadius: '4px',
                                fontSize: '0.75rem',
                                cursor: 'pointer'
                              }}
                            >
                              📄 {typeof doc === 'string' ? doc : doc.name || doc.url}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <button
                      onClick={() => handleInspectionStart(task.id)}
                      style={{
                        width: '100%',
                        backgroundColor: '#0369a1',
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
                      🔍 Start Inspection
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Inspection Form */}
        {selectedTask && (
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
                  Technical Inspection: {selectedTask.tenderTitle}
                </h2>
                <p style={{ 
                  fontSize: '1rem', 
                  color: '#64748b',
                  margin: 0
                }}>
                  Bidder: {selectedTask.bidderName} | Location: {selectedTask.location}
                </p>
              </div>
              <button
                onClick={() => setSelectedTask(null)}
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
              backgroundColor: '#f0f9ff',
              padding: '20px',
              borderRadius: '8px',
              marginBottom: '24px',
              border: '1px solid #bae6fd'
            }}>
              <h3 style={{ 
                fontSize: '1.125rem', 
                fontWeight: '600', 
                color: '#0369a1',
                marginBottom: '12px'
              }}>
                Inspection Details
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
                  <strong>Location:</strong> {selectedTask.location}
                </div>
                <div>
                  <strong>Delivery Date:</strong> {selectedTask.deliveryDate}
                </div>
              </div>
            </div>

            {/* Items Inspection */}
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{ 
                fontSize: '1.25rem', 
                fontWeight: '600', 
                color: '#1e293b',
                marginBottom: '16px'
              }}>
                Items Inspection
              </h3>

              {selectedTask.items.map((item, index) => (
                <div key={item.id} style={{
                  backgroundColor: 'white',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '20px',
                  marginBottom: '16px'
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
                      <p style={{ 
                        fontSize: '0.875rem', 
                        color: '#64748b',
                        margin: '0 0 4px 0'
                      }}>
                        <strong>Specification:</strong> {item.specification}
                      </p>
                      <p style={{ 
                        fontSize: '0.875rem', 
                        color: '#64748b',
                        margin: 0
                      }}>
                        <strong>Quantity:</strong> {item.deliveredQuantity} of {item.quantity} delivered
                      </p>
                    </div>
                  </div>

                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: '1fr 1fr', 
                    gap: '16px',
                    marginBottom: '16px'
                  }}>
                    {/* Physical Condition */}
                    <div>
                      <label style={{ 
                        display: 'block', 
                        fontSize: '0.875rem', 
                        fontWeight: '500',
                        color: '#374151',
                        marginBottom: '8px'
                      }}>
                        Physical Condition:
                      </label>
                      <select
                        value={item.condition}
                        onChange={(e) => handleConditionChange(selectedTask.id, item.id, e.target.value)}
                        style={{
                          width: '100%',
                          padding: '8px',
                          border: '1px solid #d1d5db',
                          borderRadius: '4px',
                          fontSize: '0.875rem'
                        }}
                      >
                        <option value="pending">Select Condition</option>
                        <option value="excellent">Excellent - No issues</option>
                        <option value="good">Good - Minor issues</option>
                        <option value="fair">Fair - Some damage</option>
                        <option value="poor">Poor - Significant damage</option>
                        <option value="defective">Defective - Not functional</option>
                      </select>
                    </div>

                    {/* Technical Compliance */}
                    <div>
                      <label style={{ 
                        display: 'block', 
                        fontSize: '0.875rem', 
                        fontWeight: '500',
                        color: '#374151',
                        marginBottom: '8px'
                      }}>
                        Technical Compliance:
                      </label>
                      <select
                        value={item.compliance}
                        onChange={(e) => handleComplianceChange(selectedTask.id, item.id, e.target.value)}
                        style={{
                          width: '100%',
                          padding: '8px',
                          border: '1px solid #d1d5db',
                          borderRadius: '4px',
                          fontSize: '0.875rem'
                        }}
                      >
                        <option value="pending">Select Compliance</option>
                        <option value="compliant">Compliant - Meets specifications</option>
                        <option value="non_compliant">Non-Compliant - Doesn't meet specs</option>
                        <option value="conditional">Conditional - Partial compliance</option>
                      </select>
                    </div>
                  </div>

                  {/* Findings Section */}
                  <div>
                    <div style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '12px'
                    }}>
                      <h5 style={{ 
                        fontSize: '0.875rem', 
                        fontWeight: '600', 
                        color: '#374151',
                        margin: 0
                      }}>
                        Inspection Findings:
                      </h5>
                      <button
                        onClick={() => addFinding(selectedTask.id, item.id)}
                        style={{
                          backgroundColor: '#10b981',
                          color: 'white',
                          border: 'none',
                          padding: '6px 12px',
                          borderRadius: '4px',
                          fontSize: '0.75rem',
                          cursor: 'pointer'
                        }}
                      >
                        + Add Finding
                      </button>
                    </div>

                    {evaluationData[selectedTask.id]?.findings
                      ?.filter(finding => finding.itemId === item.id)
                      .map(finding => (
                        <div key={finding.id} style={{
                          backgroundColor: '#f8fafc',
                          padding: '12px',
                          borderRadius: '6px',
                          marginBottom: '8px',
                          border: '1px solid #e2e8f0'
                        }}>
                          <div style={{ 
                            display: 'grid', 
                            gridTemplateColumns: '1fr 1fr', 
                            gap: '12px',
                            marginBottom: '8px'
                          }}>
                            <div>
                              <label style={{ 
                                fontSize: '0.75rem', 
                                fontWeight: '500',
                                color: '#374151',
                                marginBottom: '4px',
                                display: 'block'
                              }}>
                                Description:
                              </label>
                              <input
                                type="text"
                                value={finding.description}
                                onChange={(e) => handleItemEvaluation(selectedTask.id, item.id, 'description', e.target.value)}
                                placeholder="Describe the finding..."
                                style={{
                                  width: '100%',
                                  padding: '6px',
                                  border: '1px solid #d1d5db',
                                  borderRadius: '4px',
                                  fontSize: '0.75rem'
                                }}
                              />
                            </div>
                            <div>
                              <label style={{ 
                                fontSize: '0.75rem', 
                                fontWeight: '500',
                                color: '#374151',
                                marginBottom: '4px',
                                display: 'block'
                              }}>
                                Severity:
                              </label>
                              <select
                                value={finding.severity}
                                onChange={(e) => handleItemEvaluation(selectedTask.id, item.id, 'severity', e.target.value)}
                                style={{
                                  width: '100%',
                                  padding: '6px',
                                  border: '1px solid #d1d5db',
                                  borderRadius: '4px',
                                  fontSize: '0.75rem'
                                }}
                              >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                                <option value="critical">Critical</option>
                              </select>
                            </div>
                          </div>
                          <div>
                            <label style={{ 
                              fontSize: '0.75rem', 
                              fontWeight: '500',
                              color: '#374151',
                              marginBottom: '4px',
                              display: 'block'
                            }}>
                              Recommendation:
                            </label>
                            <textarea
                              value={finding.recommendation}
                              onChange={(e) => handleItemEvaluation(selectedTask.id, item.id, 'recommendation', e.target.value)}
                              placeholder="Recommend action to be taken..."
                              rows="2"
                              style={{
                                width: '100%',
                                padding: '6px',
                                border: '1px solid #d1d5db',
                                borderRadius: '4px',
                                fontSize: '0.75rem',
                                resize: 'vertical'
                              }}
                            />
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Submit Evaluation */}
            <div style={{ 
              display: 'flex', 
              justifyContent: 'flex-end',
              gap: '12px',
              paddingTop: '24px',
              borderTop: '2px solid #f1f5f9'
            }}>
              <button
                onClick={() => setSelectedTask(null)}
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
                onClick={() => submitEvaluation(selectedTask.id)}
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
                {loading ? '⏳ Submitting...' : '✅ Submit Evaluation'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TechnicalEvaluation;