import { z } from 'zod';
export declare const createAmenitySchema: z.ZodObject<{
    body: z.ZodObject<{
        name: z.ZodString;
        description: z.ZodOptional<z.ZodString>;
        capacity: z.ZodOptional<z.ZodNumber>;
        openTime: z.ZodOptional<z.ZodDefault<z.ZodString>>;
        closeTime: z.ZodOptional<z.ZodDefault<z.ZodString>>;
        pricePerHour: z.ZodOptional<z.ZodNumber>;
        imageUrl: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const bookAmenitySchema: z.ZodObject<{
    body: z.ZodObject<{
        amenityId: z.ZodString;
        date: z.ZodString;
        startTime: z.ZodString;
        endTime: z.ZodString;
        notes: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
//# sourceMappingURL=amenities.schema.d.ts.map