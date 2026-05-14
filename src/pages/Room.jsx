import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import {
  Video, Mic, MicOff, Copy, Check, AlertCircle, X, ArrowRight,
} from 'lucide-react';
import VideoTile from '../components/VideoTile.jsx';
import Controls from '../components/Controls.jsx';
import Chat from '../components/Chat.jsx';
import ParticipantsList from '../components/ParticipantsList.jsx';
import { generateRoomId, copyToClipboard, formatDuration, getInitials, getAvatarColor } from '../utils/helpers.js';

// ─── ICE Servers ──────────────────────────────────────────────────────────────
const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

const SOCKET_URL =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL)
    ? import.meta.env.VITE_API_URL
    : window.location.origin;

// ─── Name Modal ───────────────────────────────────────────────────────────────
function NameModal({ roomId, onJoin }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleJoin = () => {
    if (!name.trim()) { setError('Please enter your name'); return; }
    onJoin(name.trim());
  };

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(0,0,0,0.88)',
        backdropFilter: 'blur(12px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 24,
      }}
    >
      <div
        className="fade-in"
        style={{
          background: '#111318',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 20,
          padding: '32px 28px',
          width: '100%',
          maxWidth: 400,
          boxShadow: '0 0 0 1px rgba(255,255,255,0.04), 0 32px 80px rgba(0,0,0,0.7)',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <div
            style={{
              width: 40, height: 40, borderRadius: 11,
              background: '#6366f1',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 0 1px rgba(99,102,241,0.4), 0 0 16px rgba(99,102,241,0.2)',
              flexShrink: 0,
            }}
          >
            <Video size={19} color="white" strokeWidth={2.2} />
          </div>
          <div>
            <h2
              style={{
                margin: 0,
                fontSize: 18,
                fontWeight: 700,
                color: '#f4f4f5',
                letterSpacing: '-0.4px',
              }}
            >
              Join meeting
            </h2>
            <p
              style={{
                margin: '2px 0 0',
                fontSize: 12,
                color: '#52525b',
                fontFamily: 'ui-monospace, SFMono-Regular, monospace',
              }}
            >
              {roomId}
            </p>
          </div>
        </div>

        {/* Input */}
        <div style={{ marginBottom: 16 }}>
          <label
            style={{
              fontSize: 12,
              fontWeight: 500,
              color: '#a1a1aa',
              display: 'block',
              marginBottom: 6,
            }}
          >
            Display name
          </label>
          <input
            autoFocus
            value={name}
            onChange={(e) => { setName(e.target.value); setError(''); }}
            onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
            placeholder="How should we call you?"
            style={{
              width: '100%',
              height: 44,
              padding: '0 14px',
              background: '#1a1d24',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 10,
              color: '#f4f4f5',
              fontSize: 14,
              outline: 'none',
              boxSizing: 'border-box',
              transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
              fontFamily: 'inherit',
            }}
            onFocus={(e) => {
              e.target.style.borderColor = '#6366f1';
              e.target.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.15)';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = 'rgba(255,255,255,0.08)';
              e.target.style.boxShadow = 'none';
            }}
          />
          {error && (
            <p style={{ fontSize: 12, color: '#f87171', margin: '6px 0 0' }}>{error}</p>
          )}
        </div>

        {/* CTA */}
        <ModalJoinBtn onClick={handleJoin} />
      </div>
    </div>
  );
}

function ModalJoinBtn({ onClick }) {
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
        gap: 6,
        transition: 'background 0.15s ease, box-shadow 0.15s ease',
        boxShadow: hov
          ? '0 0 0 3px rgba(99,102,241,0.3)'
          : '0 0 0 1px rgba(99,102,241,0.2)',
        letterSpacing: '-0.01em',
      }}
    >
      Join meeting <ArrowRight size={15} strokeWidth={2.2} />
    </button>
  );
}

// ─── Permission Error Banner ──────────────────────────────────────────────────
const PERMISSION_MESSAGES = {
  NEEDS_PERMISSION: {
    text: 'Camera & microphone access blocked. Click the camera icon in your browser\'s address bar and allow access.',
    color: '#f87171',
    border: 'rgba(239,68,68,0.3)',
    bg: 'rgba(239,68,68,0.06)',
    retryLabel: 'Try again',
  },
  AUDIO_ONLY: {
    text: 'No camera detected — joining with microphone only.',
    color: '#fbbf24',
    border: 'rgba(251,191,36,0.3)',
    bg: 'rgba(251,191,36,0.06)',
    retryLabel: null,
  },
  NO_DEVICE: {
    text: 'No camera or microphone found. Joining as viewer.',
    color: '#a1a1aa',
    border: 'rgba(255,255,255,0.1)',
    bg: 'rgba(255,255,255,0.04)',
    retryLabel: null,
  },
};

function PermissionBanner({ code, onDismiss, onRetry }) {
  const info = PERMISSION_MESSAGES[code] || {
    text: code,
    color: '#f87171',
    border: 'rgba(239,68,68,0.3)',
    bg: 'rgba(239,68,68,0.06)',
    retryLabel: null,
  };
  return (
    <div
      style={{
        position: 'fixed', top: 64, left: '50%', transform: 'translateX(-50%)',
        zIndex: 150,
        background: '#111318',
        border: `1px solid ${info.border}`,
        borderRadius: 10,
        padding: '10px 16px',
        display: 'flex', alignItems: 'center', gap: 10,
        maxWidth: 520,
        width: 'calc(100vw - 32px)',
        boxShadow: `0 8px 24px rgba(0,0,0,0.5), inset 0 0 0 1px ${info.bg}`,
      }}
    >
      <AlertCircle size={15} color={info.color} style={{ flexShrink: 0 }} />
      <span style={{ fontSize: 13, color: info.color, flex: 1, lineHeight: 1.45 }}>
        {info.text}
      </span>
      {info.retryLabel && (
        <button
          onClick={onRetry}
          style={{
            background: 'rgba(99,102,241,0.12)',
            border: '1px solid rgba(99,102,241,0.3)',
            borderRadius: 6,
            color: '#818cf8',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
            padding: '4px 10px',
            whiteSpace: 'nowrap',
            flexShrink: 0,
            transition: 'all 0.15s ease',
          }}
        >
          {info.retryLabel}
        </button>
      )}
      <button
        onClick={onDismiss}
        style={{
          background: 'transparent',
          border: 'none',
          color: '#52525b',
          cursor: 'pointer',
          padding: 2,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          transition: 'color 0.15s',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = '#a1a1aa')}
        onMouseLeave={(e) => (e.currentTarget.style.color = '#52525b')}
      >
        <X size={14} />
      </button>
    </div>
  );
}

// ─── Video Grid ───────────────────────────────────────────────────────────────
function VideoGrid({ localStream, remoteStreams, localUserName, localMuted, localVideoOff, participants }) {
  const remoteList = Array.from(remoteStreams.entries());
  const totalCount = remoteList.length + 1;

  const getGridStyle = () => {
    if (totalCount === 1)  return { gridTemplateColumns: '1fr', gridTemplateRows: '1fr', maxWidth: 800 };
    if (totalCount === 2)  return { gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr' };
    if (totalCount <= 4)   return { gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr' };
    if (totalCount <= 6)   return { gridTemplateColumns: '1fr 1fr 1fr', gridTemplateRows: '1fr 1fr' };
    if (totalCount <= 9)   return { gridTemplateColumns: '1fr 1fr 1fr', gridTemplateRows: 'repeat(3, 1fr)' };
    return { gridTemplateColumns: 'repeat(4, 1fr)' };
  };

  // Solo view — big centered tile
  if (totalCount === 1) {
    return (
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px 16px 72px',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 780,
            aspectRatio: '16/9',
            borderRadius: 16,
            overflow: 'hidden',
          }}
        >
          <VideoTile
            stream={localStream}
            userName={localUserName}
            muted={localMuted}
            videoOff={localVideoOff}
            isLocal
          />
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        flex: 1,
        display: 'grid',
        ...getGridStyle(),
        gap: 6,
        padding: '8px 8px 72px',
        overflow: 'hidden',
      }}
    >
      <VideoTile
        stream={localStream}
        userName={localUserName}
        muted={localMuted}
        videoOff={localVideoOff}
        isLocal
      />
      {remoteList.map(([userId, info]) => (
        <VideoTile
          key={userId}
          stream={info.stream}
          userName={info.userName || userId}
          muted={info.muted}
          videoOff={info.videoOff}
        />
      ))}
    </div>
  );
}

// ─── Room Header ──────────────────────────────────────────────────────────────
function RoomHeader({ roomId, participantCount, elapsed, onCopyLink }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    const ok = await onCopyLink();
    if (ok) { setCopied(true); setTimeout(() => setCopied(false), 2000); }
  };

  return (
    <div
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50,
        height: 52,
        background: 'rgba(8,9,10,0.9)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        padding: '0 16px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: 12,
      }}
    >
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        <div
          style={{
            width: 26, height: 26, borderRadius: 7,
            background: '#6366f1',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 0 1px rgba(99,102,241,0.35)',
            flexShrink: 0,
          }}
        >
          <Video size={13} color="white" strokeWidth={2.3} />
        </div>
        <span
          style={{
            fontSize: 14,
            fontWeight: 700,
            color: '#f4f4f5',
            letterSpacing: '-0.4px',
          }}
        >
          MeetNow
        </span>
      </div>

      {/* Center — room ID + timer + pill */}
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: 10,
          flex: 1, justifyContent: 'center', overflow: 'hidden',
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontFamily: 'ui-monospace, SFMono-Regular, monospace',
            color: '#a1a1aa',
            background: '#1a1d24',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 6,
            padding: '3px 9px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: 220,
          }}
        >
          {roomId}
        </span>

        <span
          style={{
            fontSize: 12,
            color: '#a1a1aa',
            fontVariantNumeric: 'tabular-nums',
            whiteSpace: 'nowrap',
            letterSpacing: '0.02em',
          }}
        >
          {formatDuration(elapsed)}
        </span>

        <span
          style={{
            fontSize: 11,
            color: '#71717a',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: 999,
            padding: '2px 9px',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {participantCount} participant{participantCount !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Copy link */}
      <button
        onClick={handleCopy}
        style={{
          padding: '5px 12px',
          height: 32,
          background: copied ? 'rgba(34,197,94,0.10)' : 'transparent',
          border: `1px solid ${copied ? 'rgba(34,197,94,0.28)' : 'rgba(255,255,255,0.10)'}`,
          borderRadius: 7,
          color: copied ? '#4ade80' : '#a1a1aa',
          fontSize: 12,
          fontWeight: 500,
          cursor: 'pointer',
          display: 'flex', alignItems: 'center', gap: 5,
          transition: 'all 0.15s ease',
          flexShrink: 0,
          whiteSpace: 'nowrap',
        }}
        onMouseEnter={(e) => {
          if (!copied) {
            e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
            e.currentTarget.style.borderColor = 'rgba(255,255,255,0.16)';
            e.currentTarget.style.color = '#f4f4f5';
          }
        }}
        onMouseLeave={(e) => {
          if (!copied) {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.borderColor = 'rgba(255,255,255,0.10)';
            e.currentTarget.style.color = '#a1a1aa';
          }
        }}
      >
        {copied ? <Check size={12} /> : <Copy size={12} />}
        {copied ? 'Copied!' : 'Copy link'}
      </button>
    </div>
  );
}

// ─── Main Room Component ──────────────────────────────────────────────────────
export default function Room() {
  const { roomId } = useParams();
  const navigate = useNavigate();

  // Name / join state
  const savedName = sessionStorage.getItem('meetNow_userName');
  const [userName, setUserName] = useState(savedName || '');
  const [hasJoined, setHasJoined] = useState(!!savedName);

  // Socket + WebRTC state
  const socketRef = useRef(null);
  const peersRef = useRef(new Map());
  const localStreamRef = useRef(null);
  const pendingCandidatesRef = useRef(new Map());
  const screenStreamRef = useRef(null);
  const stopScreenShareRef = useRef(null);

  const [localStream, setLocalStream] = useState(null);
  const [mediaReady, setMediaReady] = useState(false);
  const [remoteStreams, setRemoteStreams] = useState(new Map());
  const [participants, setParticipants] = useState([]);

  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [permissionError, setPermissionError] = useState(null);
  const [mediaRetryKey, setMediaRetryKey] = useState(0);

  // UI state
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isParticipantsOpen, setIsParticipantsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  // ── Timer ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!hasJoined) return;
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [hasJoined]);

  // ── Get user media ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!hasJoined) return;

    let mounted = true;
    setPermissionError(null);

    async function initMedia() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (mounted) {
          setPermissionError('NEEDS_PERMISSION');
          setIsVideoOff(true);
          setIsAudioMuted(true);
          setMediaReady(true);
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        if (!mounted) { stream.getTracks().forEach((t) => t.stop()); return; }
        localStreamRef.current = stream;
        setLocalStream(stream);
        setIsVideoOff(false);
        setIsAudioMuted(false);
        setMediaReady(true);
        return;
      } catch (err) {
        console.warn('[Media] video+audio failed:', err.name, err.message);
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          if (mounted) {
            setPermissionError('NEEDS_PERMISSION');
            setIsVideoOff(true);
            setIsAudioMuted(true);
            setMediaReady(true);
          }
          return;
        }
      }

      try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        if (!mounted) { audioStream.getTracks().forEach((t) => t.stop()); return; }
        localStreamRef.current = audioStream;
        setLocalStream(audioStream);
        setIsVideoOff(true);
        setIsAudioMuted(false);
        setPermissionError('AUDIO_ONLY');
        setMediaReady(true);
        return;
      } catch (err) {
        console.warn('[Media] audio-only also failed:', err.name, err.message);
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          if (mounted) {
            setPermissionError('NEEDS_PERMISSION');
            setIsVideoOff(true);
            setIsAudioMuted(true);
            setMediaReady(true);
          }
          return;
        }
      }

      if (mounted) {
        setIsVideoOff(true);
        setIsAudioMuted(true);
        setPermissionError('NO_DEVICE');
        setMediaReady(true);
      }
    }

    initMedia();

    return () => {
      mounted = false;
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      setMediaReady(false);
    };
  }, [hasJoined, mediaRetryKey]);

  // ── Socket + WebRTC ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!hasJoined || !userName || !mediaReady) return;

    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });
    socketRef.current = socket;

    const createPeer = (userId, remoteUserName) => {
      if (peersRef.current.has(userId)) {
        peersRef.current.get(userId).close();
      }

      const pc = new RTCPeerConnection(ICE_SERVERS);
      peersRef.current.set(userId, pc);

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });
      }

      pc.onicecandidate = (e) => {
        if (e.candidate) {
          socket.emit('ice-candidate', { to: userId, candidate: e.candidate });
        }
      };

      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === 'failed') pc.restartIce();
      };

      pc.ontrack = (e) => {
        const [remoteStream] = e.streams;
        setRemoteStreams((prev) => {
          const next = new Map(prev);
          const existing = next.get(userId) || {};
          next.set(userId, { ...existing, stream: remoteStream, userName: remoteUserName });
          return next;
        });
      };

      if (pendingCandidatesRef.current.has(userId)) {
        pendingCandidatesRef.current.get(userId).forEach((c) => {
          pc.addIceCandidate(new RTCIceCandidate(c)).catch(console.warn);
        });
        pendingCandidatesRef.current.delete(userId);
      }

      return pc;
    };

    const closePeer = (userId) => {
      const pc = peersRef.current.get(userId);
      if (pc) { pc.close(); peersRef.current.delete(userId); }
      setRemoteStreams((prev) => { const n = new Map(prev); n.delete(userId); return n; });
      setParticipants((prev) => prev.filter((p) => p.userId !== userId));
    };

    socket.on('connect', () => {
      socket.emit('join-room', { roomId, userName });
    });

    socket.on('user-joined', async ({ userId, userName: remoteUserName, users }) => {
      if (userId === socket.id) return;
      setParticipants((prev) => {
        if (prev.find((p) => p.userId === userId)) return prev;
        return [...prev, { userId, userName: remoteUserName, muted: false, videoOff: false }];
      });
      const pc = createPeer(userId, remoteUserName);
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('offer', { to: userId, offer: pc.localDescription });
      } catch (err) {
        console.error('[WebRTC] Offer error:', err);
      }
    });

    socket.on('user-left', ({ userId }) => { closePeer(userId); });

    socket.on('offer', async ({ from, offer, userName: remoteUserName }) => {
      setParticipants((prev) => {
        if (prev.find((p) => p.userId === from)) return prev;
        return [...prev, { userId: from, userName: remoteUserName, muted: false, videoOff: false }];
      });
      const pc = createPeer(from, remoteUserName);
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('answer', { to: from, answer: pc.localDescription });
      } catch (err) {
        console.error('[WebRTC] Answer error:', err);
      }
    });

    socket.on('answer', async ({ from, answer }) => {
      const pc = peersRef.current.get(from);
      if (!pc) return;
      try {
        if (pc.signalingState !== 'stable') {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
        }
      } catch (err) {
        console.error('[WebRTC] setRemoteDescription error:', err);
      }
    });

    socket.on('ice-candidate', async ({ from, candidate }) => {
      const pc = peersRef.current.get(from);
      if (!pc || !pc.remoteDescription) {
        if (!pendingCandidatesRef.current.has(from)) {
          pendingCandidatesRef.current.set(from, []);
        }
        pendingCandidatesRef.current.get(from).push(candidate);
        return;
      }
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.warn('[WebRTC] addIceCandidate error:', err);
      }
    });

    socket.on('chat-message', (msg) => {
      setMessages((prev) => [...prev, msg]);
      setUnreadCount((c) => c + 1);
    });

    socket.on('media-state', ({ userId, muted, videoOff }) => {
      setParticipants((prev) =>
        prev.map((p) => p.userId === userId ? { ...p, muted, videoOff } : p)
      );
      setRemoteStreams((prev) => {
        const next = new Map(prev);
        const existing = next.get(userId);
        if (existing) next.set(userId, { ...existing, muted, videoOff });
        return next;
      });
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      peersRef.current.forEach((pc) => pc.close());
      peersRef.current.clear();
      socketRef.current = null;
    };
  }, [hasJoined, userName, roomId, mediaReady]);

  // ── Controls ───────────────────────────────────────────────────────────────
  const toggleAudio = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const track = stream.getAudioTracks()[0];
    if (!track) return;
    const newMuted = !isAudioMuted;
    track.enabled = !newMuted;
    setIsAudioMuted(newMuted);
    socketRef.current?.emit('toggle-audio', { roomId, muted: newMuted });
  }, [isAudioMuted, roomId]);

  const toggleVideo = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const track = stream.getVideoTracks()[0];
    if (!track) return;
    const newOff = !isVideoOff;
    track.enabled = !newOff;
    setIsVideoOff(newOff);
    socketRef.current?.emit('toggle-video', { roomId, videoOff: newOff });
  }, [isVideoOff, roomId]);

  const stopScreenShare = useCallback(async () => {
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    const camTrack = localStreamRef.current?.getVideoTracks()[0];
    if (camTrack) {
      peersRef.current.forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
        if (sender) sender.replaceTrack(camTrack);
      });
    }
    setIsScreenSharing(false);
  }, []);

  useEffect(() => { stopScreenShareRef.current = stopScreenShare; }, [stopScreenShare]);

  const startScreenShare = useCallback(async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' }, audio: false,
      });
      screenStreamRef.current = screenStream;
      const screenTrack = screenStream.getVideoTracks()[0];
      peersRef.current.forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
        if (sender) sender.replaceTrack(screenTrack);
      });
      setIsScreenSharing(true);
      screenTrack.onended = () => stopScreenShareRef.current?.();
    } catch (err) {
      if (err.name !== 'NotAllowedError') console.error('[Screen] Error:', err);
    }
  }, []);

  const sendMessage = useCallback((text) => {
    const msg = {
      from: socketRef.current?.id || 'local',
      userName,
      message: text,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, msg]);
    socketRef.current?.emit('chat-message', { roomId, message: text, userName });
  }, [roomId, userName]);

  const handleLeave = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    peersRef.current.forEach((pc) => pc.close());
    socketRef.current?.disconnect();
    sessionStorage.removeItem('meetNow_userName');
    navigate('/');
  }, [navigate]);

  const handleToggleChat = () => {
    setIsChatOpen((v) => !v);
    if (!isChatOpen) {
      setUnreadCount(0);
      setIsParticipantsOpen(false);
    }
  };

  const handleToggleParticipants = () => {
    setIsParticipantsOpen((v) => !v);
    if (!isParticipantsOpen) setIsChatOpen(false);
  };

  const handleCopyLink = async () => {
    const link = `${window.location.origin}/room/${roomId}`;
    return copyToClipboard(link);
  };

  const handleJoin = (name) => {
    setUserName(name);
    sessionStorage.setItem('meetNow_userName', name);
    setHasJoined(true);
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  const sidebarOpen = isChatOpen || isParticipantsOpen;
  const totalParticipants = participants.length + 1;

  return (
    <div
      style={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: '#08090a',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* Name gate */}
      {!hasJoined && <NameModal roomId={roomId} onJoin={handleJoin} />}

      {/* Permission error */}
      {permissionError && (
        <PermissionBanner
          code={permissionError}
          onDismiss={() => setPermissionError(null)}
          onRetry={() => {
            if (localStreamRef.current) {
              localStreamRef.current.getTracks().forEach((t) => t.stop());
              localStreamRef.current = null;
            }
            setLocalStream(null);
            setMediaReady(false);
            setPermissionError(null);
            setIsVideoOff(false);
            setIsAudioMuted(false);
            setMediaRetryKey((k) => k + 1);
          }}
        />
      )}

      {/* Header */}
      {hasJoined && (
        <RoomHeader
          roomId={roomId}
          participantCount={totalParticipants}
          elapsed={elapsed}
          onCopyLink={handleCopyLink}
        />
      )}

      {/* Main area */}
      <div
        style={{
          display: 'flex',
          flex: 1,
          overflow: 'hidden',
          paddingTop: hasJoined ? 52 : 0,
        }}
      >
        {/* Video grid */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
          {hasJoined && (
            <VideoGrid
              localStream={localStream}
              remoteStreams={remoteStreams}
              localUserName={userName}
              localMuted={isAudioMuted}
              localVideoOff={isVideoOff}
              participants={participants}
            />
          )}
        </div>

        {/* Sidebar */}
        {sidebarOpen && (
          <div
            style={{
              width: 320,
              flexShrink: 0,
              height: '100%',
              overflow: 'hidden',
              borderLeft: '1px solid rgba(255,255,255,0.07)',
            }}
          >
            {isChatOpen && (
              <Chat
                messages={messages}
                onSendMessage={sendMessage}
                onClose={() => setIsChatOpen(false)}
                localUserName={userName}
              />
            )}
            {isParticipantsOpen && (
              <ParticipantsList
                participants={participants}
                localUserName={userName}
                localMuted={isAudioMuted}
                localVideoOff={isVideoOff}
                onClose={() => setIsParticipantsOpen(false)}
              />
            )}
          </div>
        )}
      </div>

      {/* Controls */}
      {hasJoined && (
        <Controls
          isAudioMuted={isAudioMuted}
          isVideoOff={isVideoOff}
          isScreenSharing={isScreenSharing}
          isChatOpen={isChatOpen}
          isParticipantsOpen={isParticipantsOpen}
          onToggleAudio={toggleAudio}
          onToggleVideo={toggleVideo}
          onStartScreenShare={startScreenShare}
          onStopScreenShare={stopScreenShare}
          onToggleChat={handleToggleChat}
          onToggleParticipants={handleToggleParticipants}
          onLeave={handleLeave}
          participantCount={totalParticipants}
          unreadCount={unreadCount}
        />
      )}
    </div>
  );
}
