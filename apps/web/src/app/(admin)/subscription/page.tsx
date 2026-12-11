'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import api from '@/lib/api';

type SubscriptionPlan = 'FREE' | 'BASIC' | 'PRO' | 'ENTERPRISE';

type Tenant = {
  id: string;
  name: string;
  slug: string;
  plan: SubscriptionPlan;
  status: string;
  maxMembers: number;
  activeMembers: number;
  planExpiresAt?: string | null;
  subscription?: {
    id: string;
    plan: SubscriptionPlan;
    status: string;
    currentPeriodStart: string;
    currentPeriodEnd: string;
    cancelAtPeriodEnd: boolean;
  } | null;
};

const planOptions: Array<{
  plan: SubscriptionPlan;
  label: string;
  members: number;
  price: string;
  description: string;
}> = [
  { plan: 'FREE', label: 'Free', members: 50, price: 'Trial', description: 'Small societies evaluating the platform.' },
  { plan: 'BASIC', label: 'Basic', members: 150, price: 'Starter', description: 'Core operations for growing communities.' },
  { plan: 'PRO', label: 'Pro', members: 500, price: 'Growth', description: 'Expanded capacity for larger societies.' },
  { plan: 'ENTERPRISE', label: 'Enterprise', members: 5000, price: 'Custom', description: 'High-capacity plan with custom commercial terms.' },
];

export default function AdminSubscriptionPage() {
  const queryClient = useQueryClient();
  const [selectedTenantId, setSelectedTenantId] = useState('');

  const tenants = useQuery({
    queryKey: ['admin-subscriptions'],
    queryFn: async () => (await api.get('/billing/subscriptions')).data.data as Tenant[],
  });

  const selectedTenant =
    tenants.data?.find((tenant) => tenant.id === selectedTenantId) || tenants.data?.[0];

  const updatePlan = useMutation({
    mutationFn: async ({ tenantId, plan, maxMembers }: { tenantId: string; plan: SubscriptionPlan; maxMembers: number }) =>
      (await api.patch(`/billing/subscriptions/${tenantId}`, { plan, maxMembers })).data.data,
    onSuccess: () => {
      toast.success('Subscription updated');
      queryClient.invalidateQueries({ queryKey: ['admin-subscriptions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-tenants'] });
    },
    onError: (error: { response?: { data?: { message?: string } } }) =>
      toast.error(error.response?.data?.message || 'Could not update subscription'),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Subscription Billing</h1>
        <p className="text-sm text-muted-foreground">Select tenant plans and manage subscription limits.</p>
      </div>

      {tenants.isLoading && <Skeleton className="h-28 w-full" />}
      {tenants.isError && <p className="text-sm text-destructive">Could not load tenants.</p>}

      {(tenants.data || []).length > 0 && (
        <div className="grid gap-3">
          <select
            className="flex h-9 max-w-md rounded-lg border border-input bg-transparent px-3 text-sm"
            value={selectedTenant?.id || ''}
            onChange={(event) => setSelectedTenantId(event.target.value)}
          >
            {(tenants.data || []).map((tenant) => (
              <option key={tenant.id} value={tenant.id}>
                {tenant.name} ({tenant.slug})
              </option>
            ))}
          </select>

          {selectedTenant && (
            <div className="rounded-lg border p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-medium">{selectedTenant.name}</h2>
                  <p className="text-sm text-muted-foreground">{selectedTenant.slug}</p>
                </div>
                <div className="flex gap-2">
                  <Badge>{selectedTenant.plan}</Badge>
                  <Badge variant="secondary">{selectedTenant.status}</Badge>
                </div>
              </div>
              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-muted-foreground">Members</p>
                  <p className="font-medium">
                    {selectedTenant.activeMembers} / {selectedTenant.maxMembers}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Subscription status</p>
                  <p className="font-medium">{selectedTenant.subscription?.status || 'Not started'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Current period ends</p>
                  <p className="font-medium">
                    {selectedTenant.subscription?.currentPeriodEnd
                      ? new Date(selectedTenant.subscription.currentPeriodEnd).toLocaleDateString()
                      : 'Not set'}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-4">
            {planOptions.map((option) => {
              const active = selectedTenant?.plan === option.plan;
              return (
                <div key={option.plan} className="grid gap-3 rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium">{option.label}</h3>
                    {active && <Check className="h-4 w-4 text-primary" />}
                  </div>
                  <div className="space-y-1 text-sm text-muted-foreground">
                    <p>{option.price}</p>
                    <p>{option.members} member limit</p>
                    <p>{option.description}</p>
                  </div>
                  <Button
                    variant={active ? 'secondary' : 'default'}
                    disabled={
                      !selectedTenant ||
                      active ||
                      updatePlan.isPending ||
                      Boolean(selectedTenant && option.members < selectedTenant.activeMembers)
                    }
                    onClick={() =>
                      selectedTenant &&
                      updatePlan.mutate({
                        tenantId: selectedTenant.id,
                        plan: option.plan,
                        maxMembers: option.members,
                      })
                    }
                  >
                    {active
                      ? 'Current Plan'
                      : selectedTenant && option.members < selectedTenant.activeMembers
                        ? 'Limit Too Low'
                        : 'Select Plan'}
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
