'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { Building2, CheckCircle, AlertCircle, ChevronRight, ChevronLeft } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { apiClient, ApiError } from '@/lib/api-client';

// ── Types ──────────────────────────────────────────────────────────────────────

interface ApplyFormData {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  dob: string;
  employer: string;
  job_title: string;
  tenure_months: string;
  monthly_income: string;
  desired_move_in: string;
  stay_duration_months: string;
  move_reason: string;
  vehicle: string;
  plate: string;
  pets: boolean;
  smoker: boolean;
}

const EMPTY: ApplyFormData = {
  first_name: '', last_name: '', email: '', phone: '', dob: '',
  employer: '', job_title: '', tenure_months: '', monthly_income: '',
  desired_move_in: '', stay_duration_months: '', move_reason: '',
  vehicle: '', plate: '', pets: false, smoker: false,
};

// ── Steps ──────────────────────────────────────────────────────────────────────

const STEPS = [
  { id: 'personal', label: 'Información personal' },
  { id: 'laboral', label: 'Situación laboral' },
  { id: 'preferencias', label: 'Preferencias' },
  { id: 'adicional', label: 'Datos adicionales' },
];

// ── Step components ────────────────────────────────────────────────────────────

function StepPersonal({ data, set }: { data: ApplyFormData; set: (k: keyof ApplyFormData, v: string | boolean) => void }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Nombre(s) *</Label>
          <Input placeholder="Ana" value={data.first_name} onChange={(e) => set('first_name', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Apellido(s) *</Label>
          <Input placeholder="González" value={data.last_name} onChange={(e) => set('last_name', e.target.value)} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Correo electrónico</Label>
        <Input type="email" placeholder="ana@ejemplo.com" value={data.email} onChange={(e) => set('email', e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Teléfono / WhatsApp</Label>
        <Input type="tel" placeholder="+52 55 1234 5678" value={data.phone} onChange={(e) => set('phone', e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Fecha de nacimiento</Label>
        <Input type="date" value={data.dob} onChange={(e) => set('dob', e.target.value)} />
      </div>
    </div>
  );
}

function StepLaboral({ data, set }: { data: ApplyFormData; set: (k: keyof ApplyFormData, v: string | boolean) => void }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label>Empresa / empleador</Label>
        <Input placeholder="Nombre de la empresa" value={data.employer} onChange={(e) => set('employer', e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Puesto</Label>
        <Input placeholder="Diseñador, analista, programador…" value={data.job_title} onChange={(e) => set('job_title', e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Antigüedad (meses)</Label>
          <Input type="number" min={0} placeholder="12" value={data.tenure_months} onChange={(e) => set('tenure_months', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Ingreso mensual neto ($)</Label>
          <Input type="number" min={0} placeholder="15000" value={data.monthly_income} onChange={(e) => set('monthly_income', e.target.value)} />
        </div>
      </div>
    </div>
  );
}

function StepPreferencias({ data, set }: { data: ApplyFormData; set: (k: keyof ApplyFormData, v: string | boolean) => void }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label>Fecha de ingreso deseada</Label>
        <Input type="date" value={data.desired_move_in} onChange={(e) => set('desired_move_in', e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Duración estimada de estadía (meses)</Label>
        <Input type="number" min={1} placeholder="6" value={data.stay_duration_months} onChange={(e) => set('stay_duration_months', e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>¿Por qué buscas coliving?</Label>
        <textarea
          className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          rows={3}
          placeholder="Mudanza de ciudad, trabajo remoto, reducir gastos…"
          value={data.move_reason}
          onChange={(e) => set('move_reason', e.target.value)}
        />
      </div>
    </div>
  );
}

function StepAdicional({ data, set }: { data: ApplyFormData; set: (k: keyof ApplyFormData, v: string | boolean) => void }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Vehículo (marca/modelo)</Label>
          <Input placeholder="Honda Civic" value={data.vehicle} onChange={(e) => set('vehicle', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Placa</Label>
          <Input placeholder="ABC-1234" value={data.plate} onChange={(e) => set('plate', e.target.value)} />
        </div>
      </div>
      <div className="space-y-3">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-input"
            checked={data.pets}
            onChange={(e) => set('pets', e.target.checked)}
          />
          <span className="text-sm">Tengo mascotas</span>
        </label>
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-input"
            checked={data.smoker}
            onChange={(e) => set('smoker', e.target.checked)}
          />
          <span className="text-sm">Soy fumador/a</span>
        </label>
      </div>
      <div className="rounded-lg bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        Toda la información proporcionada es confidencial y será utilizada únicamente para el proceso de selección. Al enviar este formulario aceptas nuestra política de privacidad.
      </div>
    </div>
  );
}

// ── Stepper ────────────────────────────────────────────────────────────────────

function Stepper({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-1.5 mb-6">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`h-1.5 flex-1 rounded-full transition-colors ${i <= current ? 'bg-primary' : 'bg-muted'}`}
        />
      ))}
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function SolicitudPage() {
  const { companyId } = useParams<{ companyId: string }>();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<ApplyFormData>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ id: string; status: string } | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  function set(k: keyof ApplyFormData, v: string | boolean) {
    setForm((prev) => ({ ...prev, [k]: v }));
  }

  const isFirstStep = step === 0;
  const isLastStep = step === STEPS.length - 1;

  function canAdvance() {
    if (step === 0) return form.first_name.trim() !== '' && form.last_name.trim() !== '';
    return true;
  }

  async function submit() {
    setSubmitting(true);
    setApiError(null);
    try {
      const payload: Record<string, unknown> = {
        company_id: companyId,
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        source: 'WEB_FORM',
        pets: form.pets,
        smoker: form.smoker,
      };
      if (form.email) payload.email = form.email;
      if (form.phone) payload.phone = form.phone;
      if (form.dob) payload.dob = form.dob;
      if (form.employer) payload.employer = form.employer;
      if (form.job_title) payload.job_title = form.job_title;
      if (form.tenure_months) payload.tenure_months = Number(form.tenure_months);
      if (form.monthly_income) payload.monthly_income = Number(form.monthly_income);
      if (form.desired_move_in) payload.desired_move_in = form.desired_move_in;
      if (form.stay_duration_months) payload.stay_duration_months = Number(form.stay_duration_months);
      if (form.move_reason) payload.move_reason = form.move_reason;
      if (form.vehicle) payload.vehicle = form.vehicle;
      if (form.plate) payload.plate = form.plate;

      const data = await apiClient.post<{ id: string; status: string }>('/apply', payload);
      setResult(data);
    } catch (e) {
      setApiError(e instanceof ApiError ? e.message : 'Error al enviar la solicitud');
    } finally {
      setSubmitting(false);
    }
  }

  // ── Success ──
  if (result) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4">
        <Card className="w-full max-w-md shadow-lg">
          <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
              <CheckCircle className="h-8 w-8" />
            </div>
            <div>
              <h2 className="text-xl font-bold">¡Solicitud recibida!</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Tu solicitud fue registrada exitosamente. El equipo revisará tu información y se pondrá en contacto contigo en breve.
              </p>
            </div>
            <p className="rounded-lg bg-muted px-3 py-1.5 font-mono text-xs text-muted-foreground">
              Folio: {result.id.slice(0, 8).toUpperCase()}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-start justify-center bg-muted/30 px-4 py-10">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-[14px] bg-primary text-primary-foreground">
            <Building2 className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold">Solicitud de residencia</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Completa el formulario y nos contactaremos contigo
          </p>
        </div>

        <Card className="shadow-sm">
          <CardContent className="p-6">
            {/* Step label */}
            <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-semibold">{STEPS[step].label}</span>
              <span>Paso {step + 1} de {STEPS.length}</span>
            </div>

            <Stepper current={step} total={STEPS.length} />

            {/* Current step */}
            {step === 0 && <StepPersonal data={form} set={set} />}
            {step === 1 && <StepLaboral data={form} set={set} />}
            {step === 2 && <StepPreferencias data={form} set={set} />}
            {step === 3 && <StepAdicional data={form} set={set} />}

            {/* Error */}
            {apiError && (
              <div className="mt-4 flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {apiError}
              </div>
            )}

            {/* Navigation */}
            <div className="mt-6 flex items-center justify-between gap-3">
              <Button
                variant="outline"
                onClick={() => setStep((s) => s - 1)}
                disabled={isFirstStep}
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Anterior
              </Button>
              {isLastStep ? (
                <Button disabled={submitting} onClick={submit} className="flex-1">
                  {submitting ? 'Enviando…' : 'Enviar solicitud'}
                </Button>
              ) : (
                <Button
                  disabled={!canAdvance()}
                  onClick={() => setStep((s) => s + 1)}
                  className="flex-1"
                >
                  Siguiente
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          ¿Ya tienes cuenta? <a href="/login" className="underline">Inicia sesión</a>
        </p>
      </div>
    </div>
  );
}
