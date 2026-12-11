'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import api from '@/lib/api';

interface Complaint {
  id: string;
  title: string;
  category: string;
  status: string;
  description?: string;
  createdAt: string;
  _count?: { comments: number };
  raisedBy?: { firstName: string; lastName: string };
}

type Comment = {
  id: string;
  content: string;
  authorName: string;
  createdAt: string;
};

export const ComplaintCard = ({
  complaint,
  onStatusUpdate,
}: {
  complaint: Complaint;
  onStatusUpdate?: (status: string) => void;
}) => {
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const [commentText, setCommentText] = useState('');

  const comments = useQuery({
    queryKey: ['complaint-comments', complaint.id],
    queryFn: async () =>
      (await api.get(`/complaints/${complaint.id}/comments`)).data.data as Comment[],
    enabled: expanded,
  });

  const addComment = useMutation({
    mutationFn: async (content: string) => {
      await api.post(`/complaints/${complaint.id}/comments`, { content });
    },
    onSuccess: async () => {
      setCommentText('');
      await queryClient.invalidateQueries({ queryKey: ['complaint-comments', complaint.id] });
      await queryClient.invalidateQueries({ queryKey: ['resident-complaints'] });
      await queryClient.invalidateQueries({ queryKey: ['manager-complaints'] });
      toast.success('Comment added');
    },
    onError: () => toast.error('Could not add comment'),
  });

  return (
    <Card>
      <CardHeader className="cursor-pointer" onClick={() => setExpanded((prev) => !prev)}>
        <CardTitle className="flex items-center justify-between text-base">
          <span>{complaint.title}</span>
          <Badge>{complaint.status}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{complaint.category}</Badge>
          <span className="flex items-center gap-1 text-muted-foreground">
            <MessageSquare className="h-3.5 w-3.5" />
            {complaint._count?.comments || 0}
          </span>
        </div>
        {expanded && (
          <>
            <p className="text-muted-foreground">{complaint.description || 'No description'}</p>

            <div className="space-y-2 rounded-lg border p-3">
              <p className="font-medium">Comments</p>
              {comments.isLoading && <Skeleton className="h-10 w-full" />}
              {(comments.data || []).length === 0 && !comments.isLoading && (
                <p className="text-muted-foreground">No comments yet.</p>
              )}
              {(comments.data || []).map((comment) => (
                <div key={comment.id} className="rounded-md bg-muted/50 p-2">
                  <p className="text-xs font-medium">{comment.authorName}</p>
                  <p>{comment.content}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(comment.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
              <div className="flex gap-2">
                <Input
                  placeholder="Add a comment..."
                  value={commentText}
                  onClick={(event) => event.stopPropagation()}
                  onChange={(event) => setCommentText(event.target.value)}
                />
                <Button
                  size="sm"
                  disabled={!commentText.trim() || addComment.isPending}
                  onClick={(event) => {
                    event.stopPropagation();
                    addComment.mutate(commentText.trim());
                  }}
                >
                  {addComment.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Post'}
                </Button>
              </div>
            </div>

            {onStatusUpdate && (
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => onStatusUpdate('IN_PROGRESS')}>
                  In Progress
                </Button>
                <Button size="sm" onClick={() => onStatusUpdate('RESOLVED')}>
                  Resolve
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};
