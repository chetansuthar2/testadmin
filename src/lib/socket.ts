'use client';

import { io, Socket } from 'socket.io-client';
import { getAuthToken } from './api';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';

export function createAdminSocket(): Socket | null {
  const token = getAuthToken();
  if (!token) return null;

  return io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 10,
    reconnectionDelay: 2000,
  });
}
