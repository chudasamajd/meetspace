import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Video, Link2, ArrowRight, Plus, LogIn, Copy, Check, Wifi } from 'lucide-react';
import { generateRoomId, copyToClipboard } from '../utils/helpers.js';

// ── Shared input style ──────────────────────────────────────────────────────
const inputBase = {
  width: '100%',
  height: 44,
  padding: '0 14px',
  background: '#1a1d24',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 10,
  color: '#f4f4f5',
  fontSize: 14,
  outline: 'none',
  transition: 'border-color 0.15s ease',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
};

function StyledInput({ mono = false, ...props }) {
  return (
    <input
      {...props}
      style={{
        ...inputBase,
        fontFamily: mono ? 'ui-monospace, SFMono-Regular, monospace' : 'inherit',
        letterSpacing: mono ? '0.5px' : 'normal',
      }}
      onFocus={(e) => {
        e.target.style.borderColor = '#6366f1';
        e.target.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.15)';
        props.onFocus && props.onFocus(e);
      }}
      onBlur={(e) => {
        e.target.style.borderColor = 'rgba(255,255,255,0.08)';
        e.target.style.boxShadow = 'none';
        props.onBlur && props.onBlur(e);
      }}
    />
  );
}

function Label({ children }) {
  return (
    <label
      style={{
        display: 'block',
        fontSize: 12,
        fontWeight: 500,
        color: '#a1a1aa',
        marginBottom: 6,
        letterSpacing: '0.01em',
      }}
    >
      {children}
    </label>
  );
}

function PrimaryBtn({ onClick, children, style = {} }) {
  const [hov, setHov] = React.useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        width: '100%',
        height: 44,
        background: hov ? '#4f46e5' : '#6366f1',
        border: 'none',
        borderRadius: 10,
        color: 'white',
        fontSize: 14,
        fontWeight: 600,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        transition: 'background 0.15s ease, box-shadow 0.15s ease',
        boxShadow: hov
          ? '0 0 0 3px rgba(99,102,241,0.3), 0 4px 16px rgba(99,102,241,0.35)'
          : '0 0 0 1px rgba(99,102,241,0.2), 0 4px 12px rgba(99,102,241,0.2)',
        letterSpacing: '-0.01em',
        ...style,
      }}
    >
      {children}
    </button>
  );
}

function GhostBtn({ onClick, children, style = {} }) {
  const [hov, setHov] = React.useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        height: 44,
        padding: '0 16px',
        background: hov ? 'rgba(255,255,255,0.05)' : 'transparent',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 10,
        color: hov ? '#f4f4f5' : '#a1a1aa',
        fontSize: 14,
        fontWeight: 500,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        transition: 'all 0.15s ease',
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {children}
    </button>
  );
}

function SecondaryBtn({ onClick, children }) {
  const [hov, setHov] = React.useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        width: '100%',
        height: 44,
        background: hov ? 'rgba(255,255,255,0.05)' : 'transparent',
        border: '1px solid rgba(255,255,255,0.10)',
        borderRadius: 10,
        color: '#f4f4f5',
        fontSize: 14,
        fontWeight: 500,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        transition: 'all 0.15s ease',
      }}
    >
      {children}
    </button>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const [mode, setMode] = useState(null); // 'new' | 'join'
  const [roomCode, setRoomCode] = useState('');
  const [userName, setUserName] = useState('');
  const [generatedRoom, setGeneratedRoom] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const handleNewMeeting = () => {
    const id = generateRoomId();
    setGeneratedRoom(id);
    setMode('new');
    setError('');
  };

  const handleCopyLink = async () => {
    const link = `${window.location.origin}/room/${generatedRoom}`;
    const ok = await copyToClipboard(link);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleStartMeeting = () => {
    if (!userName.trim()) { setError('Please enter your name'); return; }
    sessionStorage.setItem('meetNow_userName', userName.trim());
    navigate(`/room/${generatedRoom}`);
  };

  const handleJoinMeeting = () => {
    if (!userName.trim()) { setError('Please enter your name'); return; }
    const code = roomCode.trim();
    if (!code) { setError('Please enter a meeting code'); return; }
    sessionStorage.setItem('meetNow_userName', userName.trim());
    navigate(`/room/${code}`);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      if (mode === 'new') handleStartMeeting();
      else if (mode === 'join') handleJoinMeeting();
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#08090a',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Radial gradient — top-right */}
      <div
        style={{
          position: 'absolute',
          top: -160,
          right: -160,
          width: 580,
          height: 580,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 68%)',
          pointerEvents: 'none',
        }}
      />
      {/* Subtle bottom-left ambient */}
      <div
        style={{
          position: 'absolute',
          bottom: -240,
          left: -180,
          width: 520,
          height: 520,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.04) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* ── Nav ─────────────────────────────────────────────────────────────── */}
      <nav
        style={{
          padding: '0 28px',
          height: 56,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          position: 'relative',
          zIndex: 10,
          flexShrink: 0,
        }}
      >
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              background: '#6366f1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 0 1px rgba(99,102,241,0.4), 0 0 12px rgba(99,102,241,0.2)',
              flexShrink: 0,
            }}
          >
            <Video size={16} color="white" strokeWidth={2.2} />
          </div>
          <span
            style={{
              fontSize: 17,
              fontWeight: 700,
              color: '#f4f4f5',
              letterSpacing: '-0.5px',
            }}
          >
            MeetNow
          </span>
        </div>

        {/* Status indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <div
            className="pulse-green"
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: '#22c55e',
              flexShrink: 0,
            }}
          />
          <span style={{ fontSize: 12, color: '#52525b', letterSpacing: '0.01em' }}>
            All systems operational
          </span>
        </div>
      </nav>

      {/* ── Main content ────────────────────────────────────────────────────── */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px 24px 80px',
          position: 'relative',
          zIndex: 10,
        }}
      >
        {/* ── Hero Card ─────────────────────────────────────────────────────── */}
        <div
          className="fade-in"
          style={{
            width: '100%',
            maxWidth: 480,
            background: '#111318',
            border: '1px solid rgba(255,255,255,0.07)',
            borderRadius: 20,
            padding: '32px 32px 28px',
            boxShadow: '0 0 0 1px rgba(255,255,255,0.04), 0 24px 64px rgba(0,0,0,0.5)',
          }}
        >
          {/* Eyebrow pill */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: 'rgba(99,102,241,0.12)',
              border: '1px solid rgba(99,102,241,0.22)',
              borderRadius: 999,
              padding: '4px 12px',
              marginBottom: 20,
              fontSize: 11,
              color: '#818cf8',
              fontWeight: 500,
              letterSpacing: '0.01em',
            }}
          >
            <Wifi size={11} strokeWidth={2.2} />
            HD Video · No downloads · Always free
          </div>

          {/* Heading */}
          <h1
            style={{
              fontSize: 26,
              fontWeight: 700,
              color: '#f4f4f5',
              letterSpacing: '-0.5px',
              lineHeight: 1.2,
              margin: '0 0 8px',
            }}
          >
            Start a meeting
          </h1>
          <p
            style={{
              fontSize: 14,
              color: '#a1a1aa',
              lineHeight: 1.55,
              margin: '0 0 28px',
            }}
          >
            Connect instantly with anyone, anywhere.
          </p>

          {/* ── Default mode ─────────────────────────────────────────────── */}
          {!mode && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <PrimaryBtn onClick={handleNewMeeting}>
                <Plus size={17} strokeWidth={2.5} />
                New meeting
              </PrimaryBtn>

              {/* Divider */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.07)' }} />
                <span style={{ fontSize: 12, color: '#52525b' }}>or</span>
                <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.07)' }} />
              </div>

              <SecondaryBtn onClick={() => { setMode('join'); setError(''); }}>
                <LogIn size={16} strokeWidth={2} />
                Join a meeting
              </SecondaryBtn>
            </div>
          )}

          {/* ── New meeting mode ─────────────────────────────────────────── */}
          {mode === 'new' && (
            <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Meeting created section */}
              <div>
                <p
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: '#a1a1aa',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    margin: '0 0 10px',
                  }}
                >
                  Meeting created
                </p>

                {/* Room link display */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    background: 'rgba(99,102,241,0.08)',
                    border: '1px solid rgba(99,102,241,0.18)',
                    borderRadius: 10,
                    padding: '10px 12px',
                  }}
                >
                  <Link2 size={13} color="#818cf8" style={{ flexShrink: 0 }} strokeWidth={2} />
                  <span
                    style={{
                      flex: 1,
                      fontSize: 12,
                      color: '#818cf8',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                      letterSpacing: '0.01em',
                    }}
                  >
                    {window.location.origin}/room/{generatedRoom}
                  </span>
                  <button
                    onClick={handleCopyLink}
                    style={{
                      background: copied ? 'rgba(34,197,94,0.12)' : 'rgba(99,102,241,0.18)',
                      border: copied
                        ? '1px solid rgba(34,197,94,0.3)'
                        : '1px solid rgba(99,102,241,0.3)',
                      borderRadius: 6,
                      padding: '4px 10px',
                      cursor: 'pointer',
                      color: copied ? '#4ade80' : '#818cf8',
                      fontSize: 11,
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      transition: 'all 0.15s ease',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                  >
                    {copied ? <Check size={11} /> : <Copy size={11} />}
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>

              {/* Name input */}
              <div>
                <Label>Your name</Label>
                <StyledInput
                  autoFocus
                  value={userName}
                  onChange={(e) => { setUserName(e.target.value); setError(''); }}
                  onKeyDown={handleKeyDown}
                  placeholder="Enter your display name"
                />
              </div>

              {/* Error */}
              {error && (
                <p style={{ fontSize: 12, color: '#f87171', margin: 0 }}>{error}</p>
              )}

              {/* Actions */}
              <div style={{ display: 'flex', gap: 8 }}>
                <GhostBtn onClick={() => { setMode(null); setError(''); }}>
                  Back
                </GhostBtn>
                <PrimaryBtn onClick={handleStartMeeting} style={{ flex: 1 }}>
                  Start meeting
                  <ArrowRight size={15} strokeWidth={2.2} />
                </PrimaryBtn>
              </div>
            </div>
          )}

          {/* ── Join mode ────────────────────────────────────────────────── */}
          {mode === 'join' && (
            <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Meeting code */}
              <div>
                <Label>Meeting code or link</Label>
                <StyledInput
                  mono
                  autoFocus
                  value={roomCode}
                  onChange={(e) => { setRoomCode(e.target.value); setError(''); }}
                  onKeyDown={handleKeyDown}
                  placeholder="abc-defg-hij"
                />
              </div>

              {/* Name input */}
              <div>
                <Label>Your name</Label>
                <StyledInput
                  value={userName}
                  onChange={(e) => { setUserName(e.target.value); setError(''); }}
                  onKeyDown={handleKeyDown}
                  placeholder="Enter your display name"
                />
              </div>

              {/* Error */}
              {error && (
                <p style={{ fontSize: 12, color: '#f87171', margin: 0 }}>{error}</p>
              )}

              {/* Actions */}
              <div style={{ display: 'flex', gap: 8 }}>
                <GhostBtn onClick={() => { setMode(null); setError(''); }}>
                  Back
                </GhostBtn>
                <PrimaryBtn onClick={handleJoinMeeting} style={{ flex: 1 }}>
                  Join now
                  <ArrowRight size={15} strokeWidth={2.2} />
                </PrimaryBtn>
              </div>
            </div>
          )}
        </div>

        {/* ── Feature pills ────────────────────────────────────────────────── */}
        <div
          className="fade-in"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            justifyContent: 'center',
            marginTop: 24,
          }}
        >
          {['🔒 Encrypted', '📱 Mobile-ready', '⚡ HD quality'].map((f) => (
            <span
              key={f}
              style={{
                fontSize: 12,
                color: '#52525b',
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 999,
                padding: '5px 14px',
                letterSpacing: '0.01em',
              }}
            >
              {f}
            </span>
          ))}
        </div>
      </main>
    </div>
  );
}
