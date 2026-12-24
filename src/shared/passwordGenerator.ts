export interface GeneratorOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
}

const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
const NUMBERS = '0123456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.?/';
const AMBIGUOUS = new Set(['0', 'O', 'o', '1', 'l', 'I', '|']);

function stripAmbiguous(chars: string): string {
  return Array.from(chars)
    .filter((ch) => !AMBIGUOUS.has(ch))
    .join('');
}

/**
 * Unbiased cryptographic integer in [0, max) using rejection sampling.
 */
function cryptoRandomInt(max: number): number {
  if (max <= 0) {
    throw new Error('Max must be positive.');
  }
  const range = 0x100000000;
  const limit = range - (range % max);
  const arr = new Uint32Array(1);
  while (true) {
    globalThis.crypto.getRandomValues(arr);
    if (arr[0] < limit) {
      return arr[0] % max;
    }
  }
}

export function generateSecurePassword(options: GeneratorOptions): string {
  const length = Math.max(8, Math.min(128, Math.floor(options.length)));

  const pools: string[] = [];
  if (options.uppercase) {
    pools.push(options.excludeAmbiguous ? stripAmbiguous(UPPERCASE) : UPPERCASE);
  }
  if (options.lowercase) {
    pools.push(options.excludeAmbiguous ? stripAmbiguous(LOWERCASE) : LOWERCASE);
  }
  if (options.numbers) {
    pools.push(options.excludeAmbiguous ? stripAmbiguous(NUMBERS) : NUMBERS);
  }
  if (options.symbols) {
    pools.push(options.excludeAmbiguous ? stripAmbiguous(SYMBOLS) : SYMBOLS);
  }

  if (pools.length === 0) {
    pools.push(options.excludeAmbiguous ? stripAmbiguous(LOWERCASE) : LOWERCASE);
  }

  const combined = pools.join('');
  const result: string[] = [];

  // Guarantee at least one character from each enabled pool
  for (const pool of pools) {
    if (result.length < length) {
      result.push(pool[cryptoRandomInt(pool.length)]);
    }
  }

  while (result.length < length) {
    result.push(combined[cryptoRandomInt(combined.length)]);
  }

  // Fisher-Yates shuffle using CSPRNG
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = cryptoRandomInt(i + 1);
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }

  return result.join('');
}
