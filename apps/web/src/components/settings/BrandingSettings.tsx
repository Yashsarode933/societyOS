'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Palette, Loader2, ExternalLink, Globe } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';

type TenantBranding = {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  customDomain?: string | null;
  currency?: string | null;
  plan: string;
};

const CURRENCY_OPTIONS = [
  { value: 'INR', label: 'Indian Rupee (₹)', flag: '🇮🇳' },
  { value: 'USD', label: 'US Dollar ($)', flag: '🇺🇸' },
  { value: 'EUR', label: 'Euro (€)', flag: '🇪🇺' },
  { value: 'GBP', label: 'British Pound (£)', flag: '🇬🇧' },
  { value: 'AUD', label: 'Australian Dollar (A$)', flag: '🇦🇺' },
];

export const BrandingSettings = () => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const tenantId = user?.tenantId;

  const branding = useQuery<TenantBranding>({
    queryKey: ['tenant-branding'],
    queryFn: async () => {
      const { data } = await api.get('/societies/me');
      return data.data;
    },
    enabled: !!tenantId,
  });

  const updateBranding = useMutation({
    mutationFn: async (data: {
      logoUrl?: string;
      primaryColor?: string;
      secondaryColor?: string;
      customDomain?: string;
      currency?: string;
    }) => {
      const response = await api.patch(`/societies/me/branding`, data);
      return response.data.data;
    },
    onSuccess: () => {
      toast.success('Branding updated successfully');
      queryClient.invalidateQueries({ queryKey: ['tenant-branding'] });
    },
    onError: (error: { response?: { data?: { message?: string } } }) => {
      toast.error(error.response?.data?.message || 'Could not update branding');
    },
  });

  const isEnterprise = branding.data?.plan === 'ENTERPRISE';
  const canUseCustomDomain = isEnterprise;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    updateBranding.mutate({
      logoUrl: formData.get('logoUrl') as string,
      primaryColor: formData.get('primaryColor') as string,
      secondaryColor: formData.get('secondaryColor') as string,
      customDomain: canUseCustomDomain ? formData.get('customDomain') as string : undefined,
      currency: formData.get('currency') as string,
    });
  };

  if (!tenantId) {
    return (
      <div className="p-6">
        <p className="text-sm text-muted-foreground">No tenant found. Please contact support.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Branding Settings</h1>
        <p className="text-sm text-muted-foreground">
          Customize your society&apos;s appearance and branding.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid gap-6">
          {/* Logo */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Palette className="h-4 w-4" />
                Logo
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {branding.isError && (
                <p className="text-sm text-destructive">Could not load branding settings.</p>
              )}

              <div className="space-y-2">
                <Label htmlFor="logoUrl">Logo URL</Label>
                <Input
                  id="logoUrl"
                  name="logoUrl"
                  type="url"
                  placeholder="https://example.com/logo.png"
                  defaultValue={branding.data?.logoUrl || ''}
                  disabled={updateBranding.isPending || branding.isLoading}
                />
                {branding.data?.logoUrl && (
                  <div className="mt-2">
                    <img
                      src={branding.data.logoUrl}
                      alt="Logo preview"
                      className="h-16 w-auto object-contain rounded border p-2"
                      onError={(e) => (e.currentTarget.style.display = 'none')}
                    />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Theme Colors */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Palette className="h-4 w-4" />
                Theme Colors
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="primaryColor">Primary Color</Label>
                  <div className="flex gap-2">
                    <Input
                      id="primaryColor"
                      name="primaryColor"
                      type="color"
                      defaultValue={branding.data?.primaryColor || '#3b82f6'}
                      disabled={updateBranding.isPending || branding.isLoading}
                      className="w-12 h-10 p-1"
                    />
                    <Input
                      name="primaryColor"
                      type="text"
                      placeholder="#3b82f6"
                      defaultValue={branding.data?.primaryColor || ''}
                      disabled={updateBranding.isPending || branding.isLoading}
                      pattern="^#[0-9A-Fa-f]{6}$"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="secondaryColor">Secondary Color</Label>
                  <div className="flex gap-2">
                    <Input
                      id="secondaryColor"
                      name="secondaryColor"
                      type="color"
                      defaultValue={branding.data?.secondaryColor || '#8b5cf6'}
                      disabled={updateBranding.isPending || branding.isLoading}
                      className="w-12 h-10 p-1"
                    />
                    <Input
                      name="secondaryColor"
                      type="text"
                      placeholder="#8b5cf6"
                      defaultValue={branding.data?.secondaryColor || ''}
                      disabled={updateBranding.isPending || branding.isLoading}
                      pattern="^#[0-9A-Fa-f]{6}$"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Custom Domain - ENTERPRISE only */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Globe className="h-4 w-4" />
                Custom Domain
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!isEnterprise && (
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">ENTERPRISE Only</Badge>
                  <p className="text-sm text-muted-foreground">
                    Upgrade to ENTERPRISE plan to use custom domains.
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="customDomain">Custom Domain</Label>
                <Input
                  id="customDomain"
                  name="customDomain"
                  type="text"
                  placeholder="app.yourdomain.com"
                  defaultValue={branding.data?.customDomain || ''}
                  disabled={!isEnterprise || updateBranding.isPending || branding.isLoading}
                />
                {isEnterprise && branding.data?.customDomain && (
                  <a
                    href={`https://${branding.data.customDomain}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                  >
                    Visit {branding.data.customDomain}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Currency Selection - BASIC+ */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Globe className="h-4 w-4" />
                Default Currency
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant="secondary">BASIC+ Required</Badge>
                <p className="text-sm text-muted-foreground">
                  Choose your preferred display currency.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="currency">Currency</Label>
                <Select
                  name="currency"
                  defaultValue={branding.data?.currency || 'INR'}
                  disabled={updateBranding.isPending || branding.isLoading}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select currency" />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCY_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        <span className="flex items-center gap-2">
                          <span>{option.flag}</span>
                          <span>{option.label}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Save Button */}
          <div>
            <Button
              type="submit"
              disabled={updateBranding.isPending || branding.isLoading}
            >
              {updateBranding.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              Save Branding Settings
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};
