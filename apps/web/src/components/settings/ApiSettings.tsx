'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Code, Copy, Loader2, Key, Calendar, Check, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import api from '@/lib/api';

type ApiKey = {
  id: string;
  name: string;
  lastUsedAt?: string | null;
  expiresAt?: string | null;
  createdAt: string;
};

export const ApiSettings = () => {
  const queryClient = useQueryClient();
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyExpiry, setNewKeyExpiry] = useState('');

  const { data: apiKeys, isLoading } = useQuery<ApiKey[]>({
    queryKey: ['api-keys'],
    queryFn: async () => (await api.get('/api/keys')).data.data,
  });

  const createKey = useMutation({
    mutationFn: async () => {
      const expiryDays = newKeyExpiry ? parseInt(newKeyExpiry) : undefined;
      const { data } = await api.post('/api/keys', { name: newKeyName, expiresInDays: expiryDays });
      return data.data as { id: string; name: string; key: string; expiresAt?: string | null };
    },
    onSuccess: (data) => {
      toast.success('API key created');
      navigator.clipboard.writeText(data.key);
      toast.success('API key copied to clipboard');
      setNewKeyName('');
      setNewKeyExpiry('');
      queryClient.invalidateQueries({ queryKey: ['api-keys'] });
    },
    onError: () => toast.error('Could not create API key'),
  });

  const revokeKey = useMutation({
    mutationFn: async (keyId: string) => {
      await api.delete(`/api/keys/${keyId}`);
    },
    onSuccess: () => {
      toast.success('API key revoked');
      queryClient.invalidateQueries({ queryKey: ['api-keys'] });
    },
    onError: () => toast.error('Could not revoke API key'),
  });

  const handleCreateKey = () => {
    if (!newKeyName.trim()) {
      toast.error('Key name is required');
      return;
    }
    createKey.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">API Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage API keys for programmatic access to your society data.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            Create New API Key
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="keyName">Key Name</Label>
              <Input
                id="keyName"
                placeholder="e.g., My Integration"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                disabled={createKey.isPending}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="keyExpiry">Expires In (days, optional)</Label>
              <Input
                id="keyExpiry"
                type="number"
                placeholder="30"
                value={newKeyExpiry}
                onChange={(e) => setNewKeyExpiry(e.target.value)}
                disabled={createKey.isPending}
              />
            </div>
          </div>
          <Button onClick={handleCreateKey} disabled={createKey.isPending || !newKeyName.trim()}>
            {createKey.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Create API Key
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Code className="h-5 w-5" />
            Your API Keys
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading && <Skeleton className="h-32 w-full" />}
          {apiKeys?.length === 0 && (
            <p className="text-sm text-muted-foreground">No API keys created yet.</p>
          )}
          {apiKeys?.map((key) => (
            <div key={key.id} className="flex items-center justify-between rounded-lg border p-4">
              <div>
                <p className="font-medium">{key.name}</p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  Created {new Date(key.createdAt).toLocaleDateString()}
                  {key.expiresAt && (
                    <>
                      {' • '}
                      Expires {new Date(key.expiresAt).toLocaleDateString()}
                    </>
                  )}
                  {key.lastUsedAt && (
                    <>
                      {' • '}
                      Last used {new Date(key.lastUsedAt).toLocaleDateString()}
                    </>
                  )}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => revokeKey.mutate(key.id)}
                disabled={revokeKey.isPending}
              >
                Revoke
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>API Documentation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Use your API key with the <code>X-API-Key</code> header to access the API.
            </p>
            <div className="rounded-lg bg-muted p-4 font-mono text-sm">
              <p className="mb-2">Example request:</p>
              <code className="block whitespace-pre">
                curl -H "X-API-Key: YOUR_KEY" https://api.societyos.in/api/v1/announcements
              </code>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
