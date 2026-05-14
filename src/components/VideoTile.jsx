import React, { useEffect, useRef, useState } from 'react';
import { MicOff } from 'lucide-react';
import { getInitials, getAvatarColor } from '../utils/helpers.js';

export default function VideoTile({
  stream,
  userName = 'Unknown',
  muted = false,
  videoOff = false,
  isLocal = false,
  speaking = false,
  compact = false,
}) {
  const videoRef = useRef(null);
  const [hasVideo, setHasVideo] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (stream) {
      video.srcObject = stream;
      const videoTracks = stream.getVideoTracks();
      setHasVideo(videoTracks.length > 0 && videoTracks[0].enabled && !videoOff);
    } else {
      video.srcObject = null;
      setHasVideo(false);
    }
  }, [stream, videoOff]);

  useEffect(() => {
    if (!stream) {
      setHasVideo(false);
      return;
    }
    const videoTracks = stream.getVideoTracks();
    setHasVideo(videoTracks.length > 0 && !videoOff);
  }, [stream, videoOff]);

  const initials = getInitials(userName);
  const avatarBg = getAvatarColor(userName);
  const showAvatar = !hasVideo || videoOff;

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: '#0d0e11',
        borderRadius: compact ? 8 : 12,
        overflow: 'hidden',
        transition: 'box-shadow 0.2s ease',
        boxShadow: speaking
          ? '0 0 0 2px #6366f1, 0 0 16px rgba(99,102,241,0.3)'
          : '0 0 0 1px rgba(255,255,255,0.06)',
      }}
    >
      {/* Video element */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal || muted}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: showAvatar ? 'none' : 'block',
          transform: isLocal ? 'scaleX(-1)' : 'none',
        }}
      />

      {/* Avatar fallback */}
      {showAvatar && (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#0d0e11',
          }}
        >
          <div
            style={{
              width: compact ? 44 : 76,
              height: compact ? 44 : 76,
              borderRadius: '50%',
              background: avatarBg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: compact ? 16 : 26,
              fontWeight: 700,
              color: 'white',
              letterSpacing: 0.5,
              boxShadow: `0 0 0 4px ${avatarBg}2a, inset 0 -2px 6px rgba(0,0,0,0.2)`,
              userSelect: 'none',
            }}
          >
            {initials}
          </div>
        </div>
      )}

      {/* Gradient overlay — name bar */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: compact ? 36 : 52,
          background: 'linear-gradient(to top, rgba(0,0,0,0.70) 0%, transparent 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Name tag */}
      <div
        style={{
          position: 'absolute',
          bottom: compact ? 6 : 10,
          left: compact ? 8 : 10,
          display: 'flex',
          alignItems: 'center',
          gap: 5,
        }}
      >
        {/* Muted icon */}
        {muted && (
          <div
            style={{
              background: '#ef4444',
              borderRadius: '50%',
              width: compact ? 18 : 20,
              height: compact ? 18 : 20,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <MicOff size={compact ? 9 : 11} color="white" strokeWidth={2.2} />
          </div>
        )}

        {/* Name text */}
        <span
          style={{
            color: 'white',
            fontSize: compact ? 11 : 13,
            fontWeight: 500,
            textShadow: '0 1px 4px rgba(0,0,0,0.9), 0 0 8px rgba(0,0,0,0.5)',
            maxWidth: compact ? 80 : 160,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            letterSpacing: '-0.01em',
          }}
        >
          {isLocal ? `${userName} (You)` : userName}
        </span>
      </div>

      {/* Speaking border ring */}
      {speaking && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: compact ? 8 : 12,
            border: '2px solid #6366f1',
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  );
}
