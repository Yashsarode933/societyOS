import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    socket = io(
      process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000',
      {
        withCredentials: true,
        autoConnect: false,
      }
    );
  }
  return socket;
};

export const connectSocket = (tenantId: string) => {
  const s = getSocket();
  const joinSociety = () => s.emit('join:society', tenantId);

  s.off('connect', joinSociety);
  s.on('connect', joinSociety);

  if (!s.connected) {
    s.connect();
  } else {
    joinSociety();
  }
  return s;
};

export const disconnectSocket = () => {
  if (socket?.connected) {
    socket.disconnect();
  }
};
