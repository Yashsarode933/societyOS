'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import api from '@/lib/api';
import { toast } from 'sonner';
import { Settings } from 'lucide-react';

interface TenantSettings {
  featureFlags: Record<string, boolean>;
}

const FEATURE_DESCRIPTIONS: Record<string, string> = {
  advancedReports: 'Advanced Reports - Revenue charts and analytics',
  mfa: 'Multi-Factor Authentication for users',
  rbac: 'Role-Based Access Control for managers/admins',
};

export default function AdminFeaturesPage() {
  const queryClient = useQueryClient();

  const settings = useQuery<TenantSettings>({
    queryKey: ['tenant-settings'],
    queryFn: async () => (await api.get('/settings')).data.data,
  });

  const updateSettings = useMutation({
    mutationFn: async (featureFlags: Record<string, boolean>) =>
      api.patch('/settings', { featureFlags }),
    onSuccess: () => {
      toast.success('Settings updated');
      queryClient.invalidateQueries({ queryKey: ['tenant-settings'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to update settings');
    },
  });

  const toggleFeature = (feature: string, enabled: boolean) => {
    if (!settings.data) return;
    updateSettings.mutate({
      ...settings.data.featureFlags,
      [feature]: enabled,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Feature Flags</h1>
        <p className="text-sm text-muted-foreground">
          Enable or disable features for your society.
        </p>
      </div>

      {settings.isLoading && <Skeleton className="h-64 w-full" />}

      {settings.isError && (
        <p className="text-sm text-destructive">Could not load settings.</p>
      )}

      {settings.data && (
        <div className="grid gap-4">
          {Object.entries(FEATURE_DESCRIPTIONS).map(([feature, description]) => {
            const enabled = settings.data!.featureFlags?.[feature] ?? false;
            return (
              <Card key={feature}>
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-medium">{feature}</p>
                    <p className="text-sm text-muted-foreground">{description}</p>
                  </div>
                  <Badge variant={enabled ? 'default' : 'secondary'}>
                    {enabled ? 'Enabled' : 'Disabled'}
                  </Badge>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
