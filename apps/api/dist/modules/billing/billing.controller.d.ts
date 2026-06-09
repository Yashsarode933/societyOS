import { NextFunction, Request, Response } from 'express';
export declare const generateMonthlyDues: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const createOrder: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const verifyPayment: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getHistory: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getRevenueStats: (req: Request, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=billing.controller.d.ts.map