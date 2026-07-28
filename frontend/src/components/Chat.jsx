import React, { useState, useRef, useEffect } from 'react';
import ChatMessage from './ChatMessage';
import { streamChat } from '../services/api';

export default function Chat({ hasDocuments, activeDocument, setActiveDocument }) {
  const getInitialMessage = (docName) => ({
    id: 'welcome',
    role: 'assistant',
    content: docName 
      ? `Hello! I'm your RAG AI assistant. You are now chatting strictly within the context of **${docName}**. Ask me anything!`
      : "Hello! I'm your RAG AI assistant powered by Groq & Llama-3.1. Upload your PDF documents on the left, then ask me anything! I will cite exact page numbers and files for every verified fact.",
    sources: null,
    isStreaming: false
  });

  const [chatHistories, setChatHistories] = useState(() => {
    try {
      const saved = localStorage.getItem('rag_chat_histories');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to parse chat histories from local storage', e);
    }
    return { global: [getInitialMessage(null)] };
  });

  useEffect(() => {
    localStorage.setItem('rag_chat_histories', JSON.stringify(chatHistories));
  }, [chatHistories]);

  const currentDocKey = activeDocument || 'global';
  const messages = chatHistories[currentDocKey] || [getInitialMessage(activeDocument)];

  const [inputQuery, setInputQuery] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!inputQuery.trim() || isStreaming) return;

    const userText = inputQuery.trim();
    setInputQuery('');

    const userMsgId = 'user-' + Date.now();
    const aiMsgId = 'ai-' + (Date.now() + 1);

    // Capture the current key for this streaming session
    const sessionKey = currentDocKey;

    setChatHistories(prev => {
      const hist = prev[sessionKey] || [getInitialMessage(activeDocument)];
      return {
        ...prev,
        [sessionKey]: [
          ...hist,
          { id: userMsgId, role: 'user', content: userText },
          { id: aiMsgId, role: 'assistant', content: '', sources: null, isStreaming: true }
        ]
      };
    });

    setIsStreaming(true);

    await streamChat(userText, activeDocument, {
      onSources: (sources) => {
        setChatHistories(prev => ({
          ...prev,
          [sessionKey]: prev[sessionKey].map(msg => 
            msg.id === aiMsgId ? { ...msg, sources } : msg
          )
        }));
      },
      onToken: (token) => {
        setChatHistories(prev => ({
          ...prev,
          [sessionKey]: prev[sessionKey].map(msg => 
            msg.id === aiMsgId ? { ...msg, content: msg.content + token } : msg
          )
        }));
      },
      onDone: () => {
        setChatHistories(prev => ({
          ...prev,
          [sessionKey]: prev[sessionKey].map(msg => 
            msg.id === aiMsgId ? { ...msg, isStreaming: false } : msg
          )
        }));
        setIsStreaming(false);
        setTimeout(() => inputRef.current?.focus(), 100);
      },
      onError: (err) => {
        setChatHistories(prev => ({
          ...prev,
          [sessionKey]: prev[sessionKey].map(msg => 
            msg.id === aiMsgId ? { ...msg, isStreaming: false, error: err } : msg
          )
        }));
        setIsStreaming(false);
      }
    });
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="chat-standalone-container">
      <div className="chat-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button className="back-btn" onClick={() => setActiveDocument(null)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
          </button>
          <div className="chat-header-user">
            <div className="chat-header-avatar">
              <span style={{ fontSize: '1.2rem' }}>🎙️</span>
            </div>
            <div className="chat-header-title">
              <h2>AI Assistant</h2>
              <div className="chat-header-subtitle">
                <span className="status-dot active"></span>
                <span>RAG Active: {activeDocument}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="messages-area">
        {messages.map(msg => (
          <ChatMessage key={msg.id} message={msg} />
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="input-container">
        <form className="input-form" onSubmit={handleSend}>
          <textarea
            ref={inputRef}
            className="chat-input"
            rows={1}
            placeholder={hasDocuments ? "Ask a question about your documents..." : "Upload a document first..."}
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isStreaming}
            data-gramm="false"
            data-gramm_editor="false"
            data-enable-grammarly="false"
            spellCheck="false"
          />
          <button
            type="submit"
            className="send-button"
            disabled={!inputQuery.trim() || isStreaming}
          >
            {isStreaming ? (
              <span className="spinner" style={{ fontSize: '1.2rem' }}>⚙️</span>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            )}
          </button>
        </form>
        <div className="footer-hint">AI can make mistakes. Verify important information.</div>
      </div>
    </div>
  );
}
