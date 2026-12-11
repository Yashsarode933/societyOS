'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateDocumentDto, DocumentDto, UpdateDocumentDto } from '@societyos/types';
import { Download, Pencil, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { FileUpload } from '@/components/FileUpload';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import api from '@/lib/api';

type UploadedFile = { url: string; fileType: string; fileSize: number };

const emptyForm = {
  name: '',
  description: '',
  category: 'general',
  isPublic: false,
};

export default function ManagerDocumentsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState(emptyForm);

  const documents = useQuery({
    queryKey: ['manager-documents'],
    queryFn: async () => (await api.get('/documents?limit=100')).data.data as DocumentDto[],
  });

  const selectedDocument = useMemo(
    () => documents.data?.find((document) => document.id === editingId),
    [documents.data, editingId]
  );

  const create = useMutation({
    mutationFn: async (payload: CreateDocumentDto) =>
      (await api.post('/documents', payload)).data.data,
    onSuccess: () => {
      toast.success('Document created');
      queryClient.invalidateQueries({ queryKey: ['manager-documents'] });
      queryClient.invalidateQueries({ queryKey: ['resident-documents'] });
      setForm(emptyForm);
      setUploadedFiles([]);
    },
    onError: () => toast.error('Could not create document'),
  });

  const update = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateDocumentDto;
    }) => (await api.patch(`/documents/${id}`, payload)).data.data,
    onSuccess: () => {
      toast.success('Document updated');
      queryClient.invalidateQueries({ queryKey: ['manager-documents'] });
      queryClient.invalidateQueries({ queryKey: ['resident-documents'] });
      setEditingId(null);
    },
    onError: () => toast.error('Could not update document'),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => api.delete(`/documents/${id}`),
    onSuccess: () => {
      toast.success('Document deleted');
      queryClient.invalidateQueries({ queryKey: ['manager-documents'] });
      queryClient.invalidateQueries({ queryKey: ['resident-documents'] });
    },
    onError: () => toast.error('Could not delete document'),
  });

  const handleCreate = () => {
    if (!form.name.trim() || uploadedFiles.length === 0) {
      toast.error('Provide a name and upload a file');
      return;
    }

    const file = uploadedFiles[0];
    create.mutate({
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      fileUrl: file.url,
      fileType: file.fileType || 'application/octet-stream',
      fileSize: file.fileSize || 0,
      category: form.category.trim() || 'general',
      isPublic: form.isPublic,
    });
  };

  const startEdit = (document: DocumentDto) => {
    setEditingId(document.id);
    setEditForm({
      name: document.name,
      description: document.description || '',
      category: document.category || 'general',
      isPublic: document.isPublic,
    });
  };

  const handleUpdate = () => {
    if (!editingId || !editForm.name.trim()) {
      toast.error('Document name is required');
      return;
    }

    update.mutate({
      id: editingId,
      payload: {
        name: editForm.name.trim(),
        description: editForm.description.trim() || undefined,
        category: editForm.category.trim() || 'general',
        isPublic: editForm.isPublic,
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Manage Documents</h1>
      </div>

      <section className="grid gap-3 rounded-lg border p-4">
        <h2 className="text-base font-medium">Create Document</h2>
        <Input
          placeholder="Document name"
          value={form.name}
          onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
        />
        <Textarea
          placeholder="Description"
          value={form.description}
          onChange={(event) =>
            setForm((current) => ({ ...current, description: event.target.value }))
          }
        />
        <Input
          placeholder="Category"
          value={form.category}
          onChange={(event) =>
            setForm((current) => ({ ...current, category: event.target.value }))
          }
        />
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={form.isPublic}
            onCheckedChange={(value: boolean) =>
              setForm((current) => ({ ...current, isPublic: Boolean(value) }))
            }
          />
          Public
        </label>
        <FileUpload onUploaded={setUploadedFiles} folder="documents" maxFiles={1} />
        <div className="flex gap-2">
          <Button onClick={handleCreate} disabled={create.isPending}>
            Create Document
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setForm(emptyForm);
              setUploadedFiles([]);
            }}
          >
            Reset
          </Button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-medium">Documents</h2>

        {documents.isLoading && <Skeleton className="h-32 w-full" />}
        {documents.isError && (
          <p className="text-sm text-destructive">Could not load documents. Try refreshing.</p>
        )}
        {!documents.isLoading && !documents.isError && (documents.data || []).length === 0 && (
          <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
            No documents available.
          </div>
        )}

        {(documents.data || []).length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Visibility</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(documents.data || []).map((document) => (
                <TableRow key={document.id}>
                  <TableCell className="max-w-64 whitespace-normal">
                    <div className="font-medium">{document.name}</div>
                    {document.description && (
                      <div className="line-clamp-2 text-xs text-muted-foreground">
                        {document.description}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>{document.category || 'general'}</TableCell>
                  <TableCell>{document.isPublic ? 'Public' : 'Private'}</TableCell>
                  <TableCell>{new Date(document.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <a href={document.fileUrl} target="_blank" rel="noreferrer">
                        <Button size="icon-sm" variant="outline" aria-label="Download document">
                          <Download />
                        </Button>
                      </a>
                      <Button
                        size="icon-sm"
                        variant="outline"
                        aria-label="Edit document"
                        onClick={() => startEdit(document)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="destructive"
                        aria-label="Delete document"
                        disabled={remove.isPending}
                        onClick={() => remove.mutate(document.id)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      {editingId && selectedDocument && (
        <section className="grid gap-3 rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium">Edit Document</h2>
            <Button size="icon-sm" variant="ghost" aria-label="Cancel edit" onClick={() => setEditingId(null)}>
              <X />
            </Button>
          </div>
          <Input
            placeholder="Document name"
            value={editForm.name}
            onChange={(event) =>
              setEditForm((current) => ({ ...current, name: event.target.value }))
            }
          />
          <Textarea
            placeholder="Description"
            value={editForm.description}
            onChange={(event) =>
              setEditForm((current) => ({ ...current, description: event.target.value }))
            }
          />
          <Input
            placeholder="Category"
            value={editForm.category}
            onChange={(event) =>
              setEditForm((current) => ({ ...current, category: event.target.value }))
            }
          />
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={editForm.isPublic}
              onCheckedChange={(value: boolean) =>
                setEditForm((current) => ({ ...current, isPublic: Boolean(value) }))
              }
            />
            Public
          </label>
          <div className="flex gap-2">
            <Button onClick={handleUpdate} disabled={update.isPending}>
              Save Changes
            </Button>
            <Button variant="outline" onClick={() => setEditingId(null)}>
              Cancel
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
