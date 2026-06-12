import { Role } from '@prisma/client';
export declare const generateMonthlyDues: (tenantId: string, month: number, year: number, amount: number, actorId: string) => Promise<{
    created: number;
}>;
export declare const createRazorpayOrder: (paymentId: string, tenantId: string, userId: string) => Promise<{
    orderId: string;
    amount: number;
    currency: string;
    paymentId: string;
}>;
export declare const verifyPayment: (razorpayOrderId: string, razorpayPaymentId: string, signature: string, tenantId: string, userId: string) => Promise<{
    tenantId: string;
    userId: string;
    id: string;
    status: import(".prisma/client").$Enums.PaymentStatus;
    createdAt: Date;
    updatedAt: Date;
    description: string;
    amount: number;
    dueDate: Date;
    paidAt: Date | null;
    razorpayOrderId: string | null;
    razorpayPaymentId: string | null;
    month: number;
    year: number;
    receiptUrl: string | null;
}>;
export declare const getPaymentHistory: (tenantId: string, userId: string, role: Role) => Promise<({
    user: {
        email: string;
        firstName: string;
        lastName: string;
        flatNumber: string | null;
    };
} & {
    tenantId: string;
    userId: string;
    id: string;
    status: import(".prisma/client").$Enums.PaymentStatus;
    createdAt: Date;
    updatedAt: Date;
    description: string;
    amount: number;
    dueDate: Date;
    paidAt: Date | null;
    razorpayOrderId: string | null;
    razorpayPaymentId: string | null;
    month: number;
    year: number;
    receiptUrl: string | null;
})[]>;
export declare const getRevenueStats: (tenantId: string) => Promise<{
    month: number;
    year: number;
    revenue: number;
    count: number;
}[]>;
//# sourceMappingURL=billing.service.d.ts.map