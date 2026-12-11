'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, ShieldOff, ShieldCheck, X } from 'lucide-react';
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
import api from '@/lib/api';

type TenantStatus = 'ACTIVE' | 'SUSPENDED' | 'TRIAL' | 'CANCELLED';
type SubscriptionPlan = 'FREE' | 'BASIC' | 'PRO' | 'ENTERPRISE';

type Tenant = {
  id: string;
  name: string;
  slug: string;
  city?: string | null;
  status: TenantStatus;
  plan: SubscriptionPlan;
  maxMembers?: number;
  createdAt: string;
  _count?: { users: number };
};

type TenantForm = {
  name: string;
  slug: string;
  city: string;
  email: string;
  phone: string;
  plan: SubscriptionPlan;
  status: TenantStatus;
  maxMembers: string;
};

const emptyForm: TenantForm = {
  name: '',
  slug: '',
  city: '',
  email: '',
  phone: '',
  plan: 'FREE',
  status: 'TRIAL',
  maxMembers: '50',
};

const plans: SubscriptionPlan[] = ['FREE', 'BASIC', 'PRO', 'ENTERPRISE'];
const statuses: TenantStatus[] = ['TRIAL', 'ACTIVE', 'SUSPENDED', 'CANCELLED'];

const toPayload = (form: TenantForm, includeSlug: boolean) => ({
  name: form.name.trim(),
  ...(includeSlug ? { slug: form.slug.trim() } : {}),
  city: form.city.trim() || undefined,
  email: form.email.trim() || undefined,
  phone: form.phone.trim() || undefined,
  plan: form.plan,
  status: form.status,
  maxMembers: Number(form.maxMembers) || 50,
});

export default function AdminTenantsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<TenantForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<TenantForm>(emptyForm);

  const tenants = useQuery({
    queryKey: ['admin-tenants'],
    queryFn: async () => {
      const { data } = await api.get('/societies?limit=100');
      return data.data as Tenant[];
    },
  });

  const selectedTenant = useMemo(
    () => tenants.data?.find((tenant) => tenant.id === editingId),
    [editingId, tenants.data]
  );

  const create = useMutation({
    mutationFn: async (payload: ReturnType<typeof toPayload>) =>
      (await api.post('/societies', payload)).data.data,
    onSuccess: () => {
      toast.success('Tenant created');
      queryClient.invalidateQueries({ queryKey: ['admin-tenants'] });
      setForm(emptyForm);
    },
    onError: () => toast.error('Could not create tenant'),
  });

  const update = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: ReturnType<typeof toPayload> }) =>
      (await api.patch(`/societies/${id}`, payload)).data.data,
    onSuccess: () => {
      toast.success('Tenant updated');
      queryClient.invalidateQueries({ queryKey: ['admin-tenants'] });
      setEditingId(null);
    },
    onError: () => toast.error('Could not update tenant'),
  });

  const changeStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: TenantStatus }) =>
      (await api.patch(`/societies/${id}`, { status })).data.data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tenants'] });
    },
    onError: () => toast.error('Could not update tenant status'),
  });

  const updateForm = (key: keyof TenantForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const updateEditForm = (key: keyof TenantForm, value: string) => {
    setEditForm((current) => ({ ...current, [key]: value }));
  };

  const handleCreate = () => {
    if (!form.name.trim() || !form.slug.trim()) {
      toast.error('Tenant name and slug are required');
      return;
    }
    create.mutate(toPayload(form, true));
  };

  const startEdit = (tenant: Tenant) => {
    setEditingId(tenant.id);
    setEditForm({
      name: tenant.name,
      slug: tenant.slug,
      city: tenant.city || '',
      email: '',
      phone: '',
      plan: tenant.plan,
      status: tenant.status,
      maxMembers: String(tenant.maxMembers || 50),
    });
  };

  const handleUpdate = () => {
    if (!editingId || !editForm.name.trim()) {
      toast.error('Tenant name is required');
      return;
    }
    update.mutate({ id: editingId, payload: toPayload(editForm, false) });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Tenants</h1>
        <p className="text-sm text-muted-foreground">Create, edit, suspend, and manage plans.</p>
      </div>

      <section className="grid gap-3 rounded-lg border p-4">
        <h2 className="text-base font-medium">Create Tenant</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <Input placeholder="Name" value={form.name} onChange={(e) => updateForm('name', e.target.value)} />
          <Input placeholder="Slug" value={form.slug} onChange={(e) => updateForm('slug', e.target.value)} />
          <Input placeholder="City" value={form.city} onChange={(e) => updateForm('city', e.target.value)} />
          <Input placeholder="Email" value={form.email} onChange={(e) => updateForm('email', e.target.value)} />
          <Input placeholder="Phone" value={form.phone} onChange={(e) => updateForm('phone', e.target.value)} />
          <Input
            type="number"
            min="1"
            placeholder="Max members"
            value={form.maxMembers}
            onChange={(e) => updateForm('maxMembers', e.target.value)}
          />
          <select
            className="flex h-9 rounded-lg border border-input bg-transparent px-3 text-sm"
            value={form.plan}
            onChange={(e) => updateForm('plan', e.target.value)}
          >
            {plans.map((plan) => (
              <option key={plan} value={plan}>{plan}</option>
            ))}
          </select>
          <select
            className="flex h-9 rounded-lg border border-input bg-transparent px-3 text-sm"
            value={form.status}
            onChange={(e) => updateForm('status', e.target.value)}
          >
            {statuses.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleCreate} disabled={create.isPending}>Create Tenant</Button>
          <Button variant="outline" onClick={() => setForm(emptyForm)}>Reset</Button>
        </div>
      </section>

      <section className="space-y-3">
        {tenants.isLoading && <Skeleton className="h-32 w-full" />}
        {tenants.isError && <p className="text-sm text-destructive">Could not load tenants.</p>}

        {(tenants.data || []).length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tenant</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Members</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(tenants.data || []).map((tenant) => (
                <TableRow key={tenant.id}>
                  <TableCell>
                    <div className="font-medium">{tenant.name}</div>
                    <div className="text-xs text-muted-foreground">{tenant.slug}</div>
                  </TableCell>
                  <TableCell>{tenant.plan}</TableCell>
                  <TableCell>
                    <Badge variant={tenant.status === 'ACTIVE' ? 'default' : 'secondary'}>
                      {tenant.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{tenant._count?.users ?? 0}</TableCell>
                  <TableCell>{new Date(tenant.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button size="icon-sm" variant="outline" aria-label="Edit tenant" onClick={() => startEdit(tenant)}>
                        <Pencil />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant={tenant.status === 'SUSPENDED' ? 'outline' : 'destructive'}
                        aria-label={tenant.status === 'SUSPENDED' ? 'Reactivate tenant' : 'Suspend tenant'}
                        disabled={changeStatus.isPending}
                        onClick={() =>
                          changeStatus.mutate({
                            id: tenant.id,
                            status: tenant.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED',
                          })
                        }
                      >
                        {tenant.status === 'SUSPENDED' ? <ShieldCheck /> : <ShieldOff />}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      {editingId && selectedTenant && (
        <section className="grid gap-3 rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium">Edit Tenant</h2>
            <Button size="icon-sm" variant="ghost" aria-label="Cancel edit" onClick={() => setEditingId(null)}>
              <X />
            </Button>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Input value={editForm.name} onChange={(e) => updateEditForm('name', e.target.value)} />
            <Input value={editForm.city} placeholder="City" onChange={(e) => updateEditForm('city', e.target.value)} />
            <Input value={editForm.email} placeholder="Email" onChange={(e) => updateEditForm('email', e.target.value)} />
            <Input value={editForm.phone} placeholder="Phone" onChange={(e) => updateEditForm('phone', e.target.value)} />
            <Input
              type="number"
              min="1"
              value={editForm.maxMembers}
              onChange={(e) => updateEditForm('maxMembers', e.target.value)}
            />
            <select
              className="flex h-9 rounded-lg border border-input bg-transparent px-3 text-sm"
              value={editForm.plan}
              onChange={(e) => updateEditForm('plan', e.target.value)}
            >
              {plans.map((plan) => (
                <option key={plan} value={plan}>{plan}</option>
              ))}
            </select>
            <select
              className="flex h-9 rounded-lg border border-input bg-transparent px-3 text-sm"
              value={editForm.status}
              onChange={(e) => updateEditForm('status', e.target.value)}
            >
              {statuses.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleUpdate} disabled={update.isPending}>Save Changes</Button>
            <Button variant="outline" onClick={() => setEditingId(null)}>Cancel</Button>
          </div>
        </section>
      )}
    </div>
  );
}
