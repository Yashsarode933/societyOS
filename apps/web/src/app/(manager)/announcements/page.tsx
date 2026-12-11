'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AnnouncementDto, CreateAnnouncementDto, UpdateAnnouncementDto } from '@societyos/types';
import { Pin, PinOff, Pencil, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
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

const emptyForm = {
  title: '',
  content: '',
  isPinned: false,
  expiresAt: '',
};

const formatDateInput = (value?: string | null) => (value ? value.slice(0, 10) : '');

export default function ManagerAnnouncementsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState(emptyForm);

  const announcements = useQuery({
    queryKey: ['manager-announcements'],
    queryFn: async () =>
      (await api.get('/announcements?limit=100')).data.data as AnnouncementDto[],
  });

  const create = useMutation({
    mutationFn: async (payload: CreateAnnouncementDto) =>
      (await api.post('/announcements', payload)).data.data,
    onSuccess: () => {
      toast.success('Announcement created');
      queryClient.invalidateQueries({ queryKey: ['manager-announcements'] });
      queryClient.invalidateQueries({ queryKey: ['resident-announcements'] });
      setForm(emptyForm);
    },
    onError: () => toast.error('Could not create announcement'),
  });

  const update = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateAnnouncementDto;
    }) => (await api.patch(`/announcements/${id}`, payload)).data.data,
    onSuccess: () => {
      toast.success('Announcement updated');
      queryClient.invalidateQueries({ queryKey: ['manager-announcements'] });
      queryClient.invalidateQueries({ queryKey: ['resident-announcements'] });
      setEditingId(null);
    },
    onError: () => toast.error('Could not update announcement'),
  });

  const togglePin = useMutation({
    mutationFn: async (announcement: AnnouncementDto) =>
      (
        await api.patch(`/announcements/${announcement.id}`, {
          title: announcement.title,
          content: announcement.content,
          isPinned: !announcement.isPinned,
          expiresAt: formatDateInput(announcement.expiresAt) || undefined,
        })
      ).data.data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['manager-announcements'] });
      queryClient.invalidateQueries({ queryKey: ['resident-announcements'] });
    },
    onError: () => toast.error('Could not update pin state'),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => api.delete(`/announcements/${id}`),
    onSuccess: () => {
      toast.success('Announcement deleted');
      queryClient.invalidateQueries({ queryKey: ['manager-announcements'] });
      queryClient.invalidateQueries({ queryKey: ['resident-announcements'] });
    },
    onError: () => toast.error('Could not delete announcement'),
  });

  const handleCreate = () => {
    if (!form.title.trim() || !form.content.trim()) {
      toast.error('Provide title and content');
      return;
    }

    create.mutate({
      title: form.title.trim(),
      content: form.content.trim(),
      isPinned: form.isPinned,
      expiresAt: form.expiresAt || undefined,
    });
  };

  const startEdit = (announcement: AnnouncementDto) => {
    setEditingId(announcement.id);
    setEditForm({
      title: announcement.title,
      content: announcement.content,
      isPinned: announcement.isPinned,
      expiresAt: formatDateInput(announcement.expiresAt),
    });
  };

  const handleUpdate = () => {
    if (!editingId || !editForm.title.trim() || !editForm.content.trim()) {
      toast.error('Title and content are required');
      return;
    }

    update.mutate({
      id: editingId,
      payload: {
        title: editForm.title.trim(),
        content: editForm.content.trim(),
        isPinned: editForm.isPinned,
        expiresAt: editForm.expiresAt || undefined,
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Manage Announcements</h1>
      </div>

      <section className="grid gap-3 rounded-lg border p-4">
        <h2 className="text-base font-medium">Create Announcement</h2>
        <Input
          placeholder="Title"
          value={form.title}
          onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
        />
        <Textarea
          placeholder="Content"
          value={form.content}
          onChange={(event) =>
            setForm((current) => ({ ...current, content: event.target.value }))
          }
        />
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <Input
            type="date"
            value={form.expiresAt}
            onChange={(event) =>
              setForm((current) => ({ ...current, expiresAt: event.target.value }))
            }
          />
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={form.isPinned}
              onCheckedChange={(value: boolean) =>
                setForm((current) => ({ ...current, isPinned: Boolean(value) }))
              }
            />
            Pinned
          </label>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleCreate} disabled={create.isPending}>
            Create Announcement
          </Button>
          <Button variant="outline" onClick={() => setForm(emptyForm)}>
            Reset
          </Button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-medium">Announcements</h2>
        {announcements.isLoading && <Skeleton className="h-32 w-full" />}
        {announcements.isError && (
          <p className="text-sm text-destructive">Could not load announcements. Try refreshing.</p>
        )}
        {!announcements.isLoading &&
          !announcements.isError &&
          (announcements.data || []).length === 0 && (
            <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
              No announcements available.
            </div>
          )}

        {(announcements.data || []).length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(announcements.data || []).map((announcement) => (
                <TableRow key={announcement.id}>
                  <TableCell className="max-w-80 whitespace-normal">
                    <div className="font-medium">{announcement.title}</div>
                    <div className="line-clamp-2 text-xs text-muted-foreground">
                      {announcement.content}
                    </div>
                  </TableCell>
                  <TableCell>{announcement.isPinned ? 'Pinned' : 'Standard'}</TableCell>
                  <TableCell>
                    {announcement.expiresAt
                      ? new Date(announcement.expiresAt).toLocaleDateString()
                      : 'Never'}
                  </TableCell>
                  <TableCell>{new Date(announcement.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button
                        size="icon-sm"
                        variant="outline"
                        aria-label={announcement.isPinned ? 'Unpin announcement' : 'Pin announcement'}
                        disabled={togglePin.isPending}
                        onClick={() => togglePin.mutate(announcement)}
                      >
                        {announcement.isPinned ? <PinOff /> : <Pin />}
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="outline"
                        aria-label="Edit announcement"
                        onClick={() => startEdit(announcement)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="destructive"
                        aria-label="Delete announcement"
                        disabled={remove.isPending}
                        onClick={() => remove.mutate(announcement.id)}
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

      {editingId && (
        <section className="grid gap-3 rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium">Edit Announcement</h2>
            <Button size="icon-sm" variant="ghost" aria-label="Cancel edit" onClick={() => setEditingId(null)}>
              <X />
            </Button>
          </div>
          <Input
            placeholder="Title"
            value={editForm.title}
            onChange={(event) =>
              setEditForm((current) => ({ ...current, title: event.target.value }))
            }
          />
          <Textarea
            placeholder="Content"
            value={editForm.content}
            onChange={(event) =>
              setEditForm((current) => ({ ...current, content: event.target.value }))
            }
          />
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <Input
              type="date"
              value={editForm.expiresAt}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, expiresAt: event.target.value }))
              }
            />
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={editForm.isPinned}
                onCheckedChange={(value: boolean) =>
                  setEditForm((current) => ({ ...current, isPinned: Boolean(value) }))
                }
              />
              Pinned
            </label>
          </div>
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
