/**
 * Generador de PDF 1.4 oficial para Estimaciones (formato cliente ESTIMACION.xls)
 * y Actas de Finiquito de Obra Pública (LOPSRM / RLOPSRM).
 */

export interface EstimacionCaratulaData {
  dependencia: string;
  subdireccion: string;
  gerencia: string;
  fecha_emision: string;
  descripcion_obra: string;
  clave_obra: string;
  lugar_obra: string;
  contrato: {
    numero_contrato: string;
    fecha_contrato: string;
    numero_adendum: string;
    fecha_adendum: string;
    fianza_cumplimiento: string;
    fianza_anticipo: string;
    periodo_autorizado: string;
  };
  contratista: {
    razon_social: string;
    rfc: string;
    registro_iva: string;
    registro_cmic: string;
    registro_padron: string;
  };
  estimacion: {
    id_estimacion: number;
    numero_estimacion: number;
    numero_texto: string;
    periodo: string;
    estatus_semaforo: string;
  };
  importes_sin_iva: {
    importe_contrato: number;
    estimado_acumulado_anterior: number;
    porcentaje_anterior: number;
    estimacion_actual: number;
    porcentaje_actual: number;
    estimado_acumulado_actual: number;
    porcentaje_acumulado_actual: number;
    saldo_por_estimar: number;
    porcentaje_saldo: number;
  };
  del_anticipo: {
    porcentaje_anticipo_contrato: number;
    importe_anticipo: number;
    amortizado_acumulado_anterior: number;
    porcentaje_amortizado_anterior: number;
    amortizacion_actual: number;
    porcentaje_amortizacion_actual: number;
    amortizado_acumulado_actual: number;
    porcentaje_amortizado_actual: number;
    saldo_por_amortizar: number;
    porcentaje_saldo_anticipo: number;
  };
  neto_a_recibir: {
    importe_estimacion: number;
    amortizacion_anticipo: number;
    subtotal: number;
    iva: number;
    retencion_5_al_millar: number;
    retencion_atraso_programa: number;
    otras_retenciones: number;
    neto_a_recibir: number;
  };
  partidas_portada: Array<{
    codigo_partida: string;
    nombre_partida: string;
    conceptos: Array<{
      consecutivo: number;
      especificacion_num: string;
      concepto_obra: string;
      unidad: string;
      segun_proyecto: number;
      hasta_estimacion_anterior: number;
      de_esta_estimacion: number;
      total_estimado: number;
      por_ejecutar: number;
      precio_unitario: number;
      importe: number;
    }>;
  }>;
  resumen_partidas: Array<{
    codigo_partida: string;
    nombre_partida: string;
    importe: number;
  }>;
  importe_bruto_letras: string;
  neto_recibir_letras: string;
  firmas?: {
    superintendente?: string;
    supervisor?: string;
    residente?: string;
  };
}

export interface FiniquitoPdfData {
  folio_finiquito: string;
  fecha_finiquito: string;
  fecha_recepcion_fisica?: string | null;
  obra: {
    clave_obra: string;
    nombre_obra: string;
    numero_contrato: string;
    dependencia_convocante?: string | null;
    razon_social_contratista?: string | null;
    rfc_contratista?: string | null;
    lugar_obra?: string | null;
  };
  trabajos_ejecutados: {
    monto_contrato_original: number;
    monto_convenios: number;
    monto_total_autorizado: number;
    monto_total_estimado: number;
    economias_no_ejercidas: number;
    avance_fisico_final: number;
    avance_financiero_final: number;
  };
  saldos_y_retenciones: {
    anticipo_otorgado: number;
    anticipo_amortizado: number;
    saldo_anticipo_por_amortizar: number;
    retencion_5_al_millar_acumulada: number;
    retenciones_atraso_acumuladas: number;
    deductivas_penalizaciones: number;
    iva_acumulado: number;
    total_neto_pagado: number;
    saldo_final_liquidacion: number;
    saldo_final_letras: string;
  };
  garantias: {
    estatus_fianza_cumplimiento: string;
    estatus_fianza_anticipo: string;
    estatus_fianza_vicios_ocultos: string;
    monto_fianza_vicios_ocultos: number;
  };
  residente_nombre: string;
  superintendente_nombre: string;
  observaciones?: string | null;
  estatus: string;
}

const PDF_CHAR_MAP: Record<string, string> = {
  'Á': '\\301', 'É': '\\311', 'Í': '\\315', 'Ó': '\\323', 'Ú': '\\332', 'Ñ': '\\321', 'Ü': '\\334',
  'á': '\\341', 'é': '\\351', 'í': '\\355', 'ó': '\\363', 'ú': '\\372', 'ñ': '\\361', 'ü': '\\374',
  '¿': '\\277', '¡': '\\241', '°': '\\260', '«': '\\253', '»': '\\273',
  '—': '-', '–': '-', '“': '"', '”': '"', '‘': "'", '’': "'", '•': '*', '·': '*',
};

function escapePdfText(text: string): string {
  if (!text) return '';
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '\\') result += '\\\\';
    else if (char === '(') result += '\\(';
    else if (char === ')') result += '\\)';
    else if (PDF_CHAR_MAP[char]) result += PDF_CHAR_MAP[char];
    else {
      const code = char.charCodeAt(0);
      if (code >= 32 && code <= 126) result += char;
      else if (code >= 160 && code <= 255) result += '\\' + code.toString(8).padStart(3, '0');
      else result += ' ';
    }
  }
  return result;
}

function fmtMoney(val: number): string {
  return '$' + Number(val || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtPct(val: number): string {
  return Number(val || 0).toFixed(2) + '%';
}

function wrapText(text: string, maxChars: number): string[] {
  if (!text) return [];
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length <= maxChars) cur = (cur + ' ' + w).trim();
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function buildMultiPagePdf(pagesStreams: string[], landscape = false): Buffer {
  const mediaBox = landscape ? '[0 0 792 612]' : '[0 0 612 792]';
  const objects: string[] = [];

  // 1: Catalog, 2: Pages, 3: Font F1, 4: Font F2
  const pageCount = pagesStreams.length;
  const pageObjIds: number[] = [];
  for (let i = 0; i < pageCount; i++) {
    pageObjIds.push(5 + i * 2);
  }

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj');
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>\nendobj`);
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj');
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj');

  for (let i = 0; i < pageCount; i++) {
    const pageId = 5 + i * 2;
    const contentId = pageId + 1;
    const stream = pagesStreams[i];
    const len = Buffer.byteLength(stream, 'utf-8');
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox ${mediaBox} /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj`,
    );
    objects.push(`${contentId} 0 obj\n<< /Length ${len} >>\nstream\n${stream}\nendstream\nendobj`);
  }

  const header = '%PDF-1.4\n%âãÏÓ\n';
  let offset = Buffer.byteLength(header, 'utf-8');
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(offset);
    offset += Buffer.byteLength(obj + '\n', 'utf-8');
  }
  const xrefStart = offset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xref += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(header + objects.join('\n') + '\n' + xref + trailer, 'utf-8');
}

function drawInstitutionalHeader(
  lines: string[],
  data: EstimacionCaratulaData,
  tituloHoja: string,
  hojaNum: number,
  totalHojas: number,
) {
  // Paisaje 792 x 612, márgenes 28..764
  lines.push(
    '0.06 0.16 0.33 rg',
    '28 542 736 42 re f',
    '0.06 0.50 0.36 rg',
    '28 540 736 2 re f',
    'BT', '/F2 10 Tf', '1 1 1 rg', '36 568 Td',
    `(${escapePdfText(data.dependencia)}) Tj`, 'ET',
    'BT', '/F1 7.5 Tf', '0.85 0.90 0.98 rg', '36 557 Td',
    `(${escapePdfText(`${data.subdireccion}  |  ${data.gerencia}`)}) Tj`, 'ET',
    'BT', '/F2 9 Tf', '0.55 0.92 0.75 rg', '36 546 Td',
    `(${escapePdfText(tituloHoja)}) Tj`, 'ET',
    'BT', '/F2 8 Tf', '1 1 1 rg', '650 568 Td',
    `(${escapePdfText(`HOJA: ${hojaNum} DE ${totalHojas}`)}) Tj`, 'ET',
    'BT', '/F1 7.5 Tf', '0.9 0.9 0.9 rg', '650 554 Td',
    `(${escapePdfText(`FECHA: ${data.fecha_emision}`)}) Tj`, 'ET',
  );
}

export function generarPdfEstimacion(data: EstimacionCaratulaData) {
  const t0 = performance.now();

  // =========================================================================
  // PÁGINA 1: CARÁTULA DE ESTIMACIÓN
  // =========================================================================
  const p1: string[] = [];
  drawInstitutionalHeader(p1, data, 'CARÁTULA DE ESTIMACIÓN', 1, 3);

  // Descripción de obra
  const descObraLines = wrapText(data.descripcion_obra, 118).slice(0, 2);
  p1.push(
    '0.95 0.97 0.99 rg', '28 500 736 34 re f',
    '0.72 0.78 0.88 RG', '0.6 w', '28 500 736 34 re S',
    'BT', '/F2 7.5 Tf', '0.1 0.22 0.42 rg', '36 522 Td',
    `(${escapePdfText('DESCRIPCIÓN DE LA OBRA O SERVICIO:')}) Tj`, 'ET',
  );
  let yDesc = 511;
  for (const l of descObraLines) {
    p1.push('BT', '/F1 7.5 Tf', '0.15 0.15 0.15 rg', `36 ${yDesc} Td`, `(${escapePdfText(l)}) Tj`, 'ET');
    yDesc -= 9;
  }

  // Cuadro 3 columnas: CONTRATO | CONTRATISTA | ESTIMACIÓN
  p1.push(
    '0.98 0.98 0.99 rg', '28 442 736 52 re f',
    '0.72 0.78 0.88 RG', '28 442 736 52 re S',
    '270 442 m 270 494 l S', '530 442 m 530 494 l S',
    '0.10 0.22 0.42 rg', '28 479 736 15 re f',
    'BT', '/F2 7.5 Tf', '1 1 1 rg', '36 483 Td', `(${escapePdfText('CONTRATO')}) Tj`, 'ET',
    'BT', '/F2 7.5 Tf', '1 1 1 rg', '278 483 Td', `(${escapePdfText('CONTRATISTA')}) Tj`, 'ET',
    'BT', '/F2 7.5 Tf', '1 1 1 rg', '538 483 Td', `(${escapePdfText('ESTIMACIÓN')}) Tj`, 'ET',
    // Datos
    'BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', '36 467 Td', `(${escapePdfText(`NÚMERO DEL CONTRATO: ${data.contrato.numero_contrato}`)}) Tj`, 'ET',
    'BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', '36 453 Td', `(${escapePdfText(`FECHA DEL CONTRATO: ${data.contrato.fecha_contrato}`)}) Tj`, 'ET',
    'BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', '278 467 Td', `(${escapePdfText(`RAZÓN SOCIAL: ${data.contratista.razon_social.substring(0, 34)}`)}) Tj`, 'ET',
    'BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', '278 453 Td', `(${escapePdfText(`R.F.C.: ${data.contratista.rfc}`)}) Tj`, 'ET',
    'BT', '/F2 7.5 Tf', '0.06 0.35 0.22 rg', '538 467 Td', `(${escapePdfText(`NÚMERO: ${data.estimacion.numero_estimacion} (${data.estimacion.numero_texto})`)}) Tj`, 'ET',
    'BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', '538 453 Td', `(${escapePdfText(`PERIODO: ${data.estimacion.periodo}`)}) Tj`, 'ET',
  );

  // Bloques numéricos: Izquierda (1. Importes sin IVA + 2. Del Anticipo), Derecha (3. Del Neto a Recibir)
  // Bloque 1
  p1.push(
    '0.10 0.22 0.42 rg', '28 416 360 16 re f',
    'BT', '/F2 7.5 Tf', '1 1 1 rg', '34 421 Td', `(${escapePdfText('1. IMPORTES SIN INCLUIR I.V.A.')}) Tj`, 'ET',
    'BT', '/F2 7.5 Tf', '1 1 1 rg', '246 421 Td', `(${escapePdfText('IMPORTE')}) Tj`, 'ET',
    'BT', '/F2 7.5 Tf', '1 1 1 rg', '334 421 Td', `(${escapePdfText('PORCENTAJE')}) Tj`, 'ET',
    '0.75 0.80 0.88 RG', '28 326 360 90 re S',
  );
  const filas1 = [
    ['IMPORTE DEL CONTRATO:', fmtMoney(data.importes_sin_iva.importe_contrato), '100.00%'],
    ['IMPORTE ESTIMADO ACUMULADO ANTERIOR:', fmtMoney(data.importes_sin_iva.estimado_acumulado_anterior), fmtPct(data.importes_sin_iva.porcentaje_anterior)],
    ['IMPORTE DE LA ESTIMACIÓN ACTUAL:', fmtMoney(data.importes_sin_iva.estimacion_actual), fmtPct(data.importes_sin_iva.porcentaje_actual)],
    ['IMPORTE ESTIMADO ACUMULADO ACTUAL:', fmtMoney(data.importes_sin_iva.estimado_acumulado_actual), fmtPct(data.importes_sin_iva.porcentaje_acumulado_actual)],
    ['SALDO POR ESTIMAR:', fmtMoney(data.importes_sin_iva.saldo_por_estimar), fmtPct(data.importes_sin_iva.porcentaje_saldo)],
  ];
  let y1 = 402;
  for (const [lbl, imp, pct] of filas1) {
    p1.push(
      'BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', `34 ${y1} Td`, `(${escapePdfText(lbl)}) Tj`, 'ET',
      'BT', '/F2 7 Tf', '0.1 0.1 0.1 rg', `246 ${y1} Td`, `(${escapePdfText(imp)}) Tj`, 'ET',
      'BT', '/F1 7 Tf', '0.2 0.2 0.2 rg', `340 ${y1} Td`, `(${escapePdfText(pct)}) Tj`, 'ET',
    );
    y1 -= 17;
  }

  // Bloque 2: Del Anticipo
  p1.push(
    '0.10 0.22 0.42 rg', '28 300 360 16 re f',
    'BT', '/F2 7.5 Tf', '1 1 1 rg', '34 305 Td', `(${escapePdfText(`2. DEL ANTICIPO (${data.del_anticipo.porcentaje_anticipo_contrato.toFixed(2)}% CONTRACTUAL)`)}) Tj`, 'ET',
    'BT', '/F2 7.5 Tf', '1 1 1 rg', '246 305 Td', `(${escapePdfText('IMPORTE')}) Tj`, 'ET',
    'BT', '/F2 7.5 Tf', '1 1 1 rg', '334 305 Td', `(${escapePdfText('PORCENTAJE')}) Tj`, 'ET',
    '0.75 0.80 0.88 RG', '28 210 360 90 re S',
  );
  const filas2 = [
    ['IMPORTE DEL ANTICIPO:', fmtMoney(data.del_anticipo.importe_anticipo), '100.00%'],
    ['IMPORTE AMORTIZADO ACUMULADO ANTERIOR:', fmtMoney(data.del_anticipo.amortizado_acumulado_anterior), fmtPct(data.del_anticipo.porcentaje_amortizado_anterior)],
    ['IMPORTE DE LA AMORTIZACIÓN ACTUAL:', fmtMoney(data.del_anticipo.amortizacion_actual), fmtPct(data.del_anticipo.porcentaje_amortizacion_actual)],
    ['IMPORTE AMORTIZADO ACUMULADO ACTUAL:', fmtMoney(data.del_anticipo.amortizado_acumulado_actual), fmtPct(data.del_anticipo.porcentaje_amortizado_actual)],
    ['SALDO POR AMORTIZAR:', fmtMoney(data.del_anticipo.saldo_por_amortizar), fmtPct(data.del_anticipo.porcentaje_saldo_anticipo)],
  ];
  let y2 = 286;
  for (const [lbl, imp, pct] of filas2) {
    p1.push(
      'BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', `34 ${y2} Td`, `(${escapePdfText(lbl)}) Tj`, 'ET',
      'BT', '/F2 7 Tf', '0.1 0.1 0.1 rg', `246 ${y2} Td`, `(${escapePdfText(imp)}) Tj`, 'ET',
      'BT', '/F1 7 Tf', '0.2 0.2 0.2 rg', `340 ${y2} Td`, `(${escapePdfText(pct)}) Tj`, 'ET',
    );
    y2 -= 17;
  }

  // Bloque 3: Del Neto a Recibir (Derecha)
  p1.push(
    '0.06 0.42 0.30 rg', '404 416 360 16 re f',
    'BT', '/F2 7.5 Tf', '1 1 1 rg', '410 421 Td', `(${escapePdfText('3. DEL NETO A RECIBIR')}) Tj`, 'ET',
    'BT', '/F2 7.5 Tf', '1 1 1 rg', '655 421 Td', `(${escapePdfText('IMPORTE')}) Tj`, 'ET',
    '0.75 0.80 0.88 RG', '404 210 360 206 re S',
  );
  const filas3 = [
    ['IMPORTE DE LA ESTIMACIÓN:', fmtMoney(data.neto_a_recibir.importe_estimacion), false],
    ['(-) AMORTIZACIÓN DEL ANTICIPO:', fmtMoney(data.neto_a_recibir.amortizacion_anticipo), false],
    ['SUBTOTAL (DESPUÉS DE AMORTIZACIÓN):', fmtMoney(data.neto_a_recibir.subtotal), true],
    ['(+) I.V.A. (16%):', fmtMoney(data.neto_a_recibir.iva), false],
    ['(-) RETENCIÓN DEL 0.5% DE LA S.F.P. (5 AL MILLAR):', fmtMoney(data.neto_a_recibir.retencion_5_al_millar), false],
    ['(-) RETENCIÓN POR ATRASO DE PROGRAMA:', fmtMoney(data.neto_a_recibir.retencion_atraso_programa), false],
    ['(-) OTRAS RETENCIONES / DEDUCTIVAS:', fmtMoney(data.neto_a_recibir.otras_retenciones), false],
    ['NETO A RECIBIR:', fmtMoney(data.neto_a_recibir.neto_a_recibir), true],
  ];
  let y3 = 398;
  for (const [lbl, imp, bold] of filas3) {
    if (lbl === 'NETO A RECIBIR:') {
      p1.push('0.92 0.98 0.95 rg', `405 ${y3 - 6} 358 20 re f`);
    }
    p1.push(
      'BT', bold ? '/F2 7.5 Tf' : '/F1 7.2 Tf',
      lbl === 'NETO A RECIBIR:' ? '0.05 0.35 0.20 rg' : '0.15 0.15 0.15 rg',
      `410 ${y3} Td`, `(${escapePdfText(String(lbl))}) Tj`, 'ET',
      'BT', bold ? '/F2 8 Tf' : '/F2 7.2 Tf',
      lbl === 'NETO A RECIBIR:' ? '0.05 0.35 0.20 rg' : '0.1 0.1 0.1 rg',
      `655 ${y3} Td`, `(${escapePdfText(String(imp))}) Tj`, 'ET',
    );
    y3 -= 24;
  }

  p1.push(
    'BT', '/F1 7 Tf', '0.3 0.3 0.3 rg', '28 188 Td',
    `(${escapePdfText(`IMPORTE NETO CON LETRA: ${data.neto_recibir_letras}`)}) Tj`, 'ET',
    'BT', '/F1 6.5 Tf', '0.4 0.4 0.4 rg', '28 24 Td',
    `(${escapePdfText('Fundamento Legal: Arts. 50 y 54 LOPSRM; Arts. 127 a 143 RLOPSRM; Art. 191 Ley Federal de Derechos (5 al millar).')}) Tj`, 'ET',
  );

  // =========================================================================
  // PÁGINA 2..N: HOJA PORTADA — ESTIMACIÓN DE SERVICIOS EJECUTADOS (PAGINADA)
  // =========================================================================
  const portadaPages: Array<{ title: string; lines: string[] }> = [];
  const drawPortadaTableHeader = (lines: string[], topY: number) => {
    lines.push(
      '0.10 0.22 0.42 rg', `28 ${topY} 736 22 re f`,
      'BT', '/F2 6 Tf', '1 1 1 rg', `32 ${topY + 9} Td`, `(${escapePdfText('NÚM.')}) Tj`, 'ET',
      'BT', '/F2 6 Tf', '1 1 1 rg', `54 ${topY + 9} Td`, `(${escapePdfText('ESPECIFICACIÓN')}) Tj`, 'ET',
      'BT', '/F2 6 Tf', '1 1 1 rg', `120 ${topY + 9} Td`, `(${escapePdfText('CONCEPTO DE OBRA')}) Tj`, 'ET',
      'BT', '/F2 6 Tf', '1 1 1 rg', `310 ${topY + 9} Td`, `(${escapePdfText('UND')}) Tj`, 'ET',
      'BT', '/F2 6 Tf', '1 1 1 rg', `344 ${topY + 9} Td`, `(${escapePdfText('PROYECTO')}) Tj`, 'ET',
      'BT', '/F2 6 Tf', '1 1 1 rg', `404 ${topY + 9} Td`, `(${escapePdfText('EST. ANT.')}) Tj`, 'ET',
      'BT', '/F2 6 Tf', '1 1 1 rg', `462 ${topY + 9} Td`, `(${escapePdfText('ESTA EST.')}) Tj`, 'ET',
      'BT', '/F2 6 Tf', '1 1 1 rg', `520 ${topY + 9} Td`, `(${escapePdfText('TOTAL EST.')}) Tj`, 'ET',
      'BT', '/F2 6 Tf', '1 1 1 rg', `580 ${topY + 9} Td`, `(${escapePdfText('POR EJEC.')}) Tj`, 'ET',
      'BT', '/F2 6 Tf', '1 1 1 rg', `638 ${topY + 9} Td`, `(${escapePdfText('P. UNITARIO')}) Tj`, 'ET',
      'BT', '/F2 6 Tf', '1 1 1 rg', `706 ${topY + 9} Td`, `(${escapePdfText('IMPORTE')}) Tj`, 'ET',
    );
  };

  let curP2: string[] = [
    '0.95 0.97 0.99 rg', '28 456 736 78 re f',
    '0.72 0.78 0.88 RG', '28 456 736 78 re S',
    'BT', '/F2 7 Tf', '0.1 0.22 0.42 rg', '36 522 Td', `(${escapePdfText('CONTRATISTA: ' + data.contratista.razon_social + '  |  RFC: ' + data.contratista.rfc)}) Tj`, 'ET',
    'BT', '/F1 6.8 Tf', '0.2 0.2 0.2 rg', '36 510 Td', `(${escapePdfText(`REG. I.V.A.: ${data.contratista.registro_iva}  |  REG. C.M.I.C.: ${data.contratista.registro_cmic}  |  REG. PADRÓN: ${data.contratista.registro_padron}`)}) Tj`, 'ET',
    'BT', '/F1 6.8 Tf', '0.2 0.2 0.2 rg', '36 496 Td', `(${escapePdfText(`CONTRATO: ${data.contrato.numero_contrato} (${data.contrato.fecha_contrato})  |  ADÉNDUM: ${data.contrato.numero_adendum}  |  LUGAR: ${data.lugar_obra}`)}) Tj`, 'ET',
    'BT', '/F1 6.8 Tf', '0.2 0.2 0.2 rg', '36 483 Td', `(${escapePdfText(`FIANZA CUMPLIMIENTO: ${data.contrato.fianza_cumplimiento}  |  FIANZA ANTICIPO: ${data.contrato.fianza_anticipo}`)}) Tj`, 'ET',
    'BT', '/F2 7 Tf', '0.06 0.35 0.22 rg', '36 468 Td', `(${escapePdfText(`ESTIMACIÓN: ${data.estimacion.numero_estimacion} (${data.estimacion.numero_texto})  |  MONTO ESTIMADO: ${fmtMoney(data.importes_sin_iva.estimacion_actual)}  |  SALDO CONTRATO: ${fmtMoney(data.importes_sin_iva.saldo_por_estimar)}`)}) Tj`, 'ET',
  ];
  drawPortadaTableHeader(curP2, 426);
  let rowY = 414;
  let portadaIdx = 1;

  const startNewPortadaPage = () => {
    portadaPages.push({
      title: portadaIdx === 1 ? 'HOJA PORTADA — ESTIMACIÓN DE SERVICIOS EJECUTADOS' : `HOJA PORTADA — CONTINUACIÓN (${portadaIdx})`,
      lines: curP2,
    });
    portadaIdx += 1;
    curP2 = [];
    drawPortadaTableHeader(curP2, 508);
    rowY = 496;
  };

  for (const part of data.partidas_portada) {
    if (rowY < 75) startNewPortadaPage();
    curP2.push(
      '0.92 0.94 0.98 rg', `28 ${rowY - 4} 736 14 re f`,
      'BT', '/F2 6.8 Tf', '0.1 0.22 0.42 rg', `54 ${rowY} Td`, `(${escapePdfText(`${part.codigo_partida}  ${part.nombre_partida}`)}) Tj`, 'ET',
    );
    rowY -= 15;
    for (const c of part.conceptos) {
      if (rowY < 64) startNewPortadaPage();
      curP2.push(
        'BT', '/F1 6.5 Tf', '0.15 0.15 0.15 rg', `34 ${rowY} Td`, `(${c.consecutivo}) Tj`, 'ET',
        'BT', '/F1 6.5 Tf', '0.15 0.15 0.15 rg', `54 ${rowY} Td`, `(${escapePdfText(c.especificacion_num.substring(0, 13))}) Tj`, 'ET',
        'BT', '/F1 6.5 Tf', '0.15 0.15 0.15 rg', `120 ${rowY} Td`, `(${escapePdfText(c.concepto_obra.substring(0, 38))}) Tj`, 'ET',
        'BT', '/F1 6.5 Tf', '0.15 0.15 0.15 rg', `312 ${rowY} Td`, `(${escapePdfText(c.unidad)}) Tj`, 'ET',
        'BT', '/F1 6.5 Tf', '0.15 0.15 0.15 rg', `346 ${rowY} Td`, `(${c.segun_proyecto.toFixed(2)}) Tj`, 'ET',
        'BT', '/F1 6.5 Tf', '0.15 0.15 0.15 rg', `406 ${rowY} Td`, `(${c.hasta_estimacion_anterior.toFixed(2)}) Tj`, 'ET',
        'BT', '/F2 6.5 Tf', '0.06 0.35 0.22 rg', `464 ${rowY} Td`, `(${c.de_esta_estimacion.toFixed(2)}) Tj`, 'ET',
        'BT', '/F1 6.5 Tf', '0.15 0.15 0.15 rg', `522 ${rowY} Td`, `(${c.total_estimado.toFixed(2)}) Tj`, 'ET',
        'BT', '/F1 6.5 Tf', '0.15 0.15 0.15 rg', `582 ${rowY} Td`, `(${c.por_ejecutar.toFixed(2)}) Tj`, 'ET',
        'BT', '/F1 6.5 Tf', '0.15 0.15 0.15 rg', `638 ${rowY} Td`, `(${escapePdfText(fmtMoney(c.precio_unitario))}) Tj`, 'ET',
        'BT', '/F2 6.5 Tf', '0.1 0.1 0.1 rg', `706 ${rowY} Td`, `(${escapePdfText(fmtMoney(c.importe))}) Tj`, 'ET',
      );
      rowY -= 13;
    }
  }

  curP2.push(
    '0.90 0.96 0.93 rg', `28 ${Math.max(40, rowY - 6)} 736 16 re f`,
    'BT', '/F2 8 Tf', '0.05 0.35 0.20 rg', `36 ${Math.max(45, rowY - 1)} Td`, `(${escapePdfText('TOTAL DE ESTA ESTIMACIÓN (SIN I.V.A.):')}) Tj`, 'ET',
    'BT', '/F2 8.5 Tf', '0.05 0.35 0.20 rg', `676 ${Math.max(45, rowY - 1)} Td`, `(${escapePdfText(fmtMoney(data.importes_sin_iva.estimacion_actual))}) Tj`, 'ET',
  );
  portadaPages.push({
    title: portadaIdx === 1 ? 'HOJA PORTADA — ESTIMACIÓN DE SERVICIOS EJECUTADOS' : `HOJA PORTADA — CONTINUACIÓN (${portadaIdx})`,
    lines: curP2,
  });

  // =========================================================================
  // PÁGINA FINAL: HOJA RESUMEN — RESUMEN POR PARTIDA (SOPORTA TODAS LAS PARTIDAS)
  // =========================================================================
  const p3Body: string[] = [];

  p3Body.push(
    '0.95 0.97 0.99 rg', '28 498 736 36 re f',
    '0.72 0.78 0.88 RG', '28 498 736 36 re S',
    'BT', '/F2 7.2 Tf', '0.1 0.22 0.42 rg', '36 520 Td', `(${escapePdfText(`CONTRATISTA: ${data.contratista.razon_social}  |  CONTRATO: ${data.contrato.numero_contrato}`)}) Tj`, 'ET',
    'BT', '/F1 7.2 Tf', '0.2 0.2 0.2 rg', '36 506 Td', `(${escapePdfText(`ESTIMACIÓN: ${data.estimacion.numero_estimacion} (${data.estimacion.numero_texto})  |  PERIODO: ${data.estimacion.periodo}`)}) Tj`, 'ET',
    '0.10 0.22 0.42 rg', '28 470 356 16 re f',
    '0.10 0.22 0.42 rg', '408 470 356 16 re f',
    'BT', '/F2 6.8 Tf', '1 1 1 rg', '34 475 Td', `(${escapePdfText('NÚM. PARTIDA')}) Tj`, 'ET',
    'BT', '/F2 6.8 Tf', '1 1 1 rg', '110 475 Td', `(${escapePdfText('DESCRIPCIÓN')}) Tj`, 'ET',
    'BT', '/F2 6.8 Tf', '1 1 1 rg', '310 475 Td', `(${escapePdfText('IMPORTE')}) Tj`, 'ET',
    'BT', '/F2 6.8 Tf', '1 1 1 rg', '414 475 Td', `(${escapePdfText('NÚM. PARTIDA')}) Tj`, 'ET',
    'BT', '/F2 6.8 Tf', '1 1 1 rg', '490 475 Td', `(${escapePdfText('DESCRIPCIÓN')}) Tj`, 'ET',
    'BT', '/F2 6.8 Tf', '1 1 1 rg', '690 475 Td', `(${escapePdfText('IMPORTE')}) Tj`, 'ET',
  );

  let ry = 454;
  for (const part of data.resumen_partidas.slice(0, 14)) {
    p3Body.push(
      'BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', `34 ${ry} Td`, `(${escapePdfText(part.codigo_partida)}) Tj`, 'ET',
      'BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', `110 ${ry} Td`, `(${escapePdfText(part.nombre_partida.substring(0, 28))}) Tj`, 'ET',
      'BT', '/F2 7 Tf', '0.1 0.1 0.1 rg', `295 ${ry} Td`, `(${escapePdfText(fmtMoney(part.importe))}) Tj`, 'ET',
      'BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', `414 ${ry} Td`, `(${escapePdfText(part.codigo_partida)}) Tj`, 'ET',
      'BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', `490 ${ry} Td`, `(${escapePdfText(part.nombre_partida.substring(0, 28))}) Tj`, 'ET',
      'BT', '/F2 7 Tf', '0.1 0.1 0.1 rg', `675 ${ry} Td`, `(${escapePdfText(fmtMoney(part.importe))}) Tj`, 'ET',
    );
    ry -= 13;
  }

  // Totales lado izquierdo y derecho
  const baseTotY = Math.min(ry - 8, 320);
  p3Body.push(
    '0.95 0.97 0.99 rg', `28 ${baseTotY - 56} 356 68 re f`,
    '0.75 0.80 0.88 RG', `28 ${baseTotY - 56} 356 68 re S`,
    'BT', '/F2 7.5 Tf', '0.1 0.22 0.42 rg', `34 ${baseTotY - 2} Td`, `(${escapePdfText('SUBTOTAL (SIN I.V.A. NI AMORTIZACIÓN):')}) Tj`, 'ET',
    'BT', '/F2 8 Tf', '0.1 0.22 0.42 rg', `285 ${baseTotY - 2} Td`, `(${escapePdfText(fmtMoney(data.importes_sin_iva.estimacion_actual))}) Tj`, 'ET',
  );
  const leftLetras = wrapText(data.importe_bruto_letras, 52).slice(0, 2);
  let ylL = baseTotY - 20;
  for (const l of leftLetras) {
    p3Body.push('BT', '/F2 6.5 Tf', '0.2 0.2 0.2 rg', `34 ${ylL} Td`, `(${escapePdfText(l)}) Tj`, 'ET');
    ylL -= 9;
  }
  p3Body.push(
    'BT', '/F1 6 Tf', '0.35 0.35 0.35 rg', `34 ${baseTotY - 46} Td`,
    `(${escapePdfText('IMPORTA LA PRESENTE ESTIMACIÓN (Sin I.V.A. y sin amortización de anticipo)')}) Tj`, 'ET',
  );

  // Cuadro derecho desglose completo
  const extraHeight = data.neto_a_recibir.otras_retenciones > 0 ? 13 : 0;
  p3Body.push(
    '0.95 0.98 0.96 rg', `408 ${baseTotY - 122 - extraHeight} 356 ${134 + extraHeight} re f`,
    '0.72 0.82 0.76 RG', `408 ${baseTotY - 122 - extraHeight} 356 ${134 + extraHeight} re S`,
  );
  const derItems = [
    ['TOTAL ESTIMACIÓN:', fmtMoney(data.neto_a_recibir.importe_estimacion)],
    ['(-) AMORTIZACIÓN DEL ANTICIPO:', fmtMoney(data.neto_a_recibir.amortizacion_anticipo)],
    ['SUBTOTAL:', fmtMoney(data.neto_a_recibir.subtotal)],
    ['(+) 16% DE I.V.A.:', fmtMoney(data.neto_a_recibir.iva)],
    ['(-) RETENCIÓN (0.5% DE LA S.F.P.):', fmtMoney(data.neto_a_recibir.retencion_5_al_millar)],
    ['(-) RETENCIÓN POR ATRASO DE PROGRAMA:', fmtMoney(data.neto_a_recibir.retencion_atraso_programa)],
    ...(data.neto_a_recibir.otras_retenciones > 0
      ? [['(-) OTRAS RETENCIONES / DEDUCTIVAS:', fmtMoney(data.neto_a_recibir.otras_retenciones)]]
      : []),
    ['TOTAL NETO A RECIBIR:', fmtMoney(data.neto_a_recibir.neto_a_recibir)],
  ];
  let yd = baseTotY - 2;
  for (const [k, v] of derItems) {
    const isTotal = k.startsWith('TOTAL NETO');
    p3Body.push(
      'BT', isTotal ? '/F2 7.5 Tf' : '/F1 6.8 Tf',
      isTotal ? '0.05 0.35 0.20 rg' : '0.15 0.15 0.15 rg',
      `414 ${yd} Td`, `(${escapePdfText(k)}) Tj`, 'ET',
      'BT', '/F2 7.2 Tf', isTotal ? '0.05 0.35 0.20 rg' : '0.1 0.1 0.1 rg',
      `670 ${yd} Td`, `(${escapePdfText(v)}) Tj`, 'ET',
    );
    yd -= 13;
  }
  const rightLetras = wrapText(data.neto_recibir_letras, 52).slice(0, 2);
  let yrL = yd - 2;
  for (const l of rightLetras) {
    p3Body.push('BT', '/F2 6.5 Tf', '0.05 0.35 0.20 rg', `414 ${yrL} Td`, `(${escapePdfText(l)}) Tj`, 'ET');
    yrL -= 9;
  }

  // Firmas en Hoja Resumen
  const fNames = [
    ['POR EL CONTRATISTA', data.firmas?.superintendente || 'Superintendente de Construcción', 'SUPERINTENDENTE DE CONSTRUCCIÓN'],
    ['SUPERVISIÓN TÉCNICA', data.firmas?.supervisor || 'Supervisor de Obra', 'SUPERVISOR DE OBRA'],
    ['POR LA DEPENDENCIA', data.firmas?.residente || 'Residente de Obra', 'RESIDENTE DE OBRA'],
  ];
  fNames.forEach(([hdr, nom, cargo], idx) => {
    const fx = 28 + idx * 252;
    p3Body.push(
      '0.98 0.98 0.99 rg', `${fx} 36 232 64 re f`,
      '0.78 0.82 0.88 RG', `${fx} 36 232 64 re S`,
      `${fx + 20} 64 m ${fx + 212} 64 l S`,
      'BT', '/F2 6.5 Tf', '0.35 0.40 0.48 rg', `${fx + 14} 88 Td`, `(${escapePdfText(hdr)}) Tj`, 'ET',
      'BT', '/F2 7 Tf', '0.1 0.1 0.1 rg', `${fx + 14} 53 Td`, `(${escapePdfText(nom.substring(0, 34))}) Tj`, 'ET',
      'BT', '/F1 6.2 Tf', '0.3 0.3 0.3 rg', `${fx + 14} 43 Td`, `(${escapePdfText(cargo)}) Tj`, 'ET',
    );
  });

  // Ensamblar todas las páginas con numeración dinámica (Hoja X de Total)
  const totalHojas = 1 + portadaPages.length + 1;
  const p1Fixed = p1.map((line) =>
    line.includes('HOJA: 1 DE 3') ? `(${escapePdfText(`HOJA: 1 DE ${totalHojas}`)})` : line,
  );
  const allStreams: string[] = [p1Fixed.join('\n')];
  portadaPages.forEach((pg, idx) => {
    const hdr: string[] = [];
    drawInstitutionalHeader(hdr, data, pg.title, 2 + idx, totalHojas);
    allStreams.push([...hdr, ...pg.lines].join('\n'));
  });
  const p3Hdr: string[] = [];
  drawInstitutionalHeader(p3Hdr, data, 'HOJA RESUMEN — RESUMEN POR PARTIDA', totalHojas, totalHojas);
  allStreams.push([...p3Hdr, ...p3Body].join('\n'));

  const buffer = buildMultiPagePdf(allStreams, true);
  const t1 = performance.now();
  return {
    buffer,
    nombreArchivo: `Estimacion_${String(data.estimacion.numero_estimacion).padStart(2, '0')}_${data.clave_obra}.pdf`,
    tiempoGeneracionMs: Math.round((t1 - t0) * 100) / 100,
    tamanoBytes: buffer.length,
  };
}

export function generarPdfFiniquitoObra(data: FiniquitoPdfData) {
  const t0 = performance.now();
  const s: string[] = [];

  // Página vertical Carta (612 x 792)
  s.push(
    '0.06 0.16 0.33 rg', '36 732 540 36 re f',
    '0.06 0.50 0.36 rg', '36 730 540 2 re f',
    'BT', '/F2 9.5 Tf', '1 1 1 rg', '44 754 Td',
    `(${escapePdfText(data.obra.dependencia_convocante || 'DIRECCIÓN GENERAL DE OBRAS PÚBLICAS')}) Tj`, 'ET',
    'BT', '/F1 7.5 Tf', '0.85 0.90 0.98 rg', '44 741 Td',
    `(${escapePdfText('ACTA DE FINIQUITO Y EXTINCIÓN DE DERECHOS Y OBLIGACIONES (ARTS. 64 Y 66 LOPSRM)')}) Tj`, 'ET',
    'BT', '/F2 8 Tf', '0.55 0.92 0.75 rg', '445 753 Td',
    `(${escapePdfText(`FOLIO: ${data.folio_finiquito}`)}) Tj`, 'ET',
    'BT', '/F1 7.5 Tf', '1 1 1 rg', '445 741 Td',
    `(${escapePdfText(`ESTATUS: ${data.estatus}`)}) Tj`, 'ET',
    'BT', '/F2 12 Tf', '0.08 0.16 0.30 rg', '36 712 Td',
    `(${escapePdfText('PRECÁLCULO Y ACTA DE FINIQUITO DE OBRA PÚBLICA')}) Tj`, 'ET',
  );

  // Datos de Obra
  s.push(
    '0.95 0.97 0.99 rg', '36 648 540 56 re f',
    '0.72 0.78 0.88 RG', '36 648 540 56 re S',
    'BT', '/F2 8 Tf', '0.1 0.22 0.42 rg', '44 691 Td',
    `(${escapePdfText(`OBRA: [${data.obra.clave_obra}] ${data.obra.nombre_obra}`.substring(0, 96))}) Tj`, 'ET',
    'BT', '/F1 7.5 Tf', '0.2 0.2 0.2 rg', '44 676 Td',
    `(${escapePdfText(`CONTRATO: ${data.obra.numero_contrato}  |  CONTRATISTA: ${data.obra.razon_social_contratista || 'Contratista Adjudicado'} (${data.obra.rfc_contratista || 'RFC en expediente'})`)}) Tj`, 'ET',
    'BT', '/F1 7.5 Tf', '0.2 0.2 0.2 rg', '44 660 Td',
    `(${escapePdfText(`FECHA FINIQUITO: ${data.fecha_finiquito}  |  RECEPCIÓN FÍSICA: ${data.fecha_recepcion_fisica || 'Pendiente'}  |  LUGAR: ${data.obra.lugar_obra || 'CDMX'}`)}) Tj`, 'ET',
  );

  // Sección 1: Trabajos Ejecutados
  s.push(
    '0.10 0.22 0.42 rg', '36 622 540 16 re f',
    'BT', '/F2 8 Tf', '1 1 1 rg', '42 627 Td', `(${escapePdfText('1. RESUMEN DE TRABAJOS EJECUTADOS Y CONVENIOS (ART. 170 RLOPSRM)')}) Tj`, 'ET',
    '0.98 0.98 0.99 rg', '36 534 540 88 re f',
    '0.80 0.84 0.90 RG', '36 534 540 88 re S',
  );
  const tRows = [
    ['Monto del Contrato Original (sin I.V.A.):', fmtMoney(data.trabajos_ejecutados.monto_contrato_original)],
    ['Monto Total de Convenios Modificatorios:', fmtMoney(data.trabajos_ejecutados.monto_convenios)],
    ['Monto Total Autorizado:', fmtMoney(data.trabajos_ejecutados.monto_total_autorizado)],
    ['Importe Total de Trabajos Ejecutados (Estimado):', fmtMoney(data.trabajos_ejecutados.monto_total_estimado)],
    ['Economías / Volúmenes No Ejecutados:', fmtMoney(data.trabajos_ejecutados.economias_no_ejercidas)],
    ['Avance Físico Final / Avance Financiero Final:', `${data.trabajos_ejecutados.avance_fisico_final.toFixed(2)}% Físico  |  ${data.trabajos_ejecutados.avance_financiero_final.toFixed(2)}% Financiero`],
  ];
  let ty = 608;
  for (const [k, v] of tRows) {
    s.push(
      'BT', '/F1 7.5 Tf', '0.2 0.2 0.2 rg', `44 ${ty} Td`, `(${escapePdfText(k)}) Tj`, 'ET',
      'BT', '/F2 7.5 Tf', '0.1 0.1 0.1 rg', `360 ${ty} Td`, `(${escapePdfText(v)}) Tj`, 'ET',
    );
    ty -= 13;
  }

  // Sección 2: Saldos Resultantes, Amortización y Retenciones
  s.push(
    '0.10 0.22 0.42 rg', '36 506 540 16 re f',
    'BT', '/F2 8 Tf', '1 1 1 rg', '42 511 Td', `(${escapePdfText('2. LIQUIDACIÓN DE SALDOS, AMORTIZACIÓN Y RETENCIONES LEGALES')}) Tj`, 'ET',
    '0.98 0.98 0.99 rg', '36 376 540 130 re f',
    '0.80 0.84 0.90 RG', '36 376 540 130 re S',
  );
  const sRows = [
    ['Anticipo Otorgado / Anticipo Amortizado:', `${fmtMoney(data.saldos_y_retenciones.anticipo_otorgado)}  /  ${fmtMoney(data.saldos_y_retenciones.anticipo_amortizado)}`],
    ['Saldo de Anticipo Pendiente de Amortizar:', fmtMoney(data.saldos_y_retenciones.saldo_anticipo_por_amortizar)],
    ['Retención Acumulada del 5 al Millar (0.5% S.F.P.):', fmtMoney(data.saldos_y_retenciones.retencion_5_al_millar_acumulada)],
    ['Retenciones por Atraso de Programa:', fmtMoney(data.saldos_y_retenciones.retenciones_atraso_acumuladas)],
    ['Deductivas y Penalizaciones de Cierre:', fmtMoney(data.saldos_y_retenciones.deductivas_penalizaciones)],
    ['I.V.A. (16%) Acumulado:', fmtMoney(data.saldos_y_retenciones.iva_acumulado)],
    ['Total Neto Pagado en Estimaciones:', fmtMoney(data.saldos_y_retenciones.total_neto_pagado)],
    ['SALDO FINAL DE LIQUIDACIÓN:', fmtMoney(data.saldos_y_retenciones.saldo_final_liquidacion)],
  ];
  let sy = 492;
  for (const [k, v] of sRows) {
    const isFinal = k.startsWith('SALDO FINAL');
    s.push(
      'BT', isFinal ? '/F2 7.8 Tf' : '/F1 7.5 Tf', isFinal ? '0.05 0.35 0.20 rg' : '0.2 0.2 0.2 rg',
      `44 ${sy} Td`, `(${escapePdfText(k)}) Tj`, 'ET',
      'BT', '/F2 7.2 Tf', isFinal ? '0.05 0.35 0.20 rg' : '0.1 0.1 0.1 rg',
      `320 ${sy} Td`, `(${escapePdfText(v)}) Tj`, 'ET',
    );
    sy -= 13;
  }
  const letrasFin = wrapText(data.saldos_y_retenciones.saldo_final_letras, 88).slice(0, 2);
  for (const l of letrasFin) {
    s.push('BT', '/F2 6.8 Tf', '0.05 0.35 0.20 rg', `44 ${sy} Td`, `(${escapePdfText(l)}) Tj`, 'ET');
    sy -= 9;
  }

  // Sección 3: Estado de Garantías (Art. 66 LOPSRM)
  s.push(
    '0.06 0.42 0.30 rg', '36 348 540 16 re f',
    'BT', '/F2 8 Tf', '1 1 1 rg', '42 353 Td', `(${escapePdfText('3. ESTADO DE LAS GARANTÍAS Y FIANZAS (ARTS. 48 Y 66 LOPSRM)')}) Tj`, 'ET',
    '0.96 0.99 0.97 rg', '36 286 540 62 re f',
    '0.72 0.84 0.76 RG', '36 286 540 62 re S',
    'BT', '/F1 7.5 Tf', '0.15 0.15 0.15 rg', '44 334 Td',
    `(${escapePdfText(`Fianza de Cumplimiento (10%): ${data.garantias.estatus_fianza_cumplimiento}`)}) Tj`, 'ET',
    'BT', '/F1 7.5 Tf', '0.15 0.15 0.15 rg', '44 318 Td',
    `(${escapePdfText(`Fianza de Anticipo (100%): ${data.garantias.estatus_fianza_anticipo}`)}) Tj`, 'ET',
    'BT', '/F2 7.5 Tf', '0.05 0.35 0.20 rg', '44 302 Td',
    `(${escapePdfText(`Fianza de Vicios Ocultos (10% del monto ejercido por 12 meses - Art. 66 LOPSRM): ${fmtMoney(data.garantias.monto_fianza_vicios_ocultos)} | ${data.garantias.estatus_fianza_vicios_ocultos}`)}) Tj`, 'ET',
  );

  // Declaración y 2 firmas
  s.push(
    'BT', '/F1 7 Tf', '0.3 0.3 0.3 rg', '36 260 Td',
    `(${escapePdfText('Con fundamento en los Artículos 64 y 66 de la LOPSRM y 168 al 172 del RLOPSRM, se formula el presente documento de finiquito.')}) Tj`, 'ET',
    '0.98 0.99 1.00 rg', '36 140 250 86 re f', '0.76 0.80 0.86 RG', '36 140 250 86 re S',
    '60 182 m 260 182 l S',
    'BT', '/F2 7.5 Tf', '0.1 0.1 0.1 rg', '50 170 Td', `(${escapePdfText(data.residente_nombre.substring(0, 34))}) Tj`, 'ET',
    'BT', '/F1 6.8 Tf', '0.3 0.3 0.3 rg', '50 158 Td', `(${escapePdfText('RESIDENTE DE OBRA (POR LA CONVOCANTE)')}) Tj`, 'ET',

    '0.98 0.99 1.00 rg', '326 140 250 86 re f', '0.76 0.80 0.86 RG', '326 140 250 86 re S',
    '350 182 m 550 182 l S',
    'BT', '/F2 7.5 Tf', '0.1 0.1 0.1 rg', '340 170 Td', `(${escapePdfText(data.superintendente_nombre.substring(0, 34))}) Tj`, 'ET',
    'BT', '/F1 6.8 Tf', '0.3 0.3 0.3 rg', '340 158 Td', `(${escapePdfText('SUPERINTENDENTE (POR EL CONTRATISTA)')}) Tj`, 'ET',

    'BT', '/F1 6.5 Tf', '0.45 0.45 0.45 rg', '36 22 Td',
    `(${escapePdfText(`Documento generado por Sistema LOPSRM | Folio: ${data.folio_finiquito} | Página 1 de 1`)}) Tj`, 'ET',
  );

  const buffer = buildMultiPagePdf([s.join('\n')], false);
  const t1 = performance.now();
  return {
    buffer,
    nombreArchivo: `Acta_Finiquito_${data.obra.clave_obra}_${data.folio_finiquito}.pdf`,
    tiempoGeneracionMs: Math.round((t1 - t0) * 100) / 100,
    tamanoBytes: buffer.length,
  };
}
