import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';

const ComplaintManagement = () => {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [showResponseForm, setShowResponseForm] = useState(false);
  const [responseData, setResponseData] = useState({
    adminResponse: '',
    status: 'under_review'
  });
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchComplaints();
  }, []);

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/complaints');
      const result = await response.json();
      if (result.success) {
        setComplaints(result.data);
      }
    } catch (error) {
      console.error('Error fetching complaints:', error);
    }
    setLoading(false);
  };

  const handleComplaintSelect = (complaint) => {
    setSelectedComplaint(complaint);
    setResponseData({
      adminResponse: complaint.adminResponse || '',
      status: complaint.status || 'pending'
    });
    setShowResponseForm(true);
  };

  const submitResponse = async (e) => {
    e.preventDefault();
    
    try {
      const response = await fetch(`http://localhost:5000/api/complaints/${selectedComplaint._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(responseData)
      });

      const result = await response.json();
      
      if (result.success) {
        alert('✅ Complaint response submitted successfully!');
        setShowResponseForm(false);
        setSelectedComplaint(null);
        fetchComplaints();
      } else {
        alert(`❌ Failed to submit response: ${result.message}`);
      }
    } catch (error) {
      console.error('Error submitting response:', error);
      alert('❌ Failed to submit response. Please try again.');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f59e0b',
      under_review: '#3b82f6',
      resolved: '#10b981',
      rejected: '#ef4444'
    };
    return colors[status] || '#6b7280';
  };

  const getCategoryIcon = (category) => {
    const icons = {
      general: '📝',
      tender_process: '📋',
      evaluation: '⭐',
      payment: '💳',
      technical: '🔧'
    };
    return icons[category] || '📝';
  };

  const filteredComplaints = complaints.filter(complaint => {
    if (filter === 'all') return true;
    return complaint.status === filter;
  });

  const stats = {
    total: complaints.length,
    pending: complaints.filter(c => c.status === 'pending').length,
    under_review: complaints.filter(c => c.status === 'under_review').length,
    resolved: complaints.filter(c => c.status === 'resolved').length,
    rejected: complaints.filter(c => c.status === 'rejected').length
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: '700', color: '#111827', margin: '0 0 24px 0' }}>
        📋 Complaint Management
      </h1>

      {/* Statistics Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: '#6b7280', marginBottom: '8px' }}>{stats.total}</div>
          <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Total Complaints</div>
        </div>
        <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: '#f59e0b', marginBottom: '8px' }}>{stats.pending}</div>
          <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Pending</div>
        </div>
        <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: '#3b82f6', marginBottom: '8px' }}>{stats.under_review}</div>
          <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Under Review</div>
        </div>
        <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: '#10b981', marginBottom: '8px' }}>{stats.resolved}</div>
          <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Resolved</div>
        </div>
      </div>

      {/* Filter and Search */}
      <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)', marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
              Filter by Status
            </label>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem' }}
            >
              <option value="all">All Complaints</option>
              <option value="pending">Pending</option>
              <option value="under_review">Under Review</option>
              <option value="resolved">Resolved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Complaints List */}
      <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', margin: '0 0 20px 0' }}>
          Complaints ({filteredComplaints.length})
        </h3>
        
        {loading ? (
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
            <p>Loading complaints...</p>
          </div>
        ) : filteredComplaints.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📝</div>
            <p>No complaints found.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '16px' }}>
            {filteredComplaints.map((complaint) => (
              <div key={complaint._id} style={{
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                padding: '20px',
                backgroundColor: '#f9fafb',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onClick={() => handleComplaintSelect(complaint)}
              onMouseEnter={(e) => {
                e.target.style.backgroundColor = '#f0f9ff';
                e.target.style.borderColor = '#0ea5e9';
              }}
              onMouseLeave={(e) => {
                e.target.style.backgroundColor = '#f9fafb';
                e.target.style.borderColor = '#e5e7eb';
              }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ fontSize: '1.5rem' }}>
                      {getCategoryIcon(complaint.category)}
                    </div>
                    <div>
                      <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#111827', margin: '0 0 4px 0' }}>
                        {complaint.subject}
                      </h4>
                      <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0 }}>
                        From: {complaint.bidderName} • 
                        Category: {complaint.category.replace('_', ' ').toUpperCase()} • 
                        Submitted: {new Date(complaint.submittedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <span style={{
                    backgroundColor: getStatusColor(complaint.status),
                    color: 'white',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    fontSize: '0.75rem',
                    fontWeight: '500',
                    textTransform: 'uppercase'
                  }}>
                    {complaint.status.replace('_', ' ')}
                  </span>
                </div>
                
                <p style={{ color: '#374151', fontSize: '0.875rem', margin: '0 0 12px 0' }}>
                  {complaint.description.length > 200 ? 
                    `${complaint.description.substring(0, 200)}...` : 
                    complaint.description
                  }
                </p>
                
                {complaint.tenderId && (
                  <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '0 0 8px 0' }}>
                    Related Tender: {complaint.tenderId}
                  </p>
                )}
                
                {complaint.adminResponse && (
                  <div style={{
                    backgroundColor: '#f0f9ff',
                    border: '1px solid #0ea5e9',
                    borderRadius: '6px',
                    padding: '12px',
                    marginTop: '12px'
                  }}>
                    <h5 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0c4a6e', margin: '0 0 8px 0' }}>
                      Admin Response:
                    </h5>
                    <p style={{ fontSize: '0.875rem', color: '#0369a1', margin: 0 }}>
                      {complaint.adminResponse}
                    </p>
                    <p style={{ fontSize: '0.75rem', color: '#0369a1', margin: '8px 0 0 0' }}>
                      Responded: {new Date(complaint.respondedAt).toLocaleDateString()}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Response Form Modal */}
      {showResponseForm && selectedComplaint && (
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
            padding: '32px',
            borderRadius: '12px',
            width: '90%',
            maxWidth: '700px',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', margin: '0 0 24px 0' }}>
              Respond to Complaint
            </h2>
            
            {/* Complaint Details */}
            <div style={{ backgroundColor: '#f8fafc', padding: '16px', borderRadius: '8px', marginBottom: '24px' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#374151', margin: '0 0 12px 0' }}>
                Complaint Details
              </h3>
              <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                <p><strong>Subject:</strong> {selectedComplaint.subject}</p>
                <p><strong>From:</strong> {selectedComplaint.bidderName}</p>
                <p><strong>Category:</strong> {selectedComplaint.category.replace('_', ' ').toUpperCase()}</p>
                <p><strong>Description:</strong> {selectedComplaint.description}</p>
              </div>
            </div>
            
            <form onSubmit={submitResponse}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Status
                </label>
                <select
                  value={responseData.status}
                  onChange={(e) => setResponseData({ ...responseData, status: e.target.value })}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem' }}
                >
                  <option value="pending">Pending</option>
                  <option value="under_review">Under Review</option>
                  <option value="resolved">Resolved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Admin Response *
                </label>
                <textarea
                  value={responseData.adminResponse}
                  onChange={(e) => setResponseData({ ...responseData, adminResponse: e.target.value })}
                  placeholder="Enter your response to the complainant..."
                  rows="6"
                  required
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem', resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowResponseForm(false)}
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
                  type="submit"
                  style={{
                    backgroundColor: '#2563eb',
                    color: 'white',
                    padding: '12px 24px',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    cursor: 'pointer'
                  }}
                >
                  Submit Response
                </button>
              </div>
            </form>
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

export default ComplaintManagement;
