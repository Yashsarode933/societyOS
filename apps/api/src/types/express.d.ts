import { JwtPayload } from 'jsonwebtoken';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'RESIDENT';
        tenantId: string | null;
      };
      tenantId?: string;
    }
  }
}

export {};

