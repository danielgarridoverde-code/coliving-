'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Home, DollarSign, CreditCard, Zap, Users,
  ClipboardList, BarChart3, ChevronRight, ChevronDown,
  Plus, Trash2, Camera, Send, AlertTriangle, CheckCircle,
  Building2, Wrench, Save, Edit2,
} from 'lucide-react';
import {
  useAcquisition, useUpdateAcquisition, useUpsertFinancing,
  useUpsertUtilities, useUpsertOpex, useUpsertMobileHomePark,
  useCreateZone, useDeleteZone, useCreateItem, useUpdateItem, useDeleteItem,
  useContractors, useCreateContractor, useCreateQuote, useUpdateQuote,
} from '@/features/acquisitions/hooks';
import {
  computeFinancials, ZONE_LABELS, CONDITION_COLORS, DECISION_COLORS,
  LOAN_LABELS, STATUS_LABELS,
} from '@/features/acquisitions/types';
import type {
  Acquisition, AcquisitionType, ZoneType, InspectionCondition, InspectionSeverity,
  LoanType, Decision,
} from '@/features/acquisitions/types';

const TABS = [
  { id: 'property', label: 'Propiedad', icon: Home },
  { id: 'financing', label: 'Financiamiento', icon: CreditCard },
  { id: 'costs', label: 'Gastos', icon: Zap },
  { id: 'coliving', label: 'Coliving', icon: Users },
  { id: 'inspection', label: 'Inspección', icon: ClipboardList },
  { id: 'analysis', label: 'Análisis', icon: BarChart3 },
] as const;

type TabId = (typeof TABS)[number]['id'];

// ─── Section: Propiedad ───────────────────────────────────────────────────────
function PropertyTab({ acq }: { acq: Acquisition }) {
  const update = useUpdateAcquisition(acq.id);
  const [form, setForm] = useState({
    name: acq.name,
    acquisition_type: acq.acquisition_type,
    address: acq.address ?? '',
    city: acq.city ?? '',
    state_region: acq.state_region ?? '',
    zip: acq.zip ?? '',
    year_built: acq.year_built?.toString() ?? '',
    lot_size_sqft: acq.lot_size_sqft?.toString() ?? '',
    built_area_sqft: acq.built_area_sqft?.toString() ?? '',
    current_bedrooms: acq.current_bedrooms?.toString() ?? '',
    current_bathrooms: acq.current_bathrooms?.toString() ?? '',
    has_garage: acq.has_garage,
    has_basement: acq.has_basement,
    has_hoa: acq.has_hoa,
    hoa_monthly: acq.hoa_monthly?.toString() ?? '',
    annual_taxes: acq.annual_taxes?.toString() ?? '',
    annual_insurance_estimate: acq.annual_insurance_estimate?.toString() ?? '',
    asking_price: acq.asking_price?.toString() ?? '',
    negotiated_price: acq.negotiated_price?.toString() ?? '',
    arv: acq.arv?.toString() ?? '',
    closing_costs_pct: acq.closing_costs_pct?.toString() ?? '3.5',
    inspection_cost: acq.inspection_cost?.toString() ?? '',
    appraisal_cost: acq.appraisal_cost?.toString() ?? '',
    permit_costs: acq.permit_costs?.toString() ?? '',
    legal_costs: acq.legal_costs?.toString() ?? '',
    notes: acq.notes ?? '',
    status: acq.status,
  });

  const num = (v: string) => v ? Number(v) : undefined;

  const handleSave = () => {
    update.mutate({
      name: form.name,
      acquisition_type: form.acquisition_type as AcquisitionType,
      status: form.status as Acquisition['status'],
      address: form.address || undefined,
      city: form.city || undefined,
      state_region: form.state_region || undefined,
      zip: form.zip || undefined,
      year_built: num(form.year_built),
      lot_size_sqft: num(form.lot_size_sqft),
      built_area_sqft: num(form.built_area_sqft),
      current_bedrooms: num(form.current_bedrooms),
      current_bathrooms: num(form.current_bathrooms),
      has_garage: form.has_garage,
      has_basement: form.has_basement,
      has_hoa: form.has_hoa,
      hoa_monthly: form.has_hoa ? num(form.hoa_monthly) : undefined,
      annual_taxes: num(form.annual_taxes),
      annual_insurance_estimate: num(form.annual_insurance_estimate),
      asking_price: num(form.asking_price),
      negotiated_price: num(form.negotiated_price),
      arv: num(form.arv),
      closing_costs_pct: num(form.closing_costs_pct),
      inspection_cost: num(form.inspection_cost),
      appraisal_cost: num(form.appraisal_cost),
      permit_costs: num(form.permit_costs),
      legal_costs: num(form.legal_costs),
      notes: form.notes || undefined,
    });
  };

  const inp = 'w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm';
  const lbl = 'text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block';
  const row = 'grid grid-cols-2 gap-3';

  return (
    <div className="space-y-6">
      {/* Basic */}
      <section>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Información básica</h3>
        <div className="space-y-3">
          <div className={row}>
            <div>
              <label className={lbl}>Nombre / referencia *</label>
              <input className={inp} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className={lbl}>Tipo</label>
              <select className={inp} value={form.acquisition_type} onChange={e => setForm(f => ({ ...f, acquisition_type: e.target.value as AcquisitionType }))}>
                <option value="CASA">Casa</option>
                <option value="MOBILE_HOME">Mobile Home</option>
                <option value="MULTIFAMILY">Multifamiliar</option>
                <option value="OTRO">Otro</option>
              </select>
            </div>
          </div>
          <div>
            <label className={lbl}>Dirección</label>
            <input className={inp} value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="Calle, número, barrio" />
          </div>
          <div className={row}>
            <div>
              <label className={lbl}>Ciudad</label>
              <input className={inp} value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
            </div>
            <div>
              <label className={lbl}>Estado / Provincia</label>
              <input className={inp} value={form.state_region} onChange={e => setForm(f => ({ ...f, state_region: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className={lbl}>Estado del expediente</label>
            <select className={inp} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as Acquisition['status'] }))}>
              {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
        </div>
      </section>

      {/* Physical */}
      <section>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Características físicas</h3>
        <div className="space-y-3">
          <div className={row}>
            <div><label className={lbl}>Año construida</label><input type="number" className={inp} value={form.year_built} onChange={e => setForm(f => ({ ...f, year_built: e.target.value }))} placeholder="2005" /></div>
            <div><label className={lbl}>Área construida (sqft)</label><input type="number" className={inp} value={form.built_area_sqft} onChange={e => setForm(f => ({ ...f, built_area_sqft: e.target.value }))} /></div>
          </div>
          <div className={row}>
            <div><label className={lbl}>Terreno (sqft)</label><input type="number" className={inp} value={form.lot_size_sqft} onChange={e => setForm(f => ({ ...f, lot_size_sqft: e.target.value }))} /></div>
            <div></div>
          </div>
          <div className={row}>
            <div><label className={lbl}>Cuartos actuales</label><input type="number" className={inp} value={form.current_bedrooms} onChange={e => setForm(f => ({ ...f, current_bedrooms: e.target.value }))} /></div>
            <div><label className={lbl}>Baños actuales</label><input type="number" step="0.5" className={inp} value={form.current_bathrooms} onChange={e => setForm(f => ({ ...f, current_bathrooms: e.target.value }))} /></div>
          </div>
          <div className="flex gap-4">
            {[['has_garage', 'Garaje'], ['has_basement', 'Sótano'], ['has_hoa', 'HOA']].map(([k, lbl2]) => (
              <label key={k} className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={(form as any)[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.checked }))} className="w-4 h-4 rounded" />
                {lbl2}
              </label>
            ))}
          </div>
          {form.has_hoa && (
            <div><label className={lbl}>HOA mensual ($)</label><input type="number" className={inp} value={form.hoa_monthly} onChange={e => setForm(f => ({ ...f, hoa_monthly: e.target.value }))} /></div>
          )}
        </div>
      </section>

      {/* Pricing */}
      <section>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Precios y costos de compra</h3>
        <div className="space-y-3">
          <div className={row}>
            <div><label className={lbl}>Precio pedido ($)</label><input type="number" className={inp} value={form.asking_price} onChange={e => setForm(f => ({ ...f, asking_price: e.target.value }))} /></div>
            <div><label className={lbl}>Precio negociado ($)</label><input type="number" className={inp} value={form.negotiated_price} onChange={e => setForm(f => ({ ...f, negotiated_price: e.target.value }))} /></div>
          </div>
          <div className={row}>
            <div><label className={lbl}>ARV - Valor post-remo ($)</label><input type="number" className={inp} value={form.arv} onChange={e => setForm(f => ({ ...f, arv: e.target.value }))} /></div>
            <div><label className={lbl}>Gastos de cierre (%)</label><input type="number" step="0.1" className={inp} value={form.closing_costs_pct} onChange={e => setForm(f => ({ ...f, closing_costs_pct: e.target.value }))} /></div>
          </div>
          <div className={row}>
            <div><label className={lbl}>Inspección ($)</label><input type="number" className={inp} value={form.inspection_cost} onChange={e => setForm(f => ({ ...f, inspection_cost: e.target.value }))} /></div>
            <div><label className={lbl}>Tasación / appraisal ($)</label><input type="number" className={inp} value={form.appraisal_cost} onChange={e => setForm(f => ({ ...f, appraisal_cost: e.target.value }))} /></div>
          </div>
          <div className={row}>
            <div><label className={lbl}>Impuestos anuales ($)</label><input type="number" className={inp} value={form.annual_taxes} onChange={e => setForm(f => ({ ...f, annual_taxes: e.target.value }))} /></div>
            <div><label className={lbl}>Seguro anual estimado ($)</label><input type="number" className={inp} value={form.annual_insurance_estimate} onChange={e => setForm(f => ({ ...f, annual_insurance_estimate: e.target.value }))} /></div>
          </div>
        </div>
      </section>

      <div>
        <label className={lbl}>Notas</label>
        <textarea rows={3} className={inp} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
      </div>

      <button
        onClick={handleSave}
        disabled={update.isPending}
        className="w-full py-2.5 bg-blue-600 text-white rounded-xl font-medium text-sm disabled:opacity-50 flex items-center justify-center gap-2"
      >
        <Save className="w-4 h-4" />
        {update.isPending ? 'Guardando...' : 'Guardar cambios'}
      </button>
    </div>
  );
}

// ─── Section: Financiamiento ──────────────────────────────────────────────────
function FinancingTab({ acq }: { acq: Acquisition }) {
  const upsert = useUpsertFinancing(acq.id);
  const f = acq.financing;
  const [form, setForm] = useState({
    loan_type: f?.loan_type ?? 'CONVENTIONAL',
    down_payment_pct: f?.down_payment_pct?.toString() ?? '20',
    interest_rate: f?.interest_rate?.toString() ?? '',
    term_months: f?.term_months?.toString() ?? '360',
    monthly_pmi: f?.monthly_pmi?.toString() ?? '',
    origination_fee_pct: f?.origination_fee_pct?.toString() ?? '0',
    seller_concessions: f?.seller_concessions?.toString() ?? '0',
    notes: f?.notes ?? '',
  });
  const inp = 'w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm';
  const lbl = 'text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block';
  const row = 'grid grid-cols-2 gap-3';
  const num = (v: string) => v ? Number(v) : undefined;

  const price = Number(acq.negotiated_price ?? acq.asking_price ?? 0);
  const downAmt = price * (Number(form.down_payment_pct) / 100);
  const loanAmt = price - downAmt;
  const rate = Number(form.interest_rate) / 100 / 12;
  const n = Number(form.term_months);
  const monthlyPI = (form.loan_type === 'CASH' || !rate) ? 0
    : (loanAmt * rate * Math.pow(1 + rate, n)) / (Math.pow(1 + rate, n) - 1);

  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Tipo de préstamo</h3>
        <div className="space-y-3">
          <div>
            <label className={lbl}>Financiamiento</label>
            <select className={inp} value={form.loan_type} onChange={e => setForm(f => ({ ...f, loan_type: e.target.value as LoanType }))}>
              {Object.entries(LOAN_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          {form.loan_type !== 'CASH' && (
            <>
              <div className={row}>
                <div><label className={lbl}>Enganche (%)</label><input type="number" step="0.5" className={inp} value={form.down_payment_pct} onChange={e => setForm(f => ({ ...f, down_payment_pct: e.target.value }))} /></div>
                <div><label className={lbl}>Tasa de interés anual (%)</label><input type="number" step="0.01" className={inp} value={form.interest_rate} onChange={e => setForm(f => ({ ...f, interest_rate: e.target.value }))} placeholder="6.5" /></div>
              </div>
              <div className={row}>
                <div>
                  <label className={lbl}>Plazo</label>
                  <select className={inp} value={form.term_months} onChange={e => setForm(f => ({ ...f, term_months: e.target.value }))}>
                    <option value="360">30 años</option>
                    <option value="240">20 años</option>
                    <option value="180">15 años</option>
                    <option value="120">10 años</option>
                  </select>
                </div>
                <div><label className={lbl}>PMI / MIP mensual ($)</label><input type="number" className={inp} value={form.monthly_pmi} onChange={e => setForm(f => ({ ...f, monthly_pmi: e.target.value }))} placeholder="0" /></div>
              </div>
              <div className={row}>
                <div><label className={lbl}>Origination fee (%)</label><input type="number" step="0.1" className={inp} value={form.origination_fee_pct} onChange={e => setForm(f => ({ ...f, origination_fee_pct: e.target.value }))} /></div>
                <div><label className={lbl}>Concesiones del vendedor ($)</label><input type="number" className={inp} value={form.seller_concessions} onChange={e => setForm(f => ({ ...f, seller_concessions: e.target.value }))} /></div>
              </div>
            </>
          )}
        </div>
      </section>

      {price > 0 && form.loan_type !== 'CASH' && (
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 space-y-2">
          <h4 className="text-xs font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wide">Resumen del préstamo</h4>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <span className="text-gray-500">Enganche:</span><span className="font-medium">${downAmt.toLocaleString('en', { maximumFractionDigits: 0 })}</span>
            <span className="text-gray-500">Monto prestado:</span><span className="font-medium">${loanAmt.toLocaleString('en', { maximumFractionDigits: 0 })}</span>
            {monthlyPI > 0 && <><span className="text-gray-500">Cuota P&I:</span><span className="font-medium">${monthlyPI.toFixed(2)}/mes</span></>}
            {Number(form.monthly_pmi) > 0 && <><span className="text-gray-500">PMI/MIP:</span><span className="font-medium">${form.monthly_pmi}/mes</span></>}
          </div>
        </div>
      )}

      <div>
        <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">Notas</label>
        <textarea rows={2} className={inp} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
      </div>

      <button
        onClick={() => upsert.mutate({ loan_type: form.loan_type as LoanType, down_payment_pct: num(form.down_payment_pct), interest_rate: num(form.interest_rate), term_months: num(form.term_months), monthly_pmi: num(form.monthly_pmi), origination_fee_pct: num(form.origination_fee_pct), seller_concessions: num(form.seller_concessions), notes: form.notes || undefined })}
        disabled={upsert.isPending}
        className="w-full py-2.5 bg-blue-600 text-white rounded-xl font-medium text-sm disabled:opacity-50 flex items-center justify-center gap-2"
      >
        <Save className="w-4 h-4" />
        {upsert.isPending ? 'Guardando...' : 'Guardar financiamiento'}
      </button>
    </div>
  );
}

// ─── Section: Gastos (utilities + opex) ──────────────────────────────────────
function CostsTab({ acq }: { acq: Acquisition }) {
  const upsertUtil = useUpsertUtilities(acq.id);
  const upsertOpex = useUpsertOpex(acq.id);
  const upsertMH = useUpsertMobileHomePark(acq.id);
  const u = acq.utilities;
  const o = acq.opex;
  const mh = acq.mobile_home_park;
  const inp = 'w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm';
  const lbl = 'text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block';

  const [util, setUtil] = useState({
    water_monthly: u?.water_monthly?.toString() ?? '0',
    electricity_monthly: u?.electricity_monthly?.toString() ?? '0',
    gas_monthly: u?.gas_monthly?.toString() ?? '0',
    internet_monthly: u?.internet_monthly?.toString() ?? '0',
    trash_monthly: u?.trash_monthly?.toString() ?? '0',
    sewage_monthly: u?.sewage_monthly?.toString() ?? '0',
  });
  const [opex, setOpex] = useState({
    landscaping_monthly: o?.landscaping_monthly?.toString() ?? '0',
    pest_control_monthly: o?.pest_control_monthly?.toString() ?? '0',
    cleaning_monthly: o?.cleaning_monthly?.toString() ?? '0',
    maintenance_monthly: o?.maintenance_monthly?.toString() ?? '0',
    capex_reserve_pct: o?.capex_reserve_pct?.toString() ?? '5',
    vacancy_rate_pct: o?.vacancy_rate_pct?.toString() ?? '10',
    appreciation_annual_pct: o?.appreciation_annual_pct?.toString() ?? '3',
    holding_years: o?.holding_years?.toString() ?? '5',
  });
  const [mhForm, setMhForm] = useState({
    park_name: mh?.park_name ?? '',
    lot_rent_monthly: mh?.lot_rent_monthly?.toString() ?? '',
    deposit_required: mh?.deposit_required?.toString() ?? '',
    annual_lot_rent_increase_pct: mh?.annual_lot_rent_increase_pct?.toString() ?? '',
    age_restriction_min: mh?.age_restriction_min?.toString() ?? '0',
    transport_cost: mh?.transport_cost?.toString() ?? '',
    installation_cost: mh?.installation_cost?.toString() ?? '',
    connection_costs: mh?.connection_costs?.toString() ?? '',
    park_restrictions: mh?.park_restrictions ?? '',
    approval_requirements: mh?.approval_requirements ?? '',
  });

  const totalUtils = Object.values(util).reduce((s, v) => s + Number(v), 0);
  const totalOpex = ['landscaping_monthly','pest_control_monthly','cleaning_monthly','maintenance_monthly']
    .reduce((s, k) => s + Number((opex as any)[k] || 0), 0);

  return (
    <div className="space-y-6">
      {acq.acquisition_type === 'MOBILE_HOME' && (
        <section>
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Datos del parque</h3>
          <div className="space-y-3">
            <div><label className={lbl}>Nombre del parque</label><input className={inp} value={mhForm.park_name} onChange={e => setMhForm(f => ({ ...f, park_name: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={lbl}>Renta del lote / mes ($)</label><input type="number" className={inp} value={mhForm.lot_rent_monthly} onChange={e => setMhForm(f => ({ ...f, lot_rent_monthly: e.target.value }))} /></div>
              <div><label className={lbl}>Aumento anual (%)</label><input type="number" step="0.1" className={inp} value={mhForm.annual_lot_rent_increase_pct} onChange={e => setMhForm(f => ({ ...f, annual_lot_rent_increase_pct: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={lbl}>Transporte ($)</label><input type="number" className={inp} value={mhForm.transport_cost} onChange={e => setMhForm(f => ({ ...f, transport_cost: e.target.value }))} /></div>
              <div><label className={lbl}>Instalación ($)</label><input type="number" className={inp} value={mhForm.installation_cost} onChange={e => setMhForm(f => ({ ...f, installation_cost: e.target.value }))} /></div>
            </div>
            <div><label className={lbl}>Restricciones del parque</label><textarea rows={2} className={inp} value={mhForm.park_restrictions} onChange={e => setMhForm(f => ({ ...f, park_restrictions: e.target.value }))} /></div>
            <button onClick={() => upsertMH.mutate({ park_name: mhForm.park_name || undefined, lot_rent_monthly: mhForm.lot_rent_monthly ? Number(mhForm.lot_rent_monthly) : undefined, annual_lot_rent_increase_pct: mhForm.annual_lot_rent_increase_pct ? Number(mhForm.annual_lot_rent_increase_pct) : undefined, transport_cost: mhForm.transport_cost ? Number(mhForm.transport_cost) : undefined, installation_cost: mhForm.installation_cost ? Number(mhForm.installation_cost) : undefined, park_restrictions: mhForm.park_restrictions || undefined, approval_requirements: mhForm.approval_requirements || undefined })} disabled={upsertMH.isPending} className="w-full py-2 bg-blue-600 text-white rounded-xl text-sm font-medium disabled:opacity-50">
              {upsertMH.isPending ? 'Guardando...' : 'Guardar datos del parque'}
            </button>
          </div>
        </section>
      )}

      <section>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Servicios públicos / mes</h3>
        <p className="text-xs text-gray-400 mb-3">Total: ${totalUtils.toLocaleString('en')}/mes</p>
        <div className="grid grid-cols-2 gap-3">
          {[['water_monthly','Agua'], ['electricity_monthly','Electricidad'], ['gas_monthly','Gas'], ['internet_monthly','Internet'], ['trash_monthly','Basura'], ['sewage_monthly','Alcantarillado']].map(([k, l]) => (
            <div key={k}>
              <label className={lbl}>{l} ($)</label>
              <input type="number" className={inp} value={(util as any)[k]} onChange={e => setUtil(f => ({ ...f, [k]: e.target.value }))} />
            </div>
          ))}
        </div>
        <button onClick={() => upsertUtil.mutate({ water_monthly: Number(util.water_monthly), electricity_monthly: Number(util.electricity_monthly), gas_monthly: Number(util.gas_monthly), internet_monthly: Number(util.internet_monthly), trash_monthly: Number(util.trash_monthly), sewage_monthly: Number(util.sewage_monthly) })} disabled={upsertUtil.isPending} className="mt-3 w-full py-2 bg-blue-600 text-white rounded-xl text-sm font-medium disabled:opacity-50">
          {upsertUtil.isPending ? 'Guardando...' : 'Guardar servicios'}
        </button>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Operaciones / mes</h3>
        <p className="text-xs text-gray-400 mb-3">Total fijo: ${totalOpex.toLocaleString('en')}/mes + reserves</p>
        <div className="grid grid-cols-2 gap-3">
          {[['landscaping_monthly','Jardinería'], ['pest_control_monthly','Control plagas'], ['cleaning_monthly','Limpieza'], ['maintenance_monthly','Mantenimiento']].map(([k, l]) => (
            <div key={k}>
              <label className={lbl}>{l} ($)</label>
              <input type="number" className={inp} value={(opex as any)[k]} onChange={e => setOpex(f => ({ ...f, [k]: e.target.value }))} />
            </div>
          ))}
          <div>
            <label className={lbl}>Reserva CapEx (% renta bruta)</label>
            <input type="number" step="0.5" className={inp} value={opex.capex_reserve_pct} onChange={e => setOpex(f => ({ ...f, capex_reserve_pct: e.target.value }))} />
          </div>
          <div>
            <label className={lbl}>Vacancia asumida (%)</label>
            <input type="number" step="0.5" className={inp} value={opex.vacancy_rate_pct} onChange={e => setOpex(f => ({ ...f, vacancy_rate_pct: e.target.value }))} />
          </div>
          <div>
            <label className={lbl}>Apreciación anual (%)</label>
            <input type="number" step="0.1" className={inp} value={opex.appreciation_annual_pct} onChange={e => setOpex(f => ({ ...f, appreciation_annual_pct: e.target.value }))} />
          </div>
          <div>
            <label className={lbl}>Horizonte (años)</label>
            <input type="number" className={inp} value={opex.holding_years} onChange={e => setOpex(f => ({ ...f, holding_years: e.target.value }))} />
          </div>
        </div>
        <button onClick={() => upsertOpex.mutate({ landscaping_monthly: Number(opex.landscaping_monthly), pest_control_monthly: Number(opex.pest_control_monthly), cleaning_monthly: Number(opex.cleaning_monthly), maintenance_monthly: Number(opex.maintenance_monthly), capex_reserve_pct: Number(opex.capex_reserve_pct), vacancy_rate_pct: Number(opex.vacancy_rate_pct), appreciation_annual_pct: Number(opex.appreciation_annual_pct), holding_years: Number(opex.holding_years) })} disabled={upsertOpex.isPending} className="mt-3 w-full py-2 bg-blue-600 text-white rounded-xl text-sm font-medium disabled:opacity-50">
          {upsertOpex.isPending ? 'Guardando...' : 'Guardar operaciones'}
        </button>
      </section>
    </div>
  );
}

// ─── Section: Coliving Potential ──────────────────────────────────────────────
function ColivingTab({ acq }: { acq: Acquisition }) {
  const update = useUpdateAcquisition(acq.id);
  const inp = 'w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm';
  const lbl = 'text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block';
  const [form, setForm] = useState({
    potential_bedrooms: acq.potential_bedrooms?.toString() ?? '',
    potential_bathrooms: acq.potential_bathrooms?.toString() ?? '',
    expected_monthly_rent_per_room: acq.expected_monthly_rent_per_room?.toString() ?? '',
    expected_occupancy_pct: acq.expected_occupancy_pct?.toString() ?? '90',
  });

  const rooms = Number(form.potential_bedrooms || acq.current_bedrooms || 0);
  const rent = Number(form.expected_monthly_rent_per_room || 0);
  const occ = Number(form.expected_occupancy_pct) / 100;
  const monthlyGross = rooms * rent * occ;

  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Potencial como coliving</h3>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={lbl}>Cuartos después de conversión</label><input type="number" className={inp} value={form.potential_bedrooms} onChange={e => setForm(f => ({ ...f, potential_bedrooms: e.target.value }))} /></div>
            <div><label className={lbl}>Baños después de conversión</label><input type="number" step="0.5" className={inp} value={form.potential_bathrooms} onChange={e => setForm(f => ({ ...f, potential_bathrooms: e.target.value }))} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={lbl}>Renta por cuarto / mes ($)</label><input type="number" className={inp} value={form.expected_monthly_rent_per_room} onChange={e => setForm(f => ({ ...f, expected_monthly_rent_per_room: e.target.value }))} /></div>
            <div><label className={lbl}>Ocupación esperada (%)</label><input type="number" step="5" min="0" max="100" className={inp} value={form.expected_occupancy_pct} onChange={e => setForm(f => ({ ...f, expected_occupancy_pct: e.target.value }))} /></div>
          </div>
        </div>
      </section>

      {monthlyGross > 0 && (
        <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4">
          <h4 className="text-xs font-semibold text-green-700 dark:text-green-400 uppercase tracking-wide mb-2">Ingreso estimado</h4>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <span className="text-gray-500">{rooms} cuartos × ${rent}/mes × {form.expected_occupancy_pct}%:</span>
            <span className="font-bold text-green-700 dark:text-green-400">${monthlyGross.toFixed(0)}/mes</span>
            <span className="text-gray-500">Anual:</span>
            <span className="font-medium">${(monthlyGross * 12).toLocaleString('en', { maximumFractionDigits: 0 })}/año</span>
          </div>
        </div>
      )}

      <button
        onClick={() => update.mutate({ potential_bedrooms: form.potential_bedrooms ? Number(form.potential_bedrooms) : undefined, potential_bathrooms: form.potential_bathrooms ? Number(form.potential_bathrooms) : undefined, expected_monthly_rent_per_room: form.expected_monthly_rent_per_room ? Number(form.expected_monthly_rent_per_room) : undefined, expected_occupancy_pct: Number(form.expected_occupancy_pct) })}
        disabled={update.isPending}
        className="w-full py-2.5 bg-blue-600 text-white rounded-xl font-medium text-sm disabled:opacity-50 flex items-center justify-center gap-2"
      >
        <Save className="w-4 h-4" />
        {update.isPending ? 'Guardando...' : 'Guardar potencial coliving'}
      </button>
    </div>
  );
}

// ─── Section: Inspección ──────────────────────────────────────────────────────
function InspectionTab({ acq }: { acq: Acquisition }) {
  const createZone = useCreateZone(acq.id);
  const deleteZone = useDeleteZone(acq.id);
  const { data: contractors = [] } = useContractors();
  const createQuote = useCreateQuote(acq.id);

  const [expandedZone, setExpandedZone] = useState<string | null>(null);
  const [showAddZone, setShowAddZone] = useState(false);
  const [newZoneType, setNewZoneType] = useState<ZoneType>('EXTERIOR');
  const [showQuoteModal, setShowQuoteModal] = useState<string | null>(null); // itemId

  const zones = acq.inspection_zones ?? [];
  const totalCost = zones.flatMap(z => z.items).reduce((s, i) => s + Number(i.estimated_cost ?? 0), 0);
  const blockingItems = zones.flatMap(z => z.items).filter(i => i.blocks_purchase);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Checklist de inspección</h3>
          {totalCost > 0 && <p className="text-xs text-gray-500 mt-0.5">Costo estimado total: ${totalCost.toLocaleString('en', { maximumFractionDigits: 0 })}</p>}
        </div>
        <button
          onClick={() => setShowAddZone(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-blue-600 text-white rounded-lg"
        >
          <Plus className="w-3.5 h-3.5" /> Zona
        </button>
      </div>

      {blockingItems.length > 0 && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-3">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-400 font-semibold text-sm mb-2">
            <AlertTriangle className="w-4 h-4" />
            {blockingItems.length} ítem(s) bloquean la compra
          </div>
          {blockingItems.map(i => (
            <p key={i.id} className="text-xs text-red-600 dark:text-red-400">• {i.element}</p>
          ))}
        </div>
      )}

      {/* Add zone modal */}
      {showAddZone && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-sm p-5">
            <h4 className="font-bold mb-3">Agregar zona de inspección</h4>
            <select
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm mb-4"
              value={newZoneType}
              onChange={e => setNewZoneType(e.target.value as ZoneType)}
            >
              {Object.entries(ZONE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <div className="flex gap-3">
              <button onClick={() => setShowAddZone(false)} className="flex-1 py-2 border border-gray-200 rounded-lg text-sm">Cancelar</button>
              <button
                onClick={() => { createZone.mutate({ zone_type: newZoneType, sort_order: zones.length }); setShowAddZone(false); }}
                disabled={createZone.isPending}
                className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-50"
              >
                Agregar
              </button>
            </div>
          </div>
        </div>
      )}

      {zones.length === 0 ? (
        <div className="text-center py-8 text-gray-400">
          <ClipboardList className="w-10 h-10 mx-auto mb-2 opacity-50" />
          <p className="text-sm">Sin zonas todavía</p>
          <p className="text-xs mt-1">Agrega zonas para registrar hallazgos</p>
        </div>
      ) : (
        <div className="space-y-2">
          {zones.map(zone => (
            <ZoneCard
              key={zone.id}
              zone={zone}
              acqId={acq.id}
              expanded={expandedZone === zone.id}
              onToggle={() => setExpandedZone(expandedZone === zone.id ? null : zone.id)}
              onDelete={() => deleteZone.mutate(zone.id)}
              contractors={contractors}
              onRequestQuote={(itemId: string) => setShowQuoteModal(itemId)}
            />
          ))}
        </div>
      )}

      {/* Quote request modal */}
      {showQuoteModal && (
        <QuoteModal
          acquisitionId={acq.id}
          itemId={showQuoteModal}
          contractors={contractors}
          onClose={() => setShowQuoteModal(null)}
          onSubmit={(contractorId: string, message: string) => {
            createQuote.mutate({ contractor_id: contractorId, message, inspection_item_ids: [showQuoteModal] });
            setShowQuoteModal(null);
          }}
        />
      )}
    </div>
  );
}

function ZoneCard({ zone, acqId, expanded, onToggle, onDelete, contractors, onRequestQuote }: {
  zone: any; acqId: string; expanded: boolean; onToggle: () => void;
  onDelete: () => void; contractors: any[]; onRequestQuote: (itemId: string) => void;
}) {
  const createItem = useCreateItem(acqId, zone.id);
  const updateItem = useUpdateItem(acqId, zone.id);
  const deleteItem = useDeleteItem(acqId, zone.id);
  const [showAddItem, setShowAddItem] = useState(false);
  const [newItem, setNewItem] = useState({ element: '', condition: 'BUENO' as InspectionCondition, severity: '' as InspectionSeverity | '', blocks_purchase: false, description: '', estimated_cost: '' });

  const inp = 'w-full px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs';

  const handleAddItem = () => {
    if (!newItem.element.trim()) return;
    createItem.mutate({
      element: newItem.element.trim(),
      condition: newItem.condition,
      severity: newItem.severity || undefined,
      blocks_purchase: newItem.blocks_purchase,
      description: newItem.description || undefined,
      estimated_cost: newItem.estimated_cost ? Number(newItem.estimated_cost) : undefined,
    });
    setNewItem({ element: '', condition: 'BUENO', severity: '', blocks_purchase: false, description: '', estimated_cost: '' });
    setShowAddItem(false);
  };

  const majorItems = zone.items.filter((i: any) => i.severity === 'MAYOR');

  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
      <div
        className="flex items-center justify-between p-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
        onClick={onToggle}
      >
        <div className="flex items-center gap-2">
          {expanded ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronRight className="w-4 h-4 text-gray-400" />}
          <span className="font-medium text-sm">{ZONE_LABELS[zone.zone_type as ZoneType] || zone.zone_label || zone.zone_type}</span>
          <span className="text-xs text-gray-400">({zone.items.length})</span>
        </div>
        <div className="flex items-center gap-2">
          {majorItems.length > 0 && <span className="text-xs bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 px-2 py-0.5 rounded-full">{majorItems.length} mayor</span>}
          <button onClick={e => { e.stopPropagation(); onDelete(); }} className="p-1 text-gray-400 hover:text-red-500 rounded">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-gray-200 dark:border-gray-700 p-3 space-y-2">
          {zone.items.map((item: any) => (
            <InspectionItemRow
              key={item.id}
              item={item}
              onUpdate={(data) => updateItem.mutate({ itemId: item.id, data })}
              onDelete={() => deleteItem.mutate(item.id)}
              onRequestQuote={() => onRequestQuote(item.id)}
            />
          ))}

          {showAddItem ? (
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 space-y-2">
              <input placeholder="Qué se inspeccionó *" className={inp} value={newItem.element} onChange={e => setNewItem(f => ({ ...f, element: e.target.value }))} autoFocus />
              <div className="grid grid-cols-2 gap-2">
                <select className={inp} value={newItem.condition} onChange={e => setNewItem(f => ({ ...f, condition: e.target.value as InspectionCondition }))}>
                  {['EXCELENTE','BUENO','REGULAR','MALO','CRITICO'].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <select className={inp} value={newItem.severity} onChange={e => setNewItem(f => ({ ...f, severity: e.target.value as InspectionSeverity | '' }))}>
                  <option value="">Sin severidad</option>
                  <option value="MENOR">MENOR</option>
                  <option value="MAYOR">MAYOR</option>
                </select>
              </div>
              <input type="number" placeholder="Costo estimado ($)" className={inp} value={newItem.estimated_cost} onChange={e => setNewItem(f => ({ ...f, estimated_cost: e.target.value }))} />
              <textarea placeholder="Descripción del hallazgo" rows={2} className={inp} value={newItem.description} onChange={e => setNewItem(f => ({ ...f, description: e.target.value }))} />
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" checked={newItem.blocks_purchase} onChange={e => setNewItem(f => ({ ...f, blocks_purchase: e.target.checked }))} className="w-3.5 h-3.5" />
                <span className="text-red-600 font-medium">Bloquea la compra</span>
              </label>
              <div className="flex gap-2">
                <button onClick={() => setShowAddItem(false)} className="flex-1 py-1.5 border border-gray-200 rounded-lg text-xs">Cancelar</button>
                <button onClick={handleAddItem} disabled={!newItem.element.trim() || createItem.isPending} className="flex-1 py-1.5 bg-blue-600 text-white rounded-lg text-xs disabled:opacity-50">Agregar</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowAddItem(true)} className="w-full py-2 border border-dashed border-gray-300 dark:border-gray-600 rounded-xl text-xs text-gray-500 hover:text-blue-600 hover:border-blue-400 flex items-center justify-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Agregar hallazgo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function InspectionItemRow({ item, onUpdate, onDelete, onRequestQuote }: { item: any; onUpdate: (d: any) => void; onDelete: () => void; onRequestQuote: () => void }) {
  const condColor = CONDITION_COLORS[item.condition as InspectionCondition] ?? '#999';
  return (
    <div className={`flex items-start gap-2 p-2 rounded-lg ${item.blocks_purchase ? 'bg-red-50 dark:bg-red-900/10' : 'bg-white dark:bg-gray-900'}`}>
      <div className="w-2.5 h-2.5 rounded-full mt-1 shrink-0" style={{ background: condColor }} />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium truncate">{item.element}</p>
        {item.description && <p className="text-xs text-gray-400 truncate">{item.description}</p>}
        <div className="flex items-center gap-2 mt-1">
          {item.severity && (
            <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${item.severity === 'MAYOR' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/20 dark:text-orange-400' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400'}`}>
              {item.severity}
            </span>
          )}
          {item.blocks_purchase && <span className="text-xs text-red-600 font-medium">⚠ BLOQUEA</span>}
          {item.estimated_cost && <span className="text-xs text-gray-500">${Number(item.estimated_cost).toLocaleString('en', { maximumFractionDigits: 0 })}</span>}
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        {item.severity === 'MAYOR' && (
          <button onClick={onRequestQuote} className="p-1 text-blue-500 hover:text-blue-700 rounded" title="Solicitar cotización">
            <Send className="w-3.5 h-3.5" />
          </button>
        )}
        <button onClick={onDelete} className="p-1 text-gray-400 hover:text-red-500 rounded">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

function QuoteModal({ acquisitionId, itemId, contractors, onClose, onSubmit }: { acquisitionId: string; itemId: string; contractors: any[]; onClose: () => void; onSubmit: (cId: string, msg: string) => void }) {
  const [contractorId, setContractorId] = useState('');
  const [message, setMessage] = useState('Estimado contratista, le solicitamos cotización para los siguientes trabajos identificados durante la inspección de la propiedad:');
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-sm p-5 space-y-3">
        <h4 className="font-bold">Solicitar cotización — MAYOR</h4>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Contratista</label>
          <select className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm" value={contractorId} onChange={e => setContractorId(e.target.value)}>
            <option value="">Seleccionar contratista...</option>
            {contractors.map(c => <option key={c.id} value={c.id}>{c.name} — {c.specialty ?? 'General'}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Mensaje</label>
          <textarea rows={4} className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs" value={message} onChange={e => setMessage(e.target.value)} />
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2 border border-gray-200 rounded-lg text-sm">Cancelar</button>
          <button onClick={() => onSubmit(contractorId, message)} disabled={!contractorId} className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-1.5">
            <Send className="w-3.5 h-3.5" /> Enviar
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Section: Análisis ────────────────────────────────────────────────────────
function AnalysisTab({ acq }: { acq: Acquisition }) {
  const fin = computeFinancials(acq);

  if (!fin) {
    return (
      <div className="text-center py-10 text-gray-400">
        <BarChart3 className="w-10 h-10 mx-auto mb-3 opacity-50" />
        <p className="text-sm">Completa la propiedad y el financiamiento para ver el análisis</p>
      </div>
    );
  }

  const decisionColor = DECISION_COLORS[fin.decision];
  const fmt = (n: number) => `$${n.toLocaleString('en', { maximumFractionDigits: 0 })}`;
  const pct = (n: number) => `${n.toFixed(1)}%`;

  return (
    <div className="space-y-5">
      {/* Decision */}
      <div
        className="rounded-2xl p-5 text-center"
        style={{ background: `${decisionColor}18`, border: `2px solid ${decisionColor}40` }}
      >
        <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: decisionColor }}>Decisión del sistema</p>
        <p className="text-3xl font-black" style={{ color: decisionColor }}>{fin.decision}</p>
        <div className="mt-3 space-y-1">
          {fin.decision_reasons.map((r, i) => (
            <p key={i} className="text-xs text-gray-600 dark:text-gray-400">{r}</p>
          ))}
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 gap-3">
        {[
          ['Cap Rate', pct(fin.cap_rate), fin.cap_rate >= 8 ? '#34C759' : fin.cap_rate >= 5 ? '#FF9F0A' : '#FF3B30'],
          ['DSCR', fin.dscr === Infinity ? '∞' : fin.dscr.toFixed(2), fin.dscr >= 1.2 ? '#34C759' : fin.dscr >= 1.0 ? '#FF9F0A' : '#FF3B30'],
          ['Cash-on-Cash', pct(fin.cash_on_cash), fin.cash_on_cash >= 8 ? '#34C759' : fin.cash_on_cash >= 4 ? '#FF9F0A' : '#FF3B30'],
          ['Break-even ocup.', pct(fin.breakeven_occupancy), fin.breakeven_occupancy <= 60 ? '#34C759' : fin.breakeven_occupancy <= 75 ? '#FF9F0A' : '#FF3B30'],
        ].map(([label, value, color]) => (
          <div key={label as string} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-3">
            <p className="text-xs text-gray-500 mb-1">{label as string}</p>
            <p className="text-xl font-bold" style={{ color: color as string }}>{value as string}</p>
          </div>
        ))}
      </div>

      {/* Capital breakdown */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-4">
        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">Capital requerido</h4>
        {[
          ['Enganche', fin.down_payment],
          ['Gastos de cierre', fin.closing_costs],
          ['Remodelación', fin.renovation_cost],
          ['Inspección + legal + permisos', fin.one_time_costs],
          ...(fin.mh_setup_costs > 0 ? [['Setup Mobile Home', fin.mh_setup_costs]] : []),
        ].map(([l, v]) => (
          <div key={l as string} className="flex justify-between text-sm py-1 border-b border-gray-50 dark:border-gray-800">
            <span className="text-gray-500">{l as string}</span>
            <span className="font-medium">{fmt(v as number)}</span>
          </div>
        ))}
        <div className="flex justify-between text-sm py-1.5 mt-1">
          <span className="font-bold">TOTAL</span>
          <span className="font-bold text-blue-600">{fmt(fin.total_capital_required)}</span>
        </div>
      </div>

      {/* Monthly breakdown */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-4">
        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">Flujo mensual</h4>
        <div className="space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-green-600">Ingreso bruto</span><span className="font-medium text-green-600">+{fmt(fin.monthly_gross_income)}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Servicios + OPEX</span><span className="text-red-500">-{fmt(fin.monthly_utilities_total + fin.monthly_opex_total)}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Impuestos + seguro</span><span className="text-red-500">-{fmt(fin.monthly_taxes + fin.monthly_insurance)}</span></div>
          {fin.monthly_hoa > 0 && <div className="flex justify-between"><span className="text-gray-500">HOA</span><span className="text-red-500">-{fmt(fin.monthly_hoa)}</span></div>}
          <div className="flex justify-between"><span className="text-gray-500">Reserva + vacancia</span><span className="text-red-500">-{fmt(fin.monthly_capex_reserve + fin.monthly_vacancy_loss)}</span></div>
          {fin.monthly_lot_rent > 0 && <div className="flex justify-between"><span className="text-gray-500">Renta del lote (MH)</span><span className="text-red-500">-{fmt(fin.monthly_lot_rent)}</span></div>}
          <div className="flex justify-between border-t border-gray-100 dark:border-gray-800 pt-1 mt-1"><span className="font-semibold">NOI mensual</span><span className="font-semibold">{fmt(fin.noi / 12)}</span></div>
          {fin.total_monthly_debt_service > 0 && <div className="flex justify-between"><span className="text-gray-500">Servicio de deuda</span><span className="text-red-500">-{fmt(fin.total_monthly_debt_service / 12)}</span></div>}
          <div className="flex justify-between border-t border-gray-100 dark:border-gray-800 pt-1 mt-1">
            <span className="font-bold">Flujo de caja neto</span>
            <span className={`font-bold ${fin.monthly_cash_flow >= 0 ? 'text-green-600' : 'text-red-600'}`}>{fmt(fin.monthly_cash_flow)}</span>
          </div>
        </div>
      </div>

      {/* Negotiation */}
      {fin.max_price_at_target_cap_rate > 0 && (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-4">
          <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">Motor de negociación (target 8% cap rate)</h4>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Precio pedido</span><span className="font-medium">{fmt(Number(acq.asking_price ?? 0))}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Precio máximo recomendado</span><span className="font-medium text-green-600">{fmt(fin.max_price_at_target_cap_rate)}</span></div>
            {fin.overprice > 0 && <div className="flex justify-between"><span className="text-gray-500">Sobreprecio estimado</span><span className="font-medium text-red-600">-{fmt(fin.overprice)}</span></div>}
            {fin.equity_at_purchase > 0 && <div className="flex justify-between"><span className="text-gray-500">Equity inmediato (ARV)</span><span className="font-medium text-blue-600">+{fmt(fin.equity_at_purchase)}</span></div>}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function AcquisitionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: acq, isLoading } = useAcquisition(id);
  const [activeTab, setActiveTab] = useState<TabId>('property');

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Cargando...</div>;
  }
  if (!acq) {
    return <div className="text-center py-16 text-gray-400">Evaluación no encontrada</div>;
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="sticky top-0 bg-gray-50 dark:bg-gray-950 z-10 px-4 pt-4 pb-0">
        <div className="flex items-center gap-3 mb-3">
          <button onClick={() => router.push('/admin/acquisitions')} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-gray-900 dark:text-white truncate">{acq.name}</h1>
            <p className="text-xs text-gray-500">{acq.city ?? ''} · {acq.acquisition_type}</p>
          </div>
          {acq.blocks_purchase_count > 0 && (
            <div className="flex items-center gap-1 text-red-500 shrink-0">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-xs font-bold">{acq.blocks_purchase_count}</span>
            </div>
          )}
        </div>

        {/* Tab bar */}
        <div className="flex overflow-x-auto gap-1 pb-0 scrollbar-none">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-t-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-white dark:bg-gray-900 text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab content */}
      <div className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 px-4 py-5">
        {activeTab === 'property' && <PropertyTab acq={acq} />}
        {activeTab === 'financing' && <FinancingTab acq={acq} />}
        {activeTab === 'costs' && <CostsTab acq={acq} />}
        {activeTab === 'coliving' && <ColivingTab acq={acq} />}
        {activeTab === 'inspection' && <InspectionTab acq={acq} />}
        {activeTab === 'analysis' && <AnalysisTab acq={acq} />}
      </div>
    </div>
  );
}
