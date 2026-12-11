'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, Save, User, Home, Car, Phone } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';

interface ProfileData {
  firstName: string;
  lastName: string;
  phone?: string;
  avatarUrl?: string;
  flatNumber?: string;
  block?: string;
  floor?: number;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
  vehicleMake?: string;
  vehicleModel?: string;
  vehicleNumber?: string;
  vehicleColor?: string;
}

export default function ResidentProfilePage() {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<Partial<ProfileData>>({});

  const { data, isLoading, isError } = useQuery<ProfileData>({
    queryKey: ['profile'],
    queryFn: async () => (await api.get('/auth/profile')).data.data,
  });

  const updateProfile = useMutation({
    mutationFn: async () => api.patch('/auth/profile', formData),
    onSuccess: () => {
      toast.success('Profile updated successfully');
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (isError) {
    return <p className="text-sm text-destructive">Could not load profile.</p>;
  }

  const profile = data as ProfileData;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold flex items-center gap-2">
          <User className="h-6 w-6" />
          My Profile
        </h1>
        <p className="text-sm text-muted-foreground">
          Update your personal information and contact details.
        </p>
      </div>

      {/* Personal Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <User className="h-4 w-4" />
            Personal Information
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">First Name</label>
            <Input
              value={formData.firstName ?? profile.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Last Name</label>
            <Input
              value={formData.lastName ?? profile.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
            />
          </div>
          <div className="space-y-2 col-span-2">
            <label className="text-sm font-medium">Phone</label>
            <Input
              value={formData.phone ?? profile.phone ?? ''}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+91 9876543210"
            />
          </div>
        </CardContent>
      </Card>

      {/* Address Details */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Home className="h-4 w-4" />
            Address Details
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Block</label>
            <Input
              value={formData.block ?? profile.block ?? ''}
              onChange={(e) => setFormData({ ...formData, block: e.target.value })}
              placeholder="A"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Flat Number</label>
            <Input
              value={formData.flatNumber ?? profile.flatNumber ?? ''}
              onChange={(e) => setFormData({ ...formData, flatNumber: e.target.value })}
              placeholder="101"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Floor</label>
            <Input
              type="number"
              value={formData.floor ?? profile.floor ?? ''}
              onChange={(e) => setFormData({ ...formData, floor: parseInt(e.target.value) })}
              placeholder="1"
            />
          </div>
        </CardContent>
      </Card>

      {/* Emergency Contact */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Phone className="h-4 w-4" />
            Emergency Contact
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Name</label>
            <Input
              value={formData.emergencyContactName ?? profile.emergencyContactName ?? ''}
              onChange={(e) => setFormData({ ...formData, emergencyContactName: e.target.value })}
              placeholder="John Doe"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Phone</label>
            <Input
              value={formData.emergencyContactPhone ?? profile.emergencyContactPhone ?? ''}
              onChange={(e) => setFormData({ ...formData, emergencyContactPhone: e.target.value })}
              placeholder="+91 9876543210"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Relation</label>
            <Input
              value={formData.emergencyContactRelation ?? profile.emergencyContactRelation ?? ''}
              onChange={(e) => setFormData({ ...formData, emergencyContactRelation: e.target.value })}
              placeholder="Spouse"
            />
          </div>
        </CardContent>
      </Card>

      {/* Vehicle Details */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Car className="h-4 w-4" />
            Vehicle Details
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Make</label>
            <Input
              value={formData.vehicleMake ?? profile.vehicleMake ?? ''}
              onChange={(e) => setFormData({ ...formData, vehicleMake: e.target.value })}
              placeholder="Toyota"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Model</label>
            <Input
              value={formData.vehicleModel ?? profile.vehicleModel ?? ''}
              onChange={(e) => setFormData({ ...formData, vehicleModel: e.target.value })}
              placeholder="Camry"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Number</label>
            <Input
              value={formData.vehicleNumber ?? profile.vehicleNumber ?? ''}
              onChange={(e) => setFormData({ ...formData, vehicleNumber: e.target.value })}
              placeholder="MH-01-AB-1234"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Color</label>
            <Input
              value={formData.vehicleColor ?? profile.vehicleColor ?? ''}
              onChange={(e) => setFormData({ ...formData, vehicleColor: e.target.value })}
              placeholder="White"
            />
          </div>
        </CardContent>
      </Card>

      <Button
        className="w-full md:w-auto"
        onClick={() => updateProfile.mutate()}
        disabled={updateProfile.isPending}
      >
        {updateProfile.isPending ? (
          <Loader2 className="h-4 w-4 animate-spin mr-2" />
        ) : (
          <Save className="h-4 w-4 mr-2" />
        )}
        Save Changes
      </Button>
    </div>
  );
}
