import { io } from 'socket.io-client';

const isLocal =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (isLocal ? 'http://localhost:6001' : 'https://gabaroobii.onrender.com');

export const socket = io(SOCKET_URL, {
  autoConnect: true,
  // WebSocket first avoids the extra polling round-trips; polling stays
  // as a fallback for restrictive networks.
  transports: ['websocket', 'polling'],
  timeout: 20000,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 10000,
});
