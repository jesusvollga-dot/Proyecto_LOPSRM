import React, { useEffect, useState, useCallback } from 'react';
import {
  X,
  Calculator,
  FileSpreadsheet,
  Download,
  CheckCircle,
  Plus,
  Scale,
} from 'lucide-react';
import {
  numeroALetrasMXN,
  numeroEnTexto,
  generarPdfEstimacionBlob,
  type EstimacionFormatoClient,
} from '../utils/estimacion-pdf.client';

interface ObraLite {
  id_obra: number;
  clave_obra: string;
  nombre_obra: string;
  numero_contrato: string;
  presupuesto_autorizado: number;
  porcentaje_anticipo?: number;
  fecha_inicio_programada: string;
  fecha_termino_programada: string;
  estatus?: string;
  dependencia_convocante?: string | null;
  razon_social_contratista?: string | null;
  rfc_contratista?: string | null;
  registro_iva_contratista?: string | null;
  registro_cmic_contratista?: string | null;
  registro_padron_contratista?: string | null;
  lugar_obra?: string | null;
  fianza_cumplimiento_num?: string | null;
  fianza_anticipo_num?: string | null;
  asignaciones?: Array<{
    rol_en_obra: string;
    usuario?: { nombre_completo: string };
  }>;
}

interface EstimacionItem {
  id_estimacion: number;
  id_obra: number;
  numero_estimacion: number;
  periodo_inicio: string;
  periodo_fin: string;
  fecha_corte?: string;
  importe_bruto: number;
  amortizacion_anticipo: number;
  subtotal: number;
  iva: number;
  retencion_5_al_millar: number;
  retencion_atraso_programa: number;
  otras_retenciones: number;
  total_a_pagar: number;
  es_finiquito: boolean;
  estatus_semaforo: 'AMARILLO' | 'NARANJA' | 'VERDE' | 'ROJO';
  motivo_rechazo?: string | null;
  fecha_limite_15_dias?: string | null;
  detalles?: Array<{
    id_concepto: number;
    cantidad_ejecutada: number;
    precio_unitario: number;
    concepto?: {
      id_concepto: number;
      clave_concepto: string;
      descripcion: string;
      unidad_medida: string;
      cantidad: number;
      partida: string;
      partida_rel?: { codigo_partida: string; nombre_partida: string };
    };
  }>;
}

interface ConceptoCatalogo {
  id_concepto: number;
  clave_concepto: string;
  descripcion: string;
  unidad_medida: string;
  cantidad: number;
  costo_directo_unitario: number;
  partida: string;
  estimado_anterior?: number;
  por_ejecutar?: number;
  es_extraordinario?: boolean;
}

interface BalanceObraData {
  monto_contrato_original: number;
  monto_convenios: number;
  monto_total_autorizado: number;
  porcentaje_anticipo: number;
  anticipo_otorgado: number;
  anticipo_amortizado: number;
  saldo_anticipo_por_amortizar: number;
  total_estimado_bruto: number;
  saldo_contrato_por_estimar: number;
  avance_financiero_pct: number;
  retencion_5_al_millar_acumulada: number;
  retencion_atraso_acumulada: number;
  otras_retenciones_acumuladas: number;
  total_deducciones_y_retenciones: number;
  subtotal_gravable: number;
  iva_acumulado: number;
  total_neto_estimado: number;
  total_neto_autorizado_pagado: number;
  saldo_neto_pendiente_autorizar: number;
  cantidad_estimaciones: number;
  estimaciones_autorizadas: number;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  obra: ObraLite | null;
  token: string | null;
  userRole?: string;
}

const round2 = (n: number) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;

const getLocalTodayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const formatMoney = (n: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(n || 0));

const formatPct = (n: number) => `${Number(n || 0).toFixed(2)}%`;

export const EstimacionesRetencionesModal: React.FC<Props> = ({
  isOpen,
  onClose,
  obra,
  token,
  userRole,
}) => {
  const [activeTab, setActiveTab] = useState<'FORMATO' | 'NUEVA' | 'BALANCE'>('FORMATO');
  const [excelSheet, setExcelSheet] = useState<'CARATULA' | 'PORTADA' | 'RESUMEN'>('CARATULA');
  const [estimaciones, setEstimaciones] = useState<EstimacionItem[]>([]);
  const [selectedEstId, setSelectedEstId] = useState<number | null>(null);
  const [formatoData, setFormatoData] = useState<EstimacionFormatoClient | null>(null);
  const [balanceData, setBalanceData] = useState<BalanceObraData | null>(null);
  const [conceptos, setConceptos] = useState<ConceptoCatalogo[]>([]);
  const [, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Formulario nueva estimación + retenciones
  const [periodoInicio, setPeriodoInicio] = useState(getLocalTodayStr());
  const [periodoFin, setPeriodoFin] = useState(getLocalTodayStr());
  const [numeroAdendum, setNumeroAdendum] = useState('');
  const [retencionAtraso, setRetencionAtraso] = useState<number>(0);
  const [otrasRetenciones, setOtrasRetenciones] = useState<number>(0);
  const [esFiniquito, setEsFiniquito] = useState(false);
  const [observaciones, setObservaciones] = useState('');
  const [cantidadesInput, setCantidadesInput] = useState<Record<number, number>>({});
  const [rechazoMotivo, setRechazoMotivo] = useState('');
  const [showRechazoInput, setShowRechazoInput] = useState(false);

  const buildLocalFallbackFormato = useCallback(
    (est: EstimacionItem, allEst: EstimacionItem[]): EstimacionFormatoClient => {
      if (!obra) throw new Error('Obra requerida');
      const pctAnt = Number(obra.porcentaje_anticipo ?? 30);
      const contrato = Number(obra.presupuesto_autorizado || 0);
      const impAnticipo = round2(contrato * (pctAnt / 100));
      const prevs = allEst.filter((e) => e.numero_estimacion < est.numero_estimacion && e.estatus_semaforo !== 'ROJO');
      const estAnt = round2(prevs.reduce((s, e) => s + Number(e.importe_bruto), 0));
      const amortAnt = round2(prevs.reduce((s, e) => s + Number(e.amortizacion_anticipo), 0));
      const estAct = round2(Number(est.importe_bruto));
      const estAcum = round2(estAnt + estAct);
      const saldoEst = round2(contrato - estAcum);
      const amortAct = round2(Number(est.amortizacion_anticipo));
      const amortAcum = round2(amortAnt + amortAct);
      const saldoAmort = Math.max(0, round2(impAnticipo - amortAcum));

      const cantAnteriorMap = new Map<number, number>();
      for (const prev of prevs) {
        for (const dPrev of prev.detalles || []) {
          cantAnteriorMap.set(
            dPrev.id_concepto,
            round2((cantAnteriorMap.get(dPrev.id_concepto) || 0) + Number(dPrev.cantidad_ejecutada)),
          );
        }
      }

      const partMap = new Map<string, { codigo: string; nombre: string; importe: number; conceptos: any[] }>();
      let idx = 1;
      for (const d of est.detalles || []) {
        const cod = d.concepto?.partida_rel?.codigo_partida || d.concepto?.partida || 'IB.01';
        const nom = d.concepto?.partida_rel?.nombre_partida || d.concepto?.partida || 'Conceptos de Obra';
        if (!partMap.has(cod)) partMap.set(cod, { codigo: cod, nombre: nom, importe: 0, conceptos: [] });
        const imp = round2(Number(d.cantidad_ejecutada) * Number(d.precio_unitario));
        const p = partMap.get(cod)!;
        p.importe = round2(p.importe + imp);
        const cantProj = Number(d.concepto?.cantidad || d.cantidad_ejecutada);
        const cantAnt = cantAnteriorMap.get(d.id_concepto) || 0;
        const cantAct = Number(d.cantidad_ejecutada);
        const totalEst = round2(cantAnt + cantAct);
        p.conceptos.push({
          consecutivo: idx++,
          especificacion_num: d.concepto?.clave_concepto || `CON-${d.id_concepto}`,
          concepto_obra: d.concepto?.descripcion || 'Concepto de obra ejecutado',
          unidad: d.concepto?.unidad_medida || 'm2',
          segun_proyecto: cantProj,
          hasta_estimacion_anterior: cantAnt,
          de_esta_estimacion: cantAct,
          total_estimado: totalEst,
          por_ejecutar: round2(cantProj - totalEst),
          precio_unitario: Number(d.precio_unitario),
          importe: imp,
        });
      }

      const partidasArr = Array.from(partMap.values());
      return {
        dependencia: obra.dependencia_convocante || 'DIRECCIÓN GENERAL DE OBRAS PÚBLICAS',
        subdireccion: 'SUBDIRECCIÓN DE CONTROL DE OBRAS',
        gerencia: 'GERENCIA DE SUPERVISIÓN',
        fecha_emision: est.fecha_corte || est.periodo_fin,
        descripcion_obra: obra.nombre_obra,
        clave_obra: obra.clave_obra,
        lugar_obra: obra.lugar_obra || 'Ciudad de México',
        contrato: {
          numero_contrato: obra.numero_contrato,
          fecha_contrato: obra.fecha_inicio_programada,
          numero_adendum: 'N/A',
          fecha_adendum: 'N/A',
          fianza_cumplimiento: obra.fianza_cumplimiento_num || 'En expediente (10% Art. 48 LOPSRM)',
          fianza_anticipo: obra.fianza_anticipo_num || 'En expediente (100% Art. 48 LOPSRM)',
          periodo_autorizado: `Del ${obra.fecha_inicio_programada} al ${obra.fecha_termino_programada}`,
        },
        contratista: {
          razon_social: obra.razon_social_contratista || 'Contratista Adjudicado',
          rfc: obra.rfc_contratista || 'N/A',
          registro_iva: obra.registro_iva_contratista || 'N/A',
          registro_cmic: obra.registro_cmic_contratista || 'N/A',
          registro_padron: obra.registro_padron_contratista || 'N/A',
        },
        estimacion: {
          id_estimacion: est.id_estimacion,
          numero_estimacion: est.numero_estimacion,
          numero_texto: numeroEnTexto(est.numero_estimacion),
          periodo: `Del ${est.periodo_inicio} al ${est.periodo_fin}`,
          estatus_semaforo: est.estatus_semaforo,
        },
        importes_sin_iva: {
          importe_contrato: contrato,
          estimado_acumulado_anterior: estAnt,
          porcentaje_anterior: contrato > 0 ? round2((estAnt / contrato) * 100) : 0,
          estimacion_actual: estAct,
          porcentaje_actual: contrato > 0 ? round2((estAct / contrato) * 100) : 0,
          estimado_acumulado_actual: estAcum,
          porcentaje_acumulado_actual: contrato > 0 ? round2((estAcum / contrato) * 100) : 0,
          saldo_por_estimar: saldoEst,
          porcentaje_saldo: contrato > 0 ? round2((saldoEst / contrato) * 100) : 0,
        },
        del_anticipo: {
          porcentaje_anticipo_contrato: pctAnt,
          importe_anticipo: impAnticipo,
          amortizado_acumulado_anterior: amortAnt,
          porcentaje_amortizado_anterior: impAnticipo > 0 ? round2((amortAnt / impAnticipo) * 100) : 0,
          amortizacion_actual: amortAct,
          porcentaje_amortizacion_actual: impAnticipo > 0 ? round2((amortAct / impAnticipo) * 100) : 0,
          amortizado_acumulado_actual: amortAcum,
          porcentaje_amortizado_actual: impAnticipo > 0 ? round2((amortAcum / impAnticipo) * 100) : 0,
          saldo_por_amortizar: saldoAmort,
          porcentaje_saldo_anticipo: impAnticipo > 0 ? round2((saldoAmort / impAnticipo) * 100) : 0,
        },
        neto_a_recibir: {
          importe_estimacion: estAct,
          amortizacion_anticipo: amortAct,
          subtotal: round2(est.subtotal),
          iva: round2(est.iva),
          retencion_5_al_millar: round2(est.retencion_5_al_millar),
          retencion_atraso_programa: round2(est.retencion_atraso_programa || 0),
          otras_retenciones: round2(est.otras_retenciones || 0),
          neto_a_recibir: round2(est.total_a_pagar),
        },
        partidas_portada: partidasArr.map((p) => ({
          codigo_partida: p.codigo,
          nombre_partida: p.nombre,
          conceptos: p.conceptos,
        })),
        resumen_partidas: partidasArr.map((p) => ({
          codigo_partida: p.codigo,
          nombre_partida: p.nombre,
          importe: p.importe,
        })),
        importe_bruto_letras: numeroALetrasMXN(estAct),
        neto_recibir_letras: numeroALetrasMXN(est.total_a_pagar),
      };
    },
    [obra],
  );

  const cargarDatos = useCallback(async () => {
    if (!obra || !isOpen) return;
    setLoading(true);
    try {
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
      const [resEst, resBal, resConceptosEst] = await Promise.all([
        fetch(`/api/v1/estimaciones/obra/${obra.id_obra}`, { headers }).catch(() => null),
        fetch(`/api/v1/estimaciones/obra/${obra.id_obra}/balance`, { headers }).catch(() => null),
        fetch(`/api/v1/estimaciones/obra/${obra.id_obra}/conceptos-estimables`, { headers }).catch(() => null),
      ]);

      let estList: EstimacionItem[] = [];
      if (resEst && resEst.ok) {
        const data = await resEst.json();
        if (Array.isArray(data)) estList = data;
      }
      setEstimaciones(estList);

      if (resBal && resBal.ok) {
        const bal = await resBal.json();
        if (bal && typeof bal.monto_contrato_original !== 'undefined') setBalanceData(bal);
      }

      if (resConceptosEst && resConceptosEst.ok) {
        const list = await resConceptosEst.json();
        if (Array.isArray(list) && list.length > 0) {
          setConceptos(list);
        } else {
          const resCat = await fetch(`/api/v1/catalogos/obra/${obra.id_obra}`, { headers }).catch(() => null);
          if (resCat && resCat.ok) {
            const cat = await resCat.json();
            if (cat && Array.isArray(cat.conceptos)) setConceptos(cat.conceptos);
          }
        }
      } else {
        const resCat = await fetch(`/api/v1/catalogos/obra/${obra.id_obra}`, { headers }).catch(() => null);
        if (resCat && resCat.ok) {
          const cat = await resCat.json();
          if (cat && Array.isArray(cat.conceptos)) setConceptos(cat.conceptos);
        }
      }

      if (estList.length > 0) {
        const target = estList[estList.length - 1];
        setSelectedEstId(target.id_estimacion);
        const resFmt = await fetch(`/api/v1/estimaciones/${target.id_estimacion}/formato`, { headers }).catch(() => null);
        if (resFmt && resFmt.ok) {
          const fmt = await resFmt.json();
          if (fmt && fmt.importes_sin_iva) setFormatoData(fmt);
          else setFormatoData(buildLocalFallbackFormato(target, estList));
        } else {
          setFormatoData(buildLocalFallbackFormato(target, estList));
        }
      } else {
        setSelectedEstId(null);
        setFormatoData(null);
      }
    } finally {
      setLoading(false);
    }
  }, [obra, isOpen, token, buildLocalFallbackFormato]);

  useEffect(() => {
    if (obra && isOpen) {
      const hoy = getLocalTodayStr();
      const inicioDef =
        obra.fecha_inicio_programada && obra.fecha_inicio_programada <= hoy
          ? obra.fecha_inicio_programada
          : hoy;
      setPeriodoInicio(inicioDef);
      setPeriodoFin(hoy >= inicioDef ? hoy : inicioDef);
    }
  }, [obra, isOpen]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const handleSeleccionarEstimacion = async (est: EstimacionItem) => {
    setSelectedEstId(est.id_estimacion);
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
    const resFmt = await fetch(`/api/v1/estimaciones/${est.id_estimacion}/formato`, { headers }).catch(() => null);
    if (resFmt && resFmt.ok) {
      const fmt = await resFmt.json();
      if (fmt && fmt.importes_sin_iva) {
        setFormatoData(fmt);
        return;
      }
    }
    setFormatoData(buildLocalFallbackFormato(est, estimaciones));
  };

  // Cálculo reactivo en vivo para Amortización de Anticipo, 5 al Millar y Neto a Recibir
  const importeBrutoEnVivo = round2(
    conceptos.reduce((sum, c) => {
      const qty = Number(cantidadesInput[c.id_concepto] || 0);
      return sum + (qty > 0 ? round2(qty * Number(c.costo_directo_unitario)) : 0);
    }, 0),
  );
  const pctAnticipoObra = Number(obra?.porcentaje_anticipo ?? 30);
  const anticipoTotalObra = round2(Number(obra?.presupuesto_autorizado || 0) * (pctAnticipoObra / 100));
  const amortizadoAnterior = round2(
    balanceData?.anticipo_amortizado ??
      estimaciones.filter((e) => e.estatus_semaforo !== 'ROJO').reduce((s, e) => s + Number(e.amortizacion_anticipo), 0),
  );
  const saldoPorAmortizarAnterior = Math.max(0, round2(anticipoTotalObra - amortizadoAnterior));
  const amortizacionBruta = esFiniquito
    ? saldoPorAmortizarAnterior
    : round2(importeBrutoEnVivo * (pctAnticipoObra / 100));
  const amortizacionActualEnVivo = Math.min(
    amortizacionBruta,
    saldoPorAmortizarAnterior,
    Math.max(0, importeBrutoEnVivo),
  );
  const retencion5MillarEnVivo = round2(importeBrutoEnVivo * 0.005);
  const subtotalEnVivo = Math.max(0, round2(importeBrutoEnVivo - amortizacionActualEnVivo));
  const ivaEnVivo = round2(subtotalEnVivo * 0.16);
  const netoSinClamp = round2(
    subtotalEnVivo + ivaEnVivo - retencion5MillarEnVivo - Number(retencionAtraso || 0) - Number(otrasRetenciones || 0),
  );
  const netoEnVivo = Math.max(0, netoSinClamp);
  const retencionesExcedenNeto = importeBrutoEnVivo > 0 && netoSinClamp < 0;
  const fechasInvalidas =
    !periodoInicio ||
    !periodoFin ||
    periodoFin < periodoInicio ||
    (obra?.fecha_inicio_programada ? periodoInicio < obra.fecha_inicio_programada : false);

  const handleCrearEstimacion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!obra) return;
    setMsg(null);
    if (periodoFin < periodoInicio) {
      setMsg({ type: 'error', text: 'La fecha de fin del periodo no puede ser anterior a la fecha de inicio.' });
      return;
    }
    if (obra.fecha_inicio_programada && periodoInicio < obra.fecha_inicio_programada) {
      setMsg({
        type: 'error',
        text: `El periodo de estimación no puede iniciar antes de la fecha programada de la obra (${obra.fecha_inicio_programada}).`,
      });
      return;
    }
    if (retencionesExcedenNeto) {
      setMsg({
        type: 'error',
        text: 'Las retenciones y deductivas capturadas superan el importe neto disponible de la estimación.',
      });
      return;
    }
    const detalles = Object.entries(cantidadesInput)
      .filter(([, q]) => Number(q) > 0)
      .map(([id, q]) => ({ id_concepto: Number(id), cantidad_ejecutada: Number(q) }));

    if (detalles.length === 0) {
      setMsg({ type: 'error', text: 'Capture la cantidad ejecutada de al menos un concepto del catálogo.' });
      return;
    }

    try {
      const res = await fetch('/api/v1/estimaciones', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          id_obra: obra.id_obra,
          periodo_inicio: periodoInicio,
          periodo_fin: periodoFin,
          fecha_corte: periodoFin,
          numero_adendum: numeroAdendum.trim() || undefined,
          retencion_atraso_programa: Number(retencionAtraso || 0),
          otras_retenciones: Number(otrasRetenciones || 0),
          es_finiquito: esFiniquito,
          observaciones: observaciones.trim() || undefined,
          detalles,
        }),
      });

      if (res.ok) {
        setMsg({
          type: 'success',
          text: 'Estimación registrada con cálculo normativo de amortización de anticipo y retención del 5 al millar.',
        });
        setCantidadesInput({});
        setActiveTab('FORMATO');
        await cargarDatos();
      } else {
        const err = await res.json().catch(() => ({}));
        setMsg({ type: 'error', text: err.message || 'No se pudo registrar la estimación.' });
      }
    } catch {
      setMsg({ type: 'error', text: 'Error de conexión al guardar la estimación.' });
    }
  };

  const handleCambiarSemaforo = async (nuevoEstado: 'AMARILLO' | 'NARANJA' | 'VERDE' | 'ROJO') => {
    if (!selectedEstId) return;
    if (nuevoEstado === 'ROJO' && !rechazoMotivo.trim()) {
      setShowRechazoInput(true);
      return;
    }
    setMsg(null);
    const res = await fetch(`/api/v1/estimaciones/${selectedEstId}/semaforo`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        estatus_semaforo: nuevoEstado,
        motivo_rechazo: nuevoEstado === 'ROJO' ? rechazoMotivo.trim() : undefined,
      }),
    }).catch(() => null);

    if (res && res.ok) {
      setMsg({ type: 'success', text: `Estatus de la estimación actualizado a ${nuevoEstado}.` });
      setShowRechazoInput(false);
      setRechazoMotivo('');
      await cargarDatos();
    } else {
      const err = res ? await res.json().catch(() => ({})) : {};
      setMsg({ type: 'error', text: err.message || 'No tiene permisos o falló la transición del semáforo.' });
    }
  };

  const handleDescargarPdf = async () => {
    if (!formatoData) return;
    if (token && selectedEstId) {
      try {
        const res = await fetch(`/api/v1/estimaciones/${selectedEstId}/pdf`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const blob = await res.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `Estimacion_${String(formatoData.estimacion.numero_estimacion).padStart(2, '0')}_${formatoData.clave_obra}.pdf`;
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
    const { blob, nombreArchivo } = generarPdfEstimacionBlob(formatoData);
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

  const semaforoBadge = (st: string) => {
    if (st === 'VERDE') return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    if (st === 'NARANJA') return 'bg-amber-100 text-amber-900 border-amber-300';
    if (st === 'ROJO') return 'bg-rose-100 text-rose-800 border-rose-300';
    return 'bg-yellow-100 text-yellow-800 border-yellow-300';
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5 z-[80]">
      <div className="bg-white rounded-2xl max-w-6xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 overflow-y-auto max-h-[94vh] flex flex-col space-y-4 text-xs">
        {/* Cabecera */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Estimaciones, Amortización de Anticipo y Retenciones — [{obra.clave_obra}]
              </h3>
              <p className="text-[11px] text-slate-500">
                Formato oficial del cliente (Carátula, Hoja Portada y Hoja Resumen) • Arts. 50 y 54 LOPSRM; Arts. 127 a 143 RLOPSRM
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {formatoData && (
              <button
                type="button"
                onClick={handleDescargarPdf}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center space-x-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar PDF Estimación</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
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

        {/* Pestañas Principales */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('FORMATO')}
            className={`px-3.5 py-2 rounded-lg font-semibold flex items-center space-x-1.5 transition ${
              activeTab === 'FORMATO' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Formato de Estimación (3 Hojas)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('NUEVA')}
            className={`px-3.5 py-2 rounded-lg font-semibold flex items-center space-x-1.5 transition ${
              activeTab === 'NUEVA' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Formular Estimación y Retenciones</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('BALANCE')}
            className={`px-3.5 py-2 rounded-lg font-semibold flex items-center space-x-1.5 transition ${
              activeTab === 'BALANCE' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>Balance de Retenciones de Obra</span>
          </button>
        </div>

        {/* CONTENIDO TAB 1: FORMATO OFICIAL ESTIMACION.xls */}
        {activeTab === 'FORMATO' && (
          <div className="space-y-4">
            {/* Selector de estimación existente + semáforo */}
            {estimaciones.length > 0 ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                  <span className="font-bold text-slate-700">Estimación seleccionada:</span>
                  {estimaciones.map((est) => (
                    <button
                      key={est.id_estimacion}
                      type="button"
                      onClick={() => handleSeleccionarEstimacion(est)}
                      className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] font-bold transition ${
                        selectedEstId === est.id_estimacion
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      Est. #{est.numero_estimacion} ({est.estatus_semaforo})
                    </button>
                  ))}
                </div>

                {formatoData && (
                  <div className="flex items-center space-x-2 flex-wrap">
                    <span className={`px-2.5 py-1 rounded-full font-bold border text-[11px] ${semaforoBadge(formatoData.estimacion.estatus_semaforo)}`}>
                      Semáforo: {formatoData.estimacion.estatus_semaforo}
                    </span>
                    {(userRole === 'SUPERVISOR' || userRole === 'ADMINISTRADOR') &&
                      formatoData.estimacion.estatus_semaforo === 'AMARILLO' && (
                        <button
                          type="button"
                          onClick={() => handleCambiarSemaforo('NARANJA')}
                          className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-semibold"
                        >
                          Visto Bueno (Naranja)
                        </button>
                      )}
                    {(userRole === 'RESIDENTE' || userRole === 'ADMINISTRADOR') &&
                      formatoData.estimacion.estatus_semaforo === 'NARANJA' && (
                        <button
                          type="button"
                          onClick={() => handleCambiarSemaforo('VERDE')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center space-x-1"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Autorizar Pago (Verde)</span>
                        </button>
                      )}
                    {userRole === 'RESIDENTE' &&
                      formatoData.estimacion.estatus_semaforo === 'AMARILLO' && (
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 border border-slate-300 text-[11px] font-medium">
                          En espera de Visto Bueno Técnico del Supervisor
                        </span>
                      )}
                    {(userRole === 'SUPERINTENDENTE' || userRole === 'ADMINISTRADOR') &&
                      formatoData.estimacion.estatus_semaforo === 'ROJO' && (
                        <button
                          type="button"
                          onClick={() => handleCambiarSemaforo('AMARILLO')}
                          className="px-2.5 py-1 rounded-lg bg-yellow-500 hover:bg-yellow-600 text-white font-semibold"
                        >
                          Reenviar Corregida (Amarillo)
                        </button>
                      )}
                    {(userRole === 'SUPERVISOR' || userRole === 'RESIDENTE' || userRole === 'ADMINISTRADOR') &&
                      formatoData.estimacion.estatus_semaforo !== 'VERDE' &&
                      formatoData.estimacion.estatus_semaforo !== 'ROJO' && (
                        <button
                          type="button"
                          onClick={() => handleCambiarSemaforo('ROJO')}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold"
                        >
                          Rechazar (Rojo)
                        </button>
                      )}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-300 space-y-2">
                <FileSpreadsheet className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="font-bold text-slate-700">Aún no hay estimaciones formuladas para esta obra</p>
                <p className="text-slate-500">Utilice la pestaña &ldquo;Formular Estimación y Retenciones&rdquo; para generar la Estimación 1.</p>
              </div>
            )}

            {showRechazoInput && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2">
                <input
                  type="text"
                  value={rechazoMotivo}
                  onChange={(e) => setRechazoMotivo(e.target.value)}
                  placeholder="Indique el motivo técnico o normativo del rechazo..."
                  className="flex-1 p-2 rounded-lg border border-rose-300 bg-white"
                />
                <button
                  type="button"
                  onClick={() => handleCambiarSemaforo('ROJO')}
                  className="px-3 py-2 rounded-lg bg-rose-700 text-white font-semibold"
                >
                  Confirmar Rechazo
                </button>
              </div>
            )}

            {/* Plazo perentorio de 15 días (Art. 54 LOPSRM) y motivo de rechazo */}
            {(() => {
              const estSel = estimaciones.find((e) => e.id_estimacion === selectedEstId);
              if (!estSel) return null;
              const limite = estSel.fecha_limite_15_dias ? new Date(estSel.fecha_limite_15_dias) : null;
              const diasRestantes = limite
                ? Math.ceil((limite.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                : null;
              return (
                <div className="space-y-2">
                  {/* Stepper Visual del Flujo Semáforo de 15 Días (Art. 54 LOPSRM) */}
                  <div className="grid grid-cols-3 gap-2 text-[10px]">
                    <div
                      className={`p-2 rounded-lg border font-semibold ${
                        estSel.estatus_semaforo === 'AMARILLO'
                          ? 'bg-yellow-50 border-yellow-400 text-yellow-900 ring-1 ring-yellow-300'
                          : estSel.estatus_semaforo === 'NARANJA' || estSel.estatus_semaforo === 'VERDE'
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      1. Formulación (Días 1–5) • Superintendente
                    </div>
                    <div
                      className={`p-2 rounded-lg border font-semibold ${
                        estSel.estatus_semaforo === 'NARANJA'
                          ? 'bg-amber-50 border-amber-400 text-amber-900 ring-1 ring-amber-300'
                          : estSel.estatus_semaforo === 'VERDE'
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      2. Visto Bueno (Días 6–10) • Supervisor
                    </div>
                    <div
                      className={`p-2 rounded-lg border font-semibold ${
                        estSel.estatus_semaforo === 'VERDE'
                          ? 'bg-emerald-100 border-emerald-500 text-emerald-950 ring-1 ring-emerald-300'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      3. Autorización Pago (Días 11–15) • Residente
                    </div>
                  </div>
                  {estSel.estatus_semaforo !== 'VERDE' && estSel.estatus_semaforo !== 'ROJO' && limite && diasRestantes !== null && (
                    <div
                      className={`px-3 py-2 rounded-xl border text-[11px] font-semibold flex items-center justify-between ${
                        diasRestantes < 0
                          ? 'bg-rose-50 border-rose-200 text-rose-800'
                          : diasRestantes <= 5
                          ? 'bg-amber-50 border-amber-200 text-amber-900'
                          : 'bg-blue-50 border-blue-200 text-blue-800'
                      }`}
                    >
                      <span>
                        Ciclo de Revisión y Pago (Art. 54 LOPSRM — máx. 15 días naturales): Fecha límite{' '}
                        <strong className="font-mono">{limite.toISOString().split('T')[0]}</strong>
                      </span>
                      <span className="font-mono font-bold">
                        {diasRestantes < 0
                          ? `Vencido por ${Math.abs(diasRestantes)} día(s)`
                          : `${diasRestantes} día(s) restante(s)`}
                      </span>
                    </div>
                  )}
                  {estSel.estatus_semaforo === 'ROJO' && estSel.motivo_rechazo && (
                    <div className="px-3 py-2 rounded-xl border bg-rose-50 border-rose-300 text-rose-900 text-[11px]">
                      <strong>Motivo de Rechazo (Semáforo Rojo):</strong> {estSel.motivo_rechazo}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Sub-pestañas exactas de ESTIMACION.xls */}
            {formatoData && (
              <div className="space-y-3">
                <div className="flex space-x-2 bg-slate-100 p-1 rounded-xl w-fit">
                  <button
                    type="button"
                    onClick={() => setExcelSheet('CARATULA')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition ${
                      excelSheet === 'CARATULA' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    1. Carátula de Estimación
                  </button>
                  <button
                    type="button"
                    onClick={() => setExcelSheet('PORTADA')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition ${
                      excelSheet === 'PORTADA' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    2. Hoja Portada
                  </button>
                  <button
                    type="button"
                    onClick={() => setExcelSheet('RESUMEN')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition ${
                      excelSheet === 'RESUMEN' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    3. Hoja Resumen
                  </button>
                </div>

                {/* HOJA 1: CARÁTULA DE ESTIMACIÓN */}
                {excelSheet === 'CARATULA' && (
                  <div className="border-2 border-slate-300 rounded-xl overflow-hidden bg-white shadow-sm">
                    <div className="bg-slate-900 text-white p-3.5 flex justify-between items-center">
                      <div>
                        <div className="font-bold text-xs tracking-wide">{formatoData.dependencia}</div>
                        <div className="text-[10px] text-slate-300">
                          {formatoData.subdireccion} • {formatoData.gerencia}
                        </div>
                        <div className="text-sm font-extrabold text-emerald-400 mt-0.5">CARÁTULA DE ESTIMACIÓN</div>
                      </div>
                      <div className="text-right font-mono text-[11px]">
                        <div>HOJA 1 DE 1</div>
                        <div>FECHA: {formatoData.fecha_emision}</div>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 border-b border-slate-200">
                      <span className="font-bold text-slate-600 uppercase text-[10px]">
                        DESCRIPCIÓN DE LA OBRA O SERVICIO:
                      </span>
                      <div className="font-bold text-slate-900 mt-0.5">{formatoData.descripcion_obra}</div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 border-b border-slate-200 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                      <div className="p-3 space-y-1">
                        <div className="font-bold text-[10px] uppercase text-slate-500">CONTRATO</div>
                        <div><strong>NÚMERO DEL CONTRATO:</strong> {formatoData.contrato.numero_contrato}</div>
                        <div><strong>FECHA DEL CONTRATO:</strong> {formatoData.contrato.fecha_contrato}</div>
                      </div>
                      <div className="p-3 space-y-1">
                        <div className="font-bold text-[10px] uppercase text-slate-500">CONTRATISTA</div>
                        <div><strong>RAZÓN SOCIAL:</strong> {formatoData.contratista.razon_social}</div>
                        <div><strong>REGISTRO FEDERAL DE CONTRIBUYENTES (RFC):</strong> {formatoData.contratista.rfc}</div>
                      </div>
                      <div className="p-3 space-y-1">
                        <div className="font-bold text-[10px] uppercase text-slate-500">ESTIMACIÓN</div>
                        <div><strong>NÚMERO:</strong> {formatoData.estimacion.numero_estimacion} ({formatoData.estimacion.numero_texto})</div>
                        <div><strong>PERIODO:</strong> {formatoData.estimacion.periodo}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-4">
                      <div className="space-y-4">
                        {/* 1. IMPORTES SIN INCLUIR I.V.A. */}
                        <table className="w-full border border-slate-300 text-xs">
                          <thead className="bg-slate-800 text-white">
                            <tr>
                              <th className="p-2 text-left">1. IMPORTES SIN INCLUIR I.V.A.</th>
                              <th className="p-2 text-right">IMPORTE</th>
                              <th className="p-2 text-right">PORCENTAJE</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            <tr>
                              <td className="p-2 font-medium">IMPORTE DEL CONTRATO:</td>
                              <td className="p-2 text-right font-mono font-bold">{formatMoney(formatoData.importes_sin_iva.importe_contrato)}</td>
                              <td className="p-2 text-right font-mono">100.00%</td>
                            </tr>
                            <tr>
                              <td className="p-2">IMPORTE ESTIMADO ACUMULADO ANTERIOR:</td>
                              <td className="p-2 text-right font-mono">{formatMoney(formatoData.importes_sin_iva.estimado_acumulado_anterior)}</td>
                              <td className="p-2 text-right font-mono">{formatPct(formatoData.importes_sin_iva.porcentaje_anterior)}</td>
                            </tr>
                            <tr className="bg-emerald-50/60">
                              <td className="p-2 font-bold">IMPORTE DE LA ESTIMACIÓN ACTUAL:</td>
                              <td className="p-2 text-right font-mono font-bold text-emerald-800">{formatMoney(formatoData.importes_sin_iva.estimacion_actual)}</td>
                              <td className="p-2 text-right font-mono font-bold">{formatPct(formatoData.importes_sin_iva.porcentaje_actual)}</td>
                            </tr>
                            <tr>
                              <td className="p-2">IMPORTE ESTIMADO ACUMULADO ACTUAL:</td>
                              <td className="p-2 text-right font-mono">{formatMoney(formatoData.importes_sin_iva.estimado_acumulado_actual)}</td>
                              <td className="p-2 text-right font-mono">{formatPct(formatoData.importes_sin_iva.porcentaje_acumulado_actual)}</td>
                            </tr>
                            <tr className="bg-slate-50">
                              <td className="p-2 font-bold">SALDO POR ESTIMAR:</td>
                              <td className="p-2 text-right font-mono font-bold">{formatMoney(formatoData.importes_sin_iva.saldo_por_estimar)}</td>
                              <td className="p-2 text-right font-mono">{formatPct(formatoData.importes_sin_iva.porcentaje_saldo)}</td>
                            </tr>
                          </tbody>
                        </table>

                        {/* 2. DEL ANTICIPO */}
                        <table className="w-full border border-slate-300 text-xs">
                          <thead className="bg-slate-800 text-white">
                            <tr>
                              <th className="p-2 text-left">2. DEL ANTICIPO ({formatoData.del_anticipo.porcentaje_anticipo_contrato}%)</th>
                              <th className="p-2 text-right">IMPORTE</th>
                              <th className="p-2 text-right">PORCENTAJE</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            <tr>
                              <td className="p-2 font-medium">IMPORTE DEL ANTICIPO:</td>
                              <td className="p-2 text-right font-mono font-bold">{formatMoney(formatoData.del_anticipo.importe_anticipo)}</td>
                              <td className="p-2 text-right font-mono">100.00%</td>
                            </tr>
                            <tr>
                              <td className="p-2">IMPORTE AMORTIZADO ACUMULADO ANTERIOR:</td>
                              <td className="p-2 text-right font-mono">{formatMoney(formatoData.del_anticipo.amortizado_acumulado_anterior)}</td>
                              <td className="p-2 text-right font-mono">{formatPct(formatoData.del_anticipo.porcentaje_amortizado_anterior)}</td>
                            </tr>
                            <tr className="bg-amber-50/70">
                              <td className="p-2 font-bold">IMPORTE DE LA AMORTIZACIÓN ACTUAL:</td>
                              <td className="p-2 text-right font-mono font-bold text-amber-900">{formatMoney(formatoData.del_anticipo.amortizacion_actual)}</td>
                              <td className="p-2 text-right font-mono font-bold">{formatPct(formatoData.del_anticipo.porcentaje_amortizacion_actual)}</td>
                            </tr>
                            <tr>
                              <td className="p-2">IMPORTE AMORTIZADO ACUMULADO ACTUAL:</td>
                              <td className="p-2 text-right font-mono">{formatMoney(formatoData.del_anticipo.amortizado_acumulado_actual)}</td>
                              <td className="p-2 text-right font-mono">{formatPct(formatoData.del_anticipo.porcentaje_amortizado_actual)}</td>
                            </tr>
                            <tr className="bg-slate-50">
                              <td className="p-2 font-bold">SALDO POR AMORTIZAR:</td>
                              <td className="p-2 text-right font-mono font-bold">{formatMoney(formatoData.del_anticipo.saldo_por_amortizar)}</td>
                              <td className="p-2 text-right font-mono">{formatPct(formatoData.del_anticipo.porcentaje_saldo_anticipo)}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* 3. DEL NETO A RECIBIR */}
                      <div>
                        <table className="w-full border border-slate-300 text-xs">
                          <thead className="bg-emerald-800 text-white">
                            <tr>
                              <th className="p-2 text-left">3. DEL NETO A RECIBIR</th>
                              <th className="p-2 text-right">IMPORTE</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            <tr>
                              <td className="p-2.5">IMPORTE DE LA ESTIMACIÓN:</td>
                              <td className="p-2.5 text-right font-mono font-bold">{formatMoney(formatoData.neto_a_recibir.importe_estimacion)}</td>
                            </tr>
                            <tr>
                              <td className="p-2.5 text-amber-900">(-) AMORTIZACIÓN DEL ANTICIPO:</td>
                              <td className="p-2.5 text-right font-mono text-amber-900">{formatMoney(formatoData.neto_a_recibir.amortizacion_anticipo)}</td>
                            </tr>
                            <tr className="bg-slate-50">
                              <td className="p-2.5 font-bold">SUBTOTAL:</td>
                              <td className="p-2.5 text-right font-mono font-bold">{formatMoney(formatoData.neto_a_recibir.subtotal)}</td>
                            </tr>
                            <tr>
                              <td className="p-2.5">(+) I.V.A. (16%):</td>
                              <td className="p-2.5 text-right font-mono">{formatMoney(formatoData.neto_a_recibir.iva)}</td>
                            </tr>
                            <tr>
                              <td className="p-2.5 text-rose-800">(-) RETENCIÓN DEL 0.5% DE LA S.F.P. (5 AL MILLAR):</td>
                              <td className="p-2.5 text-right font-mono text-rose-800">{formatMoney(formatoData.neto_a_recibir.retencion_5_al_millar)}</td>
                            </tr>
                            <tr>
                              <td className="p-2.5 text-rose-800">(-) RETENCIÓN POR ATRASO DE PROGRAMA:</td>
                              <td className="p-2.5 text-right font-mono text-rose-800">{formatMoney(formatoData.neto_a_recibir.retencion_atraso_programa)}</td>
                            </tr>
                            {formatoData.neto_a_recibir.otras_retenciones > 0 && (
                              <tr>
                                <td className="p-2.5 text-rose-800">(-) OTRAS RETENCIONES / DEDUCTIVAS:</td>
                                <td className="p-2.5 text-right font-mono text-rose-800">{formatMoney(formatoData.neto_a_recibir.otras_retenciones)}</td>
                              </tr>
                            )}
                            <tr className="bg-emerald-50">
                              <td className="p-3 font-extrabold text-emerald-950 text-sm">NETO A RECIBIR:</td>
                              <td className="p-3 text-right font-mono font-extrabold text-emerald-900 text-sm">{formatMoney(formatoData.neto_a_recibir.neto_a_recibir)}</td>
                            </tr>
                          </tbody>
                        </table>
                        <div className="mt-3 p-2.5 bg-emerald-50/70 border border-emerald-200 rounded-lg text-[11px] font-semibold text-emerald-950">
                          {formatoData.neto_recibir_letras}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* HOJA 2: HOJA PORTADA */}
                {excelSheet === 'PORTADA' && (
                  <div className="border-2 border-slate-300 rounded-xl overflow-hidden bg-white shadow-sm">
                    <div className="bg-slate-900 text-white p-3.5 flex justify-between items-center">
                      <div>
                        <div className="font-bold text-xs">{formatoData.dependencia}</div>
                        <div className="text-[10px] text-slate-300">{formatoData.subdireccion} • {formatoData.gerencia}</div>
                        <div className="text-sm font-extrabold text-emerald-400">ESTIMACIÓN DE SERVICIOS EJECUTADOS</div>
                      </div>
                      <div className="text-right font-mono text-[11px]">
                        <div>HOJA: 1 de 1</div>
                        <div>FECHA: {formatoData.fecha_emision}</div>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 border-b border-slate-200">
                      <strong>DESCRIPCIÓN DE LA OBRA:</strong> {formatoData.descripcion_obra}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 border-b border-slate-200 divide-y md:divide-y-0 md:divide-x divide-slate-200 text-[11px]">
                      <div className="p-3 space-y-1">
                        <div className="font-bold text-slate-500 uppercase">CONTRATISTA</div>
                        <div><strong>NOMBRE O RAZÓN SOCIAL:</strong> {formatoData.contratista.razon_social}</div>
                        <div><strong>REGISTRO FEDERAL DE CONTRIBUYENTES (RFC):</strong> {formatoData.contratista.rfc}</div>
                        <div><strong>NÚMERO DE REGISTRO I.V.A.:</strong> {formatoData.contratista.registro_iva}</div>
                        <div><strong>NÚMERO DE REGISTRO C.M.I.C.:</strong> {formatoData.contratista.registro_cmic}</div>
                        <div><strong>NÚMERO DE REGISTRO PADRÓN:</strong> {formatoData.contratista.registro_padron}</div>
                      </div>
                      <div className="p-3 space-y-1">
                        <div className="font-bold text-slate-500 uppercase">CONTRATO</div>
                        <div><strong>NÚMERO:</strong> {formatoData.contrato.numero_contrato}</div>
                        <div><strong>FECHA DE CONTRATO:</strong> {formatoData.contrato.fecha_contrato}</div>
                        <div><strong>NÚMERO DE ADÉNDUM:</strong> {formatoData.contrato.numero_adendum}</div>
                        <div><strong>FECHA DE ADÉNDUM:</strong> {formatoData.contrato.fecha_adendum}</div>
                        <div><strong>LUGAR DE LA OBRA:</strong> {formatoData.lugar_obra}</div>
                        <div><strong>FIANZA CUMPLIMIENTO:</strong> {formatoData.contrato.fianza_cumplimiento}</div>
                        <div><strong>FIANZA ANTICIPO:</strong> {formatoData.contrato.fianza_anticipo}</div>
                        <div><strong>PERIODO AUTORIZADO:</strong> {formatoData.contrato.periodo_autorizado}</div>
                      </div>
                      <div className="p-3 space-y-1">
                        <div className="font-bold text-slate-500 uppercase">ESTIMACIÓN</div>
                        <div><strong>NÚMERO:</strong> {String(formatoData.estimacion.numero_estimacion).padStart(2, '0')} ({formatoData.estimacion.numero_texto})</div>
                        <div><strong>MONTO DE ESTIMACIÓN:</strong> {formatMoney(formatoData.importes_sin_iva.estimacion_actual)}</div>
                        <div><strong>ESTIMADO ANTERIOR:</strong> {formatMoney(formatoData.importes_sin_iva.estimado_acumulado_anterior)}</div>
                        <div><strong>MONTO DEL CONTRATO (MODIFICADO EN SU CASO):</strong> {formatMoney(formatoData.importes_sin_iva.importe_contrato)}</div>
                        <div><strong>TOTAL ESTIMADO:</strong> {formatMoney(formatoData.importes_sin_iva.estimado_acumulado_actual)}</div>
                        <div><strong>SALDO DEL CONTRATO:</strong> {formatMoney(formatoData.importes_sin_iva.saldo_por_estimar)}</div>
                        <div><strong>PERIODO DE EJECUCIÓN:</strong> {formatoData.estimacion.periodo}</div>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-[11px] border-collapse">
                        <thead className="bg-slate-800 text-white">
                          <tr>
                            <th rowSpan={2} className="p-2 border border-slate-700">CONCEPTO NÚM.</th>
                            <th rowSpan={2} className="p-2 border border-slate-700">ESPECIFICACIÓN NÚM.</th>
                            <th rowSpan={2} className="p-2 border border-slate-700 text-left">CONCEPTO DE OBRA</th>
                            <th colSpan={6} className="p-1.5 border border-slate-700 text-center">CANTIDADES DE OBRA</th>
                            <th rowSpan={2} className="p-2 border border-slate-700 text-right">PRECIO UNITARIO</th>
                            <th rowSpan={2} className="p-2 border border-slate-700 text-right">IMPORTE</th>
                          </tr>
                          <tr className="bg-slate-700">
                            <th className="p-1.5 border border-slate-600">UNIDAD</th>
                            <th className="p-1.5 border border-slate-600 text-right">SEGÚN PROYECTO</th>
                            <th className="p-1.5 border border-slate-600 text-right">HASTA EST. ANT.</th>
                            <th className="p-1.5 border border-slate-600 text-right">DE ESTA EST.</th>
                            <th className="p-1.5 border border-slate-600 text-right">TOTAL ESTIMADO</th>
                            <th className="p-1.5 border border-slate-600 text-right">POR EJECUTAR</th>
                          </tr>
                        </thead>
                        <tbody>
                          {formatoData.partidas_portada.map((part, pIdx) => (
                            <React.Fragment key={pIdx}>
                              <tr className="bg-indigo-50 font-bold text-indigo-950">
                                <td className="p-2 border border-slate-200"></td>
                                <td className="p-2 border border-slate-200 font-mono">{part.codigo_partida}</td>
                                <td colSpan={9} className="p-2 border border-slate-200">{part.nombre_partida}</td>
                              </tr>
                              {part.conceptos.map((c, cIdx) => (
                                <tr key={cIdx} className="hover:bg-slate-50">
                                  <td className="p-2 border border-slate-200 text-center font-mono">{c.consecutivo}</td>
                                  <td className="p-2 border border-slate-200 font-mono">{c.especificacion_num}</td>
                                  <td className="p-2 border border-slate-200">{c.concepto_obra}</td>
                                  <td className="p-2 border border-slate-200 text-center">{c.unidad}</td>
                                  <td className="p-2 border border-slate-200 text-right font-mono">{c.segun_proyecto.toFixed(2)}</td>
                                  <td className="p-2 border border-slate-200 text-right font-mono">{c.hasta_estimacion_anterior.toFixed(2)}</td>
                                  <td className="p-2 border border-slate-200 text-right font-mono font-bold text-emerald-700">{c.de_esta_estimacion.toFixed(2)}</td>
                                  <td className="p-2 border border-slate-200 text-right font-mono">{c.total_estimado.toFixed(2)}</td>
                                  <td className="p-2 border border-slate-200 text-right font-mono">{c.por_ejecutar.toFixed(2)}</td>
                                  <td className="p-2 border border-slate-200 text-right font-mono">{formatMoney(c.precio_unitario)}</td>
                                  <td className="p-2 border border-slate-200 text-right font-mono font-bold">{formatMoney(c.importe)}</td>
                                </tr>
                              ))}
                            </React.Fragment>
                          ))}
                          <tr className="bg-emerald-50 font-extrabold text-emerald-950">
                            <td colSpan={10} className="p-2.5 border border-slate-300 text-right">TOTAL:</td>
                            <td className="p-2.5 border border-slate-300 text-right font-mono">{formatMoney(formatoData.importes_sin_iva.estimacion_actual)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* HOJA 3: HOJA RESUMEN */}
                {excelSheet === 'RESUMEN' && (
                  <div className="border-2 border-slate-300 rounded-xl overflow-hidden bg-white shadow-sm">
                    <div className="bg-slate-900 text-white p-3.5 flex justify-between items-center">
                      <div>
                        <div className="font-bold text-xs">{formatoData.dependencia}</div>
                        <div className="text-[10px] text-slate-300">{formatoData.subdireccion} • {formatoData.gerencia}</div>
                        <div className="text-sm font-extrabold text-emerald-400">RESUMEN POR PARTIDA</div>
                      </div>
                      <div className="text-right font-mono text-[11px]">
                        <div>HOJA: 1 de 1</div>
                        <div>FECHA: {formatoData.fecha_emision}</div>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                      <div><strong>CONTRATISTA:</strong> {formatoData.contratista.razon_social}</div>
                      <div><strong>CONTRATO:</strong> {formatoData.contrato.numero_contrato}</div>
                      <div><strong>ESTIMACIÓN:</strong> {formatoData.estimacion.numero_estimacion} ({formatoData.estimacion.numero_texto})</div>
                      <div><strong>PERIODO:</strong> {formatoData.estimacion.periodo}</div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-4">
                      {/* Cuadro Izquierdo */}
                      <div className="border border-slate-300 rounded-lg overflow-hidden">
                        <table className="w-full text-xs">
                          <thead className="bg-slate-800 text-white">
                            <tr>
                              <th className="p-2 text-left">NÚM. DE PARTIDA</th>
                              <th className="p-2 text-left">DESCRIPCIÓN</th>
                              <th className="p-2 text-right">IMPORTE</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {formatoData.resumen_partidas.map((p, idx) => (
                              <tr key={idx}>
                                <td className="p-2 font-mono font-bold">{p.codigo_partida}</td>
                                <td className="p-2">{p.nombre_partida}</td>
                                <td className="p-2 text-right font-mono">{formatMoney(p.importe)}</td>
                              </tr>
                            ))}
                            <tr className="bg-slate-100 font-bold">
                              <td colSpan={2} className="p-2 text-right">SUBTOTAL:</td>
                              <td className="p-2 text-right font-mono">{formatMoney(formatoData.importes_sin_iva.estimacion_actual)}</td>
                            </tr>
                          </tbody>
                        </table>
                        <div className="p-3 bg-slate-50 border-t border-slate-200 space-y-1">
                          <div className="font-mono font-bold text-[11px] text-slate-900">{formatoData.importe_bruto_letras}</div>
                          <div className="text-[10px] text-slate-600">
                            IMPORTA LA PRESENTE ESTIMACIÓN, LA CANTIDAD DE (Sin I.V.A. y sin amortización de anticipo).
                          </div>
                        </div>
                      </div>

                      {/* Cuadro Derecho */}
                      <div className="border border-slate-300 rounded-lg overflow-hidden">
                        <table className="w-full text-xs">
                          <thead className="bg-emerald-800 text-white">
                            <tr>
                              <th className="p-2 text-left">NÚM. DE PARTIDA</th>
                              <th className="p-2 text-left">DESCRIPCIÓN</th>
                              <th className="p-2 text-right">IMPORTE</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {formatoData.resumen_partidas.map((p, idx) => (
                              <tr key={idx}>
                                <td className="p-2 font-mono font-bold">{p.codigo_partida}</td>
                                <td className="p-2">{p.nombre_partida}</td>
                                <td className="p-2 text-right font-mono">{formatMoney(p.importe)}</td>
                              </tr>
                            ))}
                            <tr className="bg-slate-50 font-semibold">
                              <td colSpan={2} className="p-2 text-right">TOTAL ESTIMACIÓN:</td>
                              <td className="p-2 text-right font-mono">{formatMoney(formatoData.neto_a_recibir.importe_estimacion)}</td>
                            </tr>
                            <tr>
                              <td colSpan={2} className="p-2 text-right text-amber-900">AMORTIZACIÓN DEL ANTICIPO:</td>
                              <td className="p-2 text-right font-mono text-amber-900">{formatMoney(formatoData.neto_a_recibir.amortizacion_anticipo)}</td>
                            </tr>
                            <tr>
                              <td colSpan={2} className="p-2 text-right font-semibold">SUBTOTAL:</td>
                              <td className="p-2 text-right font-mono">{formatMoney(formatoData.neto_a_recibir.subtotal)}</td>
                            </tr>
                            <tr>
                              <td colSpan={2} className="p-2 text-right">16% DE I.V.A.:</td>
                              <td className="p-2 text-right font-mono">{formatMoney(formatoData.neto_a_recibir.iva)}</td>
                            </tr>
                            <tr>
                              <td colSpan={2} className="p-2 text-right text-rose-800">RETENCIÓN (0.5% DE LA S.F.P.):</td>
                              <td className="p-2 text-right font-mono text-rose-800">{formatMoney(formatoData.neto_a_recibir.retencion_5_al_millar)}</td>
                            </tr>
                            <tr>
                              <td colSpan={2} className="p-2 text-right text-rose-800">RETENCIÓN POR ATRASO DE PROGRAMA:</td>
                              <td className="p-2 text-right font-mono text-rose-800">{formatMoney(formatoData.neto_a_recibir.retencion_atraso_programa)}</td>
                            </tr>
                            {formatoData.neto_a_recibir.otras_retenciones > 0 && (
                              <tr>
                                <td colSpan={2} className="p-2 text-right text-rose-800">OTRAS RETENCIONES / DEDUCTIVAS:</td>
                                <td className="p-2 text-right font-mono text-rose-800">{formatMoney(formatoData.neto_a_recibir.otras_retenciones)}</td>
                              </tr>
                            )}
                            <tr className="bg-emerald-50 font-extrabold text-emerald-950">
                              <td colSpan={2} className="p-2.5 text-right">TOTAL:</td>
                              <td className="p-2.5 text-right font-mono">{formatMoney(formatoData.neto_a_recibir.neto_a_recibir)}</td>
                            </tr>
                          </tbody>
                        </table>
                        <div className="p-3 bg-emerald-50/50 border-t border-emerald-200 space-y-1">
                          <div className="font-mono font-bold text-[11px] text-emerald-950">{formatoData.neto_recibir_letras}</div>
                          <div className="text-[10px] text-emerald-800">
                            (Total con letra, con amortización, I.V.A. y retención del 0.5% de la S.F.P.)
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* CONTENIDO TAB 2: FORMULAR ESTIMACIÓN + CÁLCULOS */}
        {activeTab === 'NUEVA' && (
          <form onSubmit={handleCrearEstimacion} className="space-y-4">
            {(obra.estatus === 'FINIQUITADA' || obra.estatus === 'SUSPENDIDA') && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 font-semibold">
                La obra se encuentra en estatus <strong>{obra.estatus}</strong>; no es posible formular nuevas estimaciones en este estado.
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <label className="block font-bold text-[10px] uppercase text-slate-600 mb-1">Periodo Inicio</label>
                <input type="date" required value={periodoInicio} onChange={(e) => setPeriodoInicio(e.target.value)} className="w-full p-2 rounded-lg border border-slate-300 bg-white" />
              </div>
              <div>
                <label className="block font-bold text-[10px] uppercase text-slate-600 mb-1">Periodo Fin</label>
                <input type="date" required value={periodoFin} onChange={(e) => setPeriodoFin(e.target.value)} className="w-full p-2 rounded-lg border border-slate-300 bg-white" />
              </div>
              <div>
                <label className="block font-bold text-[10px] uppercase text-slate-600 mb-1">Número de Adéndum (opcional)</label>
                <input type="text" value={numeroAdendum} onChange={(e) => setNumeroAdendum(e.target.value)} placeholder="Ej. AD-01" className="w-full p-2 rounded-lg border border-slate-300 bg-white" />
              </div>
              <div>
                <label className="block font-bold text-[10px] uppercase text-slate-600 mb-1">Retención Atraso Programa ($)</label>
                <input type="number" min={0} step="0.01" value={retencionAtraso} onChange={(e) => setRetencionAtraso(Number(e.target.value))} className="w-full p-2 rounded-lg border border-slate-300 bg-white font-mono" />
              </div>
              <div>
                <label className="block font-bold text-[10px] uppercase text-slate-600 mb-1">Otras Retenciones / Deductivas ($)</label>
                <input type="number" min={0} step="0.01" value={otrasRetenciones} onChange={(e) => setOtrasRetenciones(Number(e.target.value))} className="w-full p-2 rounded-lg border border-slate-300 bg-white font-mono" />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input type="checkbox" checked={esFiniquito} onChange={(e) => setEsFiniquito(e.target.checked)} className="rounded text-emerald-600" />
                  <span className="font-bold text-slate-800">Estimación de Finiquito (amortizar saldo total)</span>
                </label>
              </div>
              <div className="sm:col-span-3">
                <label className="block font-bold text-[10px] uppercase text-slate-600 mb-1">Observaciones Técnicas</label>
                <input type="text" value={observaciones} onChange={(e) => setObservaciones(e.target.value)} placeholder="Notas de cuantificación y generadores..." className="w-full p-2 rounded-lg border border-slate-300 bg-white" />
              </div>
            </div>

            {/* Tabla de conceptos del catálogo */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-800 text-white">
                  <tr>
                    <th className="p-2.5 text-left">Clave</th>
                    <th className="p-2.5 text-left">Concepto</th>
                    <th className="p-2.5 text-center">Unidad</th>
                    <th className="p-2.5 text-right">Cant. Proyecto</th>
                    <th className="p-2.5 text-right">Estimado Ant.</th>
                    <th className="p-2.5 text-right">Por Ejecutar</th>
                    <th className="p-2.5 text-right">Precio Unitario</th>
                    <th className="p-2.5 text-right">Cant. Esta Estimación</th>
                    <th className="p-2.5 text-right">Importe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {conceptos.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-6 text-center text-slate-500">
                        No hay conceptos registrados en el catálogo de esta obra. Registre conceptos primero en &ldquo;Catálogo de Conceptos&rdquo;.
                      </td>
                    </tr>
                  ) : (
                    conceptos.map((c) => {
                      const cant = Number(cantidadesInput[c.id_concepto] || 0);
                      const imp = round2(cant * Number(c.costo_directo_unitario));
                      const estAnt = Number(c.estimado_anterior || 0);
                      const porEj =
                        c.por_ejecutar !== undefined
                          ? Number(c.por_ejecutar)
                          : Math.max(0, round2(Number(c.cantidad) - estAnt));
                      return (
                        <tr key={c.id_concepto} className="hover:bg-slate-50">
                          <td className="p-2 font-mono font-bold">
                            {c.clave_concepto}
                            {c.es_extraordinario && (
                              <span className="ml-1 text-[9px] px-1 py-0.5 rounded bg-purple-100 text-purple-800">EXT</span>
                            )}
                          </td>
                          <td className="p-2">{c.descripcion}</td>
                          <td className="p-2 text-center">{c.unidad_medida}</td>
                          <td className="p-2 text-right font-mono">{Number(c.cantidad).toFixed(2)}</td>
                          <td className="p-2 text-right font-mono text-slate-500">{estAnt.toFixed(2)}</td>
                          <td className="p-2 text-right font-mono font-semibold text-blue-700">{porEj.toFixed(2)}</td>
                          <td className="p-2 text-right font-mono">{formatMoney(Number(c.costo_directo_unitario))}</td>
                          <td className="p-2 text-right">
                            <input
                              type="number"
                              min={0}
                              max={porEj}
                              step="0.01"
                              disabled={porEj <= 0 || obra.estatus === 'FINIQUITADA' || obra.estatus === 'SUSPENDIDA'}
                              value={cantidadesInput[c.id_concepto] ?? ''}
                              onChange={(e) =>
                                setCantidadesInput((prev) => ({
                                  ...prev,
                                  [c.id_concepto]: Number(e.target.value),
                                }))
                              }
                              placeholder="0.00"
                              className="w-28 p-1.5 text-right rounded border border-slate-300 font-mono disabled:bg-slate-100"
                            />
                          </td>
                          <td className="p-2 text-right font-mono font-bold text-emerald-700">{formatMoney(imp)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Panel en vivo de Cálculo Normativo Paso a Paso */}
            <div className="bg-emerald-50/50 border border-emerald-200 p-4 rounded-xl space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-amber-700">Amortización de Anticipo ({pctAnticipoObra}%)</div>
                  <div className="text-lg font-extrabold font-mono text-amber-900 mt-1">{formatMoney(amortizacionActualEnVivo)}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {esFiniquito
                      ? 'Liquidación de saldo total pendiente (Art. 143 RLOPSRM)'
                      : `${formatMoney(importeBrutoEnVivo)} × ${pctAnticipoObra}% (topado a saldo ${formatMoney(saldoPorAmortizarAnterior)})`}
                  </div>
                </div>
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-rose-700">Retención 5 al Millar (0.5% S.F.P.)</div>
                  <div className="text-lg font-extrabold font-mono text-rose-800 mt-1">{formatMoney(retencion5MillarEnVivo)}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Base sin I.V.A.: {formatMoney(importeBrutoEnVivo)} × 0.005 (Art. 191 LFD)
                  </div>
                </div>
                <div className="bg-white p-3 rounded-lg border border-emerald-300">
                  <div className="text-[10px] font-bold uppercase text-emerald-700">Neto a Recibir (con I.V.A. 16%)</div>
                  <div className="text-lg font-extrabold font-mono text-emerald-800 mt-1">{formatMoney(netoEnVivo)}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Subtotal {formatMoney(subtotalEnVivo)} + I.V.A. {formatMoney(ivaEnVivo)} − Retenciones
                  </div>
                </div>
              </div>

              <div className="bg-white p-3 rounded-lg border border-slate-200 text-[11px] space-y-1">
                <div className="font-bold text-slate-700 uppercase text-[10px] mb-1">
                  Desglose de Operaciones de la Estimación
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
                  <div>Bruto: <strong>{formatMoney(importeBrutoEnVivo)}</strong></div>
                  <div className="text-amber-800">(-) Amort.: <strong>{formatMoney(amortizacionActualEnVivo)}</strong></div>
                  <div>(=) Subtotal: <strong>{formatMoney(subtotalEnVivo)}</strong></div>
                  <div>(+) IVA 16%: <strong>{formatMoney(ivaEnVivo)}</strong></div>
                  <div className="text-rose-800">(-) 5 al Millar: <strong>{formatMoney(retencion5MillarEnVivo)}</strong></div>
                  <div className="text-rose-800">(-) Atraso: <strong>{formatMoney(Number(retencionAtraso || 0))}</strong></div>
                  <div className="text-rose-800">(-) Otras: <strong>{formatMoney(Number(otrasRetenciones || 0))}</strong></div>
                  <div className="text-emerald-800">(=) Neto: <strong>{formatMoney(netoEnVivo)}</strong></div>
                </div>
                {importeBrutoEnVivo > 0 && (
                  <div className="text-[10px] text-slate-600 pt-1 border-t border-slate-100">
                    Importe Neto con Letra: <strong>{numeroALetrasMXN(netoEnVivo)}</strong>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              {retencionesExcedenNeto ? (
                <span className="text-[11px] text-rose-700 font-semibold">
                  ⚠️ Las retenciones/deductivas exceden el importe neto disponible de la estimación.
                </span>
              ) : fechasInvalidas ? (
                <span className="text-[11px] text-rose-700 font-semibold">
                  ⚠️ Verifique las fechas del periodo (deben ser consistentes y posteriores al inicio de la obra).
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                disabled={
                  conceptos.length === 0 ||
                  importeBrutoEnVivo <= 0 ||
                  retencionesExcedenNeto ||
                  fechasInvalidas ||
                  obra.estatus === 'FINIQUITADA' ||
                  obra.estatus === 'SUSPENDIDA'
                }
                className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold flex items-center space-x-1.5"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Registrar Estimación y Aplicar Retenciones</span>
              </button>
            </div>
          </form>
        )}

        {/* CONTENIDO TAB 3: BALANCE DE OBRA CON RETENCIONES */}
        {activeTab === 'BALANCE' && balanceData && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-500">Total Autorizado (Contrato + Convenios)</span>
                <div className="text-base font-extrabold font-mono text-slate-900 mt-1">{formatMoney(balanceData.monto_total_autorizado)}</div>
              </div>
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-[10px] font-bold uppercase text-emerald-700">Total Estimado Bruto ({balanceData.avance_financiero_pct}%)</span>
                <div className="text-base font-extrabold font-mono text-emerald-900 mt-1">{formatMoney(balanceData.total_estimado_bruto)}</div>
              </div>
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                <span className="text-[10px] font-bold uppercase text-amber-800">Amortización de Anticipo Acumulada</span>
                <div className="text-base font-extrabold font-mono text-amber-900 mt-1">{formatMoney(balanceData.anticipo_amortizado)}</div>
                <span className="text-[10px] text-amber-700">Por amortizar: {formatMoney(balanceData.saldo_anticipo_por_amortizar)}</span>
              </div>
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
                <span className="text-[10px] font-bold uppercase text-rose-800">Retención 5 al Millar Acumulada</span>
                <div className="text-base font-extrabold font-mono text-rose-900 mt-1">{formatMoney(balanceData.retencion_5_al_millar_acumulada)}</div>
                <span className="text-[10px] text-rose-700">Atrasos: {formatMoney(balanceData.retencion_atraso_acumulada)}</span>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
              <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                Conciliación Financiera y Saldo Contractual con Retenciones Aplicadas
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="flex justify-between p-2 bg-slate-50 rounded">
                  <span>Saldo del Contrato por Estimar:</span>
                  <strong className="font-mono">{formatMoney(balanceData.saldo_contrato_por_estimar)}</strong>
                </div>
                <div className="flex justify-between p-2 bg-slate-50 rounded">
                  <span>Total Deducciones y Retenciones Aplicadas:</span>
                  <strong className="font-mono text-rose-700">{formatMoney(balanceData.total_deducciones_y_retenciones)}</strong>
                </div>
                <div className="flex justify-between p-2 bg-slate-50 rounded">
                  <span>I.V.A. (16%) Acumulado:</span>
                  <strong className="font-mono">{formatMoney(balanceData.iva_acumulado)}</strong>
                </div>
                <div className="flex justify-between p-2 bg-emerald-50 rounded border border-emerald-200">
                  <span>Total Neto Autorizado / Pagado:</span>
                  <strong className="font-mono text-emerald-800">{formatMoney(balanceData.total_neto_autorizado_pagado)}</strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
