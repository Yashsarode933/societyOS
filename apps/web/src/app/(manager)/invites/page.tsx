'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, Mail, Trash2, RefreshCw, Users, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';

interface Invite {
  id: string;
  email: string;
  status: 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED';
  role: string;
  flatNumber?: string;
  block?: string;
  expiresAt: string;
  createdAt: string;
  invitedBy: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

export default function ManagerInvitesPage() {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('RESIDENT');
  const [flatNumber, setFlatNumber] = useState('');
  const [block, setBlock] = useState('');
  const [message, setMessage] = useState('');

  const invites = useQuery<Invite[]>({
    queryKey: ['invites'],
    queryFn: async () => (await api.get('/auth/invites')).data.data.invites,
  });

  const createInvite = useMutation({
    mutationFn: async () =>
      api.post('/auth/invites', {
        email,
        role,
        flatNumber: flatNumber || undefined,
        block: block || undefined,
        message: message || undefined,
      }),
    onSuccess: (response) => {
      const inviteUrl = response.data.data.inviteUrl;
      if (inviteUrl) {
        toast.success(`Invitation sent! Invite link: ${inviteUrl}`, { duration: 15000 });
      } else {
        toast.success('Invitation sent successfully');
      }
      setEmail('');
      setFlatNumber('');
      setBlock('');
      setMessage('');
      queryClient.invalidateQueries({ queryKey: ['invites'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to send invitation');
    },
  });

  const revokeInvite = useMutation({
    mutationFn: async (id: string) => api.post(`/auth/invites/${id}/revoke`),
    onSuccess: () => {
      toast.success('Invitation revoked');
      queryClient.invalidateQueries({ queryKey: ['invites'] });
    },
    onError: () => toast.error('Failed to revoke invitation'),
  });

  const resendInvite = useMutation({
    mutationFn: async (id: string) => api.post(`/auth/invites/${id}/resend`),
    onSuccess: () => {
      toast.success('Invitation resent');
      queryClient.invalidateQueries({ queryKey: ['invites'] });
    },
    onError: () => toast.error('Failed to resend invitation'),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold flex items-center gap-2">
          <UserPlus className="h-6 w-6" />
          Invite Residents
        </h1>
        <p className="text-sm text-muted-foreground">
          Send invitations to new residents to join your society.
        </p>
      </div>

      {/* Send Invite Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Send New Invitation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Email *</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="resident@example.com"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Role</label>
              <Select value={role} onValueChange={(val) => setRole(val || 'RESIDENT')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="RESIDENT">Resident</SelectItem>
                  <SelectItem value="MANAGER">Manager</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Flat Number</label>
              <Input
                value={flatNumber}
                onChange={(e) => setFlatNumber(e.target.value)}
                placeholder="A-101"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Block</label>
              <Input
                value={block}
                onChange={(e) => setBlock(e.target.value)}
                placeholder="A"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Custom Message (optional)</label>
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Welcome to Green Valley Society!"
            />
          </div>

          <Button
            disabled={!email || createInvite.isPending}
            onClick={() => createInvite.mutate()}
          >
            {createInvite.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Mail className="h-4 w-4 mr-2" />
            )}
            Send Invitation
          </Button>
        </CardContent>
      </Card>

      {/* Invitations List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4" />
            Sent Invitations
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {invites.isLoading && <Skeleton className="h-16 w-full" />}
          {invites.isError && (
            <p className="text-sm text-destructive">Could not load invitations.</p>
          )}
          {invites.data?.length === 0 && (
            <p className="text-sm text-muted-foreground">No invitations sent yet.</p>
          )}

          {invites.data?.map((invite) => (
            <div
              key={invite.id}
              className="flex items-center justify-between rounded-lg border p-3 text-sm"
            >
              <div>
                <p className="font-medium">{invite.email}</p>
                <p className="text-muted-foreground">
                  {invite.role} • Expires {new Date(invite.expiresAt).toLocaleDateString()}
                </p>
                {invite.flatNumber && (
                  <p className="text-muted-foreground">
                    {invite.block && `${invite.block}-`}
                    {invite.flatNumber}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs capitalize">{invite.status.toLowerCase()}</span>
                {invite.status === 'PENDING' && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => resendInvite.mutate(invite.id)}
                      disabled={resendInvite.isPending}
                    >
                      <RefreshCw className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => revokeInvite.mutate(invite.id)}
                      disabled={revokeInvite.isPending}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
