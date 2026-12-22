import http from 'http';
import { Server } from 'socket.io';
import { getFrontendUrl } from '../config/env';
import logger from '../config/logger';

let io: Server | undefined;

export const initSocket = (httpServer: http.Server) => {
  io = new Server(httpServer, {
    cors: {
      origin: getFrontendUrl(),
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id}`);

    socket.on('join:society', (tenantId: string) => {
      socket.join(`society:${tenantId}`);
      logger.info(`Socket ${socket.id} joined society:${tenantId}`);
    });

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = (): Server => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};

export const closeSocket = async (): Promise<void> => {
  if (io) {
    io.close(() => {
      logger.info('Socket.io server closed');
    });
  }
};

