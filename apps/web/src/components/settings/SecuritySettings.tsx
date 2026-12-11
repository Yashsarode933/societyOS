'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Loader2, RefreshCw, Shield, ShieldOff } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import api from '@/lib/api';

type Session = {
  id: string;
  createdAt: string;
  expiresAt: string;
  revokedAt?: string | null;
};

type MfaSetup = {
  secret: string;
  otpauthUrl: string;
};

export const SecuritySettings = () => {
  const queryClient = useQueryClient();
  const [setupData, setSetupData] = useState<MfaSetup | null>(null);
  const [setupCode, setSetupCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [showRegenerateForm, setShowRegenerateForm] = useState(false);
  const [regenPassword, setRegenPassword] = useState('');
  const [regenCode, setRegenCode] = useState('');

  const sessions = useQuery({
    queryKey: ['auth-sessions'],
    queryFn: async () => (await api.get('/auth/sessions')).data.data as Session[],
  });

  const mfaStatus = useQuery({
    queryKey: ['mfa-status'],
    queryFn: async () =>
      (await api.get('/auth/mfa/status')).data.data as {
        enabled: boolean;
        backupCodesRemaining: number;
      },
  });

  const revokeSession = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/auth/sessions/${id}/revoke`);
    },
    onSuccess: () => {
      toast.success('Session revoked');
      queryClient.invalidateQueries({ queryKey: ['auth-sessions'] });
    },
    onError: () => toast.error('Could not revoke session'),
  });

  const startMfa = useMutation({
    mutationFn: async () => (await api.post('/auth/mfa/setup')).data.data as MfaSetup,
    onSuccess: (data) => {
      setSetupData(data);
      setBackupCodes(null);
      toast.success('Scan the secret in your authenticator app');
    },
    onError: () => toast.error('Could not start MFA setup'),
  });

  const confirmMfa = useMutation({
    mutationFn: async (code: string) =>
      (await api.post('/auth/mfa/confirm', { code })).data.data as {
        enabled: boolean;
        backupCodes: string[];
      },
    onSuccess: (data) => {
      toast.success('MFA enabled');
      setSetupData(null);
      setSetupCode('');
      setBackupCodes(data.backupCodes);
      queryClient.invalidateQueries({ queryKey: ['mfa-status'] });
    },
    onError: () => toast.error('Invalid verification code'),
  });

  const disableMfa = useMutation({
    mutationFn: async () =>
      (
        await api.post('/auth/mfa/disable', {
          password: disablePassword,
          code: disableCode,
        })
      ).data.data,
    onSuccess: () => {
      toast.success('MFA disabled');
      setDisablePassword('');
      setDisableCode('');
      queryClient.invalidateQueries({ queryKey: ['mfa-status'] });
    },
    onError: () => toast.error('Could not disable MFA'),
  });

  const regenerateBackupCodes = useMutation({
    mutationFn: async () =>
      (
        await api.post('/auth/mfa/regenerate-backup-codes', {
          password: regenPassword,
          code: regenCode,
        })
      ).data.data as { backupCodes: string[] },
    onSuccess: (data) => {
      toast.success('Backup codes regenerated');
      setBackupCodes(data.backupCodes);
      setRegenPassword('');
      setRegenCode('');
      setShowRegenerateForm(false);
      queryClient.invalidateQueries({ queryKey: ['mfa-status'] });
    },
    onError: () => toast.error('Could not regenerate backup codes'),
  });

  const copyBackupCodes = () => {
    if (!backupCodes) return;
    navigator.clipboard.writeText(backupCodes.join('\n'));
    toast.success('Backup codes copied to clipboard');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Security Settings</h1>
        <p className="text-sm text-muted-foreground">Manage active sessions and two-factor authentication.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Active Sessions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {sessions.isLoading && <Skeleton className="h-16 w-full" />}
          {sessions.isError && (
            <p className="text-sm text-destructive">Could not load sessions.</p>
          )}
          {(sessions.data || []).map((session) => (
            <div
              key={session.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm"
            >
              <div>
                <p className="font-medium">Session {session.id.slice(0, 8)}</p>
                <p className="text-muted-foreground">
                  Created {new Date(session.createdAt).toLocaleString()}
                </p>
                <p className="text-muted-foreground">
                  Expires {new Date(session.expiresAt).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {session.revokedAt ? (
                  <Badge variant="secondary">Revoked</Badge>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={revokeSession.isPending}
                    onClick={() => revokeSession.mutate(session.id)}
                  >
                    Revoke
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            {mfaStatus.data?.enabled ? <Shield className="h-4 w-4" /> : <ShieldOff className="h-4 w-4" />}
            Two-Factor Authentication
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {mfaStatus.isLoading && <Skeleton className="h-12 w-full" />}
          {mfaStatus.data && (
            <Badge variant={mfaStatus.data.enabled ? 'default' : 'secondary'}>
              {mfaStatus.data.enabled ? 'Enabled' : 'Disabled'}
            </Badge>
          )}

          {!mfaStatus.data?.enabled && !setupData && (
            <Button onClick={() => startMfa.mutate()} disabled={startMfa.isPending}>
              {startMfa.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enable MFA'}
            </Button>
          )}

          {setupData && (
            <div className="space-y-4 rounded-lg border p-4">
              <div className="flex flex-col items-center justify-center space-y-3">
                <p className="text-center text-sm font-medium">Scan this QR code</p>
                {setupData.otpauthUrl ? (
                  <div className="rounded-lg bg-white p-2 shadow-sm">
                    <QRCodeSVG value={setupData.otpauthUrl} size={200} />
                  </div>
                ) : (
                  <p className="text-sm text-destructive">QR code unavailable</p>
                )}
                <p className="text-center text-xs text-muted-foreground">
                  Or enter this secret manually in your authenticator app:
                </p>
                <code className="block break-all rounded bg-muted px-2 py-1 text-xs font-mono">
                  {setupData.secret}
                </code>
              </div>

              <div className="space-y-2 pt-2 border-t">
                <p className="text-sm font-medium">Confirm Setup</p>
                <Input
                  placeholder="6-digit code"
                  value={setupCode}
                  maxLength={6}
                  onChange={(event) => setSetupCode(event.target.value)}
                />
                <Button
                  className="w-full"
                  disabled={setupCode.length !== 6 || confirmMfa.isPending}
                  onClick={() => confirmMfa.mutate(setupCode)}
                >
                  {confirmMfa.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Verify & Enable
                </Button>
              </div>
            </div>
          )}

          {mfaStatus.data?.enabled && (
            <div className="space-y-4">
              <div className="rounded-lg border p-4 bg-muted/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Backup Codes Remaining</span>
                  <Badge variant={mfaStatus.data.backupCodesRemaining < 3 ? 'destructive' : 'outline'}>
                    {mfaStatus.data.backupCodesRemaining}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Backup codes can be used to access your account if you lose your authentication device.
                </p>
                {!showRegenerateForm ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex items-center gap-2"
                    onClick={() => setShowRegenerateForm(true)}
                  >
                    <RefreshCw className="h-3 w-3" />
                    Regenerate Backup Codes
                  </Button>
                ) : (
                  <div className="space-y-3 border-t pt-3 mt-2">
                    <p className="text-sm font-medium text-foreground">Confirm Regeneration</p>
                    <Input
                      type="password"
                      placeholder="Password"
                      value={regenPassword}
                      onChange={(event) => setRegenPassword(event.target.value)}
                    />
                    <Input
                      placeholder="6-digit code"
                      value={regenCode}
                      maxLength={6}
                      onChange={(event) => setRegenCode(event.target.value)}
                    />
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        disabled={!regenPassword || regenCode.length !== 6 || regenerateBackupCodes.isPending}
                        onClick={() => regenerateBackupCodes.mutate()}
                      >
                        {regenerateBackupCodes.isPending ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : null}
                        Generate New Codes
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setShowRegenerateForm(false);
                          setRegenPassword('');
                          setRegenCode('');
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-3 rounded-lg border p-4 border-destructive/30">
                <p className="text-sm font-medium text-destructive">Disable Two-Factor Authentication</p>
                <p className="text-sm text-muted-foreground">
                  Enter your password and a current authenticator code to disable MFA.
                </p>
                <Input
                  type="password"
                  placeholder="Password"
                  value={disablePassword}
                  onChange={(event) => setDisablePassword(event.target.value)}
                />
                <Input
                  placeholder="6-digit code"
                  value={disableCode}
                  maxLength={6}
                  onChange={(event) => setDisableCode(event.target.value)}
                />
                <Button
                  variant="destructive"
                  disabled={!disablePassword || disableCode.length !== 6 || disableMfa.isPending}
                  onClick={() => disableMfa.mutate()}
                >
                  {disableMfa.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Disable MFA'}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!backupCodes} onOpenChange={(open) => !open && setBackupCodes(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Save Your Backup Codes</DialogTitle>
            <DialogDescription>
              These codes can be used once each to log in if you lose your authenticator device.
              Store them securely; they will not be shown again.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2 my-4 font-mono text-center">
            {backupCodes?.map((code, index) => (
              <div key={index} className="bg-muted p-2 rounded text-sm font-semibold select-all">
                {code}
              </div>
            ))}
          </div>
          <DialogFooter className="flex sm:justify-between">
            <Button type="button" variant="outline" className="flex items-center gap-2" onClick={copyBackupCodes}>
              <Copy className="h-4 w-4" />
              Copy All
            </Button>
            <Button type="button" onClick={() => setBackupCodes(null)}>
              I Have Saved Them
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
