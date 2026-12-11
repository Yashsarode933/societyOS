'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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

type Poll = {
  id: string;
  title: string;
  description?: string;
  isActive: boolean;
  expiresAt?: string;
  options: Array<{
    id: string;
    text: string;
    order: number;
    _count: { votes: number };
  }>;
  _count: { votes: number };
};

export default function ManagerPollsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<{
    title: string;
    description: string;
    options: string[];
  }>({
    title: '',
    description: '',
    options: ['', ''],
  });

  const polls = useQuery({
    queryKey: ['manager-polls'],
    queryFn: async () => {
      const result = await api.get('/polls');
      return (result.data.data || []) as Poll[];
    },
    retry: 1,
  });

  const create = useMutation({
    mutationFn: async () =>
      (
        await api.post('/polls', {
          title: form.title.trim(),
          description: form.description.trim() || undefined,
          options: form.options.filter((o) => o.trim()).map((o) => o.trim()),
        })
      ).data.data,
    onSuccess: () => {
      toast.success('Poll created');
      setForm({ title: '', description: '', options: ['', ''] });
      queryClient.invalidateQueries({ queryKey: ['manager-polls'] });
    },
    onError: () => toast.error('Could not create poll'),
  });

  const update = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      await api.patch(`/polls/${id}`, { isActive });
    },
    onSuccess: () => {
      toast.success('Poll updated');
      queryClient.invalidateQueries({ queryKey: ['manager-polls'] });
    },
    onError: () => toast.error('Could not update poll'),
  });

  const addOption = () => {
    setForm((s) => ({ ...s, options: [...s.options, ''] }));
  };

  const removeOption = (index: number) => {
    if (form.options.length <= 2) return;
    setForm((s) => ({ ...s, options: s.options.filter((_, i) => i !== index) }));
  };

  const updateOption = (index: number, value: string) => {
    setForm((s) => ({
      ...s,
      options: s.options.map((o, i) => (i === index ? value : o)),
    }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Polls & Voting</h1>
        <p className="text-sm text-muted-foreground">
          Create and manage society polls for resident voting.
        </p>
      </div>

      {/* Create Form */}
      <div className="grid gap-3 rounded-lg border p-4">
        <h2 className="font-medium">Create New Poll</h2>
        <Input
          placeholder="Poll Title"
          value={form.title}
          onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
        />
        <Textarea
          placeholder="Description (optional)"
          value={form.description}
          onChange={(e) =>
            setForm((s) => ({ ...s, description: e.target.value }))
          }
        />
        <div className="space-y-2">
          <p className="text-sm font-medium">Options</p>
          {form.options.map((opt, idx) => (
            <div key={idx} className="flex gap-2">
              <Input
                placeholder={`Option ${idx + 1}`}
                value={opt}
                onChange={(e) => updateOption(idx, e.target.value)}
              />
              {form.options.length > 2 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => removeOption(idx)}
                >
                  ✕
                </Button>
              )}
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={addOption}>
            Add Option
          </Button>
        </div>
        <Button
          disabled={
            !form.title.trim() ||
            form.options.filter((o) => o.trim()).length < 2 ||
            create.isPending
          }
          onClick={() => create.mutate()}
        >
          Create Poll
        </Button>
      </div>

      {/* List */}
      {polls.isLoading && <Skeleton className="h-40 w-full" />}
      {polls.isError && (
        <p className="text-sm text-destructive">Could not load polls.</p>
      )}

      {!polls.isLoading && !polls.isError && (polls.data || []).length === 0 && (
        <p className="text-sm text-muted-foreground">No polls found.</p>
      )}

      {(polls.data || []).length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Votes</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Expires</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {polls.data?.map((p) => (
              <TableRow key={p.id}>
                <TableCell>
                  <div>
                    <p className="font-medium">{p.title}</p>
                    {p.description && (
                      <p className="text-xs text-muted-foreground">
                        {p.description.substring(0, 50)}...
                      </p>
                    )}
                  </div>
                </TableCell>
                <TableCell>{p._count.votes}</TableCell>
                <TableCell>
                  <Badge variant={p.isActive ? 'default' : 'secondary'}>
                    {p.isActive ? 'Active' : 'Closed'}
                  </Badge>
                </TableCell>
                <TableCell>
                  {p.expiresAt
                    ? new Date(p.expiresAt).toLocaleDateString()
                    : 'No expiry'}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant={p.isActive ? 'outline' : 'default'}
                    size="sm"
                    onClick={() =>
                      update.mutate({ id: p.id, isActive: !p.isActive })
                    }
                    disabled={update.isPending}
                  >
                    {p.isActive ? 'Close' : 'Reopen'}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}