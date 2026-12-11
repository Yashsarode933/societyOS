'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import api from '@/lib/api';

export function GenerateDuesDialog() {
  const queryClient = useQueryClient();
  const now = new Date();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [amount, setAmount] = useState('2500');

  const generate = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/billing/generate-dues', {
        month: Number(month),
        year: Number(year),
        amount: Number(amount),
      });
      return data.data as { created: number };
    },
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ['manager-stats'] });
      toast.success(`Generated dues for ${result.created} residents`);
      setOpen(false);
    },
    onError: (err: unknown) => {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to generate dues';
      toast.error(message);
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        Generate monthly dues
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Generate maintenance dues</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="month">Month</Label>
              <Input id="month" type="number" min={1} max={12} value={month} onChange={(e) => setMonth(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="year">Year</Label>
              <Input id="year" type="number" min={2020} value={year} onChange={(e) => setYear(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="amount">Amount per resident (INR)</Label>
            <Input id="amount" type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button disabled={generate.isPending} onClick={() => generate.mutate()}>
            {generate.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Generate'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
