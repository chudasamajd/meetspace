import React from 'react';
import {
  Mic, MicOff,
  Video, VideoOff,
  ScreenShare, ScreenShareOff,
  MessageSquare,
  Users,
  PhoneOff,
} from 'lucide-react';

// ── ControlBtn ────────────────────────────────────────────────────────────────
function ControlBtn({
  onClick,
  tooltip,
  active = false,   // panel/screen share open
  muted = false,    // mic/cam off
  danger = false,   // leave
  children,
  label,
  labelRed = false,
}) {
  const [hov, setHov] = React.useState(false);

  // Determine visual state
  let bg, border, iconColor;

  if (danger) {
    bg          = hov ? '#dc2626' : '#ef4444';
    border      = 'none';
    iconColor   = 'white';
  } else if (muted) {
    bg          = hov ? 'rgba(239,68,68,0.20)' : 'rgba(239,68,68,0.12)';
    border      = `1px solid ${hov ? 'rgba(239,68,68,0.35)' : 'rgba(239,68,68,0.25)'}`;
    iconColor   = '#f87171';
  } else if (active) {
    bg          = hov ? 'rgba(99,102,241,0.22)' : 'rgba(99,102,241,0.15)';
    border      = `1px solid ${hov ? 'rgba(99,102,241,0.42)' : 'rgba(99,102,241,0.30)'}`;
    iconColor   = '#818cf8';
  } else {
    bg          = hov ? '#21252e' : '#1a1d24';
    border      = `1px solid ${hov ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.08)'}`;
    iconColor   = hov ? '#f4f4f5' : '#a1a1aa';
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 5,
      }}
    >
      <button
        className="btn-tooltip"
        data-tooltip={tooltip}
        onClick={onClick}
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        style={{
          width: 48,
          height: 48,
          borderRadius: danger ? '50%' : 12,
          border,
          background: bg,
          color: iconColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          transition: 'background 0.15s ease, border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease',
          outline: 'none',
          padding: 0,
          flexShrink: 0,
          boxShadow: danger
            ? (hov ? '0 0 0 3px rgba(239,68,68,0.25)' : '0 0 0 1px rgba(239,68,68,0.2)')
            : 'none',
        }}
        aria-label={tooltip}
      >
        {children}
      </button>

      {label && (
        <span
          style={{
            fontSize: 10,
            color: labelRed ? '#f87171' : '#52525b',
            whiteSpace: 'nowrap',
            lineHeight: 1,
            letterSpacing: '0.01em',
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

// ── Divider ───────────────────────────────────────────────────────────────────
function Divider() {
  return (
    <div
      style={{
        width: 1,
        height: 28,
        background: 'rgba(255,255,255,0.08)',
        flexShrink: 0,
        margin: '0 4px',
      }}
    />
  );
}

// ── Controls bar ──────────────────────────────────────────────────────────────
export default function Controls({
  isAudioMuted,
  isVideoOff,
  isScreenSharing,
  isChatOpen,
  isParticipantsOpen,
  onToggleAudio,
  onToggleVideo,
  onStartScreenShare,
  onStopScreenShare,
  onToggleChat,
  onToggleParticipants,
  onLeave,
  participantCount = 0,
  unreadCount = 0,
}) {
  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        height: 72,
        background: 'rgba(8,9,10,0.95)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        padding: '0 24px',
      }}
    >
      {/* ── Left group: Mic + Camera ─────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <ControlBtn
          tooltip={isAudioMuted ? 'Unmute mic' : 'Mute mic'}
          muted={isAudioMuted}
          onClick={onToggleAudio}
          label={isAudioMuted ? 'Unmuted' : 'Mute'}
          labelRed={isAudioMuted}
        >
          {isAudioMuted ? <MicOff size={19} strokeWidth={2} /> : <Mic size={19} strokeWidth={2} />}
        </ControlBtn>

        <ControlBtn
          tooltip={isVideoOff ? 'Turn on camera' : 'Turn off camera'}
          muted={isVideoOff}
          onClick={onToggleVideo}
          label={isVideoOff ? 'Start video' : 'Stop video'}
          labelRed={isVideoOff}
        >
          {isVideoOff ? <VideoOff size={19} strokeWidth={2} /> : <Video size={19} strokeWidth={2} />}
        </ControlBtn>
      </div>

      <Divider />

      {/* ── Center: ScreenShare + Chat + Participants ─────────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <ControlBtn
          tooltip={isScreenSharing ? 'Stop sharing' : 'Share screen'}
          active={isScreenSharing}
          onClick={isScreenSharing ? onStopScreenShare : onStartScreenShare}
          label={isScreenSharing ? 'Stop share' : 'Share'}
        >
          {isScreenSharing
            ? <ScreenShareOff size={19} strokeWidth={2} />
            : <ScreenShare size={19} strokeWidth={2} />
          }
        </ControlBtn>

        {/* Chat with unread badge */}
        <div style={{ position: 'relative' }}>
          <ControlBtn
            tooltip="Chat"
            active={isChatOpen}
            onClick={onToggleChat}
            label="Chat"
          >
            <MessageSquare size={19} strokeWidth={2} />
          </ControlBtn>
          {unreadCount > 0 && !isChatOpen && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                background: '#6366f1',
                color: 'white',
                fontSize: 9,
                fontWeight: 700,
                minWidth: 16,
                height: 16,
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 3px',
                pointerEvents: 'none',
                border: '1.5px solid #08090a',
                lineHeight: 1,
              }}
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </div>
          )}
        </div>

        {/* Participants with count badge */}
        <div style={{ position: 'relative' }}>
          <ControlBtn
            tooltip="Participants"
            active={isParticipantsOpen}
            onClick={onToggleParticipants}
            label="People"
          >
            <Users size={19} strokeWidth={2} />
          </ControlBtn>
          {participantCount > 0 && (
            <div
              style={{
                position: 'absolute',
                top: -1,
                right: -1,
                background: '#1a1d24',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#a1a1aa',
                fontSize: 9,
                fontWeight: 700,
                minWidth: 14,
                height: 14,
                borderRadius: 7,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 3px',
                pointerEvents: 'none',
                lineHeight: 1,
              }}
            >
              {participantCount}
            </div>
          )}
        </div>
      </div>

      <Divider />

      {/* ── Right: Leave ─────────────────────────────────────── */}
      <ControlBtn
        tooltip="Leave meeting"
        danger
        onClick={onLeave}
        label="Leave"
      >
        <PhoneOff size={18} strokeWidth={2} />
      </ControlBtn>
    </div>
  );
}
