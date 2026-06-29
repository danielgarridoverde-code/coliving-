'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, ChevronRight, ChevronLeft, Building2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiClient, ApiError } from '@/lib/api-client';

// ─── Schema ────────────────────────────────────────────────────────────────

const step1Schema = z.object({
  first_name: z.string().min(1, 'Required'),
  last_name: z.string().min(1, 'Required'),
  email: z.string().email('Enter a valid email'),
  phone: z.string().optional(),
  dob: z.string().optional(),
});

const step2Schema = z.object({
  desired_move_in: z.string().optional(),
  stay_duration_months: z.string().optional(),
  monthly_income: z.string().optional(),
  employer: z.string().optional(),
  move_reason: z.string().optional(),
});

const step3Schema = z.object({
  address: z.string().optional(),
  vehicle: z.string().optional(),
  plate: z.string().optional(),
  pets: z.boolean().optional(),
  smoker: z.boolean().optional(),
});

const fullSchema = step1Schema.merge(step2Schema).merge(step3Schema);
type FormValues = z.infer<typeof fullSchema>;

const STEPS = [
  { title: 'Personal info', description: 'Tell us a bit about yourself' },
  { title: 'Your plans', description: 'Help us understand what you need' },
  { title: 'Lifestyle', description: 'Almost done' },
];

// ─── Step indicators ────────────────────────────────────────────────────────

function StepDots({ current }: { current: number }) {
  return (
    <div className="mb-8 flex items-center gap-2">
      {STEPS.map((s, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-colors ${i < current ? 'bg-primary text-primary-foreground' : i === current ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
            {i < current ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
          </div>
          {i < STEPS.length - 1 && (
            <div className={`h-px w-8 transition-colors ${i < current ? 'bg-primary' : 'bg-muted'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Form inner ─────────────────────────────────────────────────────────────

function ApplyForm({ companyId }: { companyId: string }) {
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const { register, handleSubmit, trigger, watch, setValue, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(fullSchema),
    defaultValues: { pets: false, smoker: false },
  });

  const pets = watch('pets');
  const smoker = watch('smoker');
  const vehicle = watch('vehicle');

  const advanceStep = async () => {
    const fieldsToValidate: (keyof FormValues)[] =
      step === 0 ? ['first_name', 'last_name', 'email'] : [];
    const valid = fieldsToValidate.length === 0 || await trigger(fieldsToValidate);
    if (valid) setStep((s) => s + 1);
  };

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      await apiClient.post(
        '/apply',
        {
          company_id: companyId,
          first_name: values.first_name,
          last_name: values.last_name,
          email: values.email || undefined,
          phone: values.phone || undefined,
          dob: values.dob || undefined,
          desired_move_in: values.desired_move_in || undefined,
          stay_duration_months: values.stay_duration_months ? parseInt(values.stay_duration_months) : undefined,
          monthly_income: values.monthly_income ? parseFloat(values.monthly_income) : undefined,
          employer: values.employer || undefined,
          move_reason: values.move_reason || undefined,
          address: values.address || undefined,
          vehicle: values.vehicle || undefined,
          plate: values.plate || undefined,
          pets: values.pets ?? false,
          smoker: values.smoker ?? false,
          source: 'ONLINE_FORM',
        },
        { unauthenticated: true },
      );
      setSubmitted(true);
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-center py-12 text-center">
        <CheckCircle2 className="mb-4 h-16 w-16 text-green-500" />
        <h2 className="text-2xl font-bold">Application received!</h2>
        <p className="mt-2 max-w-sm text-muted-foreground">
          Thanks for your interest. A member of our team will review your application and reach out soon.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <StepDots current={step} />

      <Card>
        <CardHeader>
          <CardTitle>{STEPS[step].title}</CardTitle>
          <p className="text-sm text-muted-foreground">{STEPS[step].description}</p>
        </CardHeader>
        <CardContent className="space-y-4">

          {/* ── Step 0: Personal ── */}
          {step === 0 && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first_name">First name *</Label>
                  <Input id="first_name" {...register('first_name')} />
                  {errors.first_name && <p className="text-xs text-destructive">{errors.first_name.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last_name">Last name *</Label>
                  <Input id="last_name" {...register('last_name')} />
                  {errors.last_name && <p className="text-xs text-destructive">{errors.last_name.message}</p>}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input id="email" type="email" {...register('email')} />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" type="tel" {...register('phone')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dob">Date of birth</Label>
                <Input id="dob" type="date" {...register('dob')} />
              </div>
            </>
          )}

          {/* ── Step 1: Plans ── */}
          {step === 1 && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="desired_move_in">Desired move-in</Label>
                  <Input id="desired_move_in" type="date" {...register('desired_move_in')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="stay_duration_months">Stay duration (months)</Label>
                  <Input id="stay_duration_months" type="number" min={1} max={60} placeholder="e.g. 6" {...register('stay_duration_months')} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="monthly_income">Monthly income</Label>
                <Input id="monthly_income" type="number" step="0.01" min={0} placeholder="e.g. 3000" {...register('monthly_income')} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="employer">Employer</Label>
                  <Input id="employer" placeholder="Company name" {...register('employer')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="job_title">Job title</Label>
                  <Input id="job_title" {...register('employer')} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="move_reason">Why are you looking to move?</Label>
                <textarea
                  id="move_reason"
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  rows={3}
                  placeholder="Tell us briefly about your situation…"
                  {...register('move_reason')}
                />
              </div>
            </>
          )}

          {/* ── Step 2: Lifestyle ── */}
          {step === 2 && (
            <>
              <div className="space-y-2">
                <Label htmlFor="address">Current address</Label>
                <Input id="address" placeholder="Calle, Ciudad, Provincia" {...register('address')} />
              </div>
              <div className="space-y-3 rounded border p-3">
                <p className="text-sm font-medium">Lifestyle</p>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="h-4 w-4 rounded border-input" checked={pets ?? false} onChange={(e) => setValue('pets', e.target.checked)} />
                  I have pets
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="h-4 w-4 rounded border-input" checked={smoker ?? false} onChange={(e) => setValue('smoker', e.target.checked)} />
                  I smoke
                </label>
              </div>
              <div className="space-y-2">
                <Label htmlFor="vehicle">Vehicle (make &amp; model)</Label>
                <Input id="vehicle" placeholder="ej. Toyota Corolla" {...register('vehicle')} />
              </div>
              {vehicle && (
                <div className="space-y-2">
                  <Label htmlFor="plate">License plate</Label>
                  <Input id="plate" placeholder="ABC-1234" {...register('plate')} />
                </div>
              )}
            </>
          )}

          {serverError && (
            <p className="text-sm text-destructive">{serverError}</p>
          )}
        </CardContent>
      </Card>

      <div className="mt-4 flex justify-between">
        {step > 0 ? (
          <Button type="button" variant="outline" onClick={() => setStep((s) => s - 1)}>
            <ChevronLeft className="mr-1 h-4 w-4" />
            Back
          </Button>
        ) : (
          <div />
        )}
        {step < STEPS.length - 1 ? (
          <Button type="button" onClick={advanceStep}>
            Next
            <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        ) : (
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Submitting…' : 'Submit application'}
          </Button>
        )}
      </div>
    </form>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────

function ApplyStartInner() {
  const searchParams = useSearchParams();
  const companyId = searchParams.get('company');

  if (!companyId) {
    return (
      <div className="flex flex-col items-center py-16 text-center">
        <Building2 className="mb-4 h-12 w-12 text-muted-foreground" />
        <h2 className="text-xl font-bold">Invalid application link</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This link appears to be incomplete. Please use the link provided by your coliving manager.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Apply to Join</h1>
        <p className="mt-1 text-muted-foreground">Fill out this form to start your application. It takes about 3 minutes.</p>
      </div>
      <ApplyForm companyId={companyId} />
    </div>
  );
}

export default function ApplyStartPage() {
  return (
    <Suspense>
      <ApplyStartInner />
    </Suspense>
  );
}
