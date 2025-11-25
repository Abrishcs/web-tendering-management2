import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const UploadTenderDocuments = () => {
  const { tenderId } = useParams();
  const { user } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [documents, setDocuments] = useState([]);
  const navigate = useNavigate();

  const handleDocumentUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const uploaded = [];
      for (const f of files) {
        const form = new FormData();
        form.append('file', f);
        form.append('tenderId', tenderId);
        form.append('uploadedBy', user?.profile?.fullName || user?.email || 'Purchasing Officer');

        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:5000/api/documents/upload', {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          body: form,
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Upload failed');
        uploaded.push({
          documentId: json.documentId || null,
          url: json.fileUrl || json.url || null,
          name: f.name,
        });
      }
      setDocuments(prev => [...prev, ...uploaded]);
      e.target.value = '';
    } catch (err) {
      console.error(err);
      alert(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <h2>Upload Tender Documents</h2>
      <p>Attach files for tender <strong>{tenderId}</strong>. These will be available to bidders.</p>

      <div style={{ padding: 20, border: '2px dashed #e2e8f0', borderRadius: 8, textAlign: 'center', marginBottom: 12 }}>
        <input type="file" multiple onChange={handleDocumentUpload} accept=".pdf,.doc,.docx,.xls,.xlsx" style={{ width: '100%', height: '100%', opacity: 1 }} />
        {uploading && <p style={{ color: '#2563eb' }}>Uploading...</p>}
      </div>

      {documents.length > 0 && (
        <div>
          <h4>Uploaded Documents</h4>
          <ul>
            {documents.map((d, i) => (
              <li key={i}><a href={d.url} target="_blank" rel="noreferrer">{d.name}</a> {d.documentId ? <em> (saved)</em> : null}</li>
            ))}
          </ul>
        </div>
      )}

      <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
        <button onClick={() => navigate('/dashboard/manage-tenders')} style={{ padding: '8px 12px' }}>Done</button>
      </div>
    </div>
  );
};

export default UploadTenderDocuments;
