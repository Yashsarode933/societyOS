import { z } from 'zod';
export declare const generateDuesSchema: z.ZodObject<{
    body: z.ZodObject<{
        month: z.ZodNumber;
        year: z.ZodNumber;
        amount: z.ZodNumber;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const createOrderSchema: z.ZodObject<{
    body: z.ZodObject<{
        paymentId: z.ZodString;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const verifyPaymentSchema: z.ZodObject<{
    body: z.ZodObject<{
        razorpayOrderId: z.ZodString;
        razorpayPaymentId: z.ZodString;
        signature: z.ZodString;
    }, z.core.$strip>;
}, z.core.$strip>;
//# sourceMappingURL=billing.schema.d.ts.map