export interface ApiResponse<T = unknown> {
    success: boolean;
    message: string;
    data?: T;
    error?: string;
    meta?: {
        page?: number;
        limit?: number;
        total?: number;
        totalPages?: number;
    };
}
export declare const successResponse: <T>(message: string, data?: T, meta?: ApiResponse["meta"]) => ApiResponse<T>;
export declare const errorResponse: (message: string, error?: string) => ApiResponse;
//# sourceMappingURL=apiResponse.d.ts.map