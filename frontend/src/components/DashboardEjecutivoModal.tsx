import React, { useEffect, useState, useCallback } from 'react';
import {
  X,
  BarChart3,
  TrendingUp,
  Activity,
  Filter,
} from 'lucide-react';

interface ResumenEjecutivo {
  total_obras: number;
  obras_en_ejecucion: number;
  obras_terminadas_o_finiquitadas: number;
  obras_suspendidas: number;
  presupuesto_total_contratado: number;
  monto_total_ejercido: number;
  saldo_total_por_ejercer: number;
  avance_fisico_promedio_pct: number;
  avance_financiero_global_pct: number;
  retenciones_5_al_millar_totales: number;
  anticipos_otorgados_totales: number;
  anticipos_amortizados_totales: number;
}

interface ObraDashboard {
  id_obra: number;
  clave_obra: string;
  nombre_obra: string;
  numero_contrato: string;
  estatus: string;
  fecha_inicio_programada: string;
  fecha_termino_programada: string;
  presupuesto_autorizado: number;
  estimado_bruto: number;
  neto_autorizado: number;
  saldo_por_ejercer: number;
  avance_fisico_pct: number;
  avance_financiero_pct: number;
  avance_programado_pct: number;
  desviacion_fisica_pct: number;
  desviacion_fisico_financiera_pct: number;
  retencion_5_al_millar: number;
  anticipo_amortizado: number;
  incidencias_pendientes: number;
  total_reportes: number;
  total_estimaciones: number;
  semaforo_ejecutivo: 'EN_TIEMPO' | 'ATENCION' | 'RETRASO';
}

interface PuntoCurvaS {
  periodo: string;
  fecha_corte: string;
  programado_pct: number;
  fisico_real_pct: number;
  financiero_real_pct: number;
  desviacion_fisica: number;
  desviacion_financiera: number;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  token: string | null;
}

const formatMoney = (n: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(n || 0));

export const DashboardEjecutivoModal: React.FC<Props> = ({ isOpen, onClose, token }) => {
  const [resumen, setResumen] = useState<ResumenEjecutivo | null>(null);
  const [obras, setObras] = useState<ObraDashboard[]>([]);
  const [filtroEstatus, setFiltroEstatus] = useState('');
  const [selectedObraId, setSelectedObraId] = useState<number | null>(null);
  const [curvaPuntos, setCurvaPuntos] = useState<PuntoCurvaS[]>([]);
  const [loading, setLoading] = useState(false);

  const cargarDashboard = useCallback(async () => {
    if (!isOpen) return;
    setLoading(true);
    try {
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch('/api/v1/estimaciones/dashboard/ejecutivo', { headers }).catch(() => null);
      if (res && res.ok) {
        const data = await res.json();
        if (data && data.resumen_ejecutivo) {
          setResumen(data.resumen_ejecutivo);
          setObras(data.obras || []);
          if (data.obras && data.obras.length > 0) {
            setSelectedObraId((prev) => prev ?? data.obras[0].id_obra);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, [isOpen, token]);

  const cargarCurvaS = useCallback(async () => {
    if (!isOpen || !selectedObraId) return;
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
    const res = await fetch(`/api/v1/estimaciones/dashboard/obra/${selectedObraId}/curva-s`, {
      headers,
    }).catch(() => null);
    if (res && res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.puntos)) {
        setCurvaPuntos(data.puntos);
      }
    }
  }, [isOpen, selectedObraId, token]);

  useEffect(() => {
    cargarDashboard();
  }, [cargarDashboard]);

  useEffect(() => {
    cargarCurvaS();
  }, [cargarCurvaS]);

  if (!isOpen) return null;

  const obrasFiltradas = filtroEstatus
    ? obras.filter((o) => o.estatus === filtroEstatus || o.semaforo_ejecutivo === filtroEstatus)
    : obras;

  // Coordenadas SVG para la Curva S Ejecutiva (HU-068)
  const svgW = 640;
  const svgH = 220;
  const padL = 44;
  const padR = 20;
  const padT = 16;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const toX = (idx: number, total: number) =>
    total <= 1 ? padL : padL + (idx / (total - 1)) * plotW;
  const toY = (pct: number) =>
    padT + plotH - (Math.max(0, Math.min(100, pct)) / 100) * plotH;

  const buildPolyline = (getter: (p: PuntoCurvaS) => number) =>
    curvaPuntos.map((p, idx) => `${toX(idx, curvaPuntos.length)},${toY(getter(p))}`).join(' ');

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5 z-[80]">
      <div className="bg-white rounded-2xl max-w-6xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 overflow-y-auto max-h-[94vh] flex flex-col space-y-5 text-xs">
        {/* Cabecera */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Dashboard Ejecutivo de Dirección General — Control Físico, Financiero y Curva S
              </h3>
              <p className="text-[11px] text-slate-500">
                Indicadores ejecutivos consolidados, comparativa de ejercicio presupuestal y Curva S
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

        {/* KPIs Ejecutivos */}
        {resumen && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-slate-900 text-white">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Obras en Seguimiento</span>
              <div className="text-2xl font-extrabold mt-1">{resumen.total_obras}</div>
              <span className="text-[10px] text-emerald-400">
                {resumen.obras_en_ejecucion} en ejecución • {resumen.obras_terminadas_o_finiquitadas} terminadas/finiquitadas
              </span>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="text-[10px] uppercase tracking-wider text-emerald-700 font-bold">Avance Físico Promedio</span>
              <div className="text-2xl font-extrabold text-emerald-900 mt-1">{resumen.avance_fisico_promedio_pct.toFixed(2)}%</div>
              <span className="text-[10px] text-emerald-700">Bitácora de supervisión en campo</span>
            </div>
            <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200">
              <span className="text-[10px] uppercase tracking-wider text-indigo-700 font-bold">Avance Financiero Global</span>
              <div className="text-2xl font-extrabold text-indigo-900 mt-1">{resumen.avance_financiero_global_pct.toFixed(2)}%</div>
              <span className="text-[10px] text-indigo-700">
                Ejercido: {formatMoney(resumen.monto_total_ejercido)} de {formatMoney(resumen.presupuesto_total_contratado)}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
              <span className="text-[10px] uppercase tracking-wider text-amber-800 font-bold">Retenciones 5 al Millar y Anticipos</span>
              <div className="text-base font-extrabold text-amber-950 font-mono mt-1">
                {formatMoney(resumen.retenciones_5_al_millar_totales)}
              </div>
              <span className="text-[10px] text-amber-800">
                Amortizado: {formatMoney(resumen.anticipos_amortizados_totales)} / {formatMoney(resumen.anticipos_otorgados_totales)}
              </span>
            </div>
          </div>
        )}

        {/* Comparativa Avance Físico vs Avance Financiero por Obra */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h4 className="font-bold text-slate-900 flex items-center space-x-1.5">
              <Activity className="w-4 h-4 text-emerald-600" />
              <span>Comparativa de Avance Físico vs. Avance Financiero por Obra</span>
            </h4>
            <div className="flex items-center space-x-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={filtroEstatus}
                onChange={(e) => setFiltroEstatus(e.target.value)}
                className="p-1.5 rounded-lg border border-slate-300 bg-white text-xs"
              >
                <option value="">Todas las obras</option>
                <option value="EN_TIEMPO">En Tiempo</option>
                <option value="ATENCION">Con Atención</option>
                <option value="RETRASO">Con Retraso</option>
                <option value="EN_EJECUCION">En Ejecución</option>
                <option value="FINIQUITADA">Finiquitadas</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-8 text-slate-400">Cargando indicadores ejecutivos...</div>
          ) : obrasFiltradas.length === 0 ? (
            <div className="text-center py-8 text-slate-500">No hay obras para mostrar con el filtro aplicado.</div>
          ) : (
            <div className="space-y-3">
              {obrasFiltradas.map((o) => {
                const isSelected = selectedObraId === o.id_obra;
                const badgeSem =
                  o.semaforo_ejecutivo === 'EN_TIEMPO'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : o.semaforo_ejecutivo === 'ATENCION'
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-rose-100 text-rose-800 border-rose-300';

                return (
                  <div
                    key={o.id_obra}
                    onClick={() => setSelectedObraId(o.id_obra)}
                    className={`p-3.5 rounded-xl border bg-white cursor-pointer transition ${
                      isSelected ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                      <div>
                        <span className="font-mono font-bold text-slate-800 mr-2">[{o.clave_obra}]</span>
                        <strong className="text-slate-900">{o.nombre_obra}</strong>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeSem}`}>
                          {o.semaforo_ejecutivo.replace('_', ' ')}
                        </span>
                        <span className="text-[11px] font-mono text-slate-600">
                          {formatMoney(o.estimado_bruto)} / {formatMoney(o.presupuesto_autorizado)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="font-semibold text-emerald-800">Avance Físico Real:</span>
                          <span className="font-mono font-bold text-emerald-700">
                            {o.avance_fisico_pct.toFixed(2)}% (Prog: {o.avance_programado_pct.toFixed(2)}%)
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full transition-all"
                            style={{ width: `${Math.min(100, o.avance_fisico_pct)}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="font-semibold text-indigo-800">Avance Financiero (Estimaciones):</span>
                          <span className="font-mono font-bold text-indigo-700">
                            {o.avance_financiero_pct.toFixed(2)}% (Desv. Fís-Fin: {o.desviacion_fisico_financiera_pct.toFixed(2)}%)
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-indigo-600 rounded-full transition-all"
                            style={{ width: `${Math.min(100, o.avance_financiero_pct)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Curva S Ejecutiva */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="font-bold text-slate-900 flex items-center space-x-1.5">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                <span>Curva S Ejecutiva Acumulada</span>
              </h4>
              <p className="text-[11px] text-slate-500">
                Comportamiento acumulado: Avance Programado vs. Avance Físico Real vs. Avance Financiero Real
              </p>
            </div>
            {obras.length > 0 && (
              <select
                value={selectedObraId || ''}
                onChange={(e) => setSelectedObraId(Number(e.target.value))}
                className="p-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
              >
                {obras.map((o) => (
                  <option key={o.id_obra} value={o.id_obra}>
                    {o.clave_obra} — {o.nombre_obra}
                  </option>
                ))}
              </select>
            )}
          </div>

          {curvaPuntos.length > 0 ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-4 text-[11px] font-semibold">
                <span className="flex items-center space-x-1.5">
                  <span className="w-4 h-1 bg-slate-400 inline-block rounded" />
                  <span>Programado Contractual (%)</span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <span className="w-4 h-1 bg-emerald-600 inline-block rounded" />
                  <span>Avance Físico Real (%)</span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <span className="w-4 h-1 bg-indigo-600 inline-block rounded" />
                  <span>Avance Financiero Real (%)</span>
                </span>
              </div>

              <div className="overflow-x-auto bg-slate-50 rounded-xl p-3 border border-slate-200">
                <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full max-w-3xl mx-auto h-56" aria-label="Gráfica Curva S Ejecutiva">
                  {[0, 25, 50, 75, 100].map((pct) => {
                    const y = toY(pct);
                    return (
                      <g key={pct}>
                        <line x1={padL} y1={y} x2={svgW - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                        <text x={padL - 8} y={y + 3} textAnchor="end" fontSize="9" fill="#64748b">
                          {pct}%
                        </text>
                      </g>
                    );
                  })}

                  <polyline fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="5 3" points={buildPolyline((p) => p.programado_pct)} />
                  <polyline fill="none" stroke="#059669" strokeWidth="3" points={buildPolyline((p) => p.fisico_real_pct)} />
                  <polyline fill="none" stroke="#4f46e5" strokeWidth="3" points={buildPolyline((p) => p.financiero_real_pct)} />

                  {curvaPuntos.map((p, idx) => {
                    const x = toX(idx, curvaPuntos.length);
                    return (
                      <g key={idx}>
                        <circle cx={x} cy={toY(p.programado_pct)} r="3" fill="#94a3b8" />
                        <circle cx={x} cy={toY(p.fisico_real_pct)} r="4" fill="#059669" />
                        <circle cx={x} cy={toY(p.financiero_real_pct)} r="4" fill="#4f46e5" />
                        <text x={x} y={svgH - 8} textAnchor="middle" fontSize="9" fill="#475569">
                          {p.periodo}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-[11px] border border-slate-200 rounded-lg overflow-hidden">
                  <thead className="bg-slate-100 text-slate-700">
                    <tr>
                      <th className="p-2 text-left">Periodo</th>
                      <th className="p-2 text-left">Fecha de Corte</th>
                      <th className="p-2 text-right">Programado</th>
                      <th className="p-2 text-right">Físico Real</th>
                      <th className="p-2 text-right">Financiero Real</th>
                      <th className="p-2 text-right">Desviación Física</th>
                      <th className="p-2 text-right">Desviación Financiera</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {curvaPuntos.map((p, i) => (
                      <tr key={i}>
                        <td className="p-2 font-semibold">{p.periodo}</td>
                        <td className="p-2 font-mono">{p.fecha_corte}</td>
                        <td className="p-2 text-right font-mono">{p.programado_pct.toFixed(2)}%</td>
                        <td className="p-2 text-right font-mono font-bold text-emerald-700">{p.fisico_real_pct.toFixed(2)}%</td>
                        <td className="p-2 text-right font-mono font-bold text-indigo-700">{p.financiero_real_pct.toFixed(2)}%</td>
                        <td className={`p-2 text-right font-mono font-bold ${p.desviacion_fisica < -5 ? 'text-rose-700' : 'text-slate-700'}`}>
                          {p.desviacion_fisica >= 0 ? '+' : ''}{p.desviacion_fisica.toFixed(2)}%
                        </td>
                        <td className={`p-2 text-right font-mono font-bold ${p.desviacion_financiera < -5 ? 'text-amber-700' : 'text-slate-700'}`}>
                          {p.desviacion_financiera >= 0 ? '+' : ''}{p.desviacion_financiera.toFixed(2)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="text-center py-6 text-slate-400">Seleccione una obra para generar la Curva S ejecutiva.</div>
          )}
        </div>
      </div>
    </div>
  );
};
