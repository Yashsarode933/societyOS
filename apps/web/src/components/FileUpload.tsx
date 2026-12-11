'use client';

import { Loader2, UploadCloud, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE_MB = 5;

interface FileUploadProps {
  onUploaded: (files: { url: string; fileType: string; fileSize: number }[]) => void;
  folder?: string;
  maxFiles?: number;
}

export const FileUpload = ({ onUploaded, folder = 'general', maxFiles = 5 }: FileUploadProps) => {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    const valid: File[] = [];
    for (const file of selected) {
      if (!ACCEPTED.includes(file.type)) {
        toast.error(`${file.name}: only images (JPEG, PNG, WEBP, GIF) are allowed`);
        continue;
      }
      if (file.size > MAX_SIZE_MB * 1024 * 1024) {
        toast.error(`${file.name}: must be under ${MAX_SIZE_MB} MB`);
        continue;
      }
      valid.push(file);
    }
    const combined = [...files, ...valid].slice(0, maxFiles);
    setFiles(combined);
    setPreviews(combined.map((f) => URL.createObjectURL(f)));
    // reset input so the same file can be re-selected after removal
    e.target.value = '';
  };

  const removeFile = (index: number) => {
    const updated = files.filter((_, i) => i !== index);
    setFiles(updated);
    setPreviews(updated.map((f) => URL.createObjectURL(f)));
  };

  const handleUpload = async () => {
    if (!files.length) return;
    setUploading(true);
    try {
      const form = new FormData();
      files.forEach((f) => form.append('files', f));
      const { data } = await api.post<{ data: { urls: string[] } }>(
        `/uploads/images?folder=${folder}`,
        form,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      const urls = data.data.urls;
      // Map returned urls back to original file metadata
      const items = urls.map((u: string, i: number) => ({ url: u, fileType: files[i]?.type || 'application/octet-stream', fileSize: files[i]?.size || 0 }));
      onUploaded(items);
      setFiles([]);
      setPreviews([]);
      toast.success('Files uploaded');
    } catch {
      toast.error('Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2 rounded-md border border-dashed p-4">
      <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <UploadCloud className="h-4 w-4" />
        <span>Choose images (max {maxFiles}, up to {MAX_SIZE_MB} MB each)</span>
        <input type="file" multiple accept={ACCEPTED.join(',')} className="hidden" onChange={handleChange} />
      </label>

      {previews.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {previews.map((src, i) => (
            <div key={src} className="relative">
              <img src={src} alt="" className="h-16 w-16 rounded object-cover" />
              <button
                type="button"
                onClick={() => removeFile(i)}
                className="absolute -right-1 -top-1 rounded-full bg-destructive p-0.5 text-destructive-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Button
        type="button"
        size="sm"
        onClick={handleUpload}
        disabled={!files.length || uploading}
      >
        {uploading ? (
          <>
            <Loader2 className="mr-2 h-3 w-3 animate-spin" />
            Uploading…
          </>
        ) : (
          'Upload'
        )}
      </Button>
    </div>
  );
};
