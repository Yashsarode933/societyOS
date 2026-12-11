'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import api from '@/lib/api';

type ForumCategory = 'GENERAL' | 'HELP' | 'ANNOUNCEMENT' | 'SUGGESTION';

const CATEGORIES: { value: ForumCategory; label: string }[] = [
  { value: 'GENERAL', label: 'General Discussion' },
  { value: 'HELP', label: 'Help & Support' },
  { value: 'ANNOUNCEMENT', label: 'Announcements' },
  { value: 'SUGGESTION', label: 'Suggestions' },
];

type ForumPost = {
  id: string;
  title: string;
  content: string;
  category?: ForumCategory;
  createdAt: string;
  _count: { replies: number };
  user: { firstName: string; lastName: string };
  replies: Array<{
    id: string;
    content: string;
    createdAt: string;
    user: { firstName: string; lastName: string };
  }>;
};

export default function ManagerForumPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<{
    title: string;
    content: string;
    category: ForumCategory;
  }>({
    title: '',
    content: '',
    category: 'GENERAL',
  });

  const posts = useQuery({
    queryKey: ['manager-forum'],
    queryFn: async () => {
      const result = await api.get('/forum');
      return (result.data.data || []) as ForumPost[];
    },
    retry: 1,
  });

  const create = useMutation({
    mutationFn: async () =>
      (
        await api.post('/forum', {
          title: form.title.trim(),
          content: form.content.trim(),
          category: form.category,
        })
      ).data.data,
    onSuccess: () => {
      toast.success('Post created');
      setForm({ title: '', content: '', category: 'GENERAL' });
      queryClient.invalidateQueries({ queryKey: ['manager-forum'] });
    },
    onError: () => toast.error('Could not create post'),
  });

  const deletePost = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/forum/${id}`);
    },
    onSuccess: () => {
      toast.success('Post deleted');
      queryClient.invalidateQueries({ queryKey: ['manager-forum'] });
    },
    onError: () => toast.error('Could not delete post'),
  });

  const getCategoryLabel = (category?: ForumCategory) => {
    return CATEGORIES.find((c) => c.value === category)?.label || 'General';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Community Forum</h1>
        <p className="text-sm text-muted-foreground">
          Manage community discussion posts.
        </p>
      </div>

      {/* Create Form */}
      <div className="grid gap-3 rounded-lg border p-4">
        <h2 className="font-medium">Create New Post</h2>
        <Input
          placeholder="Post Title"
          value={form.title}
          onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
        />
        <Select
          value={form.category}
          onValueChange={(v) => setForm((s) => ({ ...s, category: v as ForumCategory }))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select Category" />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat.value} value={cat.value}>
                {cat.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Textarea
          placeholder="Content"
          value={form.content}
          onChange={(e) => setForm((s) => ({ ...s, content: e.target.value }))}
          rows={4}
        />
        <Button
          disabled={
            !form.title.trim() ||
            !form.content.trim() ||
            create.isPending
          }
          onClick={() => create.mutate()}
        >
          Create Post
        </Button>
      </div>

      {/* List */}
      {posts.isLoading && <Skeleton className="h-40 w-full" />}
      {posts.isError && (
        <p className="text-sm text-destructive">Could not load posts.</p>
      )}

      {!posts.isLoading && !posts.isError && (posts.data || []).length === 0 && (
        <p className="text-sm text-muted-foreground">No posts found.</p>
      )}

      {(posts.data || []).length > 0 && (
        <div className="space-y-4">
          {posts.data?.map((p) => (
            <div key={p.id} className="rounded-lg border p-4">
              <div className="mb-2 flex items-start justify-between">
                <div>
                  <h3 className="font-medium">{p.title}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-xs">
                      {getCategoryLabel(p.category)}
                    </Badge>
                    <p className="text-xs text-muted-foreground">
                      Posted by {p.user.firstName} {p.user.lastName} on{' '}
                      {new Date(p.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => deletePost.mutate(p.id)}
                  disabled={deletePost.isPending}
                >
                  Delete
                </Button>
              </div>
              <p className="mb-3 text-sm">{p.content}</p>

              {/* Replies */}
              {p.replies && p.replies.length > 0 && (
                <div className="border-t pt-3">
                  <p className="mb-2 text-sm font-medium">
                    Replies ({p.replies.length})
                  </p>
                  {p.replies.map((r) => (
                    <div key={r.id} className="rounded-lg bg-muted p-3 mb-2">
                      <p className="text-sm">{r.content}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {r.user.firstName} {r.user.lastName} •{' '}
                        {new Date(r.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}