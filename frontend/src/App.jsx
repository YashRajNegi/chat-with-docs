import React, { useState } from 'react';
import Upload from './components/Upload';
import Chat from './components/Chat';
import './index.css';

export default function App() {
  const [hasDocuments, setHasDocuments] = useState(false);
  const [totalIndexedPages, setTotalIndexedPages] = useState(0);
  const [activeDocument, setActiveDocument] = useState(null);

  const handleUploadSuccess = (result) => {
    setHasDocuments(true);
    if (result && result.totalPages) {
      setTotalIndexedPages(prev => prev + result.totalPages);
    }
  };

  const handleInitialLoad = (hasDocs, totalPages) => {
    setHasDocuments(hasDocs);
    setTotalIndexedPages(totalPages);
  };

  return (
    <div className="app-container">
      {!activeDocument ? (
        <section className="dashboard-view">
          <Upload 
            onUploadSuccess={handleUploadSuccess} 
            onInitialLoad={handleInitialLoad} 
            activeDocument={activeDocument}
            setActiveDocument={setActiveDocument}
          />
        </section>
      ) : (
        <main className="chat-view">
          <Chat 
            hasDocuments={hasDocuments} 
            activeDocument={activeDocument} 
            setActiveDocument={setActiveDocument}
          />
        </main>
      )}
    </div>
  );
}
