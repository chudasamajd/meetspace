import { useEffect, useRef, useState, useCallback } from 'react';
import { getSafeUserMedia } from '../utils/helpers.js';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

export function useWebRTC({ roomId, userName, socket, connected }) {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState(new Map()); // userId -> { stream, userName }
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [permissionError, setPermissionError] = useState(null);

  const localStreamRef = useRef(null);
  const peersRef = useRef(new Map()); // userId -> RTCPeerConnection
  const screenStreamRef = useRef(null);
  const pendingCandidatesRef = useRef(new Map()); // userId -> []

  // ─── Helpers ────────────────────────────────────────────────────────────────

  const updateRemoteStream = useCallback((userId, data) => {
    setRemoteStreams((prev) => {
      const next = new Map(prev);
      const existing = next.get(userId) || {};
      next.set(userId, { ...existing, ...data });
      return next;
    });
  }, []);

  const removeRemoteStream = useCallback((userId) => {
    setRemoteStreams((prev) => {
      const next = new Map(prev);
      next.delete(userId);
      return next;
    });
  }, []);

  const closePeer = useCallback((userId) => {
    const pc = peersRef.current.get(userId);
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.oniceconnectionstatechange = null;
      pc.close();
      peersRef.current.delete(userId);
    }
    removeRemoteStream(userId);
  }, [removeRemoteStream]);

  // ─── Create peer connection ──────────────────────────────────────────────────

  const createPeerConnection = useCallback(
    (userId, remoteUserName, isInitiator) => {
      if (peersRef.current.has(userId)) {
        peersRef.current.get(userId).close();
        peersRef.current.delete(userId);
      }

      const pc = new RTCPeerConnection(ICE_SERVERS);
      peersRef.current.set(userId, pc);

      // Add local tracks
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });
      }

      // ICE candidates
      pc.onicecandidate = (e) => {
        if (e.candidate && socket) {
          socket.emit('ice-candidate', { to: userId, candidate: e.candidate });
        }
      };

      pc.oniceconnectionstatechange = () => {
        console.log(`[WebRTC] ICE state for ${userId}:`, pc.iceConnectionState);
        if (pc.iceConnectionState === 'failed') {
          pc.restartIce();
        }
        if (['disconnected', 'closed', 'failed'].includes(pc.iceConnectionState)) {
          // Will be cleaned via user-left event
        }
      };

      // Remote track
      pc.ontrack = (e) => {
        console.log(`[WebRTC] Got track from ${userId}`);
        const [remoteStream] = e.streams;
        updateRemoteStream(userId, {
          stream: remoteStream,
          userName: remoteUserName || userId,
          muted: false,
          videoOff: false,
        });
      };

      // Flush any pending ICE candidates
      if (pendingCandidatesRef.current.has(userId)) {
        const pending = pendingCandidatesRef.current.get(userId);
        pending.forEach((c) => pc.addIceCandidate(new RTCIceCandidate(c)).catch(console.warn));
        pendingCandidatesRef.current.delete(userId);
      }

      return pc;
    },
    [socket, updateRemoteStream]
  );

  // ─── Init local media ────────────────────────────────────────────────────────

  useEffect(() => {
    let stream = null;

    async function initMedia() {
      try {
        stream = await getSafeUserMedia({ audio: true, video: { width: 1280, height: 720 } });
        localStreamRef.current = stream;
        setLocalStream(stream);
        setPermissionError(null);
      } catch (err) {
        console.warn('[WebRTC] Media error:', err.name);
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setPermissionError('Camera and microphone access was denied. You can join in listen-only mode.');
        } else if (err.name === 'NotFoundError') {
          setPermissionError('No camera or microphone found. Joining in listen-only mode.');
        } else {
          setPermissionError(`Media error: ${err.message}`);
        }
        // Try audio-only fallback
        try {
          stream = await getSafeUserMedia({ audio: true, video: false });
          localStreamRef.current = stream;
          setLocalStream(stream);
          setIsVideoOff(true);
          setPermissionError('Camera not available. Joining with audio only.');
        } catch {
          // Full listen-only
          localStreamRef.current = null;
          setLocalStream(null);
          setIsVideoOff(true);
          setIsAudioMuted(true);
        }
      }
    }

    initMedia();

    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // ─── Socket signaling ────────────────────────────────────────────────────────

  useEffect(() => {
    if (!socket || !connected) return;

    // Join room
    socket.emit('join-room', { roomId, userName });

    const onUserJoined = async ({ userId, userName: remoteUserName, users }) => {
      console.log('[WebRTC] User joined:', userId, remoteUserName);

      if (userId === socket.id) return;

      // We are the initiator — create offer
      const pc = createPeerConnection(userId, remoteUserName, true);

      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('offer', { to: userId, offer: pc.localDescription });
      } catch (err) {
        console.error('[WebRTC] Offer creation failed:', err);
      }
    };

    const onUserLeft = ({ userId, userName: leavingName }) => {
      console.log('[WebRTC] User left:', userId, leavingName);
      closePeer(userId);
    };

    const onOffer = async ({ from, offer, userName: remoteUserName }) => {
      console.log('[WebRTC] Received offer from:', from);
      const pc = createPeerConnection(from, remoteUserName, false);

      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('answer', { to: from, answer: pc.localDescription });
      } catch (err) {
        console.error('[WebRTC] Answer creation failed:', err);
      }
    };

    const onAnswer = async ({ from, answer }) => {
      console.log('[WebRTC] Received answer from:', from);
      const pc = peersRef.current.get(from);
      if (!pc) return;
      try {
        if (pc.signalingState !== 'stable') {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
        }
      } catch (err) {
        console.error('[WebRTC] setRemoteDescription failed:', err);
      }
    };

    const onIceCandidate = async ({ from, candidate }) => {
      const pc = peersRef.current.get(from);
      if (!pc) {
        // Queue candidate until peer is ready
        if (!pendingCandidatesRef.current.has(from)) {
          pendingCandidatesRef.current.set(from, []);
        }
        pendingCandidatesRef.current.get(from).push(candidate);
        return;
      }
      try {
        if (pc.remoteDescription) {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } else {
          if (!pendingCandidatesRef.current.has(from)) {
            pendingCandidatesRef.current.set(from, []);
          }
          pendingCandidatesRef.current.get(from).push(candidate);
        }
      } catch (err) {
        console.warn('[WebRTC] addIceCandidate failed:', err);
      }
    };

    const onMediaState = ({ userId, muted, videoOff }) => {
      updateRemoteStream(userId, { muted, videoOff });
    };

    socket.on('user-joined', onUserJoined);
    socket.on('user-left', onUserLeft);
    socket.on('offer', onOffer);
    socket.on('answer', onAnswer);
    socket.on('ice-candidate', onIceCandidate);
    socket.on('media-state', onMediaState);

    return () => {
      socket.off('user-joined', onUserJoined);
      socket.off('user-left', onUserLeft);
      socket.off('offer', onOffer);
      socket.off('answer', onAnswer);
      socket.off('ice-candidate', onIceCandidate);
      socket.off('media-state', onMediaState);
    };
  }, [socket, connected, roomId, userName, createPeerConnection, closePeer, updateRemoteStream]);

  // ─── Controls ────────────────────────────────────────────────────────────────

  const toggleAudio = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const audioTrack = stream.getAudioTracks()[0];
    if (!audioTrack) return;
    const newMuted = !isAudioMuted;
    audioTrack.enabled = !newMuted;
    setIsAudioMuted(newMuted);
    if (socket) {
      socket.emit('toggle-audio', { roomId, muted: newMuted });
    }
  }, [isAudioMuted, socket, roomId]);

  const toggleVideo = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const videoTrack = stream.getVideoTracks()[0];
    if (!videoTrack) return;
    const newVideoOff = !isVideoOff;
    videoTrack.enabled = !newVideoOff;
    setIsVideoOff(newVideoOff);
    if (socket) {
      socket.emit('toggle-video', { roomId, videoOff: newVideoOff });
    }
  }, [isVideoOff, socket, roomId]);

  const startScreenShare = useCallback(async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' },
        audio: false,
      });
      screenStreamRef.current = screenStream;
      const screenTrack = screenStream.getVideoTracks()[0];

      // Replace video track in all peer connections
      peersRef.current.forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
        if (sender) sender.replaceTrack(screenTrack);
      });

      setIsScreenSharing(true);

      screenTrack.onended = () => {
        stopScreenShare();
      };
    } catch (err) {
      if (err.name !== 'NotAllowedError') {
        console.error('[WebRTC] Screen share error:', err);
      }
    }
  }, []);

  const stopScreenShare = useCallback(async () => {
    const screenStream = screenStreamRef.current;
    if (screenStream) {
      screenStream.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }

    // Restore camera track
    const stream = localStreamRef.current;
    if (stream) {
      const camTrack = stream.getVideoTracks()[0];
      if (camTrack) {
        peersRef.current.forEach((pc) => {
          const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
          if (sender) sender.replaceTrack(camTrack);
        });
      }
    }

    setIsScreenSharing(false);
  }, []);

  // ─── Cleanup ─────────────────────────────────────────────────────────────────

  const cleanup = useCallback(() => {
    peersRef.current.forEach((pc) => {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.close();
    });
    peersRef.current.clear();

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  return {
    localStream,
    remoteStreams,
    peers: peersRef.current,
    isAudioMuted,
    isVideoOff,
    isScreenSharing,
    permissionError,
    toggleAudio,
    toggleVideo,
    startScreenShare,
    stopScreenShare,
    cleanup,
  };
}
