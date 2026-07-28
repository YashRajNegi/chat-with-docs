import React, { useState, useRef, useEffect } from 'react';
import { uploadPDF, getIndexedDocuments } from '../services/api';

export default function Upload({ onUploadSuccess, onInitialLoad, activeDocument, setActiveDocument }) {
  const [fileList, setFileList] = useState([]);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const docs = await getIndexedDocuments();
        if (docs && docs.length > 0) {
          const initialFiles = docs.map(doc => ({
            id: doc.name,
            name: doc.name,
            size: "Indexed",
            status: "completed",
            progress: 100,
            stats: { totalPages: doc.totalPages }
          }));
          setFileList(initialFiles);
          if (onInitialLoad) {
            const totalPages = docs.reduce((acc, curr) => acc + curr.totalPages, 0);
            onInitialLoad(docs.length > 0, totalPages);
          }
        }
      } catch (e) {
        console.error("Failed to fetch indexed documents", e);
      }
    };
    fetchDocs();
  }, [onInitialLoad]);

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files).filter(f => f.type === 'application/pdf');
    if (files.length > 0) {
      await processFiles(files);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const processFiles = async (files) => {
    const newEntries = files.map(file => ({
      id: Math.random().toString(36).substring(2, 9),
      file,
      name: file.name,
      size: (file.size / (1024 * 1024)).toFixed(2) + " MB",
      status: "uploading",
      progress: 0,
      stats: null,
      error: null
    }));

    setFileList(prev => [...newEntries, ...prev]);

    for (const entry of newEntries) {
      try {
        const result = await uploadPDF(entry.file, (progress) => {
          setFileList(prev => prev.map(item => 
            item.id === entry.id ? { ...item, progress } : item
          ));
        });

        setFileList(prev => prev.map(item => 
          item.id === entry.id ? { ...item, status: "completed", progress: 100, stats: result } : item
        ));

        if (onUploadSuccess) {
          onUploadSuccess(result);
        }
      } catch (err) {
        console.error("Upload error for", entry.name, err);
        setFileList(prev => prev.map(item => 
          item.id === entry.id ? { ...item, status: "error", error: err.message || "Failed to index" } : item
        ));
      }
    }
  };

  return (
    <div className="dashboard-container">
      <h1 className="dashboard-title">My Documents</h1>
      
      <div className="dashboard-grid">
        {fileList.map((doc) => {
          return (
            <div 
              key={doc.id} 
              className={`doc-card ${doc.status}`}
              onClick={() => {
                if (doc.status === 'completed' && setActiveDocument) {
                  setActiveDocument(doc.name);
                }
              }}
              title="Click to start chatting with this document"
            >
              <div className="doc-card-content">
                <h3 className="doc-name">{doc.name}</h3>
                <span className="doc-size">{doc.size}</span>
                
                {doc.status === 'uploading' && (
                  <div style={{ marginTop: 'auto', width: '100%' }}>
                    <div style={{ width: '100%', backgroundColor: 'var(--border-subtle)', borderRadius: '999px', height: '6px', overflow: 'hidden' }}>
                      <div style={{ width: `${doc.progress}%`, backgroundColor: 'var(--primary)', height: '100%', transition: 'width 0.2s' }}></div>
                    </div>
                  </div>
                )}
                
                {doc.status === 'error' && (
                  <div style={{ color: 'var(--error)', fontSize: '0.8rem', marginTop: 'auto' }}>Upload Failed</div>
                )}
              </div>
              <div className="doc-card-footer">
                <button className="icon-btn delete-btn" title="Delete feature coming soon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    <line x1="10" y1="11" x2="10" y2="17"></line>
                    <line x1="14" y1="11" x2="14" y2="17"></line>
                  </svg>
                </button>
                <button className="icon-btn view-btn" title="View PDF" onClick={(e) => {
                  e.stopPropagation();
                  window.open(`http://localhost:5000/uploads/${encodeURIComponent(doc.name)}`, '_blank');
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                </button>
              </div>
            </div>
          );
        })}

        {/* Add Document Card */}
        <div className="add-doc-card" onClick={() => fileInputRef.current?.click()}>
          <div className="add-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="16"></line>
              <line x1="8" y1="12" x2="16" y2="12"></line>
            </svg>
          </div>
          <div className="add-text">Add a document</div>
          <input 
            type="file" 
            ref={fileInputRef} 
            style={{ display: 'none' }} 
            accept="application/pdf"
            onChange={handleFileSelect}
          />
        </div>
      </div>
    </div>
  );
}
