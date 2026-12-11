'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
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
  user: { firstName: string; lastName: string };
  replies: Array<{
    id: string;
    content: string;
    createdAt: string;
    user: { firstName: string; lastName: string };
  }>;
  _count: { replies: number };
};

export default function ResidentForumPage() {
  const queryClient = useQueryClient();
  const [replyContent, setReplyContent] = useState<Record<string, string>>({});
  const [categoryFilter, setCategoryFilter] = useState<ForumCategory | 'all'>('all');

  const posts = useQuery({
    queryKey: ['resident-forum', categoryFilter],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (categoryFilter !== 'all') params.category = categoryFilter;
      const result = await api.get('/forum', { params });
      return (result.data.data || []) as ForumPost[];
    },
    retry: 1,
  });

  const createReply = useMutation({
    mutationFn: async ({ postId, content }: { postId: string; content: string }) => {
      await api.post(`/forum/${postId}/replies`, { content });
    },
    onSuccess: () => {
      toast.success('Reply posted');
      queryClient.invalidateQueries({ queryKey: ['resident-forum'] });
    },
    onError: () => toast.error('Could not post reply'),
  });

  const handleReply = (postId: string) => {
    const content = replyContent[postId]?.trim();
    if (!content) return;
    createReply.mutate({ postId, content });
    setReplyContent((s) => ({ ...s, [postId]: '' }));
  };

  const getCategoryLabel = (category?: ForumCategory) => {
    return CATEGORIES.find((c) => c.value === category)?.label || 'General';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Community Forum</h1>
        <p className="text-sm text-muted-foreground">
          Join discussions with your neighbors.
        </p>
      </div>

      {/* Category Filter */}
      <Select
        value={categoryFilter}
        onValueChange={(v) => setCategoryFilter(v as ForumCategory | 'all')}
      >
        <SelectTrigger className="w-48">
          <SelectValue placeholder="Filter by category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Categories</SelectItem>
          {CATEGORIES.map((cat) => (
            <SelectItem key={cat.value} value={cat.value}>
              {cat.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {posts.isLoading && <Skeleton className="h-40 w-full" />}
      {posts.isError && (
        <p className="text-sm text-destructive">Could not load posts.</p>
      )}

      {!posts.isLoading && !posts.isError && (posts.data || []).length === 0 && (
        <p className="text-sm text-muted-foreground">No posts available.</p>
      )}

      <div className="space-y-4">
        {(posts.data || []).map((p) => (
          <Card key={p.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <CardTitle>{p.title}</CardTitle>
                <Badge variant="outline" className="text-xs">
                  {getCategoryLabel(p.category)}
                </Badge>
              </div>
              <CardDescription>
                Posted by {p.user.firstName} {p.user.lastName} on{' '}
                {new Date(p.createdAt).toLocaleDateString()}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="mb-4">{p.content}</p>

              {/* Replies */}
              {p.replies && p.replies.length > 0 && (
                <div className="space-y-2 border-t pt-3">
                  <p className="text-sm font-medium">Replies ({p.replies.length})</p>
                  {p.replies.map((r) => (
                    <div key={r.id} className="rounded-lg bg-muted p-3">
                      <p className="text-sm">{r.content}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {r.user.firstName} {r.user.lastName} •{' '}
                        {new Date(r.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Reply Form */}
              <div className="mt-4">
                <Textarea
                  placeholder="Write your reply..."
                  value={replyContent[p.id] || ''}
                  onChange={(e) =>
                    setReplyContent((s) => ({ ...s, [p.id]: e.target.value }))
                  }
                  rows={3}
                />
                <Button
                  className="mt-2"
                  size="sm"
                  onClick={() => handleReply(p.id)}
                  disabled={createReply.isPending || !replyContent[p.id]?.trim()}
                >
                  Post Reply
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}