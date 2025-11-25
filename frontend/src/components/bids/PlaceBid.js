import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const PlaceBid = () => {
  const { user, refreshUser } = useAuth();
  const { tenderId } = useParams();
  const navigate = useNavigate();
  
  // Debug: Log user state
  console.log('PlaceBid - User state:', user);
  console.log('PlaceBid - User role:', user?.role);
  
  const [tender, setTender] = useState(null);
  const [bidData, setBidData] = useState({
    bidAmount: '',
    deliveryTime: '',
    paymentTerms: '',
    warranty: '',
    technicalProposal: null,
    financialProposal: null,
    companyRegistration: null,
    taxClearance: null,
    additionalDocuments: []
  });
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    // Check if user is authenticated
    if (!user) {
      console.log('PlaceBid - No user found, redirecting to login');
      navigate('/login');
      return;
    }
    
    // Check if user has correct role
    if (user.role !== 'bidder') {
      console.log('PlaceBid - User role is not bidder:', user.role);
      alert('Only bidders can place bids. Your role: ' + user.role);
      navigate('/dashboard');
      return;
    }
    
    if (!tenderId) {
      setTender(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch('http://localhost:5000/api/tenders')
      .then(res => res.json())
      .then(data => {
        if(data.success) {
          const foundTender = data.data.find(t => t._id === tenderId);
          setTender(foundTender || null);
        } else {
          setTender(null);
        }
        setLoading(false);
      })
      .catch(() => {
        setTender(null);
    setLoading(false);
      });
  }, [tenderId, user, navigate]);

  const handleInputChange = (field, value) => {
    setBidData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleFileUpload = (field, files) => {
    const file = files[0];
    if (file) {
      setBidData(prev => ({
        ...prev,
        [field]: file
      }));
    }
  };

  const handleAdditionalDocument = (files) => {
    const newDocuments = Array.from(files);
    setBidData(prev => ({
      ...prev,
      additionalDocuments: [...prev.additionalDocuments, ...newDocuments]
    }));
  };

  const removeAdditionalDocument = (index) => {
    setBidData(prev => ({
      ...prev,
      additionalDocuments: prev.additionalDocuments.filter((_, i) => i !== index)
    }));
  };

  const calculateTotalAmount = () => {
    // In real app, this would calculate based on item prices
    return bidData.bidAmount ? parseFloat(bidData.bidAmount).toLocaleString() : '0';
  };

  const validateBid = () => {
    if (!bidData.bidAmount || bidData.bidAmount <= 0) {
      alert("Please enter a valid bid amount");
      return false;
    }
    if (!bidData.deliveryTime) {
      alert("Please specify delivery time");
      return false;
    }
    if (!bidData.technicalProposal) {
      alert("Please upload technical proposal");
      return false;
    }
    if (!bidData.financialProposal) {
      alert("Please upload financial proposal");
      return false;
    }
    if (!bidData.companyRegistration) {
      alert("Please upload company registration document");
      return false;
    }
    if (!bidData.taxClearance) {
      alert("Please upload tax clearance certificate");
      return false;
    }
    return true;
  };

  const submitBid = async () => {
    if (!validateBid()) return;

    // Double-check user authentication before submission
    if (!user) {
      console.log('PlaceBid - User lost during submission, trying to refresh...');
      const refreshedUser = refreshUser();
      if (!refreshedUser) {
        console.log('PlaceBid - Could not refresh user, redirecting to login');
        navigate('/login');
        return;
      }
    }

    const currentUser = user || refreshUser();
    if (currentUser.role !== 'bidder') {
      console.log('PlaceBid - User role changed during submission:', currentUser.role);
      alert('Only bidders can place bids. Your role: ' + currentUser.role);
      navigate('/dashboard');
      return;
    }

    setSubmitting(true);
    try {
      // Send bid to backend
      const bidSubmission = {
        tender: tender._id, // send correct MongoDB ObjectId
        bidderName: currentUser?.profile?.fullName || currentUser?.username || 'Unknown Bidder',
        proposedAmount: parseFloat(bidData.bidAmount)
      };

      console.log("Submitting bid:", bidSubmission); // Debugging
      console.log("User at submission time:", currentUser); // Debugging
      
      const response = await fetch('http://localhost:5000/api/bids', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bidSubmission)
      });
      
      console.log("Response status:", response.status); // Debugging
      const result = await response.json();
      console.log("Response result:", result); // Debugging

      if (result.success) {
        // After bid success, upload bidder documents and attach to tender as private docs
        const uploadOne = async (file, friendlyName) => {
          if (!file) return;
          const form = new FormData();
          form.append('file', file);
          const upRes = await fetch('http://localhost:5000/api/documents/upload', { method: 'POST', body: form });
          const upJson = await upRes.json();
          const fileUrl = upJson.fileUrl || upJson.url;
          if (!fileUrl) return;
          // Attach to tender with a demo bidderId to keep private until closing
          const attachBody = {
            name: friendlyName || file.name,
            type: file.type || 'application/octet-stream',
            size: file.size || 0,
            url: fileUrl,
            uploadedBy: currentUser?.profile?.fullName || 'Bidder',
            bidderId: '507f1f77bcf86cd799439011'
          };
          await fetch(`http://localhost:5000/api/tenders/${tender._id}/documents`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(attachBody)
          });
        };

        // Upload required documents
        await uploadOne(bidData.technicalProposal, 'Technical Proposal');
        await uploadOne(bidData.financialProposal, 'Financial Proposal');
        await uploadOne(bidData.companyRegistration, 'Company Registration');
        await uploadOne(bidData.taxClearance, 'Tax Clearance');
        // Additional documents
        for (const extra of (bidData.additionalDocuments || [])) {
          // eslint-disable-next-line no-await-in-loop
          await uploadOne(extra, extra.name);
        }

        alert("🎉 Bid submitted successfully! Your documents will be visible to everyone after tender closing.");
        navigate('/dashboard/my-bids');
      } else {
        alert("❌ Failed to submit bid: " + (result.message || 'Unknown error'));
      }
    } catch (error) {
      console.error("Bid submission error:", error);
      alert("❌ Failed to submit bid. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const downloadDocument = (doc) => {
    alert(`📄 Downloading: ${doc.name}`);
    // In real implementation, this would trigger file download
  };

  if (loading) {
    return (
      <div style={{ 
        padding: '40px', 
        textAlign: 'center',
        color: '#64748b'
      }}>
        Loading tender details...
      </div>
    );
  }

  if (!tender) {
    return (
      <div style={{ 
        padding: '40px', 
        textAlign: 'center',
        color: '#64748b'
      }}>
        Tender not found
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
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
            backgroundColor: '#2563eb',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.5rem',
            color: 'white'
          }}>
            💼
          </div>
          <div>
            <h1 style={{ 
              fontSize: '2rem', 
              fontWeight: 'bold', 
              color: '#1e293b',
              margin: 0
            }}>
              Place Bid
            </h1>
            <p style={{ 
              fontSize: '1rem', 
              color: '#64748b',
              margin: '4px 0 0 0'
            }}>
              Submit your bid for: {tender.title}
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
          {/* Left Column - Tender Information */}
          <div>
            {/* Tender Details */}
            <div style={{ 
              backgroundColor: '#f8fafc', 
              borderRadius: '8px', 
              padding: '20px',
              marginBottom: '24px',
              border: '1px solid #e2e8f0'
            }}>
              <h2 style={{ 
                fontSize: '1.25rem', 
                fontWeight: '600', 
                color: '#1e293b',
                marginBottom: '16px'
              }}>
                Tender Details
              </h2>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b', fontSize: '0.875rem' }}>Reference:</span>
                  <span style={{ fontWeight: '500' }}>{tender.referenceNumber}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b', fontSize: '0.875rem' }}>Category:</span>
                  <span style={{ fontWeight: '500' }}>{tender.category}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b', fontSize: '0.875rem' }}>Budget:</span>
                  <span style={{ fontWeight: '500', color: '#059669' }}>
                    ETB {tender.budget?.toLocaleString()}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b', fontSize: '0.875rem' }}>Closing Date:</span>
                  <span style={{ fontWeight: '500', color: '#dc2626' }}>{tender.closingDate}</span>
                </div>
              </div>
            </div>

            {/* Tender Items */}
            <div style={{ 
              backgroundColor: '#f8fafc', 
              borderRadius: '8px', 
              padding: '20px',
              marginBottom: '24px',
              border: '1px solid #e2e8f0'
            }}>
              <h2 style={{ 
                fontSize: '1.25rem', 
                fontWeight: '600', 
                color: '#1e293b',
                marginBottom: '16px'
              }}>
                Items to Supply
              </h2>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {(tender.items || []).map(item => (
                  <div key={item.id || item._id} style={{
                    backgroundColor: 'white',
                    padding: '12px',
                    borderRadius: '6px',
                    border: '1px solid #e2e8f0'
                  }}>
                    <div style={{ 
                      fontWeight: '600', 
                      color: '#1e293b',
                      marginBottom: '4px'
                    }}>
                      {item.name}
                    </div>
                    <div style={{ 
                      fontSize: '0.875rem', 
                      color: '#64748b',
                      marginBottom: '4px'
                    }}>
                      {item.description}
                    </div>
                    <div style={{ 
                      fontSize: '0.875rem', 
                      color: '#374151'
                    }}>
                      Quantity: {item.quantity} {item.unit}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tender Documents */}
            <div style={{ 
              backgroundColor: '#f8fafc', 
              borderRadius: '8px', 
              padding: '20px',
              border: '1px solid #e2e8f0'
            }}>
              <h2 style={{ 
                fontSize: '1.25rem', 
                fontWeight: '600', 
                color: '#1e293b',
                marginBottom: '16px'
              }}>
                Tender Documents
              </h2>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {tender.documents.map((doc, index) => (
                  <button
                    key={index}
                    onClick={() => downloadDocument(doc)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      backgroundColor: 'white',
                      border: '1px solid #e2e8f0',
                      padding: '12px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '0.875rem'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.backgroundColor = '#f1f5f9';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.backgroundColor = 'white';
                    }}
                  >
                    <span>📄 {doc.name}</span>
                    <span style={{ color: '#64748b', fontSize: '0.75rem' }}>
                      {doc.size}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column - Bid Form */}
          <div>
            <div style={{ 
              backgroundColor: '#f0f9ff', 
              borderRadius: '8px', 
              padding: '24px',
              marginBottom: '24px',
              border: '1px solid #bae6fd'
            }}>
              <h2 style={{ 
                fontSize: '1.5rem', 
                fontWeight: '600', 
                color: '#0369a1',
                marginBottom: '20px'
              }}>
                Bid Submission Form
              </h2>

              {/* Bid Amount */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ 
                  display: 'block', 
                  fontSize: '0.875rem', 
                  fontWeight: '500',
                  color: '#374151',
                  marginBottom: '8px'
                }}>
                  Total Bid Amount (ETB) *
                </label>
                <input
                  type="number"
                  value={bidData.bidAmount}
                  onChange={(e) => handleInputChange('bidAmount', e.target.value)}
                  placeholder="Enter total bid amount"
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '1rem',
                    boxSizing: 'border-box'
                  }}
                />
                {bidData.bidAmount && (
                  <div style={{ 
                    marginTop: '8px', 
                    fontSize: '0.875rem', 
                    color: '#059669',
                    fontWeight: '500'
                  }}>
                    Total Amount: ETB {calculateTotalAmount()}
                  </div>
                )}
              </div>

              {/* Delivery Time */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ 
                  display: 'block', 
                  fontSize: '0.875rem', 
                  fontWeight: '500',
                  color: '#374151',
                  marginBottom: '8px'
                }}>
                  Delivery Time (Days) *
                </label>
                <input
                  type="number"
                  value={bidData.deliveryTime}
                  onChange={(e) => handleInputChange('deliveryTime', e.target.value)}
                  placeholder="Enter delivery time in days"
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '1rem',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              {/* Payment Terms */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ 
                  display: 'block', 
                  fontSize: '0.875rem', 
                  fontWeight: '500',
                  color: '#374151',
                  marginBottom: '8px'
                }}>
                  Payment Terms *
                </label>
                <select
                  value={bidData.paymentTerms}
                  onChange={(e) => handleInputChange('paymentTerms', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '1rem',
                    boxSizing: 'border-box'
                  }}
                >
                  <option value="">Select Payment Terms</option>
                  <option value="30_70">30% Advance, 70% on Delivery</option>
                  <option value="40_60">40% Advance, 60% on Delivery</option>
                  <option value="50_50">50% Advance, 50% on Delivery</option>
                  <option value="100_after">100% After Delivery</option>
                  <option value="other">Other (Specify in proposal)</option>
                </select>
              </div>

              {/* Warranty */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ 
                  display: 'block', 
                  fontSize: '0.875rem', 
                  fontWeight: '500',
                  color: '#374151',
                  marginBottom: '8px'
                }}>
                  Warranty Period (Months) *
                </label>
                <input
                  type="number"
                  value={bidData.warranty}
                  onChange={(e) => handleInputChange('warranty', e.target.value)}
                  placeholder="Enter warranty period in months"
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '1rem',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              {/* Required Documents */}
              <div style={{ marginBottom: '24px' }}>
                <h3 style={{ 
                  fontSize: '1.125rem', 
                  fontWeight: '600', 
                  color: '#374151',
                  marginBottom: '16px'
                }}>
                  Required Documents *
                </h3>

                {/* Technical Proposal */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ 
                    display: 'block', 
                    fontSize: '0.875rem', 
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '8px'
                  }}>
                    Technical Proposal
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => handleFileUpload('technicalProposal', e.target.files)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '0.875rem'
                    }}
                  />
                  {bidData.technicalProposal && (
                    <div style={{ 
                      marginTop: '4px', 
                      fontSize: '0.75rem', 
                      color: '#059669'
                    }}>
                      ✅ {bidData.technicalProposal.name}
                    </div>
                  )}
                </div>

                {/* Financial Proposal */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ 
                    display: 'block', 
                    fontSize: '0.875rem', 
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '8px'
                  }}>
                    Financial Proposal
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.xls,.xlsx"
                    onChange={(e) => handleFileUpload('financialProposal', e.target.files)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '0.875rem'
                    }}
                  />
                  {bidData.financialProposal && (
                    <div style={{ 
                      marginTop: '4px', 
                      fontSize: '0.75rem', 
                      color: '#059669'
                    }}>
                      ✅ {bidData.financialProposal.name}
                    </div>
                  )}
                </div>

                {/* Company Registration */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ 
                    display: 'block', 
                    fontSize: '0.875rem', 
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '8px'
                  }}>
                    Company Registration Certificate
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => handleFileUpload('companyRegistration', e.target.files)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '0.875rem'
                    }}
                  />
                  {bidData.companyRegistration && (
                    <div style={{ 
                      marginTop: '4px', 
                      fontSize: '0.75rem', 
                      color: '#059669'
                    }}>
                      ✅ {bidData.companyRegistration.name}
                    </div>
                  )}
                </div>

                {/* Tax Clearance */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ 
                    display: 'block', 
                    fontSize: '0.875rem', 
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '8px'
                  }}>
                    Tax Clearance Certificate
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => handleFileUpload('taxClearance', e.target.files)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '0.875rem'
                    }}
                  />
                  {bidData.taxClearance && (
                    <div style={{ 
                      marginTop: '4px', 
                      fontSize: '0.75rem', 
                      color: '#059669'
                    }}>
                      ✅ {bidData.taxClearance.name}
                    </div>
                  )}
                </div>

                {/* Additional Documents */}
                <div>
                  <label style={{ 
                    display: 'block', 
                    fontSize: '0.875rem', 
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '8px'
                  }}>
                    Additional Documents (Optional)
                  </label>
                  <input
                    type="file"
                    multiple
                    onChange={(e) => handleAdditionalDocument(e.target.files)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '0.875rem'
                    }}
                  />
                  {bidData.additionalDocuments.length > 0 && (
                    <div style={{ marginTop: '8px' }}>
                      {bidData.additionalDocuments.map((doc, index) => (
                        <div key={index} style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          backgroundColor: '#f1f5f9',
                          padding: '8px',
                          borderRadius: '4px',
                          marginBottom: '4px',
                          fontSize: '0.75rem'
                        }}>
                          <span>📎 {doc.name}</span>
                          <button
                            onClick={() => removeAdditionalDocument(index)}
                            style={{
                              backgroundColor: '#ef4444',
                              color: 'white',
                              border: 'none',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              fontSize: '0.625rem',
                              cursor: 'pointer'
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Submit Button */}
              <button
                onClick={submitBid}
                disabled={submitting}
                style={{
                  width: '100%',
                  backgroundColor: submitting ? '#9ca3af' : '#059669',
                  color: 'white',
                  border: 'none',
                  padding: '16px',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  fontWeight: '600',
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                {submitting ? (
                  <>
                    <div style={{
                      width: '16px',
                      height: '16px',
                      border: '2px solid transparent',
                      borderTop: '2px solid white',
                      borderRadius: '50%',
                      animation: 'spin 1s linear infinite'
                    }}></div>
                    Submitting Bid...
                  </>
                ) : (
                  <>
                    📨 Submit Bid
                  </>
                )}
              </button>

              <style>
                {`
                  @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                  }
                `}
              </style>
            </div>

            {/* Evaluation Criteria */}
            <div style={{ 
              backgroundColor: '#fffbeb', 
              borderRadius: '8px', 
              padding: '20px',
              border: '1px solid #fed7aa'
            }}>
              <h3 style={{ 
                fontSize: '1.125rem', 
                fontWeight: '600', 
                color: '#d97706',
                marginBottom: '16px'
              }}>
                Evaluation Criteria
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {(tender.evaluationCriteria || []).map((criteria, index) => (
                  <div key={index} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px',
                    backgroundColor: 'white',
                    borderRadius: '4px'
                  }}>
                    <span style={{ fontSize: '0.875rem' }}>{criteria.criterion}</span>
                    <span style={{ 
                      fontSize: '0.875rem', 
                      fontWeight: '600',
                      color: '#d97706'
                    }}>
                      {criteria.weight}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlaceBid;