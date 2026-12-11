'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import api from '@/lib/api';

type Poll = {
  id: string;
  title: string;
  description?: string;
  isActive: boolean;
  expiresAt?: string;
  userVote?: string | null;
  options: Array<{
    id: string;
    text: string;
    order: number;
    _count: { votes: number };
  }>;
  _count: { votes: number };
};

export default function ResidentPollsPage() {
  const queryClient = useQueryClient();

  const polls = useQuery({
    queryKey: ['resident-polls'],
    queryFn: async () => {
      const result = await api.get('/polls');
      return (result.data.data || []) as Poll[];
    },
    retry: 1,
  });

  const vote = useMutation({
    mutationFn: async ({ pollId, optionId }: { pollId: string; optionId: string }) => {
      await api.post(`/polls/${pollId}/vote`, { optionId });
    },
    onSuccess: (_, variables) => {
      const poll = polls.data?.find((p) => p.id === variables.pollId);
      const wasChange = poll?.userVote && poll.userVote !== variables.optionId;
      toast.success(wasChange ? 'Your vote has been changed' : 'Vote recorded');
      queryClient.invalidateQueries({ queryKey: ['resident-polls'] });
    },
    onError: () => toast.error('Could not record vote'),
  });

  const handleVote = (pollId: string, optionId: string) => {
    vote.mutate({ pollId, optionId });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Active Polls</h1>
        <p className="text-sm text-muted-foreground">
          Vote on society polls and see community decisions.
        </p>
      </div>

      {polls.isLoading && <Skeleton className="h-40 w-full" />}
      {polls.isError && (
        <p className="text-sm text-destructive">Could not load polls.</p>
      )}

      {!polls.isLoading && !polls.isError && (polls.data || []).length === 0 && (
        <p className="text-sm text-muted-foreground">No active polls available.</p>
      )}

      <div className="space-y-4">
        {(polls.data || []).map((p) => (
          <Card key={p.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>{p.title}</CardTitle>
                  {p.description && (
                    <CardDescription className="mt-1">
                      {p.description}
                    </CardDescription>
                  )}
                </div>
                <Badge variant={p.isActive ? 'default' : 'secondary'}>
                  {p.isActive ? 'Active' : 'Closed'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {p.options.map((opt) => (
                  <div
                    key={opt.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div className="flex-1">
                      <p className="font-medium">{opt.text}</p>
                      <p className="text-xs text-muted-foreground">
                        {opt._count.votes} votes
                      </p>
                    </div>
                    {p.isActive && (
                      <Button
                        size="sm"
                        variant={p.userVote === opt.id ? 'outline' : 'default'}
                        onClick={() => handleVote(p.id, opt.id)}
                        disabled={vote.isPending}
                      >
                        {p.userVote === opt.id ? 'Change Vote' : 'Vote'}
                      </Button>
                    )}
                    {!p.isActive && p.userVote === opt.id && (
                      <Badge variant="outline">Your Vote</Badge>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}