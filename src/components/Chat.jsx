import React, { useState, useEffect, useRef } from 'react';
import { X, Send, MessageSquare } from 'lucide-react';
import { formatTime } from '../utils/helpers.js';
import { getAvatarColor, getInitials } from '../utils/helpers.js';

export default function Chat({ messages = [], onSendMessage, onClose, localUserName }) {
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  useEffect(() => {
    if (inputRef.current) inputRef.current.focus();
  }, []);

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    onSendMessage(text);
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const hasText = input.trim().length > 0;

  return (
    <div
      className="slide-in-right"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: '#111318',
        borderLeft: '1px solid rgba(255,255,255,0.07)',
      }}
    >
      {/* ── Header ──────────────────────────────────────────────── */}
      <div
        style={{
          height: 52,
          padding: '0 16px',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <MessageSquare size={15} color="#6366f1" strokeWidth={2} />
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: '#f4f4f5',
              letterSpacing: '-0.3px',
            }}
          >
            In-call messages
          </span>
        </div>

        <CloseBtn onClick={onClose} />
      </div>

      {/* ── Messages ────────────────────────────────────────────── */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {messages.length === 0 && (
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              textAlign: 'center',
              padding: '48px 20px',
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                background: 'rgba(99,102,241,0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MessageSquare size={18} color="#6366f1" strokeWidth={2} />
            </div>
            <div>
              <p
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: '#52525b',
                  margin: '0 0 4px',
                }}
              >
                No messages yet
              </p>
              <p style={{ fontSize: 12, color: '#3f3f46', margin: 0, lineHeight: 1.5 }}>
                Messages are visible to everyone in the call
              </p>
            </div>
          </div>
        )}

        {messages.map((msg, i) => {
          const isOwn = msg.userName === localUserName;
          const avatarColor = getAvatarColor(msg.userName || '');
          const initials = getInitials(msg.userName || '?');

          return (
            <div
              key={i}
              className="fade-in"
              style={{
                display: 'flex',
                flexDirection: isOwn ? 'row-reverse' : 'row',
                alignItems: 'flex-end',
                gap: 8,
              }}
            >
              {/* Avatar — only for others */}
              {!isOwn && (
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: avatarColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 9,
                    fontWeight: 700,
                    color: 'white',
                    flexShrink: 0,
                    letterSpacing: 0.3,
                  }}
                >
                  {initials}
                </div>
              )}

              <div
                style={{
                  maxWidth: '76%',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                  alignItems: isOwn ? 'flex-end' : 'flex-start',
                }}
              >
                {/* Name + timestamp */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {!isOwn && (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 500,
                        color: '#a1a1aa',
                      }}
                    >
                      {msg.userName}
                    </span>
                  )}
                  <span style={{ fontSize: 10, color: '#52525b' }}>
                    {formatTime(msg.timestamp || new Date().toISOString())}
                  </span>
                </div>

                {/* Bubble */}
                <div
                  style={{
                    background: isOwn ? '#6366f1' : '#1a1d24',
                    color: isOwn ? 'white' : '#f4f4f5',
                    padding: '8px 12px',
                    borderRadius: isOwn ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                    fontSize: 13,
                    lineHeight: 1.45,
                    wordBreak: 'break-word',
                    border: isOwn ? 'none' : '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  {msg.message}
                </div>
              </div>
            </div>
          );
        })}

        <div ref={bottomRef} />
      </div>

      {/* ── Input area ──────────────────────────────────────────── */}
      <div
        style={{
          padding: '12px',
          borderTop: '1px solid rgba(255,255,255,0.07)',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: 8,
            background: '#1a1d24',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 10,
            padding: '8px 10px',
            alignItems: 'flex-end',
            transition: 'border-color 0.15s ease',
          }}
          onFocusCapture={(e) => {
            e.currentTarget.style.borderColor = 'rgba(99,102,241,0.4)';
          }}
          onBlurCapture={(e) => {
            e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
          }}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Send a message..."
            rows={1}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#f4f4f5',
              fontSize: 13,
              resize: 'none',
              maxHeight: 80,
              overflowY: 'auto',
              lineHeight: 1.45,
              fontFamily: 'inherit',
            }}
          />
          <SendBtn onClick={handleSend} hasText={hasText} />
        </div>
        <p
          style={{
            fontSize: 10,
            color: '#3f3f46',
            margin: '6px 0 0',
            textAlign: 'center',
            letterSpacing: '0.01em',
          }}
        >
          Press Enter to send
        </p>
      </div>
    </div>
  );
}

function SendBtn({ onClick, hasText }) {
  const [hov, setHov] = React.useState(false);
  return (
    <button
      onClick={onClick}
      disabled={!hasText}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: hasText
          ? (hov ? '#4f46e5' : '#6366f1')
          : 'rgba(255,255,255,0.05)',
        border: 'none',
        borderRadius: 8,
        width: 32,
        height: 32,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: hasText ? 'pointer' : 'not-allowed',
        color: hasText ? 'white' : '#52525b',
        transition: 'all 0.15s ease',
        flexShrink: 0,
      }}
    >
      <Send size={13} strokeWidth={2} />
    </button>
  );
}

function CloseBtn({ onClick }) {
  const [hov, setHov] = React.useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: hov ? 'rgba(255,255,255,0.06)' : 'transparent',
        border: 'none',
        color: hov ? '#f4f4f5' : '#52525b',
        cursor: 'pointer',
        padding: 5,
        borderRadius: 6,
        display: 'flex',
        alignItems: 'center',
        transition: 'all 0.15s ease',
      }}
    >
      <X size={15} strokeWidth={2} />
    </button>
  );
}
