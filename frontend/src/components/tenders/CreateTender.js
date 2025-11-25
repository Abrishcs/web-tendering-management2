import React, { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { FaFileAlt, FaTrash, FaCheck, FaCalendar, FaDollarSign, FaLayerGroup } from 'react-icons/fa';
import { FiChevronRight, FiChevronLeft } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

const CreateTender = () => {
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const watchedDocs = watch('documents');

  const categories = [
    'Construction',
    'Goods Supply',
    'IT Services',
    'Consultancy',
    'Maintenance',
    'Other'
  ];

  const [documents, setDocuments] = useState([]);
  const navigate = useNavigate();

  const handleDocumentUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      // Upload each file to the backend which streams to Cloudinary
      const uploaded = [];
      for (const f of files) {
        const form = new FormData();
        form.append('file', f);
        // optional metadata
        form.append('bidderId', user?._id || '');
        // if creating tender first, tenderId may be empty; backend can store file independently

        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:5000/api/documents/upload', {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          body: form,
        });
        if (!res.ok) {
          const txt = await res.text();
          throw new Error(`Upload failed: ${txt}`);
        }
        const json = await res.json();
        uploaded.push({
          id: Math.random().toString(36).slice(2, 9),
          name: f.name,
          size: (f.size / 1024 / 1024).toFixed(2),
          type: f.type || 'application/octet-stream',
          uploadDate: new Date().toISOString(),
          uploadedBy: user?.profile?.fullName || 'Purchasing Officer',
          url: json.fileUrl || json.url || (json.data && json.data.url) || null,
          documentId: json.documentId || null,
        });
      }
      setDocuments(prev => [...prev, ...uploaded]);
      e.target.value = '';
    } catch (err) {
      console.error(err);
      alert('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const removeDocument = (id) => setDocuments(prev => prev.filter(d => d.id !== id));

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const payload = {
        title: data.title,
        description: data.description,
        category: data.category,
        openingDate: data.startDate,
        closingDate: data.endDate,
        budget: Number(data.budget || 0),
        documents
      };
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('http://localhost:5000/api/tenders', { method: 'POST', headers, body: JSON.stringify(payload) });
      const result = await res.json();
      if (!res.ok) throw new Error(result.message || 'Failed');
      // Navigate to upload documents page so officer can attach more docs
      const tenderId = result.data && result.data._id;
      if (tenderId) {
        // show inline success then navigate
        // small delay to let user see feedback
        setTimeout(() => navigate(`/dashboard/upload-tender-documents/${tenderId}`), 250);
      } else {
        alert('Tender created successfully');
        window.location.reload();
      }
    } catch (err) {
      console.error(err);
      alert(err.message || 'Error creating tender');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} style={{ maxWidth: 1000, margin: '0 auto', padding: 24 }}>
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} style={{ background: 'linear-gradient(135deg,#667eea 0%,#764ba2 100%)', padding: 32, borderRadius: 12, color: 'white', marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>📝 Create New Tender</h1>
        <p style={{ margin: '6px 0 0 0', opacity: 0.95 }}>Publish new opportunities in simple steps</p>
      </motion.div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div style={{ background: 'white', padding: 24, borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.05)' }}>
          <AnimatePresence mode="wait">
            {currentStep === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} style={{ display: 'grid', gap: 16 }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>Tender Title *</label>
                  <input type="text" placeholder="Enter tender title" {...register('title', { required: 'Required' })} style={{ width: '100%', padding: 12, borderRadius: 8, border: `1px solid ${errors.title ? '#ef4444' : '#e5e7eb'}` }} />
                  {errors.title && <div style={{ color: '#ef4444', fontSize: 12 }}>{errors.title.message}</div>}
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>Description *</label>
                  <textarea {...register('description', { required: 'Required' })} rows={5} placeholder="Describe the tender" style={{ width: '100%', padding: 12, borderRadius: 8, border: `1px solid ${errors.description ? '#ef4444' : '#e5e7eb'}` }} />
                  {errors.description && <div style={{ color: '#ef4444', fontSize: 12 }}>{errors.description.message}</div>}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}><FaLayerGroup style={{ marginRight: 6 }} /> Category *</label>
                    <select {...register('category', { required: 'Required' })} style={{ width: '100%', padding: 12, borderRadius: 8, border: `1px solid ${errors.category ? '#ef4444' : '#e5e7eb'}` }}>
                      <option value="">Select Category</option>
                      {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    {errors.category && <div style={{ color: '#ef4444', fontSize: 12 }}>{errors.category.message}</div>}
                  </div>

                  <div>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}><FaDollarSign style={{ marginRight: 6 }} /> Budget (ETB) *</label>
                    <input type="number" {...register('budget', { required: 'Required', min: 0 })} placeholder="Budget" style={{ width: '100%', padding: 12, borderRadius: 8, border: `1px solid ${errors.budget ? '#ef4444' : '#e5e7eb'}` }} />
                    {errors.budget && <div style={{ color: '#ef4444', fontSize: 12 }}>{errors.budget.message}</div>}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}><FaCalendar style={{ marginRight: 6 }} /> Opening Date *</label>
                    <input type="date" {...register('startDate', { required: 'Required' })} style={{ width: '100%', padding: 12, borderRadius: 8, border: `1px solid ${errors.startDate ? '#ef4444' : '#e5e7eb'}` }} />
                    {errors.startDate && <div style={{ color: '#ef4444', fontSize: 12 }}>{errors.startDate.message}</div>}
                  </div>

                  <div>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}><FaCalendar style={{ marginRight: 6 }} /> Closing Date *</label>
                    <input type="date" {...register('endDate', { required: 'Required' })} style={{ width: '100%', padding: 12, borderRadius: 8, border: `1px solid ${errors.endDate ? '#ef4444' : '#e5e7eb'}` }} />
                    {errors.endDate && <div style={{ color: '#ef4444', fontSize: 12 }}>{errors.endDate.message}</div>}
                  </div>
                </div>

              </motion.div>
            )}

            {currentStep === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Tender Documents</h3>

                <div style={{ padding: 24, borderRadius: 10, border: '2px dashed #dbeafe', textAlign: 'center', position: 'relative' }}>
                  <div style={{ fontSize: 48, marginBottom: 12 }}>📎</div>
                  <p style={{ margin: '0 0 12px 0', color: '#6b7280' }}>Drag & drop files here or click to browse</p>

                  <input type="file" multiple onChange={handleDocumentUpload} accept=".pdf,.doc,.docx,.xls,.xlsx" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} />

                  {uploading && <div style={{ marginTop: 12 }}>Uploading...</div>}
                </div>

                {documents.length > 0 && (
                  <div>
                    <h4 style={{ marginTop: 12, marginBottom: 8 }}>Uploaded Documents ({documents.length})</h4>
                    <div style={{ display: 'grid', gap: 8 }}>
                      {documents.map(d => (
                        <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', padding: 12, borderRadius: 8, background: '#fff', border: '1px solid #e5e7eb' }}>
                          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                            <div style={{ width: 44, height: 44, borderRadius: 8, background: 'linear-gradient(135deg,#667eea 0%,#764ba2 100%)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>📄</div>
                            <div>
                              <div style={{ fontWeight: 600 }}>{d.name}</div>
                              <div style={{ fontSize: 12, color: '#6b7280' }}>{d.size} MB • {new Date(d.uploadDate).toLocaleDateString()}</div>
                            </div>
                          </div>
                          <button type="button" onClick={() => removeDocument(d.id)} style={{ background: '#fee2e2', color: '#ef4444', border: 'none', padding: '8px 12px', borderRadius: 6 }}>Remove</button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

          </AnimatePresence>

        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16 }}>
          {currentStep > 1 ? (
            <button type="button" onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))} style={{ padding: '10px 16px', borderRadius: 8, border: 'none', background: '#f3f4f6' }}><FiChevronLeft /> Previous</button>
          ) : <div />}

          {currentStep < 2 ? (
            <button type="button" onClick={() => setCurrentStep(2)} style={{ padding: '10px 16px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg,#667eea 0%,#764ba2 100%)', color: 'white' }}>Next <FiChevronRight /></button>
          ) : (
            <button type="submit" disabled={submitting} style={{ padding: '10px 16px', borderRadius: 8, border: 'none', background: submitting ? '#9ca3af' : '#10b981', color: 'white' }}>{submitting ? 'Creating...' : 'Create Tender'}</button>
          )}
        </div>

      </form>

      <style>{`@keyframes spin {0%{transform:rotate(0)}100%{transform:rotate(360deg)}}`}</style>
    </motion.div>
  );
};

export default CreateTender;

