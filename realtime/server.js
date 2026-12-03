require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 6001;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';
const INTERNAL_SECRET = process.env.INTERNAL_API_SECRET || 'change-me-super-secret-key';

const app = express();
app.use(cors({ origin: CORS_ORIGIN.split(','), credentials: true }));
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: CORS_ORIGIN.split(','),
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

io.on('connection', (socket) => {
  // Clients join the global scoreboard room by default
  socket.join('scoreboard');

  socket.on('join_match', (fixtureId) => {
    if (fixtureId) {
      socket.join(`match:${fixtureId}`);
    }
  });

  socket.on('leave_match', (fixtureId) => {
    if (fixtureId) {
      socket.leave(`match:${fixtureId}`);
    }
  });

  socket.on('join_competition', (competitionId) => {
    if (competitionId) {
      socket.join(`competition:${competitionId}`);
    }
  });
});

// Internal endpoint called by Laravel backend to push real-time match updates
app.post('/internal/broadcast', (req, res) => {
  const authHeader = req.headers['x-internal-secret'];
  if (authHeader !== INTERNAL_SECRET) {
    return res.status(401).json({ error: 'Unauthorized internal broadcast request' });
  }

  const { event, fixtureId, competitionId, payload } = req.body;
  if (!event || !payload) {
    return res.status(400).json({ error: 'Missing event or payload' });
  }

  // Always notify global scoreboard listeners
  io.to('scoreboard').emit(event, payload);

  // Notify match-specific room listeners
  if (fixtureId) {
    io.to(`match:${fixtureId}`).emit(event, payload);
  }

  // Notify competition-specific room listeners (e.g., live standings updates)
  if (competitionId) {
    io.to(`competition:${competitionId}`).emit(event, payload);
  }

  return res.json({ status: 'broadcasted', event, fixtureId, competitionId });
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'football-match-realtime' });
});

server.listen(PORT, () => {
  console.log(`Socket.IO realtime server listening on port ${PORT}`);
});
