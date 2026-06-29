'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useUpdateRoom } from '@/features/properties/hooks';
import { ApiError } from '@/lib/api-client';
import type { Room } from '@/types/domain';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  monthly_rent: z.coerce.number().positive('Must be greater than 0'),
  deposit_amount: z.coerce.number().min(0, 'Cannot be negative'),
  description: z.string().optional(),
  sqm: z.coerce.number().optional(),
  capacity: z.coerce.number().int().optional(),
  status: z.string(),
});

type FormValues = z.infer<typeof schema>;

export function EditRoomDialog({ room, propertyId }: { room: Room; propertyId: string }) {
  const [open, setOpen] = useState(false);
  const updateRoom = useUpdateRoom(room.id, propertyId);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: room.name,
      monthly_rent: Number(room.monthly_rent),
      deposit_amount: Number(room.deposit_amount),
      description: room.description ?? '',
      sqm: room.sqm ?? undefined,
      capacity: room.capacity ?? undefined,
      status: room.status,
    },
  });

  useEffect(() => {
    reset({
      name: room.name,
      monthly_rent: Number(room.monthly_rent),
      deposit_amount: Number(room.deposit_amount),
      description: room.description ?? '',
      sqm: room.sqm ?? undefined,
      capacity: room.capacity ?? undefined,
      status: room.status,
    });
  }, [room, reset]);

  const onSubmit = (values: FormValues) => {
    updateRoom.mutate(values, { onSuccess: () => setOpen(false) });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Pencil className="mr-2 h-4 w-4" />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Room</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register('name')} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="monthly_rent">Monthly Rent</Label>
              <Input id="monthly_rent" type="number" step="0.01" {...register('monthly_rent')} />
              {errors.monthly_rent && <p className="text-sm text-destructive">{errors.monthly_rent.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="deposit_amount">Deposit</Label>
              <Input id="deposit_amount" type="number" step="0.01" {...register('deposit_amount')} />
              {errors.deposit_amount && <p className="text-sm text-destructive">{errors.deposit_amount.message}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sqm">Size (m²)</Label>
              <Input id="sqm" type="number" step="0.1" {...register('sqm')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="capacity">Capacity</Label>
              <Input id="capacity" type="number" {...register('capacity')} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" {...register('description')} />
          </div>
          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={watch('status')} onValueChange={(v) => setValue('status', v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="AVAILABLE">Available</SelectItem>
                <SelectItem value="OCCUPIED">Occupied</SelectItem>
                <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {updateRoom.isError && (
            <p className="text-sm text-destructive">
              {updateRoom.error instanceof ApiError ? updateRoom.error.message : 'Failed to update room'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={updateRoom.isPending}>
              {updateRoom.isPending ? 'Saving…' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
