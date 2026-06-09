export declare const uploadToCloudinary: (buffer: Buffer, folder: string, resourceType?: "image" | "raw" | "auto") => Promise<{
    url: string;
    publicId: string;
}>;
export declare const deleteFromCloudinary: (publicId: string) => Promise<void>;
//# sourceMappingURL=cloudinary.upload.d.ts.map