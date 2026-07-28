import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';

export default function ChatMessage({ message }) {
  const { role, content, sources, isStreaming, error } = message;
  const isUser = role === 'user';

  return (
    <div className={`message-wrapper ${isUser ? 'user' : 'ai'}`}>
      <div className={`message-avatar ${isUser ? 'user' : 'ai'}`}>
        {isUser ? (
          <img src="https://ui-avatars.com/api/?name=Mike+Taylor&background=random" alt="User" style={{ width: '100%', height: '100%', borderRadius: '50%' }} />
        ) : (
          '🎙️'
        )}
      </div>
      
      <div style={{ flex: 1 }}>
        <div className="message-content">
          {content ? (
            <div className="markdown-body">
              <ReactMarkdown>{content.replace(/<citations>[\s\S]*?<\/citations>/g, '').trim()}</ReactMarkdown>
            </div>
          ) : isStreaming ? (
            <div style={{ display: 'flex', gap: '4px', padding: '8px 0' }}>
              <span className="spinner" style={{ fontSize: '1.2rem' }}>⚙️</span> Thinking...
            </div>
          ) : null}
        </div>

        {error && (
          <div style={{ marginTop: '8px', color: 'var(--error)', fontSize: '0.85rem' }}>
            ⚠️ {error}
          </div>
        )}

        {(() => {
          if (isUser || !sources || sources.length === 0) return null;
          
          let displayedSources = sources;
          const citationMatch = content.match(/<citations>(.*?)<\/citations>/);
          
          if (citationMatch) {
            const usedIndices = citationMatch[1].split(',').map(n => parseInt(n.trim()) - 1).filter(n => !isNaN(n));
            if (usedIndices.length > 0) {
              displayedSources = sources.filter((_, i) => usedIndices.includes(i));
            }
          }

          const uniqueSources = [];
          const seen = new Set();
          
          displayedSources.forEach(src => {
            const key = `${src.fileName}-${src.pageNumber}`;
            if (!seen.has(key)) {
              seen.add(key);
              uniqueSources.push(src);
            }
          });
          
          displayedSources = uniqueSources;

          if (displayedSources.length === 0) return null;

          return (
            <div className="sources-container">
              <div className="sources-title">
                <span>VERIFIED SOURCES</span>
              </div>
              <div className="source-badges">
                {displayedSources.map((src, index) => (
                  <button
                    key={index}
                    className="source-badge"
                    title="Verified citation from document"
                  >
                    {src.fileName} - Page {src.pageNumber}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
