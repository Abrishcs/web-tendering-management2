import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';

const DocumentDownload = () => {
  const { user } = useAuth();
  const [tenders, setTenders] = useState([]);
  const [selectedTender, setSelectedTender] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState({ hasAccess: false });
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState(null);
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [paymentTxRef, setPaymentTxRef] = useState(null);

  useEffect(() => {
    fetchTenders();
    // Set user details from auth context
    if (user) {
      setEmail(user.email || '');
      const fullName = user.profile?.fullName || '';
      const nameParts = fullName.split(' ');
      setFirstName(nameParts[0] || '');
      setLastName(nameParts.slice(1).join(' ') || '');
    }
  }, [user]);

  const fetchTenders = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/tenders');
      const result = await response.json();
      if (result.success) {
        setTenders(result.data);
      }
    } catch (error) {
      console.error('Error fetching tenders:', error);
    }
  };

  const fetchDocuments = async (tender) => {
    setLoading(true);
    try {
      // Only allow committee/officials to see ALL documents after tender is closed
      const privilegedRoles = ['tender_committee','purchasing_officer','finance_officer','technical_evaluator','admin'];
      const canSeeAll = privilegedRoles.includes(user?.role) && tender?.status === 'closed';
      const suffix = canSeeAll ? '?all=1' : '';
      const response = await fetch(`http://localhost:5000/api/tenders/${tender._id}/documents${suffix}`);
      const result = await response.json();
      if (result.success) setDocuments(result.data || []);
      else setDocuments([]);
    } catch (error) {
      console.error('Error fetching documents:', error);
      setDocuments([]);
    }
    setLoading(false);
  };

  const checkPaymentStatus = async (tenderId) => {
    if (!user || user.role !== 'bidder') {
      // Non-bidders don't need payment
      setPaymentStatus({ hasAccess: true });
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/payments/verify-document-access/${tenderId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      const result = await response.json();

      if (result.success) {
        setPaymentStatus({
          hasAccess: result.hasAccess || false,
          requiresPayment: result.requiresPayment || false,
          amount: result.amount || 50,
          pendingPayment: result.pendingPayment || null,
          message: result.message || ''
        });
      }
    } catch (error) {
      console.error('Error checking payment status:', error);
      setPaymentStatus({ hasAccess: false, requiresPayment: true, amount: 50 });
    }
  };

  const handleTenderSelect = async (tender) => {
    setSelectedTender(tender);
    setPaymentStatus({ hasAccess: false });
    await checkPaymentStatus(tender._id);
    fetchDocuments(tender);
  };

  const downloadDocument = async (doc) => {
    // Check if user has payment access
    if (!paymentStatus.hasAccess && user?.role === 'bidder') {
      alert('❌ Payment required to download documents. Please complete payment first.');
      setShowPaymentModal(true);
      return;
    }

    try {
      // Download the actual file
      const link = document.createElement('a');
      link.href = doc.url || doc.path || '#';
      link.download = doc.name;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      alert(`✅ Downloading: ${doc.name}`);
    } catch (error) {
      console.error('Error downloading document:', error);
      alert('❌ Failed to download document. Please try again.');
    }
  };

  const initiatePayment = async () => {
    if (!selectedTender) {
      alert('❌ Please select a tender first');
      return;
    }

    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      alert('❌ Please enter a valid email address');
      return;
    }

    setProcessingPayment(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/payments/initiate-chapa', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({
          tenderId: selectedTender._id,
          email: email.trim(),
          firstName: firstName.trim() || 'Customer',
          lastName: lastName.trim() || 'User',
          phoneNumber: phoneNumber.replace(/\s+/g, '') // Remove spaces
        })
      });

      // Check if response is JSON
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const text = await response.text();
        console.error('Non-JSON response:', text.substring(0, 200));
        throw new Error('Server returned an error page. Please check your backend configuration.');
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to initialize payment');
      }

      // Show checkout URL and open in new window
      if (result.data.checkout_url) {
        setCheckoutUrl(result.data.checkout_url);
        setPaymentTxRef(result.data.tx_ref);
        // Open Chapa checkout page in new window
        window.open(result.data.checkout_url, '_blank');
        
        // Start polling for payment status
        startPaymentVerification(result.data.tx_ref);
        
        alert('✅ Chapa payment page opened! Please complete the payment in the new window.');
      }
    } catch (error) {
      console.error('Error initiating payment:', error);
      alert(`❌ Error: ${error.message || 'Failed to initiate payment'}`);
    } finally {
      setProcessingPayment(false);
    }
  };

  const startPaymentVerification = (txRef) => {
    setCheckingPayment(true);
    let attempts = 0;
    const maxAttempts = 60; // Check for 5 minutes (60 * 5 seconds)

    const checkInterval = setInterval(async () => {
      attempts++;
      
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`http://localhost:5000/api/payments/chapa/verify/${txRef}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });

        // Check if response is JSON
        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          const text = await response.text();
          console.error('Non-JSON response during verification:', text.substring(0, 200));
          // Continue with pending status instead of breaking
          return;
        }

        const result = await response.json();

        if (result.success) {
          if (result.status === 'pending' || result.status === 'approved') {
            clearInterval(checkInterval);
            setCheckingPayment(false);
            setShowPaymentModal(false);
            setCheckoutUrl(null);
            
            if (result.status === 'approved') {
              alert('✅ Payment approved! You can now download documents.');
              setPaymentStatus({ hasAccess: true });
            } else {
              alert('✅ Payment completed! Awaiting finance officer approval before you can download documents. Please check back later.');
            }
            
            // Refresh payment status
            if (selectedTender) {
              await checkPaymentStatus(selectedTender._id);
            }
          } else if (attempts >= maxAttempts) {
            clearInterval(checkInterval);
            setCheckingPayment(false);
            alert('⏳ Payment verification timeout. Please refresh and check your payment status.');
          }
        }
      } catch (error) {
        console.error('Error verifying payment:', error);
        if (attempts >= maxAttempts) {
          clearInterval(checkInterval);
          setCheckingPayment(false);
        }
      }
    }, 5000); // Check every 5 seconds

    // Cleanup on unmount
    return () => clearInterval(checkInterval);
  };

  const getDocumentIcon = (type) => {
    const icons = {
      pdf: '📄',
      doc: '📝',
      docx: '📝',
      xls: '📊',
      xlsx: '📊',
      ppt: '📊',
      pptx: '📊',
      txt: '📄',
      zip: '📦',
      image: '🖼️'
    };
    return icons[type] || '📄';
  };

  const getFileSize = (sizeInBytes) => {
    if (!sizeInBytes) return 'Unknown size';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(sizeInBytes) / Math.log(1024));
    return Math.round(sizeInBytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Check if user is privileged (doesn't need payment)
  const isPrivilegedUser = user && ['admin', 'purchasing_officer', 'finance_officer', 'tender_committee', 'technical_evaluator'].includes(user.role);
  const canDownload = isPrivilegedUser || paymentStatus.hasAccess;

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: '700', color: '#111827', margin: '0 0 24px 0' }}>
        📁 Download Tender Documents
      </h1>

      {/* Payment Status Banner */}
      {selectedTender && user?.role === 'bidder' && !paymentStatus.hasAccess && (
        <div style={{
          backgroundColor: '#fef3c7',
          border: '1px solid #fbbf24',
          borderRadius: '8px',
          padding: '16px',
          marginBottom: '24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#92400e', margin: '0 0 4px 0' }}>
              ⚠️ Payment Required
            </h3>
            <p style={{ fontSize: '0.875rem', color: '#78350f', margin: 0 }}>
              You need to pay ETB {paymentStatus.amount || 50} to download documents for this tender.
            </p>
          </div>
          <button
            onClick={() => setShowPaymentModal(true)}
            style={{
              backgroundColor: '#2563eb',
              color: 'white',
              padding: '10px 20px',
              border: 'none',
              borderRadius: '6px',
              fontSize: '0.875rem',
              fontWeight: '500',
              cursor: 'pointer'
            }}
          >
            Pay Now
          </button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Tenders List */}
        <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', margin: '0 0 20px 0' }}>
            Available Tenders
          </h2>
          
          {tenders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📋</div>
              <p>No tenders available.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '12px' }}>
              {tenders.map((tender) => (
                <div
                  key={tender._id}
                  onClick={() => handleTenderSelect(tender)}
                  style={{
                    border: selectedTender?._id === tender._id ? '2px solid #2563eb' : '1px solid #e5e7eb',
                    borderRadius: '8px',
                    padding: '16px',
                    cursor: 'pointer',
                    backgroundColor: selectedTender?._id === tender._id ? '#f0f9ff' : '#f9fafb',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#111827', margin: '0 0 8px 0' }}>
                    {tender.title}
                  </h3>
                  <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '0 0 8px 0' }}>
                    {tender.description}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{
                      backgroundColor: tender.status === 'open' ? '#10b981' : '#6b7280',
                      color: 'white',
                      padding: '4px 8px',
                      borderRadius: '12px',
                      fontSize: '0.75rem',
                      fontWeight: '500',
                      textTransform: 'uppercase'
                    }}>
                      {tender.status}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                      Budget: ETB {tender.budget?.toLocaleString()}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '8px' }}>
                    Closing Date: {new Date(tender.closingDate).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Documents List */}
        <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', margin: '0 0 20px 0' }}>
            {selectedTender ? `${selectedTender.title} - Documents` : 'Select a Tender'}
          </h2>
          
          {!selectedTender ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📁</div>
              <p>Select a tender to view its documents.</p>
            </div>
          ) : loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
              <div style={{
                width: '40px',
                height: '40px',
                border: '4px solid #e5e7eb',
                borderTop: '4px solid #2563eb',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                margin: '0 auto 16px'
              }}></div>
              <p>Loading documents...</p>
            </div>
          ) : documents.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📄</div>
              <p>No documents available for this tender.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '12px' }}>
              {documents.map((doc, index) => (
                <div key={doc.id || index} style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  padding: '16px',
                  backgroundColor: '#f9fafb',
                  opacity: canDownload ? 1 : 0.6
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ fontSize: '1.5rem' }}>
                        {getDocumentIcon(doc.type)}
                      </div>
                      <div>
                        <h4 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#111827', margin: '0 0 4px 0' }}>
                          {doc.name}
                        </h4>
                        <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0 }}>
                          {doc.type?.toUpperCase()} • {doc.size ? `${doc.size} MB` : 'Unknown size'}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => downloadDocument(doc)}
                      disabled={!canDownload}
                      style={{
                        backgroundColor: canDownload ? '#2563eb' : '#9ca3af',
                        color: 'white',
                        padding: '8px 16px',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '500',
                        cursor: canDownload ? 'pointer' : 'not-allowed'
                      }}
                    >
                      {canDownload ? 'Download' : 'Locked'}
                    </button>
                  </div>
                  
                  {doc.description && (
                    <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '8px 0 0 0' }}>
                      {doc.description}
                    </p>
                  )}
                  
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '8px' }}>
                    Uploaded: {doc.uploadDate ? new Date(doc.uploadDate).toLocaleDateString() : 'Unknown date'} by {doc.uploadedBy || 'Unknown'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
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
        }} onClick={() => !processingPayment && setShowPaymentModal(false)}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '32px',
            maxWidth: '500px',
            width: '90%',
            maxHeight: '90vh',
            overflow: 'auto'
          }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', margin: '0 0 8px 0' }}>
              💳 Pay with Chapa
            </h2>
            <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '0 0 24px 0' }}>
              Complete payment to download tender documents. Amount: <strong>ETB {paymentStatus.amount || 50}</strong>
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '10px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>
                    First Name
                  </label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '0.875rem',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '0.875rem',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="0912345678"
                  style={{
                    width: '100%',
                    padding: '10px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              {checkoutUrl && (
                <div style={{
                  backgroundColor: '#f0f9ff',
                  border: '1px solid #2563eb',
                  borderRadius: '8px',
                  padding: '12px',
                  fontSize: '0.875rem',
                  color: '#1e40af'
                }}>
                  {checkingPayment ? (
                    <>⏳ Verifying payment... Please wait.</>
                  ) : (
                    <>✅ Payment page opened. Please complete payment in the new window.</>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                <button
                  onClick={() => {
                    setShowPaymentModal(false);
                    setCheckoutUrl(null);
                  }}
                  disabled={processingPayment || checkingPayment}
                  style={{
                    flex: 1,
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    backgroundColor: 'white',
                    color: '#374151',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    cursor: processingPayment || checkingPayment ? 'not-allowed' : 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={initiatePayment}
                  disabled={processingPayment || checkingPayment}
                  style={{
                    flex: 1,
                    padding: '12px',
                    border: 'none',
                    borderRadius: '6px',
                    backgroundColor: processingPayment || checkingPayment ? '#9ca3af' : '#2563eb',
                    color: 'white',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    cursor: processingPayment || checkingPayment ? 'not-allowed' : 'pointer'
                  }}
                >
                  {processingPayment ? 'Processing...' : checkingPayment ? 'Verifying...' : 'Pay with Chapa'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  );
};

export default DocumentDownload;
