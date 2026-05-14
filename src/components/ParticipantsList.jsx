import React from 'react';
import { X, Mic, MicOff, Video, VideoOff, Users, Crown } from 'lucide-react';
import { getInitials, getAvatarColor } from '../utils/helpers.js';

// ── Status icon square ────────────────────────────────────────────────────────
function StatusIcon({ muted, children }) {
  return (
    <div
      style={{
        width: 24,
        height: 24,
        borderRadius: 6,
        background: muted
          ? 'rgba(239,68,68,0.10)'
          : 'rgba(255,255,255,0.05)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {children}
    </div>
  );
}

// ── Single participant row ────────────────────────────────────────────────────
function ParticipantItem({ name, muted = false, videoOff = false, isLocal = false, isHost = false }) {
  const initials = getInitials(name);
  const avatarBg = getAvatarColor(name);
  const [hov, setHov] = React.useState(false);

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '0 8px',
        height: 40,
        borderRadius: 8,
        background: hov ? '#1a1d24' : 'transparent',
        cursor: 'default',
        transition: 'background 0.12s ease',
      }}
    >
      {/* Avatar */}
      <div
        style={{
          width: 34,
          height: 34,
          borderRadius: '50%',
          background: avatarBg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 12,
          fontWeight: 700,
          color: 'white',
          flexShrink: 0,
          position: 'relative',
          letterSpacing: 0.3,
        }}
      >
        {initials}

        {/* Host crown badge */}
        {isHost && (
          <div
            style={{
              position: 'absolute',
              bottom: -1,
              right: -1,
              background: '#f59e0b',
              borderRadius: '50%',
              width: 14,
              height: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1.5px solid #111318',
            }}
          >
            <Crown size={7} color="white" strokeWidth={2.5} />
          </div>
        )}
      </div>

      {/* Name */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          style={{
            margin: 0,
            fontSize: 13,
            fontWeight: 500,
            color: '#f4f4f5',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            letterSpacing: '-0.01em',
          }}
        >
          {name}
          {isLocal && (
            <span
              style={{
                color: '#52525b',
                fontWeight: 400,
                fontSize: 12,
                marginLeft: 5,
              }}
            >
              (You)
            </span>
          )}
        </p>
      </div>

      {/* Status icons */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
        <StatusIcon muted={muted}>
          {muted
            ? <MicOff size={12} color="#f87171" strokeWidth={2} />
            : <Mic size={12} color="#52525b" strokeWidth={2} />
          }
        </StatusIcon>

        <StatusIcon muted={videoOff}>
          {videoOff
            ? <VideoOff size={12} color="#f87171" strokeWidth={2} />
            : <Video size={12} color="#52525b" strokeWidth={2} />
          }
        </StatusIcon>
      </div>
    </div>
  );
}

// ── Panel ─────────────────────────────────────────────────────────────────────
export default function ParticipantsList({
  participants = [],
  localUserName,
  localMuted,
  localVideoOff,
  onClose,
}) {
  const total = participants.length + 1;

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
          <Users size={15} color="#6366f1" strokeWidth={2} />
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: '#f4f4f5',
              letterSpacing: '-0.3px',
            }}
          >
            People
          </span>
          {/* Count badge */}
          <span
            style={{
              background: 'rgba(99,102,241,0.12)',
              color: '#818cf8',
              fontSize: 11,
              fontWeight: 600,
              padding: '1px 7px',
              borderRadius: 999,
              border: '1px solid rgba(99,102,241,0.22)',
              lineHeight: 1.6,
            }}
          >
            {total}
          </span>
        </div>

        <CloseBtn onClick={onClose} />
      </div>

      {/* ── Section label ────────────────────────────────────────── */}
      <div style={{ padding: '10px 16px 4px' }}>
        <p
          style={{
            fontSize: 11,
            fontWeight: 600,
            color: '#3f3f46',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            margin: 0,
          }}
        >
          In this call — {total}
        </p>
      </div>

      {/* ── List ─────────────────────────────────────────────────── */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '4px 8px 12px' }}>
        {/* Local user first (host) */}
        <ParticipantItem
          name={localUserName}
          muted={localMuted}
          videoOff={localVideoOff}
          isLocal
          isHost
        />

        {/* Remote participants */}
        {participants.map((p) => (
          <ParticipantItem
            key={p.userId}
            name={p.userName}
            muted={p.muted}
            videoOff={p.videoOff}
          />
        ))}

        {/* Empty state */}
        {participants.length === 0 && (
          <div
            style={{
              padding: '20px 8px',
              textAlign: 'center',
            }}
          >
            <p
              style={{
                fontSize: 12,
                color: '#3f3f46',
                margin: 0,
                lineHeight: 1.6,
              }}
            >
              No other participants yet.{' '}
              <br />
              Share the meeting link to invite others.
            </p>
          </div>
        )}
      </div>
    </div>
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
