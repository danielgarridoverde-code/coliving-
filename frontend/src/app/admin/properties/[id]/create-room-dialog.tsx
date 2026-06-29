'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useCreateRoom } from '@/features/properties/hooks';
import { ApiError } from '@/lib/api-client';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  monthly_rent: z.coerce.number().positive('Must be greater than 0'),
  deposit_amount: z.coerce.number().min(0, 'Cannot be negative'),
  description: z.string().optional(),
  sqm: z.coerce.number().optional(),
  capacity: z.coerce.number().int().optional(),
});

type FormValues = z.infer<typeof schema>;

export function CreateRoomDialog({ propertyId }: { propertyId: string }) {
  const [open, setOpen] = useState(false);
  const createRoom = useCreateRoom(propertyId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = (values: FormValues) => {
    createRoom.mutate(
      { property_id: propertyId, ...values },
      {
        onSuccess: () => {
          reset();
          setOpen(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-2 h-4 w-4" />
          Add Room
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Room</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" placeholder="ej. Habitación 101" {...register('name')} />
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
          {createRoom.isError && (
            <p className="text-sm text-destructive">
              {createRoom.error instanceof ApiError ? createRoom.error.message : 'Failed to create room'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createRoom.isPending}>
              {createRoom.isPending ? 'Creating…' : 'Add Room'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
