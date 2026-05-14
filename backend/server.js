import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';

// ─── Setup ────────────────────────────────────────────────────────────────────

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

const app = express();
const httpServer = createServer(app);

// ─── In-Memory State ──────────────────────────────────────────────────────────
// rooms: Map<roomId, Map<socketId, { userId, userName, muted, videoOff }>>
const rooms = new Map();

// Helper: get participant info safely
function getParticipant(roomId, socketId) {
  return rooms.get(roomId)?.get(socketId) ?? null;
}

// Helper: get all participants in a room as an array, optionally excluding one socketId
function getRoomParticipants(roomId, excludeSocketId = null) {
  const room = rooms.get(roomId);
  if (!room) return [];
  const participants = [];
  for (const [sid, info] of room.entries()) {
    if (sid !== excludeSocketId) {
      participants.push({ ...info });
    }
  }
  return participants;
}

// Helper: find which rooms a socket belongs to
function findSocketRooms(socketId) {
  const found = [];
  for (const [roomId, participants] of rooms.entries()) {
    if (participants.has(socketId)) {
      found.push(roomId);
    }
  }
  return found;
}

// ─── Middleware ───────────────────────────────────────────────────────────────

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));
app.use(morgan('[:date[iso]] :method :url :status :response-time ms'));

// ─── REST Endpoints ───────────────────────────────────────────────────────────

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    rooms: rooms.size,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0',
  });
});

app.get('/api/room/:roomId/exists', (req, res) => {
  const { roomId } = req.params;
  const room = rooms.get(roomId);
  res.json({
    exists: !!room,
    participantCount: room ? room.size : 0,
  });
});

// ─── Static / SPA ─────────────────────────────────────────────────────────────

const distPath = path.join(process.cwd(), 'dist');
app.use(express.static(distPath));

// SPA fallback — must come after API routes, skip socket.io paths
app.get(/^\/(?!api|health|socket\.io).*/, (req, res) => {
  const indexPath = path.join(distPath, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      // dist not built yet (dev mode) — just respond OK
      res.status(200).json({ status: 'ok', message: 'Frontend not built. Run npm run build in project root.' });
    }
  });
});

// ─── Socket.io ────────────────────────────────────────────────────────────────

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

io.on('connection', (socket) => {
  console.log(`[socket] connected  id=${socket.id}`);

  // ── join-room ──────────────────────────────────────────────────────────────
  socket.on('join-room', ({ roomId, userName } = {}) => {
    if (!roomId || !userName) {
      console.warn(`[join-room] missing roomId or userName from ${socket.id}`);
      socket.emit('error', { code: 'INVALID_PARAMS', message: 'roomId and userName are required.' });
      return;
    }

    console.log(`[join-room] socket=${socket.id} userName="${userName}" roomId=${roomId}`);

    // Join Socket.io room
    socket.join(roomId);

    // Initialise room map if needed
    if (!rooms.has(roomId)) {
      rooms.set(roomId, new Map());
    }

    const room = rooms.get(roomId);

    // Collect existing participants BEFORE adding the new user
    const existingUsers = getRoomParticipants(roomId); // no exclusion yet — new user not added yet

    // Register the new participant
    room.set(socket.id, {
      userId: socket.id,
      userName,
      muted: false,
      videoOff: false,
    });

    // Tell the NEW user who's already in the room
    socket.emit('user-joined', {
      userId: socket.id,
      userName,
      users: existingUsers,
    });

    // Tell EXISTING users that someone new joined (they'll initiate WebRTC offer)
    socket.to(roomId).emit('user-joined', {
      userId: socket.id,
      userName,
      users: [],
    });

    console.log(`[join-room] room=${roomId} now has ${room.size} participant(s)`);
  });

  // ── offer ──────────────────────────────────────────────────────────────────
  socket.on('offer', ({ to, offer } = {}) => {
    if (!to || !offer) {
      console.warn(`[offer] missing 'to' or 'offer' from ${socket.id}`);
      return;
    }

    // Find sender's userName by searching rooms
    let senderUserName = 'Unknown';
    for (const roomId of findSocketRooms(socket.id)) {
      const participant = getParticipant(roomId, socket.id);
      if (participant) {
        senderUserName = participant.userName;
        break;
      }
    }

    console.log(`[offer] from=${socket.id} to=${to}`);
    io.to(to).emit('offer', {
      from: socket.id,
      offer,
      userName: senderUserName,
    });
  });

  // ── answer ─────────────────────────────────────────────────────────────────
  socket.on('answer', ({ to, answer } = {}) => {
    if (!to || !answer) {
      console.warn(`[answer] missing 'to' or 'answer' from ${socket.id}`);
      return;
    }

    console.log(`[answer] from=${socket.id} to=${to}`);
    io.to(to).emit('answer', {
      from: socket.id,
      answer,
    });
  });

  // ── ice-candidate ──────────────────────────────────────────────────────────
  socket.on('ice-candidate', ({ to, candidate } = {}) => {
    if (!to || candidate === undefined) {
      console.warn(`[ice-candidate] missing 'to' or 'candidate' from ${socket.id}`);
      return;
    }

    console.log(`[ice-candidate] from=${socket.id} to=${to}`);
    io.to(to).emit('ice-candidate', {
      from: socket.id,
      candidate,
    });
  });

  // ── chat-message ───────────────────────────────────────────────────────────
  socket.on('chat-message', ({ roomId, message, userName } = {}) => {
    if (!roomId || !message || !userName) {
      console.warn(`[chat-message] missing fields from ${socket.id}`);
      return;
    }

    if (!rooms.has(roomId)) {
      console.warn(`[chat-message] room ${roomId} does not exist`);
      return;
    }

    console.log(`[chat-message] room=${roomId} from=${socket.id} userName="${userName}"`);

    // Broadcast to ALL in room, including sender
    io.in(roomId).emit('chat-message', {
      from: socket.id,
      userName,
      message,
      timestamp: new Date().toISOString(),
    });
  });

  // ── toggle-audio ───────────────────────────────────────────────────────────
  socket.on('toggle-audio', ({ roomId, muted } = {}) => {
    if (!roomId || muted === undefined) {
      console.warn(`[toggle-audio] missing fields from ${socket.id}`);
      return;
    }

    const participant = getParticipant(roomId, socket.id);
    if (!participant) {
      console.warn(`[toggle-audio] socket ${socket.id} not found in room ${roomId}`);
      return;
    }

    participant.muted = !!muted;
    console.log(`[toggle-audio] socket=${socket.id} room=${roomId} muted=${participant.muted}`);

    io.in(roomId).emit('media-state', {
      userId: socket.id,
      muted: participant.muted,
      videoOff: participant.videoOff,
    });
  });

  // ── toggle-video ───────────────────────────────────────────────────────────
  socket.on('toggle-video', ({ roomId, videoOff } = {}) => {
    if (!roomId || videoOff === undefined) {
      console.warn(`[toggle-video] missing fields from ${socket.id}`);
      return;
    }

    const participant = getParticipant(roomId, socket.id);
    if (!participant) {
      console.warn(`[toggle-video] socket ${socket.id} not found in room ${roomId}`);
      return;
    }

    participant.videoOff = !!videoOff;
    console.log(`[toggle-video] socket=${socket.id} room=${roomId} videoOff=${participant.videoOff}`);

    io.in(roomId).emit('media-state', {
      userId: socket.id,
      muted: participant.muted,
      videoOff: participant.videoOff,
    });
  });

  // ── disconnect ─────────────────────────────────────────────────────────────
  socket.on('disconnect', (reason) => {
    console.log(`[socket] disconnected id=${socket.id} reason=${reason}`);

    const socketRooms = findSocketRooms(socket.id);

    for (const roomId of socketRooms) {
      const room = rooms.get(roomId);
      if (!room) continue;

      const participant = room.get(socket.id);
      const userName = participant?.userName ?? 'Unknown';

      // Remove participant
      room.delete(socket.id);
      console.log(`[disconnect] removed ${socket.id} from room=${roomId}, remaining=${room.size}`);

      // Clean up empty rooms
      if (room.size === 0) {
        rooms.delete(roomId);
        console.log(`[disconnect] room=${roomId} is now empty — deleted`);
      } else {
        // Notify remaining participants
        io.in(roomId).emit('user-left', {
          userId: socket.id,
          userName,
        });
      }
    }
  });
});

// ─── Start Server ─────────────────────────────────────────────────────────────

const server = httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`[server] gmeet-clone-backend listening on port ${PORT}`);
  console.log(`[server] health → http://0.0.0.0:${PORT}/health`);
  console.log(`[server] docs   → http://0.0.0.0:${PORT}/docs`);
});

// ─── Graceful Shutdown ────────────────────────────────────────────────────────

function shutdown(signal) {
  console.log(`[server] ${signal} received — shutting down gracefully`);
  server.close(() => {
    console.log('[server] HTTP server closed');
    io.close(() => {
      console.log('[server] Socket.io server closed');
      process.exit(0);
    });
  });

  // Force kill after 10 s if something hangs
  setTimeout(() => {
    console.error('[server] Forceful shutdown after timeout');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('uncaughtException', (err) => {
  console.error('[server] Uncaught exception:', err);
  shutdown('uncaughtException');
});

process.on('unhandledRejection', (reason) => {
  console.error('[server] Unhandled rejection:', reason);
});
