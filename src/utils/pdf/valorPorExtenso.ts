const UNIDADES = [
  '',
  'um',
  'dois',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
];

const DEZ_A_DEZENOVE = [
  'dez',
  'onze',
  'doze',
  'treze',
  'quatorze',
  'quinze',
  'dezesseis',
  'dezessete',
  'dezoito',
  'dezenove',
];

const DEZENAS = [
  '',
  '',
  'vinte',
  'trinta',
  'quarenta',
  'cinquenta',
  'sessenta',
  'setenta',
  'oitenta',
  'noventa',
];

const CENTENAS = [
  '',
  'cento',
  'duzentos',
  'trezentos',
  'quatrocentos',
  'quinhentos',
  'seiscentos',
  'setecentos',
  'oitocentos',
  'novecentos',
];

function groupToWords(n: number): string {
  if (n === 0) return '';
  if (n === 100) return 'cem';

  const c = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];

  if (c > 0) parts.push(CENTENAS[c]);

  if (rest >= 10 && rest <= 19) {
    parts.push(DEZ_A_DEZENOVE[rest - 10]);
  } else {
    const d = Math.floor(rest / 10);
    const u = rest % 10;
    if (d > 0) parts.push(DEZENAS[d]);
    if (u > 0) parts.push(UNIDADES[u]);
  }

  return parts.join(' e ');
}

function integerToWords(n: number): string {
  if (n === 0) return 'zero';

  const bilhoes = Math.floor(n / 1_000_000_000);
  const milhoes = Math.floor((n % 1_000_000_000) / 1_000_000);
  const milhares = Math.floor((n % 1_000_000) / 1_000);
  const unidades = n % 1_000;

  const parts: string[] = [];

  if (bilhoes > 0) {
    parts.push(`${groupToWords(bilhoes)} ${bilhoes === 1 ? 'bilhão' : 'bilhões'}`);
  }
  if (milhoes > 0) {
    parts.push(`${groupToWords(milhoes)} ${milhoes === 1 ? 'milhão' : 'milhões'}`);
  }
  if (milhares > 0) {
    parts.push(milhares === 1 ? 'um mil' : `${groupToWords(milhares)} mil`);
  }
  if (unidades > 0) {
    parts.push(groupToWords(unidades));
  }

  if (parts.length === 1) return parts[0];

  const last = parts[parts.length - 1];
  const prefix = parts.slice(0, -1).join(', ');
  // Regra clássica PT-BR: usa "e" antes do último grupo se < 100 ou centena exata (ex.: 1.200 -> um mil e duzentos)
  const useE = unidades > 0 && (unidades < 100 || unidades % 100 === 0);
  return `${prefix}${useE ? ' e ' : ', '}${last}`;
}

/**
 * Converte um valor numérico em Reais para texto por extenso em Português do Brasil.
 */
export function valorPorExtensoBRL(value: number): string {
  if (!Number.isFinite(value) || value < 0) return 'zero reais';
  const rounded = Math.round(value * 100);
  const reais = Math.floor(rounded / 100);
  const centavos = rounded % 100;

  if (reais === 0 && centavos === 0) return 'zero reais';

  const parts: string[] = [];
  if (reais > 0) {
    const needsDe = reais >= 1_000_000 && reais % 1_000_000 === 0;
    parts.push(
      `${integerToWords(reais)}${needsDe ? ' de' : ''} ${reais === 1 ? 'real' : 'reais'}`,
    );
  }
  if (centavos > 0) {
    parts.push(`${groupToWords(centavos)} ${centavos === 1 ? 'centavo' : 'centavos'}`);
  }

  return parts.join(' e ');
}
