"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emitMock = void 0;
let uuidCounter = 0;
jest.mock('uuid', () => ({
    v4: jest.fn(() => {
        uuidCounter += 1;
        return `00000000-0000-4000-8000-${String(uuidCounter).padStart(12, '0')}`;
    }),
}));
exports.emitMock = jest.fn();
jest.mock('../sockets/socket.manager', () => ({
    getIO: () => ({
        to: () => ({
            emit: exports.emitMock,
        }),
    }),
}));
//# sourceMappingURL=jest.mocks.js.map