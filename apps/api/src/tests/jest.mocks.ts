let uuidCounter = 0;

jest.mock('uuid', () => ({
  v4: jest.fn(() => {
    uuidCounter += 1;
    return `00000000-0000-4000-8000-${String(uuidCounter).padStart(12, '0')}`;
  }),
}));

export const emitMock = jest.fn();

jest.mock('../sockets/socket.manager', () => ({
  getIO: () => ({
    to: () => ({
      emit: emitMock,
    }),
  }),
}));
