import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { FaFileAlt, FaDownload, FaLock, FaLockOpen, FaCheckCircle, FaTimesCircle } from 'react-icons/fa';
import { motion } from 'framer-motion';

/**
 * Bidder Documents Component with Privacy Support
 * 
 * Features:
 * - Fetches documents based on privacy rules
 * - Shows privacy indicators (lock/unlock icons)
 * - Respects tender closing date for document visibility
 * - Only shows bidder's own documents before closing
 * - Shows all documents after tender closing
 */
const BidderDocumentsWithPrivacy = () => {
  const { tenderId } = useParams();
  const { user, token } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [tender, setTender] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Fetch tender details
  useEffect(() => {
    if (!tenderId) return;

    fetch(`http://localhost:5000/api/tenders/${tenderId}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setTender(data.data);
        }
      })
      .catch(err => console.error('Error fetching tender:', err));
  }, [tenderId]);

  // Fetch documents with privacy rules
  const fetchDocuments = async () => {
    if (!tenderId || !token) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`http://localhost:5000/api/tenders/${tenderId}/documents`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();

      if (result.success) {
        setDocuments(result.data || []);
      } else {
        setError(result.message || 'Failed to fetch documents');
      }
    } catch (err) {
      console.error('Error fetching documents:', err);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [tenderId, token]);

  // Handle document upload
  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file || !tenderId || !token) return;

    // Check if tender is closed
    if (tender && new Date(tender.closingDate) < new Date()) {
      alert('Cannot upload documents after tender closing date.');
      return;
    }

    setUploading(true);

    try {
      // In a real app, upload file to cloud storage (S3, Cloudinary, etc.)
      // For now, create a mock URL
      const mockUrl = URL.createObjectURL(file);

      const response = await fetch(`http://localhost:5000/api/tenders/${tenderId}/documents`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: file.name,
          type: file.type,
          size: file.size,
          url: mockUrl, // Replace with actual uploaded file URL
          description: `Uploaded by ${user?.profile?.fullName || user?.email}`
        })
      });

      const result = await response.json();

      if (result.success) {
        alert('Document uploaded successfully!');
        fetchDocuments(); // Refresh document list
      } else {
        alert(result.message || 'Failed to upload document');
      }
    } catch (err) {
      console.error('Error uploading document:', err);
      alert('Error uploading document. Please try again.');
    } finally {
      setUploading(false);
      event.target.value = ''; // Reset file input
    }
  };

  // Check if tender is closed
  const isTenderClosed = () => {
    if (!tender || !tender.closingDate) return false;
    return new Date(tender.closingDate) <= new Date();
  };

  // Check if document is private
  const isPrivateDocument = (doc) => {
    return doc.bidderId && doc.bidderId.toString() !== user?._id?.toString();
  };

  // Get document icon
  const getDocumentIcon = (type) => {
    if (type?.includes('pdf')) return '📄';
    if (type?.includes('word') || type?.includes('doc')) return '📝';
    if (type?.includes('excel') || type?.includes('sheet')) return '📊';
    if (type?.includes('image')) return '🖼️';
    return '📎';
  };

  // Format file size
  const formatFileSize = (bytes) => {
    if (!bytes) return 'N/A';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const isClosed = isTenderClosed();

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '32px',
          borderRadius: '16px',
          color: 'white',
          marginBottom: '24px'
        }}
      >
        <h1 style={{ fontSize: '2rem', fontWeight: 'bold', margin: '0 0 8px 0' }}>
          📁 Tender Documents
        </h1>
        <p style={{ margin: 0, opacity: 0.95 }}>
          {tender?.title || 'Loading...'}
        </p>
        <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{
            backgroundColor: isClosed ? '#10b981' : '#f59e0b',
            padding: '4px 12px',
            borderRadius: '999px',
            fontSize: '0.875rem',
            fontWeight: '600'
          }}>
            {isClosed ? '🔒 Closed - All Documents Visible' : '🔓 Open - Private Documents Hidden'}
          </span>
          {tender?.closingDate && (
            <span style={{ fontSize: '0.875rem', opacity: 0.9 }}>
              Closing: {new Date(tender.closingDate).toLocaleDateString()}
            </span>
          )}
        </div>
      </motion.div>

      {/* Upload Section (only before closing) */}
      {!isClosed && user?.role === 'bidder' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            backgroundColor: 'white',
            padding: '24px',
            borderRadius: '12px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            marginBottom: '24px',
            border: '2px dashed #e5e7eb'
          }}
        >
          <h3 style={{ fontSize: '1.125rem', fontWeight: '600', margin: '0 0 12px 0' }}>
            Upload Your Document
          </h3>
          <p style={{ color: '#6b7280', fontSize: '0.875rem', margin: '0 0 16px 0' }}>
            Your document will remain private until the tender closes on {tender?.closingDate ? new Date(tender.closingDate).toLocaleDateString() : 'N/A'}
          </p>
          <input
            type="file"
            onChange={handleFileUpload}
            disabled={uploading}
            style={{
              padding: '12px',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              width: '100%',
              cursor: uploading ? 'not-allowed' : 'pointer'
            }}
          />
          {uploading && (
            <p style={{ marginTop: '8px', color: '#3b82f6' }}>Uploading...</p>
          )}
        </motion.div>
      )}

      {/* Documents List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '48px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '4px solid #e5e7eb',
            borderTop: '4px solid #667eea',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto'
          }}></div>
          <p style={{ marginTop: '16px', color: '#6b7280' }}>Loading documents...</p>
        </div>
      ) : error ? (
        <div style={{
          backgroundColor: '#fee2e2',
          padding: '24px',
          borderRadius: '12px',
          color: '#dc2626',
          textAlign: 'center'
        }}>
          <FaTimesCircle style={{ fontSize: '2rem', marginBottom: '12px' }} />
          <p>{error}</p>
          <button
            onClick={fetchDocuments}
            style={{
              marginTop: '12px',
              padding: '8px 16px',
              backgroundColor: '#dc2626',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer'
            }}
          >
            Retry
          </button>
        </div>
      ) : documents.length === 0 ? (
        <div style={{
          backgroundColor: '#f9fafb',
          padding: '48px',
          borderRadius: '12px',
          textAlign: 'center',
          color: '#6b7280'
        }}>
          <FaFileAlt style={{ fontSize: '3rem', marginBottom: '16px', opacity: 0.5 }} />
          <p>No documents available</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {documents.map((doc, index) => {
            const isPrivate = isPrivateDocument(doc);
            const isOwnDocument = doc.bidderId && doc.bidderId.toString() === user?._id?.toString();

            return (
              <motion.div
                key={doc._id || index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                style={{
                  backgroundColor: 'white',
                  padding: '20px',
                  borderRadius: '12px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '16px',
                  border: isOwnDocument ? '2px solid #10b981' : '1px solid #e5e7eb'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    backgroundColor: '#f3f4f6',
                    borderRadius: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.5rem'
                  }}>
                    {getDocumentIcon(doc.type)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: '600' }}>
                        {doc.name}
                      </h4>
                      {isOwnDocument && (
                        <span style={{
                          backgroundColor: '#dcfce7',
                          color: '#166534',
                          padding: '2px 8px',
                          borderRadius: '999px',
                          fontSize: '0.75rem',
                          fontWeight: '600'
                        }}>
                          Your Document
                        </span>
                      )}
                      {!isClosed && isPrivate && (
                        <FaLock style={{ color: '#f59e0b' }} title="Private" />
                      )}
                      {(isClosed || !isPrivate) && (
                        <FaLockOpen style={{ color: '#10b981' }} title="Public" />
                      )}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280' }}>
                      Uploaded by: {doc.uploadedBy} • {formatFileSize(doc.size)}
                      {doc.uploadedAt && ` • ${new Date(doc.uploadedAt).toLocaleDateString()}`}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (doc.url) {
                      window.open(doc.url, '_blank');
                    } else {
                      alert('Document URL not available');
                    }
                  }}
                  style={{
                    padding: '10px 16px',
                    backgroundColor: '#3b82f6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontWeight: '600'
                  }}
                >
                  <FaDownload /> Download
                </button>
              </motion.div>
            );
          })}
        </div>
      )}

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default BidderDocumentsWithPrivacy;

