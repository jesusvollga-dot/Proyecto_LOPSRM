import React, { useEffect, useState, useCallback } from 'react';
import {
  X,
  FileCheck,
  ShieldCheck,
  Download,
  CheckCircle,
  AlertTriangle,
  ClipboardCheck,
} from 'lucide-react';
import { numeroALetrasMXN, generarPdfFiniquitoBlob } from '../utils/estimacion-pdf.client';

interface ObraLite {
  id_obra: number;
  clave_obra: string;
  nombre_obra: string;
  numero_contrato: string;
}

interface BalanceFinalData {
  id_obra: number;
  clave_obra: string;
  nombre_obra: string;
  numero_contrato: string;
  monto_contrato_original: number;
  monto_convenios: number;
  monto_total_autorizado: number;
  anticipo_otorgado: number;
  anticipo_amortizado: number;
  saldo_anticipo_por_amortizar: number;
  total_estimado_bruto: number;
  saldo_contrato_por_estimar: number;
  avance_financiero_pct: number;
  retencion_5_al_millar_acumulada: number;
  retencion_atraso_acumulada: number;
  iva_acumulado: number;
  total_neto_estimado: number;
  total_neto_autorizado_pagado: number;
  saldo_neto_pendiente_autorizar: number;
  economias_no_ejercidas: number;
  excedentes_sobre_contrato: number;
  estimacion_final: {
    id_estimacion: number;
    numero_estimacion: number;
    periodo_inicio: string;
    periodo_fin: string;
    importe_bruto: number;
    amortizacion_anticipo: number;
    retencion_5_al_millar: number;
    total_a_pagar: number;
    estatus_semaforo: string;
  } | null;
  supervision_campo: {
    total_reportes_diarios: number;
    fecha_primer_reporte: string | null;
    fecha_ultimo_reporte: string | null;
    avance_fisico_final_pct: number;
    incidencias_totales: number;
    incidencias_pendientes: number;
    incidencias_solucionadas: number;
  };
  listo_para_finiquito: boolean;
}

interface FiniquitoItem {
  id_finiquito: number;
  folio_finiquito: string;
  fecha_finiquito: string;
  fecha_recepcion_fisica?: string | null;
  monto_total_autorizado: number;
  monto_total_estimado: number;
  anticipo_otorgado: number;
  anticipo_amortizado: number;
  saldo_anticipo_por_amortizar: number;
  retencion_5_al_millar_acumulada: number;
  retenciones_atraso_acumuladas: number;
  deductivas_penalizaciones: number;
  total_neto_pagado: number;
  saldo_final_liquidacion: number;
  avance_fisico_final: number;
  avance_financiero_final: number;
  estatus_fianza_cumplimiento: string;
  estatus_fianza_anticipo: string;
  estatus_fianza_vicios_ocultos: string;
  monto_fianza_vicios_ocultos: number;
  observaciones?: string | null;
  estatus: 'PRECALCULO' | 'FORMALIZADO';
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  obra: ObraLite | null;
  token: string | null;
  userRole?: string;
  onObraUpdated?: () => void;
}

const formatMoney = (n: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(n || 0));

const getLocalTodayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const BalanceFiniquitoModal: React.FC<Props> = ({
  isOpen,
  onClose,
  obra,
  token,
  userRole,
  onObraUpdated,
}) => {
  const [balanceFinal, setBalanceFinal] = useState<BalanceFinalData | null>(null);
  const [finiquitos, setFiniquitos] = useState<FiniquitoItem[]>([]);
  const [fechaFiniquito, setFechaFiniquito] = useState(getLocalTodayStr());
  const [fechaRecepcion, setFechaRecepcion] = useState(getLocalTodayStr());
  const [deductivasPenalizaciones, setDeductivasPenalizaciones] = useState<number>(0);
  const [estatusViciosOcultos, setEstatusViciosOcultos] = useState('CONSTITUIDA_10_PORCIENTO');
  const [fianzaViciosNum, setFianzaViciosNum] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const cargarDatos = useCallback(async () => {
    if (!isOpen || !obra) return;
    setLoading(true);
    try {
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
      const [resBal, resFin] = await Promise.all([
        fetch(`/api/v1/estimaciones/obra/${obra.id_obra}/balance-final`, { headers }).catch(() => null),
        fetch(`/api/v1/estimaciones/obra/${obra.id_obra}/finiquito`, { headers }).catch(() => null),
      ]);
      if (resBal && resBal.ok) {
        const b = await resBal.json();
        if (b && typeof b.monto_total_autorizado !== 'undefined') setBalanceFinal(b);
      }
      if (resFin && resFin.ok) {
        const f = await resFin.json();
        if (Array.isArray(f)) setFiniquitos(f);
      }
    } finally {
      setLoading(false);
    }
  }, [isOpen, obra, token]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const handleGenerarPrecalculo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!obra) return;
    setMsg(null);
    if (fechaRecepcion && fechaFiniquito && fechaFiniquito < fechaRecepcion) {
      setMsg({
        type: 'error',
        text: 'Inconsistencia en fechas (Art. 64 LOPSRM): La fecha de finiquito no puede ser anterior a la recepción física de los trabajos.',
      });
      return;
    }
    const res = await fetch(`/api/v1/estimaciones/obra/${obra.id_obra}/finiquito/precalculo`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        fecha_finiquito: fechaFiniquito,
        fecha_recepcion_fisica: fechaRecepcion || undefined,
        deductivas_penalizaciones: Number(deductivasPenalizaciones || 0),
        estatus_fianza_vicios_ocultos: estatusViciosOcultos,
        fianza_vicios_ocultos_num: fianzaViciosNum.trim() || undefined,
        observaciones: observaciones.trim() || undefined,
      }),
    }).catch(() => null);

    if (res && res.ok) {
      setMsg({
        type: 'success',
        text: 'Precálculo para Acta de Finiquito generado correctamente conforme a los Arts. 64 y 66 LOPSRM.',
      });
      await cargarDatos();
    } else {
      const err = res ? await res.json().catch(() => ({})) : {};
      setMsg({ type: 'error', text: err.message || 'No se pudo generar el precálculo de finiquito.' });
    }
  };

  const handleFormalizar = async (idFiniquito: number) => {
    setMsg(null);
    const res = await fetch(`/api/v1/estimaciones/finiquito/${idFiniquito}/formalizar`, {
      method: 'PATCH',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }).catch(() => null);

    if (res && res.ok) {
      setMsg({ type: 'success', text: 'Acta de Finiquito formalizada y obra cerrada administrativamente.' });
      await cargarDatos();
      onObraUpdated?.();
    } else {
      const err = res ? await res.json().catch(() => ({})) : {};
      setMsg({ type: 'error', text: err.message || 'No se pudo formalizar el finiquito.' });
    }
  };

  const handleDescargarPdfFiniquito = async (fin: FiniquitoItem) => {
    if (!obra) return;
    if (token) {
      try {
        const res = await fetch(`/api/v1/estimaciones/finiquito/${fin.id_finiquito}/pdf`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const blob = await res.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `Acta_Finiquito_${obra.clave_obra}_${fin.folio_finiquito}.pdf`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
          return;
        }
      } catch {
        // Fallback cliente
      }
    }

    const { blob, nombreArchivo } = generarPdfFiniquitoBlob({
      ...fin,
      clave_obra: obra.clave_obra,
      nombre_obra: obra.nombre_obra,
      numero_contrato: obra.numero_contrato,
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombreArchivo;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  if (!isOpen || !obra) return null;

  const canModify = userRole === 'RESIDENTE' || userRole === 'ADMINISTRADOR';

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5 z-[80]">
      <div className="bg-white rounded-2xl max-w-5xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 overflow-y-auto max-h-[94vh] flex flex-col space-y-5 text-xs">
        {/* Cabecera */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <FileCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Balance Final de Obra y Precálculo para Acta de Finiquito — [{obra.clave_obra}]
              </h3>
              <p className="text-[11px] text-slate-500">
                Concatenación de estimación final, reportes de supervisión y estado de garantías (Arts. 64 y 66 LOPSRM)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {msg && (
          <div
            className={`p-3 rounded-xl border flex items-center justify-between ${
              msg.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <span>{msg.text}</span>
            <button onClick={() => setMsg(null)} className="font-bold ml-2">✕</button>
          </div>
        )}

        {/* Balance Final Concatenado */}
        {loading ? (
          <div className="text-center py-8 text-slate-400">Calculando balance final de obra...</div>
        ) : balanceFinal ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center space-x-1.5">
                <ClipboardCheck className="w-4 h-4 text-emerald-600" />
                <span>Balance Final — Estimación Final y Costos</span>
              </h4>
              <div className="space-y-1.5 bg-white p-3 rounded-lg border border-slate-200">
                <div className="flex justify-between">
                  <span>Contrato Original + Convenios:</span>
                  <strong className="font-mono">{formatMoney(balanceFinal.monto_total_autorizado)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Total Trabajos Ejecutados (Bruto):</span>
                  <strong className="font-mono text-emerald-700">{formatMoney(balanceFinal.total_estimado_bruto)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Economías / No Ejercido:</span>
                  <strong className="font-mono">{formatMoney(balanceFinal.economias_no_ejercidas)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Anticipo Amortizado / Por Amortizar:</span>
                  <strong className="font-mono">
                    {formatMoney(balanceFinal.anticipo_amortizado)} / {formatMoney(balanceFinal.saldo_anticipo_por_amortizar)}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Retención 5 al Millar + Atrasos:</span>
                  <strong className="font-mono text-rose-700">
                    {formatMoney(balanceFinal.retencion_5_al_millar_acumulada + balanceFinal.retencion_atraso_acumulada)}
                  </strong>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-slate-100">
                  <span className="font-bold">Saldo Neto Pendiente de Autorizar:</span>
                  <strong className="font-mono text-indigo-800">{formatMoney(balanceFinal.saldo_neto_pendiente_autorizar)}</strong>
                </div>
              </div>
              {balanceFinal.estimacion_final && (
                <div className="text-[11px] text-slate-700 bg-emerald-50/70 p-2.5 rounded border border-emerald-200 space-y-1">
                  <div>
                    <strong>Estimación Final Vinculada:</strong> Est. #{balanceFinal.estimacion_final.numero_estimacion} ({balanceFinal.estimacion_final.periodo_inicio} al {balanceFinal.estimacion_final.periodo_fin}) — {balanceFinal.estimacion_final.estatus_semaforo}
                  </div>
                  <div className="grid grid-cols-3 gap-1 font-mono text-[10px] text-slate-600">
                    <span>Bruto: {formatMoney(balanceFinal.estimacion_final.importe_bruto)}</span>
                    <span>Amort.: {formatMoney(balanceFinal.estimacion_final.amortizacion_anticipo)}</span>
                    <span>Neto: {formatMoney(balanceFinal.estimacion_final.total_a_pagar)}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center space-x-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>Concatenación con Reportes de Supervisión en Campo</span>
              </h4>
              <div className="space-y-1.5 bg-white p-3 rounded-lg border border-slate-200">
                <div className="flex justify-between">
                  <span>Reportes Diarios en Bitácora:</span>
                  <strong className="font-mono">{balanceFinal.supervision_campo.total_reportes_diarios} registros</strong>
                </div>
                <div className="flex justify-between">
                  <span>Último Reporte de Campo:</span>
                  <strong className="font-mono">{balanceFinal.supervision_campo.fecha_ultimo_reporte || 'Sin reportes'}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Avance Físico Final Reportado:</span>
                  <strong className="font-mono text-emerald-700">{balanceFinal.supervision_campo.avance_fisico_final_pct.toFixed(2)}%</strong>
                </div>
                <div className="flex justify-between">
                  <span>Avance Financiero Final:</span>
                  <strong className="font-mono text-indigo-700">{balanceFinal.avance_financiero_pct.toFixed(2)}%</strong>
                </div>
                <div className="flex justify-between">
                  <span>Incidencias Pendientes / Solucionadas:</span>
                  <strong className={`font-mono ${balanceFinal.supervision_campo.incidencias_pendientes > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                    {balanceFinal.supervision_campo.incidencias_pendientes} pendientes / {balanceFinal.supervision_campo.incidencias_solucionadas} solucionadas
                  </strong>
                </div>
              </div>
              <div
                className={`p-2 rounded border text-[11px] font-semibold flex items-center space-x-1.5 ${
                  balanceFinal.listo_para_finiquito
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                {balanceFinal.listo_para_finiquito ? (
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                )}
                <span>
                  {balanceFinal.listo_para_finiquito
                    ? 'Expediente conciliado y listo para formalización de finiquito.'
                    : 'Verifique saldo por amortizar e incidencias abiertas antes de formalizar el cierre definitivo.'}
                </span>
              </div>
            </div>
          </div>
        ) : null}

        {/* Formulario de Precálculo para Acta de Finiquito */}
        {canModify && balanceFinal && (
          <form onSubmit={handleGenerarPrecalculo} className="bg-blue-50/40 p-4 rounded-xl border border-blue-200 space-y-3">
            <h4 className="font-bold text-blue-950 uppercase tracking-wider text-[11px]">
              Generar Precálculo para Acta de Finiquito (Trabajos Ejecutados, Saldos y Garantías Art. 66 LOPSRM)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-white p-2.5 rounded-lg border border-blue-200 text-[11px]">
              <div>
                <span className="text-slate-500 block">Fianza Vicios Ocultos Estimada (10% ejercido):</span>
                <strong className="font-mono text-blue-900">{formatMoney(balanceFinal.total_estimado_bruto * 0.1)}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Saldo Neto Estimado − Deductivas − Saldo Anticipo:</span>
                {(() => {
                  const saldoEst =
                    balanceFinal.saldo_neto_pendiente_autorizar -
                    Number(deductivasPenalizaciones || 0) -
                    balanceFinal.saldo_anticipo_por_amortizar;
                  return (
                    <strong className={`font-mono ${saldoEst < 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                      {formatMoney(saldoEst)}{' '}
                      {saldoEst > 0 ? '(A favor Contratista)' : saldoEst < 0 ? '(Reintegro a Dependencia)' : '(Liquidado)'}
                    </strong>
                  );
                })()}
              </div>
              <div>
                <span className="text-slate-500 block">Vigencia Normativa Vicios Ocultos:</span>
                <strong className="text-slate-800">12 meses (Art. 66 LOPSRM)</strong>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-bold text-[10px] uppercase text-slate-600 mb-1">Fecha de Finiquito</label>
                <input type="date" value={fechaFiniquito} onChange={(e) => setFechaFiniquito(e.target.value)} className="w-full p-2 rounded-lg border border-slate-300 bg-white" />
              </div>
              <div>
                <label className="block font-bold text-[10px] uppercase text-slate-600 mb-1">Fecha Recepción Física</label>
                <input type="date" value={fechaRecepcion} onChange={(e) => setFechaRecepcion(e.target.value)} className="w-full p-2 rounded-lg border border-slate-300 bg-white" />
              </div>
              <div>
                <label className="block font-bold text-[10px] uppercase text-slate-600 mb-1">Deductivas / Penalizaciones ($)</label>
                <input type="number" min={0} step="0.01" value={deductivasPenalizaciones} onChange={(e) => setDeductivasPenalizaciones(Number(e.target.value))} className="w-full p-2 rounded-lg border border-slate-300 bg-white font-mono" />
              </div>
              <div>
                <label className="block font-bold text-[10px] uppercase text-slate-600 mb-1">Fianza Vicios Ocultos (10% Art. 66)</label>
                <select value={estatusViciosOcultos} onChange={(e) => setEstatusViciosOcultos(e.target.value)} className="w-full p-2 rounded-lg border border-slate-300 bg-white">
                  <option value="CONSTITUIDA_10_PORCIENTO">Constituida (10% por 12 meses)</option>
                  <option value="PENDIENTE">Pendiente de entrega</option>
                  <option value="VENCIDA">Vencida</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-[10px] uppercase text-slate-600 mb-1">Póliza Vicios Ocultos (opcional)</label>
                <input type="text" value={fianzaViciosNum} onChange={(e) => setFianzaViciosNum(e.target.value)} placeholder="Ej. POL-VO-2026-001" className="w-full p-2 rounded-lg border border-slate-300 bg-white" />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-[10px] uppercase text-slate-600 mb-1">Observaciones de Cierre Administrativo</label>
                <input type="text" value={observaciones} onChange={(e) => setObservaciones(e.target.value)} placeholder="Notas jurídicas o conciliación final..." className="w-full p-2 rounded-lg border border-slate-300 bg-white" />
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center space-x-1.5">
                <FileCheck className="w-4 h-4" />
                <span>Generar Precálculo de Acta de Finiquito</span>
              </button>
            </div>
          </form>
        )}

        {/* Listado de Precálculos y Actas Generadas */}
        {finiquitos.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
              Precálculos y Actas de Finiquito Generadas
            </h4>
            {finiquitos.map((fin) => (
              <div key={fin.id_finiquito} className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div>
                    <span className="font-mono font-bold text-slate-900 mr-2">{fin.folio_finiquito}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        fin.estatus === 'FORMALIZADO'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-amber-100 text-amber-800 border-amber-300'
                      }`}
                    >
                      {fin.estatus}
                    </span>
                    <span className="text-[11px] text-slate-500 ml-2">Fecha: {fin.fecha_finiquito}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => handleDescargarPdfFiniquito(fin)}
                      className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center space-x-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Descargar PDF Acta</span>
                    </button>
                    {canModify && fin.estatus === 'PRECALCULO' && (
                      <button
                        type="button"
                        onClick={() => handleFormalizar(fin.id_finiquito)}
                        className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold"
                      >
                        Formalizar Finiquito
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <strong>Saldo Final Liquidación:</strong>{' '}
                    <span className="font-mono font-bold text-emerald-700">{formatMoney(fin.saldo_final_liquidacion)}</span>
                    <div className="text-[10px] text-slate-500">{numeroALetrasMXN(fin.saldo_final_liquidacion)}</div>
                  </div>
                  <div>
                    <strong>Garantías:</strong> Cumplimiento ({fin.estatus_fianza_cumplimiento}) • Anticipo ({fin.estatus_fianza_anticipo})
                  </div>
                  <div>
                    <strong>Fianza Vicios Ocultos (10%):</strong>{' '}
                    <span className="font-mono font-bold">{formatMoney(fin.monto_fianza_vicios_ocultos)}</span> ({fin.estatus_fianza_vicios_ocultos})
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
