'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft, Plus, Trash2, Save, TrendingUp, Package,
  CheckCircle2, XCircle, AlertCircle, Clock,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ListSkeleton, ErrorState } from '@/components/data/query-states';
import {
  useEvaluation, useCatalog,
  useUpdateEvaluation, useSaveLineItems, useDeleteEvaluation,
} from '@/features/evaluations/hooks';
import { formatMoney } from '@/lib/utils';
import { computeROI } from '@/types/evaluations';
import type { CatalogItem, LineItem, PropertyEvaluation } from '@/types/evaluations';
import { ApiError } from '@/lib/api-client';

// ─── Status ────────────────────────────────────────────────────────────────

const STATUS_OPTIONS: { value: PropertyEvaluation['status']; label: string }[] = [
  { value: 'DRAFT',      label: 'Borrador' },
  { value: 'VIABLE',     label: 'Viable' },
  { value: 'NOT_VIABLE', label: 'No Viable' },
  { value: 'ACQUIRED',   label: 'Adquirida' },
  { value: 'DISCARDED',  label: 'Descartada' },
];

const STATUS_ICON: Record<PropertyEvaluation['status'], React.ReactNode> = {
  DRAFT:      <Clock className="h-4 w-4" />,
  VIABLE:     <CheckCircle2 className="h-4 w-4 text-green-500" />,
  NOT_VIABLE: <XCircle className="h-4 w-4 text-red-500" />,
  ACQUIRED:   <CheckCircle2 className="h-4 w-4 text-blue-500" />,
  DISCARDED:  <AlertCircle className="h-4 w-4 text-muted-foreground" />,
};

// ─── Detail form schema ─────────────────────────────────────────────────────

const evalSchema = z.object({
  name:                           z.string().min(1),
  address:                        z.string().optional(),
  city:                           z.string().optional(),
  asking_price:                   z.coerce.number().positive().optional().or(z.literal('')),
  negotiated_price:               z.coerce.number().positive().optional().or(z.literal('')),
  closing_costs_pct:              z.coerce.number().min(0).max(20),
  num_rooms:                      z.coerce.number().int().min(1),
  sqm_total:                      z.coerce.number().positive().optional().or(z.literal('')),
  expected_monthly_rent_per_room: z.coerce.number().positive().optional().or(z.literal('')),
  expected_occupancy_pct:         z.coerce.number().min(0).max(100),
  monthly_opex_estimate:          z.coerce.number().min(0),
  notes:                          z.string().optional(),
  status:                         z.enum(['DRAFT','VIABLE','NOT_VIABLE','ACQUIRED','DISCARDED']),
});

type EvalForm = z.infer<typeof evalSchema>;

// ─── ROI Card ───────────────────────────────────────────────────────────────

function ROICard({ ev, renovationCost }: { ev: PropertyEvaluation; renovationCost: number }) {
  const roi = computeROI({ ...ev, renovation_cost: renovationCost }, renovationCost);

  if (!roi) {
    return (
      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><TrendingUp className="h-4 w-4" />Análisis ROI</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Ingresa precio de compra y renta mensual esperada para ver el análisis.
          </p>
        </CardContent>
      </Card>
    );
  }

  const fmt = (n: number) => formatMoney(n, 'CRC');
  const rows: { label: string; value: string; bold?: boolean; color?: string }[] = [
    { label: 'Precio de compra',      value: fmt(roi.purchase_price) },
    { label: 'Costos de cierre',      value: fmt(roi.closing_costs) },
    { label: 'Remodelación',          value: fmt(roi.renovation_cost) },
    { label: 'Inversión total',       value: fmt(roi.total_investment), bold: true },
    { label: 'Ingreso bruto mensual', value: fmt(roi.monthly_gross_income) },
    { label: 'NOI anual',             value: fmt(roi.annual_noi), bold: true },
    { label: 'Flujo caja mensual',    value: fmt(roi.monthly_cash_flow) },
    {
      label: 'Cap Rate',
      value: `${roi.cap_rate.toFixed(2)}%`,
      bold: true,
      color: roi.verdict_color,
    },
    {
      label: 'Recuperación',
      value: isFinite(roi.payback_years) ? `${roi.payback_years.toFixed(1)} años` : '∞',
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center justify-between">
          <span className="flex items-center gap-2"><TrendingUp className="h-4 w-4" />Análisis ROI</span>
          <Badge
            style={{ backgroundColor: roi.verdict_color + '22', color: roi.verdict_color, border: `1px solid ${roi.verdict_color}44` }}
          >
            {roi.verdict}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1.5">
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between text-sm">
            <span className="text-muted-foreground">{r.label}</span>
            <span
              className={r.bold ? 'font-semibold' : ''}
              style={r.color ? { color: r.color } : undefined}
            >
              {r.value}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

// ─── Line items editor ──────────────────────────────────────────────────────

interface EditableLineItem {
  id?: string;
  catalog_item_id: string | null;
  category: string;
  description: string;
  unit: string;
  unit_price: number;
  quantity: number;
  notes: string;
}

const CATEGORIES = [
  'CARPINTERÍA','BAÑOS','COCINA','PISOS','PINTURA',
  'PLOMERÍA','ELECTRICIDAD','JARDINERÍA','VARIOS',
];

function LineItemsEditor({
  evaluationId,
  initialItems,
  catalog,
}: {
  evaluationId: string;
  initialItems: LineItem[];
  catalog: CatalogItem[];
}) {
  const saveLineItems = useSaveLineItems(evaluationId);
  const [items, setItems] = useState<EditableLineItem[]>(() =>
    initialItems.map((i) => ({
      id: i.id,
      catalog_item_id: i.catalog_item_id,
      category: i.category,
      description: i.description,
      unit: i.unit,
      unit_price: Number(i.unit_price),
      quantity: Number(i.quantity),
      notes: i.notes ?? '',
    })),
  );
  const [selectedCatalogId, setSelectedCatalogId] = useState('');

  const byCategory = useMemo(() => {
    const map: Record<string, CatalogItem[]> = {};
    for (const c of catalog) {
      (map[c.category] ??= []).push(c);
    }
    return map;
  }, [catalog]);

  const addFromCatalog = () => {
    const ci = catalog.find((c) => c.id === selectedCatalogId);
    if (!ci) return;
    setItems((prev) => [
      ...prev,
      { catalog_item_id: ci.id, category: ci.category, description: ci.description,
        unit: ci.unit, unit_price: Number(ci.unit_price), quantity: 1, notes: '' },
    ]);
    setSelectedCatalogId('');
  };

  const addCustom = () => {
    setItems((prev) => [...prev, {
      catalog_item_id: null, category: 'VARIOS', description: '', unit: 'unidad',
      unit_price: 0, quantity: 1, notes: '',
    }]);
  };

  const update = (idx: number, key: keyof EditableLineItem, value: string | number | null) => {
    setItems((prev) => prev.map((it, i) => i === idx ? { ...it, [key]: value } : it));
  };

  const remove = (idx: number) => setItems((prev) => prev.filter((_, i) => i !== idx));

  const save = () => saveLineItems.mutate(
    items.map((it, i) => ({ ...it, sort_order: i })),
  );

  const total = items.reduce((s, it) => s + it.unit_price * it.quantity, 0);

  return (
    <div className="space-y-4">
      {/* Add from catalog */}
      <div className="flex gap-2">
        <Select value={selectedCatalogId} onValueChange={setSelectedCatalogId}>
          <SelectTrigger className="flex-1">
            <SelectValue placeholder="Agregar ítem del catálogo…" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(byCategory).map(([cat, items]) => (
              <div key={cat}>
                <div className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  {cat}
                </div>
                {items.map((ci) => (
                  <SelectItem key={ci.id} value={ci.id}>
                    {ci.description} — {formatMoney(ci.unit_price, 'CRC')}/{ci.unit}
                  </SelectItem>
                ))}
              </div>
            ))}
          </SelectContent>
        </Select>
        <Button type="button" size="sm" onClick={addFromCatalog} disabled={!selectedCatalogId}>
          <Plus className="h-4 w-4" />
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={addCustom}>
          Personalizado
        </Button>
      </div>

      {/* Items list */}
      {items.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-4">
          Sin ítems. Agrega desde el catálogo o crea uno personalizado.
        </p>
      )}

      {items.map((item, idx) => (
        <div key={idx} className="grid grid-cols-[1fr_1fr_120px_100px_80px_auto] gap-2 items-end text-sm">
          <div className="space-y-1 col-span-2">
            <Label className="text-xs">Descripción</Label>
            <Input
              value={item.description}
              onChange={(e) => update(idx, 'description', e.target.value)}
              placeholder="Descripción del trabajo"
              className="h-8"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Unidad</Label>
            <Input
              value={item.unit}
              onChange={(e) => update(idx, 'unit', e.target.value)}
              className="h-8"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Precio unit.</Label>
            <Input
              type="number"
              value={item.unit_price}
              onChange={(e) => update(idx, 'unit_price', Number(e.target.value))}
              className="h-8"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Cant.</Label>
            <Input
              type="number"
              step="0.5"
              min="0"
              value={item.quantity}
              onChange={(e) => update(idx, 'quantity', Number(e.target.value))}
              className="h-8"
            />
          </div>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-8 w-8 self-end text-destructive"
            onClick={() => remove(idx)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>

          {/* Subtotal */}
          <div className="col-span-6 text-right text-xs text-muted-foreground -mt-1 pr-10">
            Subtotal: <span className="font-medium text-foreground">{formatMoney(item.unit_price * item.quantity, 'CRC')}</span>
          </div>
          {idx < items.length - 1 && <div className="col-span-6 border-t my-1" />}
        </div>
      ))}

      {items.length > 0 && (
        <div className="flex items-center justify-between pt-2 border-t">
          <span className="font-semibold">Total remodelación</span>
          <span className="font-semibold text-base">{formatMoney(total, 'CRC')}</span>
        </div>
      )}

      <div className="flex justify-end">
        <Button
          type="button"
          size="sm"
          onClick={save}
          disabled={saveLineItems.isPending}
        >
          <Save className="mr-2 h-4 w-4" />
          {saveLineItems.isPending ? 'Guardando…' : 'Guardar ítems'}
        </Button>
      </div>

      {saveLineItems.isError && (
        <p className="text-sm text-destructive">
          {saveLineItems.error instanceof ApiError ? saveLineItems.error.message : 'Error al guardar'}
        </p>
      )}
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function EvaluationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { data: ev, isLoading, isError, error } = useEvaluation(id);
  const { data: catalog = [] } = useCatalog();
  const updateEvaluation = useUpdateEvaluation(id);
  const deleteEvaluation = useDeleteEvaluation();

  const { register, handleSubmit, reset, watch, setValue, formState: { isDirty } } = useForm<EvalForm>({
    resolver: zodResolver(evalSchema),
  });

  useEffect(() => {
    if (!ev) return;
    reset({
      name:                           ev.name,
      address:                        ev.address ?? '',
      city:                           ev.city ?? '',
      asking_price:                   ev.asking_price ?? '',
      negotiated_price:               ev.negotiated_price ?? '',
      closing_costs_pct:              ev.closing_costs_pct,
      num_rooms:                      ev.num_rooms,
      sqm_total:                      ev.sqm_total ?? '',
      expected_monthly_rent_per_room: ev.expected_monthly_rent_per_room ?? '',
      expected_occupancy_pct:         ev.expected_occupancy_pct,
      monthly_opex_estimate:          ev.monthly_opex_estimate,
      notes:                          ev.notes ?? '',
      status:                         ev.status,
    });
  }, [ev, reset]);

  const onSave = handleSubmit((values) => {
    updateEvaluation.mutate({
      name:                           values.name,
      address:                        values.address || undefined,
      city:                           values.city || undefined,
      asking_price:                   values.asking_price ? Number(values.asking_price) : undefined,
      negotiated_price:               values.negotiated_price ? Number(values.negotiated_price) : undefined,
      closing_costs_pct:              values.closing_costs_pct,
      num_rooms:                      values.num_rooms,
      sqm_total:                      values.sqm_total ? Number(values.sqm_total) : undefined,
      expected_monthly_rent_per_room: values.expected_monthly_rent_per_room ? Number(values.expected_monthly_rent_per_room) : undefined,
      expected_occupancy_pct:         values.expected_occupancy_pct,
      monthly_opex_estimate:          values.monthly_opex_estimate,
      notes:                          values.notes || undefined,
      status:                         values.status,
    });
  });

  const handleDelete = () => {
    if (!confirm('¿Eliminar esta evaluación? Esta acción no se puede deshacer.')) return;
    deleteEvaluation.mutate(id, { onSuccess: () => router.push('/admin/evaluations') });
  };

  // Live form values for real-time ROI
  const formValues = watch();
  const lineItemTotal = (ev?.line_items ?? []).reduce((s, i) => s + Number(i.subtotal), 0);
  const liveEv: PropertyEvaluation | null = ev
    ? {
        ...ev,
        asking_price:                   formValues.asking_price ? Number(formValues.asking_price) : ev.asking_price,
        negotiated_price:               formValues.negotiated_price ? Number(formValues.negotiated_price) : ev.negotiated_price,
        closing_costs_pct:              formValues.closing_costs_pct ?? ev.closing_costs_pct,
        num_rooms:                      formValues.num_rooms ?? ev.num_rooms,
        expected_monthly_rent_per_room: formValues.expected_monthly_rent_per_room ? Number(formValues.expected_monthly_rent_per_room) : ev.expected_monthly_rent_per_room,
        expected_occupancy_pct:         formValues.expected_occupancy_pct ?? ev.expected_occupancy_pct,
        monthly_opex_estimate:          formValues.monthly_opex_estimate ?? ev.monthly_opex_estimate,
      }
    : null;

  if (isLoading) return <ListSkeleton />;
  if (isError)   return <ErrorState error={error} onRetry={() => router.push('/admin/evaluations')} />;
  if (!ev)       return null;

  return (
    <div>
      <PageHeader
        title={ev.name}
        description={[ev.address, ev.city].filter(Boolean).join(', ') || 'Evaluación de propiedad'}
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => router.push('/admin/evaluations')}>
              <ArrowLeft className="mr-2 h-4 w-4" />Volver
            </Button>
            <Button size="sm" variant="destructive" onClick={handleDelete} disabled={deleteEvaluation.isPending}>
              Eliminar
            </Button>
            <Button size="sm" onClick={onSave} disabled={updateEvaluation.isPending || !isDirty}>
              <Save className="mr-2 h-4 w-4" />
              {updateEvaluation.isPending ? 'Guardando…' : 'Guardar cambios'}
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* LEFT — form + line items */}
        <div className="space-y-6">

          {/* General info */}
          <Card>
            <CardHeader><CardTitle className="text-base">Información General</CardTitle></CardHeader>
            <CardContent>
              <form className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 space-y-2">
                    <Label htmlFor="name">Nombre</Label>
                    <Input id="name" {...register('name')} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address">Dirección</Label>
                    <Input id="address" {...register('address')} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city">Ciudad</Label>
                    <Input id="city" {...register('city')} />
                  </div>
                </div>

                <div className="border-t" />

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="asking_price">Precio pedido (CRC)</Label>
                    <Input id="asking_price" type="number" step="1000" {...register('asking_price')} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="negotiated_price">Precio negociado (CRC)</Label>
                    <Input id="negotiated_price" type="number" step="1000" {...register('negotiated_price')} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="closing_costs_pct">Costos cierre (%)</Label>
                    <Input id="closing_costs_pct" type="number" step="0.1" {...register('closing_costs_pct')} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="num_rooms">N° cuartos</Label>
                    <Input id="num_rooms" type="number" min={1} {...register('num_rooms')} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sqm_total">Área total (m²)</Label>
                    <Input id="sqm_total" type="number" step="1" {...register('sqm_total')} />
                  </div>
                </div>

                <div className="border-t" />

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="expected_monthly_rent_per_room">Renta mensual / cuarto (CRC)</Label>
                    <Input id="expected_monthly_rent_per_room" type="number" step="1000" {...register('expected_monthly_rent_per_room')} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="expected_occupancy_pct">Ocupación esperada (%)</Label>
                    <Input id="expected_occupancy_pct" type="number" step="1" min={0} max={100} {...register('expected_occupancy_pct')} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="monthly_opex_estimate">OPEX mensual estimado (CRC)</Label>
                    <Input id="monthly_opex_estimate" type="number" step="1000" {...register('monthly_opex_estimate')} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="status">Estado</Label>
                    <Select
                      value={watch('status')}
                      onValueChange={(v) => setValue('status', v as PropertyEvaluation['status'], { shouldDirty: true })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_OPTIONS.map((s) => (
                          <SelectItem key={s.value} value={s.value}>
                            <span className="flex items-center gap-2">
                              {STATUS_ICON[s.value]} {s.label}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notas</Label>
                  <Input id="notes" placeholder="Observaciones adicionales…" {...register('notes')} />
                </div>

                {updateEvaluation.isError && (
                  <p className="text-sm text-destructive">
                    {updateEvaluation.error instanceof ApiError ? updateEvaluation.error.message : 'Error al guardar'}
                  </p>
                )}
              </form>
            </CardContent>
          </Card>

          {/* Line items */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Package className="h-4 w-4" />Presupuesto de Remodelación
              </CardTitle>
            </CardHeader>
            <CardContent>
              <LineItemsEditor
                evaluationId={id}
                initialItems={ev.line_items ?? []}
                catalog={catalog}
              />
            </CardContent>
          </Card>
        </div>

        {/* RIGHT — ROI calculator */}
        <div className="space-y-4">
          {liveEv && <ROICard ev={liveEv} renovationCost={lineItemTotal} />}

          {/* Catalog preview */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">
                Precios de referencia (CRC)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {CATEGORIES.map((cat) => {
                const catItems = catalog.filter((c) => c.category === cat);
                if (!catItems.length) return null;
                return (
                  <div key={cat}>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">{cat}</p>
                    {catItems.slice(0, 3).map((ci) => (
                      <div key={ci.id} className="flex justify-between text-xs py-0.5">
                        <span className="text-muted-foreground truncate mr-2">{ci.description}</span>
                        <span className="shrink-0">{formatMoney(ci.unit_price, 'CRC')}/{ci.unit}</span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
