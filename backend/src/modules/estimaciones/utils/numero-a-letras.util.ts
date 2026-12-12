/**
 * Conversor oficial de importes numéricos a letra en Moneda Nacional (MXN)
 * Formato: "(CUATRO MILLONES OCHOCIENTOS TREINTA MIL PESOS 00/100 M.N.)"
 */

const UNIDADES = [
  '',
  'UN',
  'DOS',
  'TRES',
  'CUATRO',
  'CINCO',
  'SEIS',
  'SIETE',
  'OCHO',
  'NUEVE',
];

const DECENAS_ESPECIALES = [
  'DIEZ',
  'ONCE',
  'DOCE',
  'TRECE',
  'CATORCE',
  'QUINCE',
  'DIECISÉIS',
  'DIECISIETE',
  'DIECIOCHO',
  'DIECINUEVE',
];

const DECENAS = [
  '',
  'DIEZ',
  'VEINTE',
  'TREINTA',
  'CUARENTA',
  'CINCUENTA',
  'SESENTA',
  'SETENTA',
  'OCHENTA',
  'NOVENTA',
];

const CENTENAS = [
  '',
  'CIENTO',
  'DOSCIENTOS',
  'TRESCIENTOS',
  'CUATROCIENTOS',
  'QUINIENTOS',
  'SEISCIENTOS',
  'SETECIENTOS',
  'OCHOCIENTOS',
  'NOVECIENTOS',
];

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
    partes.push(DECENAS_ESPECIALES[resto - 10]);
  } else if (resto >= 21 && resto <= 29) {
    const veinti = ['VEINTIÚN', 'VEINTIDÓS', 'VEINTITRÉS', 'VEINTICUATRO', 'VEINTICINCO', 'VEINTISÉIS', 'VEINTISIETE', 'VEINTIOCHO', 'VEINTINUEVE'];
    partes.push(veinti[u - 1]);
  } else {
    if (d > 0) partes.push(DECENAS[d]);
    if (d > 2 && u > 0) {
      partes.push(`Y ${UNIDADES[u]}`);
    } else if (d === 0 && u > 0) {
      partes.push(UNIDADES[u]);
    }
  }

  return partes.join(' ');
}

export function numeroALetrasMXN(cantidad: number): string {
  const absVal = Math.abs(Number(cantidad) || 0);
  const enteros = Math.floor(absVal + 1e-8);
  const centavos = Math.round((absVal - enteros) * 100);
  const centavosStr = String(centavos === 100 ? 0 : centavos).padStart(2, '0');

  if (enteros === 0) {
    return `(CERO PESOS ${centavosStr}/100 M.N.)`;
  }

  const millones = Math.floor(enteros / 1000000);
  const miles = Math.floor((enteros % 1000000) / 1000);
  const unidades = enteros % 1000;

  const partes: string[] = [];

  if (millones > 0) {
    if (millones === 1) {
      partes.push('UN MILLÓN');
    } else {
      partes.push(`${convertirGrupo(millones)} MILLONES`);
    }
  }

  if (miles > 0) {
    if (miles === 1) {
      partes.push('MIL');
    } else {
      partes.push(`${convertirGrupo(miles)} MIL`);
    }
  }

  if (unidades > 0) {
    partes.push(convertirGrupo(unidades));
  }

  const texto = partes.join(' ').replace(/\s+/g, ' ').trim();
  const moneda = enteros === 1 ? 'PESO' : 'PESOS';
  const de = miles === 0 && unidades === 0 && millones > 0 ? 'DE ' : '';
  const signo = cantidad < 0 ? 'MENOS ' : '';

  return `(${signo}${texto} ${de}${moneda} ${centavosStr}/100 M.N.)`;
}

export function numeroEnTexto(n: number): string {
  const mapa: Record<number, string> = {
    1: 'UNO',
    2: 'DOS',
    3: 'TRES',
    4: 'CUATRO',
    5: 'CINCO',
    6: 'SEIS',
    7: 'SIETE',
    8: 'OCHO',
    9: 'NUEVE',
    10: 'DIEZ',
    11: 'ONCE',
    12: 'DOCE',
  };
  return mapa[n] || convertirGrupo(n) || String(n);
}
