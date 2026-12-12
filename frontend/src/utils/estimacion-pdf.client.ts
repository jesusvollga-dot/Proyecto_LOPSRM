/**
 * Utilidad cliente para conversión de montos a letra (M.N.) y generación de PDF 1.4
 * oficial de Estimaciones (3 hojas fieles a ESTIMACION.xls) y Actas de Finiquito.
 */

import { escapePdfText } from './pdf-generator.client';

const UNIDADES = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
const DECENAS_ESP = ['DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE'];
const DECENAS = ['', 'DIEZ', 'VEINTE', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
const CENTENAS = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];

function convertirGrupo(n: number): string {
  if (n === 0) return '';
  if (n === 100) return 'CIEN';
  const c = Math.floor(n / 100);
  const d = Math.floor((n % 100) / 10);
  const u = n % 10;
  const resto = n % 100;
  const partes: string[] = [];
  if (c > 0) partes.push(CENTENAS[c]);
  if (resto >= 10 && resto <= 19) {
    partes.push(DECENAS_ESP[resto - 10]);
  } else if (resto >= 21 && resto <= 29) {
    const veinti = ['VEINTIÚN', 'VEINTIDÓS', 'VEINTITRÉS', 'VEINTICUATRO', 'VEINTICINCO', 'VEINTISÉIS', 'VEINTISIETE', 'VEINTIOCHO', 'VEINTINUEVE'];
    partes.push(veinti[u - 1]);
  } else {
    if (d > 0) partes.push(DECENAS[d]);
    if (d > 2 && u > 0) partes.push(`Y ${UNIDADES[u]}`);
    else if (d === 0 && u > 0) partes.push(UNIDADES[u]);
  }
  return partes.join(' ');
}

export function numeroALetrasMXN(cantidad: number): string {
  const absVal = Math.abs(Number(cantidad) || 0);
  const enteros = Math.floor(absVal + 1e-8);
  const centavos = Math.round((absVal - enteros) * 100);
  const centavosStr = String(centavos === 100 ? 0 : centavos).padStart(2, '0');
  if (enteros === 0) return `(CERO PESOS ${centavosStr}/100 M.N.)`;

  const millones = Math.floor(enteros / 1000000);
  const miles = Math.floor((enteros % 1000000) / 1000);
  const unidades = enteros % 1000;
  const partes: string[] = [];

  if (millones > 0) partes.push(millones === 1 ? 'UN MILLÓN' : `${convertirGrupo(millones)} MILLONES`);
  if (miles > 0) partes.push(miles === 1 ? 'MIL' : `${convertirGrupo(miles)} MIL`);
  if (unidades > 0) partes.push(convertirGrupo(unidades));

  const texto = partes.join(' ').replace(/\s+/g, ' ').trim();
  const moneda = enteros === 1 ? 'PESO' : 'PESOS';
  const de = miles === 0 && unidades === 0 && millones > 0 ? 'DE ' : '';
  const signo = cantidad < 0 ? 'MENOS ' : '';
  return `(${signo}${texto} ${de}${moneda} ${centavosStr}/100 M.N.)`;
}

export function numeroEnTexto(n: number): string {
  const mapa: Record<number, string> = {
    1: 'UNO', 2: 'DOS', 3: 'TRES', 4: 'CUATRO', 5: 'CINCO', 6: 'SEIS',
    7: 'SIETE', 8: 'OCHO', 9: 'NUEVE', 10: 'DIEZ', 11: 'ONCE', 12: 'DOCE',
  };
  return mapa[n] || convertirGrupo(n) || String(n);
}

export interface EstimacionFormatoClient {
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

function buildMultiPagePdfBlob(pagesStreams: string[], landscape = false): Blob {
  const mediaBox = landscape ? '[0 0 792 612]' : '[0 0 612 792]';
  const encoder = new TextEncoder();
  const objects: string[] = [];
  const pageCount = pagesStreams.length;
  const pageObjIds = Array.from({ length: pageCount }, (_, i) => 5 + i * 2);

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj');
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>\nendobj`);
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj');
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj');

  for (let i = 0; i < pageCount; i++) {
    const pageId = 5 + i * 2;
    const contentId = pageId + 1;
    const stream = pagesStreams[i];
    const len = encoder.encode(stream).length;
    objects.push(`${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox ${mediaBox} /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj`);
    objects.push(`${contentId} 0 obj\n<< /Length ${len} >>\nstream\n${stream}\nendstream\nendobj`);
  }

  const header = '%PDF-1.4\n%âãÏÓ\n';
  let offset = encoder.encode(header).length;
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(offset);
    offset += encoder.encode(obj + '\n').length;
  }
  const xrefStart = offset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) xref += `${String(off).padStart(10, '0')} 00000 n \n`;
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  const bytes = encoder.encode(header + objects.join('\n') + '\n' + xref + trailer);
  return new Blob([bytes], { type: 'application/pdf' });
}

function drawHeader(lines: string[], data: EstimacionFormatoClient, titulo: string, hoja: number, total: number) {
  lines.push(
    '0.06 0.16 0.33 rg', '28 542 736 42 re f',
    '0.06 0.50 0.36 rg', '28 540 736 2 re f',
    'BT', '/F2 10 Tf', '1 1 1 rg', '36 568 Td', `(${escapePdfText(data.dependencia)}) Tj`, 'ET',
    'BT', '/F1 7.5 Tf', '0.85 0.90 0.98 rg', '36 557 Td', `(${escapePdfText(`${data.subdireccion}  |  ${data.gerencia}`)}) Tj`, 'ET',
    'BT', '/F2 9 Tf', '0.55 0.92 0.75 rg', '36 546 Td', `(${escapePdfText(titulo)}) Tj`, 'ET',
    'BT', '/F2 8 Tf', '1 1 1 rg', '650 568 Td', `(${escapePdfText(`HOJA: ${hoja} DE ${total}`)}) Tj`, 'ET',
    'BT', '/F1 7.5 Tf', '0.9 0.9 0.9 rg', '650 554 Td', `(${escapePdfText(`FECHA: ${data.fecha_emision}`)}) Tj`, 'ET',
  );
}

export function generarPdfEstimacionBlob(data: EstimacionFormatoClient): { blob: Blob; nombreArchivo: string } {
  const p1: string[] = [];
  drawHeader(p1, data, 'CARÁTULA DE ESTIMACIÓN', 1, 3);
  const descLines = wrapText(data.descripcion_obra, 118).slice(0, 2);
  p1.push(
    '0.95 0.97 0.99 rg', '28 500 736 34 re f',
    '0.72 0.78 0.88 RG', '28 500 736 34 re S',
    'BT', '/F2 7.5 Tf', '0.1 0.22 0.42 rg', '36 522 Td', `(${escapePdfText('DESCRIPCIÓN DE LA OBRA O SERVICIO:')}) Tj`, 'ET',
  );
  let yDesc = 511;
  for (const l of descLines) {
    p1.push('BT', '/F1 7.5 Tf', '0.15 0.15 0.15 rg', `36 ${yDesc} Td`, `(${escapePdfText(l)}) Tj`, 'ET');
    yDesc -= 9;
  }

  p1.push(
    '0.98 0.98 0.99 rg', '28 442 736 52 re f',
    '0.72 0.78 0.88 RG', '28 442 736 52 re S',
    '0.10 0.22 0.42 rg', '28 479 736 15 re f',
    'BT', '/F2 7.5 Tf', '1 1 1 rg', '36 483 Td', `(${escapePdfText('CONTRATO')}) Tj`, 'ET',
    'BT', '/F2 7.5 Tf', '1 1 1 rg', '278 483 Td', `(${escapePdfText('CONTRATISTA')}) Tj`, 'ET',
    'BT', '/F2 7.5 Tf', '1 1 1 rg', '538 483 Td', `(${escapePdfText('ESTIMACIÓN')}) Tj`, 'ET',
    'BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', '36 467 Td', `(${escapePdfText(`NÚMERO DEL CONTRATO: ${data.contrato.numero_contrato}`)}) Tj`, 'ET',
    'BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', '36 453 Td', `(${escapePdfText(`FECHA DEL CONTRATO: ${data.contrato.fecha_contrato}`)}) Tj`, 'ET',
    'BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', '278 467 Td', `(${escapePdfText(`RAZÓN SOCIAL: ${data.contratista.razon_social.substring(0, 34)}`)}) Tj`, 'ET',
    'BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', '278 453 Td', `(${escapePdfText(`R.F.C.: ${data.contratista.rfc}`)}) Tj`, 'ET',
    'BT', '/F2 7.5 Tf', '0.06 0.35 0.22 rg', '538 467 Td', `(${escapePdfText(`NÚMERO: ${data.estimacion.numero_estimacion} (${data.estimacion.numero_texto})`)}) Tj`, 'ET',
    'BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', '538 453 Td', `(${escapePdfText(`PERIODO: ${data.estimacion.periodo}`)}) Tj`, 'ET',
  );

  // Bloques 1, 2, 3
  p1.push('0.10 0.22 0.42 rg', '28 416 360 16 re f', 'BT', '/F2 7.5 Tf', '1 1 1 rg', '34 421 Td', `(${escapePdfText('1. IMPORTES SIN INCLUIR I.V.A.')}) Tj`, 'ET', '0.75 0.80 0.88 RG', '28 326 360 90 re S');
  const f1 = [
    ['IMPORTE DEL CONTRATO:', fmtMoney(data.importes_sin_iva.importe_contrato), '100.00%'],
    ['IMPORTE ESTIMADO ACUMULADO ANTERIOR:', fmtMoney(data.importes_sin_iva.estimado_acumulado_anterior), fmtPct(data.importes_sin_iva.porcentaje_anterior)],
    ['IMPORTE DE LA ESTIMACIÓN ACTUAL:', fmtMoney(data.importes_sin_iva.estimacion_actual), fmtPct(data.importes_sin_iva.porcentaje_actual)],
    ['IMPORTE ESTIMADO ACUMULADO ACTUAL:', fmtMoney(data.importes_sin_iva.estimado_acumulado_actual), fmtPct(data.importes_sin_iva.porcentaje_acumulado_actual)],
    ['SALDO POR ESTIMAR:', fmtMoney(data.importes_sin_iva.saldo_por_estimar), fmtPct(data.importes_sin_iva.porcentaje_saldo)],
  ];
  let y1 = 402;
  for (const [l, i, p] of f1) {
    p1.push('BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', `34 ${y1} Td`, `(${escapePdfText(l)}) Tj`, 'ET', 'BT', '/F2 7 Tf', '0.1 0.1 0.1 rg', `246 ${y1} Td`, `(${escapePdfText(i)}) Tj`, 'ET', 'BT', '/F1 7 Tf', '0.2 0.2 0.2 rg', `340 ${y1} Td`, `(${escapePdfText(p)}) Tj`, 'ET');
    y1 -= 17;
  }

  p1.push('0.10 0.22 0.42 rg', '28 300 360 16 re f', 'BT', '/F2 7.5 Tf', '1 1 1 rg', '34 305 Td', `(${escapePdfText('2. DEL ANTICIPO')}) Tj`, 'ET', '0.75 0.80 0.88 RG', '28 210 360 90 re S');
  const f2 = [
    ['IMPORTE DEL ANTICIPO:', fmtMoney(data.del_anticipo.importe_anticipo), '100.00%'],
    ['IMPORTE AMORTIZADO ACUMULADO ANTERIOR:', fmtMoney(data.del_anticipo.amortizado_acumulado_anterior), fmtPct(data.del_anticipo.porcentaje_amortizado_anterior)],
    ['IMPORTE DE LA AMORTIZACIÓN ACTUAL:', fmtMoney(data.del_anticipo.amortizacion_actual), fmtPct(data.del_anticipo.porcentaje_amortizacion_actual)],
    ['IMPORTE AMORTIZADO ACUMULADO ACTUAL:', fmtMoney(data.del_anticipo.amortizado_acumulado_actual), fmtPct(data.del_anticipo.porcentaje_amortizado_actual)],
    ['SALDO POR AMORTIZAR:', fmtMoney(data.del_anticipo.saldo_por_amortizar), fmtPct(data.del_anticipo.porcentaje_saldo_anticipo)],
  ];
  let y2 = 286;
  for (const [l, i, p] of f2) {
    p1.push('BT', '/F1 7 Tf', '0.15 0.15 0.15 rg', `34 ${y2} Td`, `(${escapePdfText(l)}) Tj`, 'ET', 'BT', '/F2 7 Tf', '0.1 0.1 0.1 rg', `246 ${y2} Td`, `(${escapePdfText(i)}) Tj`, 'ET', 'BT', '/F1 7 Tf', '0.2 0.2 0.2 rg', `340 ${y2} Td`, `(${escapePdfText(p)}) Tj`, 'ET');
    y2 -= 17;
  }

  p1.push('0.06 0.42 0.30 rg', '404 416 360 16 re f', 'BT', '/F2 7.5 Tf', '1 1 1 rg', '410 421 Td', `(${escapePdfText('3. DEL NETO A RECIBIR')}) Tj`, 'ET', '0.75 0.80 0.88 RG', '404 210 360 206 re S');
  const f3 = [
    ['IMPORTE DE LA ESTIMACIÓN:', fmtMoney(data.neto_a_recibir.importe_estimacion)],
    ['(-) AMORTIZACIÓN DEL ANTICIPO:', fmtMoney(data.neto_a_recibir.amortizacion_anticipo)],
    ['SUBTOTAL:', fmtMoney(data.neto_a_recibir.subtotal)],
    ['(+) I.V.A. (16%):', fmtMoney(data.neto_a_recibir.iva)],
    ['(-) RETENCIÓN DEL 0.5% DE LA S.F.P.:', fmtMoney(data.neto_a_recibir.retencion_5_al_millar)],
    ['(-) RETENCIÓN POR ATRASO DE PROGRAMA:', fmtMoney(data.neto_a_recibir.retencion_atraso_programa)],
    ...(data.neto_a_recibir.otras_retenciones > 0
      ? [['(-) OTRAS RETENCIONES / DEDUCTIVAS:', fmtMoney(data.neto_a_recibir.otras_retenciones)]]
      : []),
    ['NETO A RECIBIR:', fmtMoney(data.neto_a_recibir.neto_a_recibir)],
  ];
  let y3 = 398;
  for (const [l, i] of f3) {
    p1.push('BT', '/F1 7.2 Tf', '0.15 0.15 0.15 rg', `410 ${y3} Td`, `(${escapePdfText(l)}) Tj`, 'ET', 'BT', '/F2 7.5 Tf', '0.1 0.1 0.1 rg', `655 ${y3} Td`, `(${escapePdfText(i)}) Tj`, 'ET');
    y3 -= f3.length > 7 ? 23 : 26;
  }

  // Páginas 2..N: Hoja Portada paginada
  const portadaPages: Array<{ title: string; lines: string[] }> = [];
  let curP2: string[] = [
    '0.10 0.22 0.42 rg', '28 490 736 16 re f', 'BT', '/F2 6.8 Tf', '1 1 1 rg', '36 495 Td',
    `(${escapePdfText('NÚM. | ESPECIFICACIÓN | CONCEPTO DE OBRA | UND | PROYECTO | EST. ANT. | ESTA EST. | TOTAL EST. | POR EJEC. | P.U. | IMPORTE')}) Tj`, 'ET',
  ];
  let ry = 472;
  let portadaIdx = 1;
  const pushPortadaPage = () => {
    portadaPages.push({
      title: portadaIdx === 1 ? 'HOJA PORTADA — ESTIMACIÓN DE SERVICIOS EJECUTADOS' : `HOJA PORTADA — CONTINUACIÓN (${portadaIdx})`,
      lines: curP2,
    });
    portadaIdx += 1;
    curP2 = [
      '0.10 0.22 0.42 rg', '28 508 736 16 re f', 'BT', '/F2 6.8 Tf', '1 1 1 rg', '36 513 Td',
      `(${escapePdfText('NÚM. | ESPECIFICACIÓN | CONCEPTO DE OBRA | UND | PROYECTO | EST. ANT. | ESTA EST. | TOTAL EST. | POR EJEC. | P.U. | IMPORTE')}) Tj`, 'ET',
    ];
    ry = 490;
  };
  for (const part of data.partidas_portada) {
    if (ry < 75) pushPortadaPage();
    curP2.push('BT', '/F2 7 Tf', '0.1 0.22 0.42 rg', `36 ${ry} Td`, `(${escapePdfText(`${part.codigo_partida} ${part.nombre_partida}`)}) Tj`, 'ET');
    ry -= 14;
    for (const c of part.conceptos) {
      if (ry < 55) pushPortadaPage();
      curP2.push('BT', '/F1 6.5 Tf', '0.15 0.15 0.15 rg', `36 ${ry} Td`, `(${escapePdfText(`${c.consecutivo} | ${c.especificacion_num} | ${c.concepto_obra.substring(0, 32)} | ${c.unidad} | ${c.segun_proyecto} | ${c.hasta_estimacion_anterior} | ${c.de_esta_estimacion} | ${c.total_estimado} | ${c.por_ejecutar} | ${fmtMoney(c.precio_unitario)} | ${fmtMoney(c.importe)}`)}) Tj`, 'ET');
      ry -= 12;
    }
  }
  curP2.push('BT', '/F2 8 Tf', '0.05 0.35 0.20 rg', `36 ${Math.max(36, ry - 8)} Td`, `(${escapePdfText(`TOTAL ESTIMACIÓN: ${fmtMoney(data.importes_sin_iva.estimacion_actual)}`)}) Tj`, 'ET');
  portadaPages.push({
    title: portadaIdx === 1 ? 'HOJA PORTADA — ESTIMACIÓN DE SERVICIOS EJECUTADOS' : `HOJA PORTADA — CONTINUACIÓN (${portadaIdx})`,
    lines: curP2,
  });

  // Página Final: Hoja Resumen
  const p3Body: string[] = [];
  let yRes = 500;
  for (const r of data.resumen_partidas.slice(0, 14)) {
    p3Body.push('BT', '/F1 7.5 Tf', '0.15 0.15 0.15 rg', `36 ${yRes} Td`, `(${escapePdfText(`${r.codigo_partida}  ${r.nombre_partida}: ${fmtMoney(r.importe)}`)}) Tj`, 'ET');
    yRes -= 13;
  }
  const baseResY = Math.min(yRes - 10, 320);
  p3Body.push(
    'BT', '/F2 7.5 Tf', '0.1 0.22 0.42 rg', `36 ${baseResY} Td`, `(${escapePdfText(`SUBTOTAL SIN I.V.A. NI AMORTIZACIÓN: ${fmtMoney(data.importes_sin_iva.estimacion_actual)} ${data.importe_bruto_letras}`)}) Tj`, 'ET',
    'BT', '/F2 7.5 Tf', '0.05 0.35 0.20 rg', `36 ${baseResY - 24} Td`, `(${escapePdfText(`NETO A RECIBIR (CON AMORTIZACIÓN, I.V.A. Y RETENCIÓN 0.5% S.F.P.): ${fmtMoney(data.neto_a_recibir.neto_a_recibir)} ${data.neto_recibir_letras}`)}) Tj`, 'ET',
  );

  const totalHojas = 1 + portadaPages.length + 1;
  const p1Fixed = p1.map((l) => (l.includes('HOJA: 1 DE 3') ? `(${escapePdfText(`HOJA: 1 DE ${totalHojas}`)})` : l));
  const allPages = [p1Fixed.join('\n')];
  portadaPages.forEach((pg, idx) => {
    const hdr: string[] = [];
    drawHeader(hdr, data, pg.title, 2 + idx, totalHojas);
    allPages.push([...hdr, ...pg.lines].join('\n'));
  });
  const p3Hdr: string[] = [];
  drawHeader(p3Hdr, data, 'HOJA RESUMEN — RESUMEN POR PARTIDA', totalHojas, totalHojas);
  allPages.push([...p3Hdr, ...p3Body].join('\n'));

  return {
    blob: buildMultiPagePdfBlob(allPages, true),
    nombreArchivo: `Estimacion_${String(data.estimacion.numero_estimacion).padStart(2, '0')}_${data.clave_obra}.pdf`,
  };
}

export function generarPdfFiniquitoBlob(fin: {
  folio_finiquito: string;
  fecha_finiquito: string;
  clave_obra: string;
  nombre_obra: string;
  numero_contrato: string;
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
  estatus: string;
}): { blob: Blob; nombreArchivo: string } {
  const s: string[] = [];
  s.push(
    '0.06 0.16 0.33 rg', '36 732 540 36 re f',
    'BT', '/F2 10 Tf', '1 1 1 rg', '44 752 Td', `(${escapePdfText('ACTA DE FINIQUITO Y LIQUIDACIÓN FINAL DE OBRA PÚBLICA (ARTS. 64 Y 66 LOPSRM)')}) Tj`, 'ET',
    'BT', '/F2 8 Tf', '0.55 0.92 0.75 rg', '44 739 Td', `(${escapePdfText(`FOLIO: ${fin.folio_finiquito}  |  ESTATUS: ${fin.estatus}  |  FECHA: ${fin.fecha_finiquito}`)}) Tj`, 'ET',
    'BT', '/F2 8.5 Tf', '0.1 0.22 0.42 rg', '36 704 Td', `(${escapePdfText(`OBRA: [${fin.clave_obra}] ${fin.nombre_obra}`.substring(0, 92))}) Tj`, 'ET',
    'BT', '/F1 8 Tf', '0.2 0.2 0.2 rg', '36 688 Td', `(${escapePdfText(`CONTRATO: ${fin.numero_contrato}  |  AVANCE FÍSICO: ${fin.avance_fisico_final}%  |  AVANCE FINANCIERO: ${fin.avance_financiero_final}%`)}) Tj`, 'ET',
    'BT', '/F1 8 Tf', '0.2 0.2 0.2 rg', '36 656 Td', `(${escapePdfText(`Monto Autorizado: ${fmtMoney(fin.monto_total_autorizado)}  |  Total Estimado: ${fmtMoney(fin.monto_total_estimado)}`)}) Tj`, 'ET',
    'BT', '/F1 8 Tf', '0.2 0.2 0.2 rg', '36 638 Td', `(${escapePdfText(`Anticipo Otorgado: ${fmtMoney(fin.anticipo_otorgado)}  |  Amortizado: ${fmtMoney(fin.anticipo_amortizado)}  |  Por Amortizar: ${fmtMoney(fin.saldo_anticipo_por_amortizar)}`)}) Tj`, 'ET',
    'BT', '/F1 8 Tf', '0.2 0.2 0.2 rg', '36 620 Td', `(${escapePdfText(`Retención 5 al Millar: ${fmtMoney(fin.retencion_5_al_millar_acumulada)}  |  Retención Atraso: ${fmtMoney(fin.retenciones_atraso_acumuladas)}  |  Deductivas: ${fmtMoney(fin.deductivas_penalizaciones)}`)}) Tj`, 'ET',
    'BT', '/F2 8.5 Tf', '0.05 0.35 0.20 rg', '36 594 Td', `(${escapePdfText(`SALDO FINAL DE LIQUIDACIÓN: ${fmtMoney(fin.saldo_final_liquidacion)} ${numeroALetrasMXN(fin.saldo_final_liquidacion)}`)}) Tj`, 'ET',
    'BT', '/F1 8 Tf', '0.15 0.15 0.15 rg', '36 558 Td', `(${escapePdfText(`GARANTÍAS -> Cumplimiento: ${fin.estatus_fianza_cumplimiento} | Anticipo: ${fin.estatus_fianza_anticipo} | Vicios Ocultos (10%): ${fmtMoney(fin.monto_fianza_vicios_ocultos)} (${fin.estatus_fianza_vicios_ocultos})`)}) Tj`, 'ET',
  );
  return {
    blob: buildMultiPagePdfBlob([s.join('\n')], false),
    nombreArchivo: `Acta_Finiquito_${fin.clave_obra}_${fin.folio_finiquito}.pdf`,
  };
}
