import { STANDARD_LOTTERIES, ZODIAC_SIGNS } from './constants';
import { ZODIAC_PATH_MAP } from './zodiac-icons';
import { LotteryResultItem, BoardType, LotteryDefinition, OfficialLotteryMatchResult, OfficialVerificationSummary } from '@/types/lottery';
import { secureFormatLotteryItem } from './lottery-format-security';
import { extractSpecialNumberFromDlbImage, getSharedWorker } from './dlb-special-extractor';


export interface OfficialFetchedLottery {
  officialName: string;
  matchedLotteryId: string | null;
  lotteryNameSi?: string;
  lotteryNameEn?: string;
  drawNo: string;
  drawDate: string;
  letter: string | null;
  zodiacEn: string | null;
  zodiacSi: string | null;
  zodiacSymbol: string | null;
  zodiacImgUrl?: string | null;
  zodiacIconPath?: string | null;
  superNumber: string | null;
  promotions?: { label: string; number: string }[];
  numbers: string[];
  logoUrl: string | null;
  board: BoardType;
  rawBlockPreview?: string;
  rawSpecialImgUrl?: string | null;
}

export interface OfficialFetchResponse {
  success: boolean;
  sourceUrl: string;
  fetchedAt: string;
  drawDate: string | null;
  totalLotteries: number;
  matchedCount: number;
  lotteries: OfficialFetchedLottery[];
  boards?: BoardType[];
  handshakeDetails?: {
    humanToken?: string;
    responseTimeMs: number;
    htmlLength: number;
    notes?: string;
  };
  error?: string;
}

export interface ZodiacMatchInfo {
  si: string;
  en: string;
  symbol: string;
  iconPath?: string;
}

export const ALL_ZODIAC_DEFINITIONS: ZodiacMatchInfo[] = [
  { si: 'මේෂ', en: 'Aries', symbol: '♈', iconPath: '/zodiac_standard/mesha.png' },
  { si: 'වෘෂභ', en: 'Taurus', symbol: '♉', iconPath: '/zodiac_standard/vrushabha.png' },
  { si: 'මිථුන', en: 'Gemini', symbol: '♊', iconPath: '/zodiac_standard/mithuna.png' },
  { si: 'කටක', en: 'Cancer', symbol: '♋', iconPath: '/zodiac_standard/kataka.png' },
  { si: 'සිංහ', en: 'Leo', symbol: '♌', iconPath: '/zodiac_standard/sinha.png' },
  { si: 'කන්‍යා', en: 'Virgo', symbol: '♍', iconPath: '/zodiac_standard/kanya.png' },
  { si: 'තුලා', en: 'Libra', symbol: '♎', iconPath: '/zodiac_standard/thula.png' },
  { si: 'වෘශ්චික', en: 'Scorpio', symbol: '♏', iconPath: '/zodiac_standard/vruschika.png' },
  { si: 'ධනු', en: 'Sagittarius', symbol: '♐', iconPath: '/zodiac_standard/dhanu.png' },
  { si: 'මකර', en: 'Capricorn', symbol: '♑', iconPath: '/zodiac_standard/makara.png' },
  { si: 'කුම්භ', en: 'Aquarius', symbol: '♒', iconPath: '/zodiac_standard/kumbha.png' },
  { si: 'මීන', en: 'Pisces', symbol: '♓', iconPath: '/zodiac_standard/meena.png' },
];

// Comprehensive keyword mapping covering English, Sinhala, phonetic spellings, and DLB image filenames
export const ZODIAC_KEYWORD_MAP: Record<string, ZodiacMatchInfo> = {
  // Aries
  'aries': ALL_ZODIAC_DEFINITIONS[0],
  'mesha': ALL_ZODIAC_DEFINITIONS[0],
  'mesa': ALL_ZODIAC_DEFINITIONS[0],
  'mesham': ALL_ZODIAC_DEFINITIONS[0],
  'මේෂ': ALL_ZODIAC_DEFINITIONS[0],

  // Taurus (DLB uses wushaba, wushabha, vrushaba, rushaba, vushaba, etc.)
  'taurus': ALL_ZODIAC_DEFINITIONS[1],
  'wushaba': ALL_ZODIAC_DEFINITIONS[1],
  'wushabha': ALL_ZODIAC_DEFINITIONS[1],
  'vrushaba': ALL_ZODIAC_DEFINITIONS[1],
  'vrushabha': ALL_ZODIAC_DEFINITIONS[1],
  'rushaba': ALL_ZODIAC_DEFINITIONS[1],
  'rushabha': ALL_ZODIAC_DEFINITIONS[1],
  'vrishaba': ALL_ZODIAC_DEFINITIONS[1],
  'vrishabha': ALL_ZODIAC_DEFINITIONS[1],
  'rishaba': ALL_ZODIAC_DEFINITIONS[1],
  'rishabha': ALL_ZODIAC_DEFINITIONS[1],
  'wishaba': ALL_ZODIAC_DEFINITIONS[1],
  'vushaba': ALL_ZODIAC_DEFINITIONS[1],
  'vushabha': ALL_ZODIAC_DEFINITIONS[1],
  'වෘෂභ': ALL_ZODIAC_DEFINITIONS[1],

  // Gemini
  'gemini': ALL_ZODIAC_DEFINITIONS[2],
  'mithuna': ALL_ZODIAC_DEFINITIONS[2],
  'mithunam': ALL_ZODIAC_DEFINITIONS[2],
  'mituna': ALL_ZODIAC_DEFINITIONS[2],
  'mitunam': ALL_ZODIAC_DEFINITIONS[2],
  'මිථුන': ALL_ZODIAC_DEFINITIONS[2],

  // Cancer
  'cancer': ALL_ZODIAC_DEFINITIONS[3],
  'kataka': ALL_ZODIAC_DEFINITIONS[3],
  'katakam': ALL_ZODIAC_DEFINITIONS[3],
  'karkataka': ALL_ZODIAC_DEFINITIONS[3],
  'කටක': ALL_ZODIAC_DEFINITIONS[3],

  // Leo
  'leo': ALL_ZODIAC_DEFINITIONS[4],
  'sinha': ALL_ZODIAC_DEFINITIONS[4],
  'singha': ALL_ZODIAC_DEFINITIONS[4],
  'simha': ALL_ZODIAC_DEFINITIONS[4],
  'sinham': ALL_ZODIAC_DEFINITIONS[4],
  'සිංහ': ALL_ZODIAC_DEFINITIONS[4],

  // Virgo
  'virgo': ALL_ZODIAC_DEFINITIONS[5],
  'kanya': ALL_ZODIAC_DEFINITIONS[5],
  'kanyawa': ALL_ZODIAC_DEFINITIONS[5],
  'kanyaa': ALL_ZODIAC_DEFINITIONS[5],
  'කන්‍යා': ALL_ZODIAC_DEFINITIONS[5],
  'කනා': ALL_ZODIAC_DEFINITIONS[5],
  'කන': ALL_ZODIAC_DEFINITIONS[5],

  // Libra
  'libra': ALL_ZODIAC_DEFINITIONS[6],
  'thula': ALL_ZODIAC_DEFINITIONS[6],
  'thulam': ALL_ZODIAC_DEFINITIONS[6],
  'tula': ALL_ZODIAC_DEFINITIONS[6],
  'tulam': ALL_ZODIAC_DEFINITIONS[6],
  'තුලා': ALL_ZODIAC_DEFINITIONS[6],

  // Scorpio (DLB confirmed: vushchika — the 'r' is often dropped in DLB filenames)
  'scorpio': ALL_ZODIAC_DEFINITIONS[7],
  'scorpian': ALL_ZODIAC_DEFINITIONS[7],
  'vrushchika': ALL_ZODIAC_DEFINITIONS[7],
  'vrushika': ALL_ZODIAC_DEFINITIONS[7],
  'vushchika': ALL_ZODIAC_DEFINITIONS[7],
  'vushika': ALL_ZODIAC_DEFINITIONS[7],
  'wushchika': ALL_ZODIAC_DEFINITIONS[7],
  'wruchika': ALL_ZODIAC_DEFINITIONS[7],
  'wrichika': ALL_ZODIAC_DEFINITIONS[7],
  'wrischika': ALL_ZODIAC_DEFINITIONS[7],
  'wrisika': ALL_ZODIAC_DEFINITIONS[7],
  'vrishchika': ALL_ZODIAC_DEFINITIONS[7],
  'vrishika': ALL_ZODIAC_DEFINITIONS[7],
  'වෘශ්චික': ALL_ZODIAC_DEFINITIONS[7],

  // Sagittarius
  'sagittarius': ALL_ZODIAC_DEFINITIONS[8],
  'dhanu': ALL_ZODIAC_DEFINITIONS[8],
  'dhanus': ALL_ZODIAC_DEFINITIONS[8],
  'danu': ALL_ZODIAC_DEFINITIONS[8],
  'ධනු': ALL_ZODIAC_DEFINITIONS[8],

  // Capricorn
  'capricorn': ALL_ZODIAC_DEFINITIONS[9],
  'makara': ALL_ZODIAC_DEFINITIONS[9],
  'makaram': ALL_ZODIAC_DEFINITIONS[9],
  'මකර': ALL_ZODIAC_DEFINITIONS[9],

  // Aquarius
  'aquarius': ALL_ZODIAC_DEFINITIONS[10],
  'kumbha': ALL_ZODIAC_DEFINITIONS[10],
  'kumbham': ALL_ZODIAC_DEFINITIONS[10],
  'kumba': ALL_ZODIAC_DEFINITIONS[10],
  'කුම්භ': ALL_ZODIAC_DEFINITIONS[10],

  // Pisces
  'pisces': ALL_ZODIAC_DEFINITIONS[11],
  'meena': ALL_ZODIAC_DEFINITIONS[11],
  'meen': ALL_ZODIAC_DEFINITIONS[11],
  'meenam': ALL_ZODIAC_DEFINITIONS[11],
  'mina': ALL_ZODIAC_DEFINITIONS[11],
  'මීන': ALL_ZODIAC_DEFINITIONS[11],
};

/**
 * Levenshtein edit distance between two strings.
 * Used as a fuzzy fallback when DLB introduces unknown zodiac spellings.
 */
function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

// Canonical romanized root for each zodiac sign — used for fuzzy matching
const ZODIAC_CANONICAL_ROOTS: { root: string; def: ZodiacMatchInfo }[] = [
  { root: 'mesha', def: ALL_ZODIAC_DEFINITIONS[0] },
  { root: 'vrushabha', def: ALL_ZODIAC_DEFINITIONS[1] },
  { root: 'mithuna', def: ALL_ZODIAC_DEFINITIONS[2] },
  { root: 'kataka', def: ALL_ZODIAC_DEFINITIONS[3] },
  { root: 'sinha', def: ALL_ZODIAC_DEFINITIONS[4] },
  { root: 'kanya', def: ALL_ZODIAC_DEFINITIONS[5] },
  { root: 'thula', def: ALL_ZODIAC_DEFINITIONS[6] },
  { root: 'vrushchika', def: ALL_ZODIAC_DEFINITIONS[7] },
  { root: 'dhanu', def: ALL_ZODIAC_DEFINITIONS[8] },
  { root: 'makara', def: ALL_ZODIAC_DEFINITIONS[9] },
  { root: 'kumbha', def: ALL_ZODIAC_DEFINITIONS[10] },
  { root: 'meena', def: ALL_ZODIAC_DEFINITIONS[11] },
];

/**
 * Robust identification of Zodiac sign from image filenames, URLs, English/Sinhala names.
 * Three-tier matching:
 *   1. Exact keyword lookup
 *   2. Substring keyword match (longest keyword first)
 *   3. Fuzzy Levenshtein fallback (edit distance ≤ 2, unambiguous match only)
 */
export function identifyZodiac(rawText?: string | null): ZodiacMatchInfo | null {
  if (!rawText) return null;
  const clean = rawText.toLowerCase().replace(/[^a-z0-9\u0D80-\u0DFF]/g, '');
  if (!clean) return null;

  // Tier 1: Exact keyword lookup
  if (ZODIAC_KEYWORD_MAP[clean]) {
    return ZODIAC_KEYWORD_MAP[clean];
  }

  // Tier 2: Substring keyword match (longest keyword first to avoid partial hits)
  const sortedKeys = Object.keys(ZODIAC_KEYWORD_MAP).sort((a, b) => b.length - a.length);
  for (const k of sortedKeys) {
    if (clean.includes(k.toLowerCase())) {
      return ZODIAC_KEYWORD_MAP[k];
    }
  }

  // Tier 3: Fuzzy Levenshtein fallback for unknown DLB spellings
  // Extract alphabetic tokens ≥ 4 chars from the cleaned string (skip numeric prefixes)
  const alphaOnly = clean.replace(/[0-9]/g, '');
  if (alphaOnly.length >= 4) {
    let bestMatch: ZodiacMatchInfo | null = null;
    let bestDist = Infinity;
    let ambiguous = false;
    for (const { root, def } of ZODIAC_CANONICAL_ROOTS) {
      const dist = levenshtein(alphaOnly, root);
      if (dist < bestDist) {
        bestDist = dist;
        bestMatch = def;
        ambiguous = false;
      } else if (dist === bestDist && bestMatch !== def) {
        ambiguous = true;
      }
    }
    // Accept fuzzy match only if distance ≤ 2 and unambiguous
    if (bestMatch && bestDist <= 2 && !ambiguous) {
      console.log(`[identifyZodiac] Fuzzy matched "${alphaOnly}" → ${bestMatch.en} (distance=${bestDist})`);
      return bestMatch;
    }
  }

  return null;
}

// Normalize names for fuzzy mapping
function normalizeName(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Match a lottery name against STANDARD_LOTTERIES
 */
function findMatchingLottery(officialName: string, boardHint: BoardType) {
  const normalizedOfficial = normalizeName(officialName);
  return STANDARD_LOTTERIES.find(def => {
    const normEn = normalizeName(def.nameEn);
    const normId = normalizeName(def.id);
    if (normalizedOfficial === normEn || normalizedOfficial === normId) return true;
    return def.aliases.some(alias => normalizeName(alias) === normalizedOfficial);
  });
}

export function parseToIsoDate(rawDateStr?: string | null): string | null {
  if (!rawDateStr) return null;
  const s = rawDateStr.trim();

  // If already YYYY-MM-DD
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

  // DLB format: "2026-Oct-20 Tuesday" or "2026-Oct-20"
  const dlbMatch = s.match(/(\d{4})-([A-Za-z]{3})-(\d{1,2})/i);
  if (dlbMatch) {
    const year = dlbMatch[1];
    const monthStr = dlbMatch[2].toLowerCase();
    const day = dlbMatch[3].padStart(2, '0');
    const months: Record<string, string> = {
      jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
      jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
    };
    const month = months[monthStr];
    if (month) return `${year}-${month}-${day}`;
  }

  // NLB format: "Tuesday October 20, 2026" or "October 20, 2026"
  const nlbMatch = s.match(/([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/i);
  if (nlbMatch) {
    const monthStr = nlbMatch[1].slice(0, 3).toLowerCase();
    const day = nlbMatch[2].padStart(2, '0');
    const year = nlbMatch[3];
    const months: Record<string, string> = {
      jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
      jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
    };
    const month = months[monthStr];
    if (month) return `${year}-${month}-${day}`;
  }

  // Fallback to Native Date parse
  try {
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
  } catch { }

  return null;
}

/**
 * Translates NLB special/promotional draw labels into concise Sinhala labels for the result sheet.
 */
function formatPromotionLabelSi(rawLabel: string): string {
  const clean = rawLabel.replace(/<[^>]+>/g, '').trim();
  const lower = clean.toLowerCase();

  if (!clean) return 'විශේෂ';
  if (/motor\s*cycle|motorcycle|bike/i.test(lower)) return 'යතුරු පැදි';
  if (/three\s*wheel/i.test(lower)) return 'ත්‍රිරෝද රථය';
  if (/\bcar\b/i.test(lower)) return 'මෝටර් කාරය';
  if (/\bvan\b/i.test(lower)) return 'වෑන් රථය';
  if (/\bhouse\b|\bhome\b/i.test(lower)) return 'නිවාස';
  if (/\bgold\b|\bsovereign\b/i.test(lower)) return 'රන්';
  if (/lak?c?k?shapathi/i.test(lower)) return 'රු. 100,000';

  const amountMatch = clean.match(/([\d,]+)\s*\/=/);
  if (amountMatch) {
    return `රු. ${amountMatch[1]}`;
  }

  const promoNumMatch = clean.match(/promotional\s*(?:no\.?)?\s*(\d+)/i);
  if (promoNumMatch) {
    return `විශේෂ ${promoNumMatch[1]}`;
  }

  const stripped = clean
    .replace(/\blucke?y\s*number\b/gi, '')
    .replace(/\bspecial\s*(?:draw|number)?\b/gi, '')
    .replace(/\bpromotional\b/gi, '')
    .trim();

  return stripped || clean;
}

/**
 * Extracts main winning numbers and promotional/special draw numbers from NLB HTML containers.
 * The primary winning numbers are strictly inside the first <ol class="B">.
 * Additional promotional/special/lucky-number draws appear in subsequent <ol class="B"> blocks
 * and are captured as both structured `promotions` and a combined slash bonus (e.g. "3703 / 703" or "1891846 / 211891 / 478861 / 29696").
 */
function parseNlbNumbersAndPromotions(
  htmlFragment: string,
  matchedDef?: LotteryDefinition | null
): {
  numbers: string[];
  promotionalBonus: string | null;
  promotions?: { label: string; number: string }[];
} {
  const olBlocks = htmlFragment.split(/<ol[^>]*class=["']B["'][^>]*>/i);

  // Helper to extract promotional/special draws starting from olBlocks[startIdx]
  const extractPromosFromOl = (startIdx: number) => {
    const promoParts: string[] = [];
    const promotions: { label: string; number: string }[] = [];
    if (olBlocks.length > startIdx) {
      for (let i = startIdx; i < olBlocks.length; i++) {
        const promoDigits = [...olBlocks[i].matchAll(/<li[^>]*title="Number[^"]*"[^>]*>([\s\S]*?)<\/li>/gi)]
          .map(m => m[1].trim())
          .filter(Boolean);
        if (promoDigits.length > 0) {
          const promoNum = promoDigits.join('');
          promoParts.push(promoNum);

          const prevChunk = olBlocks[i - 1] || '';
          const spanMatches = [...prevChunk.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/gi)];
          const rawLabel = spanMatches.length > 0
            ? spanMatches[spanMatches.length - 1][1].replace(/<[^>]+>/g, '').trim()
            : `Special Draw ${i - startIdx + 1}`;
          promotions.push({
            label: formatPromotionLabelSi(rawLabel || `Special Draw ${i - startIdx + 1}`),
            number: promoNum,
          });
        }
      }
    }
    return {
      promotionalBonus: promoParts.length > 0 ? promoParts.join(' / ') : null,
      promotions: promotions.length > 0 ? promotions : undefined,
    };
  };

  // If it's a tiered lottery (e.g. Ada Sampatha: 2-digit, 3-digit, 4-digit in first 3 <ol class="B">)
  if (matchedDef?.isTieredDigits || matchedDef?.fieldType === 'tiered_digits_letter') {
    const tieredHtml = olBlocks.length > 1 ? olBlocks.slice(1, 4).join('') : htmlFragment;
    const rawDigits = [...tieredHtml.matchAll(/<li[^>]*title="Number[^"]*"[^>]*>([\s\S]*?)<\/li>/gi)]
      .map(m => m[1].trim())
      .filter(Boolean);
    let finalNumbers = rawDigits;
    if (rawDigits.length === 9) {
      finalNumbers = [
        rawDigits.slice(0, 2).join(''),
        rawDigits.slice(2, 5).join(''),
        rawDigits.slice(5, 9).join(''),
      ];
    } else if (rawDigits.length === 4) {
      const d4 = rawDigits.join('');
      finalNumbers = [d4.slice(2), d4.slice(1), d4];
    }
    const extraPromos = olBlocks.length > 4 ? extractPromosFromOl(4) : { promotionalBonus: null, promotions: undefined };
    return {
      numbers: finalNumbers,
      promotionalBonus: extraPromos.promotionalBonus,
      promotions: extraPromos.promotions,
    };
  }

  const mainDrawHtml = olBlocks.length > 1 ? olBlocks[1] : htmlFragment;

  const mainNumbers = [...mainDrawHtml.matchAll(/<li[^>]*title="Number[^"]*"[^>]*>([\s\S]*?)<\/li>/gi)]
    .map(m => m[1].trim())
    .filter(Boolean);

  const { promotionalBonus, promotions } = extractPromosFromOl(2);
  const expectedCount = matchedDef?.numberCount;
  const finalNumbers = (expectedCount && mainNumbers.length > expectedCount)
    ? mainNumbers.slice(0, expectedCount)
    : mainNumbers;

  return {
    numbers: finalNumbers,
    promotionalBonus,
    promotions,
  };
}

/**
 * Finds the special-draw bonus image URL in a DLB HTML block.
 * Matches both legacy `SPECIAL_DRAW` filenames and newer `_sf_special_` / `_sb_special_` / `_special_` filenames,
 * and falls back to the image inside the Bootstrap special modal triggered by `symbol_special.png`.
 */
function extractDlbSpecialImgUrl(htmlFragment: string): string | null {
  const toAbs = (src: string) => (src.startsWith('http') ? src : `https://www.dlb.lk/${src.replace(/^\//, '')}`);
  const imgMatches = [...htmlFragment.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)];
  for (const m of imgMatches) {
    const src = m[1];
    if (/symbol_special/i.test(src)) continue;
    if (/SPECIAL_DRAW|_special_/i.test(src)) {
      return toAbs(src);
    }
  }

  // Fallback: if DLB renders the `symbol_special.png` modal trigger, inspect the modal body image
  const symIdx = htmlFragment.search(/symbol_special/i);
  if (symIdx !== -1) {
    const afterSym = htmlFragment.slice(symIdx);
    const modalImgs = [...afterSym.matchAll(/<img[^>]+src=["']([^"']*front_img[^"']+)["']/gi)];
    for (const m of modalImgs) {
      const src = m[1];
      if (/symbol_special|more\.png/i.test(src)) continue;
      return toAbs(src);
    }
  }
  return null;
}

/**
 * Fetch and extract results directly from NLB official website (https://www.nlb.lk/results)
 * Supports live homepage or date-specific archive queries.
 * Handles dynamic cookie handshake ("human=...") automatically.
 */
/**
 * Resilient fetch wrapper that retries once after a short delay on network errors, timeouts, or 5xx responses.
 */
async function fetchWithRetry(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  retries = 1
): Promise<Response> {
  let lastErr: any;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok || (res.status < 500 && res.status !== 429)) {
        return res;
      }
      lastErr = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastErr = err;
    }
    if (attempt < retries) {
      await new Promise(r => setTimeout(r, 500));
    }
  }
  throw lastErr || new Error(`Failed to fetch ${url}`);
}

/**
 * Fetch and extract results directly from NLB official website (https://www.nlb.lk/results)
 * Supports live homepage or date-specific archive queries.
 * Handles dynamic cookie handshake ("human=...") automatically.
 */
export async function fetchNlbOfficialResults(targetDate?: string): Promise<OfficialFetchResponse> {
  const startTime = Date.now();
  const targetUrl = 'https://www.nlb.lk/results';
  const targetIso = targetDate ? parseToIsoDate(targetDate) : null;

  try {
    // Step 1: Initial request to obtain challenge cookie
    const res1 = await fetch(targetUrl, {
      const res1 = await fetchWithRetry(targetUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(15000),
      });
    }, 15000, 1);

    if (!res1.ok) {
      throw new Error(`NLB initial request returned HTTP status ${res1.status}`);
    }

    const text1 = await res1.text();
    const tokenMatch = text1.match(/setCookie\('human',\s*'([^']+)'/i);

    if (!tokenMatch || !tokenMatch[1]) {
      throw new Error('Unable to extract session authorization token from NLB response');
    }

    const humanToken = tokenMatch[1];
    const nlbHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Referer': targetUrl,
      'Cookie': `human=${humanToken}`,
    };

    // Step 2: Request live results HTML with validated authorization cookie
    const res2 = await fetch(targetUrl, {
      const res2 = await fetchWithRetry(targetUrl, {
        headers: nlbHeaders,
        cache: 'no-store',
        signal: AbortSignal.timeout(20000),
      });
    }, 20000, 1);

    if (!res2.ok) {
      throw new Error(`NLB authenticated request failed with HTTP ${res2.status}`);
    }

    const html = await res2.text();
    const blocks = html.split('<li class="lbox">').slice(1);

    // Extract draw date from homepage
    let homepageDrawDate: string | null = null;
    const homepageLotteries: OfficialFetchedLottery[] = [];

    for (const rawBlock of blocks) {
      const titleMatch = rawBlock.match(/<h4><span>(.*?)<\/span>\s*<span>(.*?)<\/span>\s*<span>(.*?)<\/span><\/h4>/i);
      if (titleMatch) {
        homepageDrawDate = titleMatch[3].trim();
        break;
      }
    }
    const block = rawBlock.split('<div class="but">')[0];

    const homepageIso = parseToIsoDate(homepageDrawDate);
    const titleMatch = block.match(/<h4><span>(.*?)<\/span>\s*<span>(.*?)<\/span>\s*<span>(.*?)<\/span><\/h4>/i);
    if (!titleMatch) continue;

    // If no targetDate requested, OR homepage matches targetDate: parse homepage directly
    if (!targetIso || homepageIso === targetIso) {
      const lotteries: OfficialFetchedLottery[] = [];
      let detectedDrawDate: string | null = homepageDrawDate;
      const [_, rawName, rawDrawNo, rawDate] = titleMatch;
      const officialName = rawName.trim();
      const drawNo = rawDrawNo.trim();
      const drawDate = rawDate.trim();

      for (const rawBlock of blocks) {
        const block = rawBlock.split('<div class="but">')[0];
        if (!homepageDrawDate) {
          homepageDrawDate = drawDate;
        }

        const titleMatch = block.match(/<h4><span>(.*?)<\/span>\s*<span>(.*?)<\/span>\s*<span>(.*?)<\/span><\/h4>/i);
        if (!titleMatch) continue;
        // If targetIso was requested, only keep homepage blocks matching targetIso
        if (targetIso && parseToIsoDate(drawDate) !== targetIso) {
          continue;
        }

        const [_, rawName, rawDrawNo, rawDate] = titleMatch;
        const officialName = rawName.trim();
        const drawNo = rawDrawNo.trim();
        const drawDate = rawDate.trim();
        const letterMatch = block.match(/<li[^>]*title="Letter"[^>]*>([\s\S]*?)<\/li>/i);
        const letter = letterMatch ? letterMatch[1].trim() : null;

        if (!detectedDrawDate) {
          detectedDrawDate = drawDate;
        }
        const matchedDef = findMatchingLottery(officialName, 'NLB');
        const isZodiacLottery = matchedDef?.requiresZodiac || officialName.toLowerCase().includes('suba') || officialName.toLowerCase().includes('handahana');

        const letterMatch = block.match(/<li[^>]*title="Letter"[^>]*>([\s\S]*?)<\/li>/i);
        const letter = letterMatch ? letterMatch[1].trim() : null;
        let zodiacDetails: ZodiacMatchInfo | null = null;
        let zodiacEn: string | null = null;
        if (isZodiacLottery) {
          const zodiacMatch = block.match(/<li[^>]*title="Zodiac"[^>]*>([\s\S]*?)<\/li>/i);
          const rawZodiac = zodiacMatch ? zodiacMatch[1].trim() : null;
          zodiacDetails = rawZodiac ? identifyZodiac(rawZodiac) : null;
          zodiacEn = zodiacDetails?.en || (rawZodiac ? rawZodiac.toUpperCase() : null);
        }

        const matchedDef = findMatchingLottery(officialName, 'NLB');
        const isZodiacLottery = matchedDef?.requiresZodiac || officialName.toLowerCase().includes('suba') || officialName.toLowerCase().includes('handahana');
        const superNumMatch = block.match(/<li[^>]*title="Super Number"[^>]*>([\s\S]*?)<\/li>/i);
        const superNumber = superNumMatch ? superNumMatch[1].trim() : null;

        let zodiacDetails: ZodiacMatchInfo | null = null;
        let zodiacEn: string | null = null;
        if (isZodiacLottery) {
          const zodiacMatch = block.match(/<li[^>]*title="Zodiac"[^>]*>([\s\S]*?)<\/li>/i);
          const rawZodiac = zodiacMatch ? zodiacMatch[1].trim() : null;
          zodiacDetails = rawZodiac ? identifyZodiac(rawZodiac) : null;
          zodiacEn = zodiacDetails?.en || (rawZodiac ? rawZodiac.toUpperCase() : null);
        }
        const { numbers: finalNumbers, promotionalBonus, promotions } = parseNlbNumbersAndPromotions(
          block,
          matchedDef
        );
        const effectiveSuperNumber = superNumber || promotionalBonus;

        const superNumMatch = block.match(/<li[^>]*title="Super Number"[^>]*>([\s\S]*?)<\/li>/i);
        const superNumber = superNumMatch ? superNumMatch[1].trim() : null;
        const logoMatch = block.match(/data-src="([^"]+)"/i);
        const logoUrl = logoMatch ? `https://www.nlb.lk/${logoMatch[1]}` : null;

        const { numbers: finalNumbers, promotionalBonus, promotions } = parseNlbNumbersAndPromotions(
          block,
          matchedDef
        );
        const effectiveSuperNumber = superNumber || promotionalBonus;
        homepageLotteries.push({
          officialName,
          matchedLotteryId: matchedDef ? matchedDef.id : null,
          lotteryNameSi: matchedDef?.nameSi,
          lotteryNameEn: matchedDef?.nameEn,
          drawNo,
          drawDate,
          letter,
          zodiacEn,
          zodiacSi: zodiacDetails?.si || null,
          zodiacSymbol: zodiacDetails?.symbol || null,
          zodiacImgUrl: null,
          zodiacIconPath: zodiacDetails?.iconPath || (zodiacDetails?.si ? ZODIAC_PATH_MAP[zodiacDetails.si] : null),
          superNumber: effectiveSuperNumber,
          promotions,
          numbers: finalNumbers,
          logoUrl,
          board: 'NLB',
          rawBlockPreview: block.slice(0, 300),
        });
      }

      const logoMatch = block.match(/data-src="([^"]+)"/i);
      const logoUrl = logoMatch ? `https://www.nlb.lk/${logoMatch[1]}` : null;
      const nlbLotterySlugs = [
        { name: 'Suba Dawasak', slug: 'suba-dawasak', id: 'suba_dawasak' },
        { name: 'Ayubo', slug: 'ayubo', id: 'ayubo' },
        { name: 'Govisetha', slug: 'govisetha', id: 'govisetha' },
        { name: 'Mahajana Sampatha', slug: 'mahajana-sampatha', id: 'mahajana_sampatha' },
        { name: 'Dhana Nidhanaya', slug: 'dhana-nidhanaya', id: 'dhana_nidhanaya' },
        { name: 'Mega Power', slug: 'mega-power', id: 'mega_power' },
        { name: 'Handahana', slug: 'handahana', id: 'handahana' },
        { name: 'Ada Sampatha', slug: 'ada-sampatha', id: 'ada_sampatha' },
        { name: 'NLB Jaya', slug: 'nlb-jaya', id: 'nlb_jaya' },
      ];

      lotteries.push({
        officialName,
        matchedLotteryId: matchedDef ? matchedDef.id : null,
        lotteryNameSi: matchedDef?.nameSi,
        lotteryNameEn: matchedDef?.nameEn,
        drawNo,
        drawDate,
        letter,
        zodiacEn,
        zodiacSi: zodiacDetails?.si || null,
        zodiacSymbol: zodiacDetails?.symbol || null,
        zodiacImgUrl: null,
        zodiacIconPath: zodiacDetails?.iconPath || (zodiacDetails?.si ? ZODIAC_PATH_MAP[zodiacDetails.si] : null),
        superNumber: effectiveSuperNumber,
        promotions,
        numbers: finalNumbers,
        logoUrl,
        board: 'NLB',
        rawBlockPreview: block.slice(0, 300),
      });
    }
    const foundIds = new Set(homepageLotteries.map(l => l.matchedLotteryId).filter(Boolean));
    const missingSlugs = targetIso ? nlbLotterySlugs.filter(lot => !foundIds.has(lot.id)) : [];

    // If no targetDate requested OR all 9 NLB lotteries matched on homepage, return immediately
    if (!targetIso || missingSlugs.length === 0) {
      return {
        success: true,
        success: homepageLotteries.length > 0,
        sourceUrl: targetUrl,
        fetchedAt: new Date().toISOString(),
        drawDate: detectedDrawDate,
        totalLotteries: lotteries.length,
        matchedCount: lotteries.filter(l => !!l.matchedLotteryId).length,
        lotteries,
        drawDate: homepageLotteries[0]?.drawDate || targetDate || homepageDrawDate,
        totalLotteries: homepageLotteries.length,
        matchedCount: homepageLotteries.filter(l => !!l.matchedLotteryId).length,
        lotteries: homepageLotteries,
        boards: ['NLB'],
        handshakeDetails: {
          humanToken,
          responseTimeMs: Date.now() - startTime,
          htmlLength: html.length,
          notes: 'NLB live landing page extraction',
        },
      };
    }

    // Step 3: Target date archive query for NLB lotteries
    const nlbLotterySlugs = [
      { name: 'Suba Dawasak', slug: 'suba-dawasak', id: 'suba_dawasak' },
      { name: 'Ayubo', slug: 'ayubo', id: 'ayubo' },
      { name: 'Govisetha', slug: 'govisetha', id: 'govisetha' },
      { name: 'Mahajana Sampatha', slug: 'mahajana-sampatha', id: 'mahajana_sampatha' },
      { name: 'Dhana Nidhanaya', slug: 'dhana-nidhanaya', id: 'dhana_nidhanaya' },
      { name: 'Mega Power', slug: 'mega-power', id: 'mega_power' },
      { name: 'Handahana', slug: 'handahana', id: 'handahana' },
      { name: 'Ada Sampatha', slug: 'ada-sampatha', id: 'ada_sampatha' },
      { name: 'NLB Jaya', slug: 'nlb-jaya', id: 'nlb_jaya' },
    ];

    const historicalPromises = nlbLotterySlugs.map(async (lot): Promise<OfficialFetchedLottery | null> => {
      // Step 3: Hybrid archive query ONLY for NLB lotteries missing from homepage for targetIso
      const historicalPromises = missingSlugs.map(async (lot): Promise<OfficialFetchedLottery | null> => {
        try {
          const res = await fetch(`https://www.nlb.lk/results/${lot.slug}`, {
            const res = await fetchWithRetry(`https://www.nlb.lk/results/${lot.slug}`, {
              headers: nlbHeaders,
              cache: 'no-store',
              signal: AbortSignal.timeout(15000),
            });
          }, 18000, 1);
          if (!res.ok) return null;
          const pageHtml = await res.text();
          const rows = [...pageHtml.matchAll(/<tr>\s*<td><b>(\d+)<\/b><br>([^<]+)<\/td>([\s\S]*?)<\/tr>/gi)];

          for (const r of rows) {
            const drawNo = r[1].trim();
            const drawDate = r[2].trim();
            if (parseToIsoDate(drawDate) === targetIso) {
              const content = r[3];
              const letterMatch = content.match(/<li title="Letter"[^>]*>([\s\S]*?)<\/li>/i);
              const letter = letterMatch ? letterMatch[1].trim() : null;

              const matchedDef = STANDARD_LOTTERIES.find(d => d.id === lot.id) || findMatchingLottery(lot.name, 'NLB');
              const isZodiacLottery = matchedDef?.requiresZodiac || lot.slug.includes('suba') || lot.slug.includes('handahana');

              let zodiacDetails: ZodiacMatchInfo | null = null;
              let zodiacEn: string | null = null;
              if (isZodiacLottery) {
                const zodiacMatch = content.match(/<li title="Zodiac"[^>]*>([\s\S]*?)<\/li>/i);
                const rawZodiac = zodiacMatch ? zodiacMatch[1].trim() : null;
                zodiacDetails = rawZodiac ? identifyZodiac(rawZodiac) : null;
                zodiacEn = zodiacDetails?.en || (rawZodiac ? rawZodiac.toUpperCase() : null);
              }

              const superNumMatch = content.match(/<li title="Super Number"[^>]*>([\s\S]*?)<\/li>/i);
              const superNumber = superNumMatch ? superNumMatch[1].trim() : null;

              const { numbers: finalNumbers, promotionalBonus, promotions } = parseNlbNumbersAndPromotions(
                content,
                matchedDef
              );
              const effectiveSuperNumber = superNumber || promotionalBonus;

              return {
                officialName: lot.name,
                matchedLotteryId: matchedDef ? matchedDef.id : lot.id,
                lotteryNameSi: matchedDef?.nameSi,
                lotteryNameEn: matchedDef?.nameEn,
                drawNo,
                drawDate,
                letter,
                zodiacEn,
                zodiacSi: zodiacDetails?.si || null,
                zodiacSymbol: zodiacDetails?.symbol || null,
                zodiacImgUrl: null,
                zodiacIconPath: zodiacDetails?.iconPath || (zodiacDetails?.si ? ZODIAC_PATH_MAP[zodiacDetails.si] : null),
                superNumber: effectiveSuperNumber,
                promotions,
                numbers: finalNumbers,
                logoUrl: null,
                board: 'NLB' as BoardType,
                rawBlockPreview: content.slice(0, 200),
              };
            }
          }
          return null;
        } catch (err) {
          console.warn(`[NLB Fetcher] Failed historical fetch for ${lot.name}:`, err);
          return null;
        }
      });

      const settled = await Promise.all(historicalPromises);
      const lotteries: OfficialFetchedLottery[] = settled.filter((item): item is OfficialFetchedLottery => item !== null);
      const archivedLotteries = settled.filter((item): item is OfficialFetchedLottery => item !== null);
      const lotteries: OfficialFetchedLottery[] = [...homepageLotteries, ...archivedLotteries];

      return {
        success: lotteries.length > 0,
        sourceUrl: targetUrl,
        fetchedAt: new Date().toISOString(),
        drawDate: targetDate || homepageDrawDate,
        totalLotteries: lotteries.length,
        matchedCount: lotteries.filter(l => !!l.matchedLotteryId).length,
        lotteries,
        boards: ['NLB'],
        handshakeDetails: {
          humanToken,
          responseTimeMs: Date.now() - startTime,
          htmlLength: html.length,
          notes: `Date-specific archive lookup for ${targetDate}`,
          notes: `Hybrid NLB lookup for ${targetDate}: ${homepageLotteries.length} homepage, ${archivedLotteries.length} archive`,
        },
      };
    } catch (error: any) {
      console.error('Error fetching NLB results:', error);
      return {
        success: false,
        sourceUrl: targetUrl,
        fetchedAt: new Date().toISOString(),
        drawDate: null,
        totalLotteries: 0,
        matchedCount: 0,
        lotteries: [],
        error: error.message || 'Unknown network or parsing error on NLB',
      };
    }
  }

/**
 * Fetch and extract live or archive results directly from DLB official website (https://www.dlb.lk/result/2/)
 */
export async function fetchDlbOfficialResults(targetDate?: string): Promise<OfficialFetchResponse> {
    const startTime = Date.now();
    const targetUrl = 'https://www.dlb.lk/result/2/';
    const targetIso = targetDate ? parseToIsoDate(targetDate) : null;

    // Pre-warm Tesseract worker asynchronously in parallel with HTML fetch
    getSharedWorker().catch(() => { });

    try {
      const res = await fetch(targetUrl, {
        const res = await fetchWithRetry(targetUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
          },
          cache: 'no-store',
          signal: AbortSignal.timeout(10000),
        });
      }, 15000, 1);

      if (!res.ok) {
        throw new Error(`DLB request returned HTTP status ${res.status}`);
      }

      const html = await res.text();
      const responseTimeMs = Date.now() - startTime;

      // Check detected draw date on DLB homepage
      const parts = html.split('<h3 class="lot_m_re_date">');
      let homepageDrawDate: string | null = null;
      const homepageLotteries: OfficialFetchedLottery[] = [];

      for (let i = 1; i < parts.length; i++) {
        const dateMatch = parts[i].match(/^\s*Draw Number\s*-\s*(\d+)\s*\|\s*([^<]+)/i);
        if (dateMatch) {
          homepageDrawDate = dateMatch[2].trim();
          break;
        }
      }
      const prevPart = parts[i - 1];
      const currPart = parts[i];

      const homepageIso = parseToIsoDate(homepageDrawDate);
      const nameMatch = [...prevPart.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].pop();
      if (!nameMatch) continue;
      const officialName = nameMatch[1].replace(/<[^>]+>/g, '').trim();

      // If no targetDate requested, OR homepage matches targetDate: parse homepage directly
      if (!targetIso || homepageIso === targetIso) {
        const lotteries: OfficialFetchedLottery[] = [];
        let detectedDrawDate: string | null = homepageDrawDate;
        const dateMatch = currPart.match(/^\s*Draw Number\s*-\s*(\d+)\s*\|\s*([^<]+)/i);
        const drawNo = dateMatch ? dateMatch[1].trim() : '';
        const drawDate = dateMatch ? dateMatch[2].trim() : '';

        for (let i = 1; i < parts.length; i++) {
          const prevPart = parts[i - 1];
          const currPart = parts[i];
          if (!homepageDrawDate && drawDate) {
            homepageDrawDate = drawDate;
          }

          const nameMatch = [...prevPart.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].pop();
          if (!nameMatch) continue;
          const officialName = nameMatch[1].replace(/<[^>]+>/g, '').trim();
          if (targetIso && parseToIsoDate(drawDate) !== targetIso) {
            continue;
          }

          const dateMatch = currPart.match(/^\s*Draw Number\s*-\s*(\d+)\s*\|\s*([^<]+)/i);
          const drawNo = dateMatch ? dateMatch[1].trim() : '';
          const drawDate = dateMatch ? dateMatch[2].trim() : '';
          const ulMatch = currPart.match(/<ul class="result_detail_result">([\s\S]*?)<\/ul>/i);
          const ulContent = ulMatch ? ulMatch[1] : '';

          if (!detectedDrawDate && drawDate) {
            detectedDrawDate = drawDate;
          }
          const letterMatch = ulContent.match(/<h6 class="eng_letter">([\s\S]*?)<\/h6>/i);
          const letter = letterMatch ? letterMatch[1].trim() : null;

          const ulMatch = currPart.match(/<ul class="result_detail_result">([\s\S]*?)<\/ul>/i);
          const ulContent = ulMatch ? ulMatch[1] : '';
          const matchedDef = findMatchingLottery(officialName, 'DLB');
          const isZodiacLottery = matchedDef?.requiresZodiac || officialName.toLowerCase().includes('lagna');

          const letterMatch = ulContent.match(/<h6 class="eng_letter">([\s\S]*?)<\/h6>/i);
          const letter = letterMatch ? letterMatch[1].trim() : null;
          let zodiacDetails: ZodiacMatchInfo | null = null;
          let zodiacImgUrl: string | null = null;

          const matchedDef = findMatchingLottery(officialName, 'DLB');
          const isZodiacLottery = matchedDef?.requiresZodiac || officialName.toLowerCase().includes('lagna');

          let zodiacDetails: ZodiacMatchInfo | null = null;
          let zodiacImgUrl: string | null = null;

          if (isZodiacLottery) {
            const imgMatches = [...currPart.matchAll(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi)];
            for (const m of imgMatches) {
              const src = m[1];
              const match = identifyZodiac(src);
              if (match) {
                zodiacDetails = match;
                zodiacImgUrl = src.startsWith('http') ? src : `https://www.dlb.lk/${src.replace(/^\//, '')}`;
                break;
              }
              if (isZodiacLottery) {
                const imgMatches = [...currPart.matchAll(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi)];
                for (const m of imgMatches) {
                  const src = m[1];
                  const match = identifyZodiac(src);
                  if (match) {
                    zodiacDetails = match;
                    zodiacImgUrl = src.startsWith('http') ? src : `https://www.dlb.lk/${src.replace(/^\//, '')}`;
                    break;
                  }
                }

                if (!zodiacDetails) {
                  const textMatch = identifyZodiac(ulContent);
                  if (textMatch) {
                    zodiacDetails = textMatch;
                  }
                  if (!zodiacDetails) {
                    const textMatch = identifyZodiac(ulContent);
                    if (textMatch) {
                      zodiacDetails = textMatch;
                    }
                  }
                }

                const numbers = [...ulContent.matchAll(/<h6[^>]*class="[^"]*number_circle[^"]*"[^>]*>([\s\S]*?)<\/h6>/gi)]
                  .map(m => m[1].trim());
                const numbers = [...ulContent.matchAll(/<h6[^>]*class="[^"]*number_circle[^"]*"[^>]*>([\s\S]*?)<\/h6>/gi)]
                  .map(m => m[1].trim());

                let superNumber: string | null = null;
                let regularNumbers = [...numbers];
                let superNumber: string | null = null;
                let regularNumbers = [...numbers];

                // Track special promotional draw image without blocking synchronous HTML parse
                const rawSpecialImgUrl = matchedDef?.id ? extractDlbSpecialImgUrl(currPart) : null;
                // Track special promotional draw image without blocking synchronous HTML parse
                const rawSpecialImgUrl = matchedDef?.id ? extractDlbSpecialImgUrl(currPart) : null;

                if (officialName.toLowerCase().includes('waasi') && regularNumbers.length === 3) {
                  superNumber = regularNumbers[2];
                  regularNumbers = [regularNumbers[0], regularNumbers[1]];
                } else if (officialName.toLowerCase().includes('kapruka') && regularNumbers.length === 5) {
                  superNumber = regularNumbers[4];
                  regularNumbers = regularNumbers.slice(0, 4);
                }
                if (officialName.toLowerCase().includes('waasi') && regularNumbers.length === 3) {
                  superNumber = regularNumbers[2];
                  regularNumbers = [regularNumbers[0], regularNumbers[1]];
                } else if (officialName.toLowerCase().includes('kapruka') && regularNumbers.length === 5) {
                  superNumber = regularNumbers[4];
                  regularNumbers = regularNumbers.slice(0, 4);
                }

                if (matchedDef?.isTieredDigits || matchedDef?.fieldType === 'tiered_digits_letter') {
                  if (regularNumbers.length === 4) {
                    const d4 = regularNumbers.join('');
                    regularNumbers = [d4.slice(2), d4.slice(1), d4];
                  } else if (regularNumbers.length === 9) {
                    regularNumbers = [
                      regularNumbers.slice(0, 2).join(''),
                      regularNumbers.slice(2, 5).join(''),
                      regularNumbers.slice(5, 9).join(''),
                    ];
                  }
                  if (matchedDef?.isTieredDigits || matchedDef?.fieldType === 'tiered_digits_letter') {
                    if (regularNumbers.length === 4) {
                      const d4 = regularNumbers.join('');
                      regularNumbers = [d4.slice(2), d4.slice(1), d4];
                    } else if (regularNumbers.length === 9) {
                      regularNumbers = [
                        regularNumbers.slice(0, 2).join(''),
                        regularNumbers.slice(2, 5).join(''),
                        regularNumbers.slice(5, 9).join(''),
                      ];
                    }

                    lotteries.push({
                      officialName,
                      matchedLotteryId: matchedDef ? matchedDef.id : null,
                      lotteryNameSi: matchedDef?.nameSi,
                      lotteryNameEn: matchedDef?.nameEn,
                      drawNo,
                      drawDate,
                      letter,
                      zodiacEn: zodiacDetails?.en || null,
                      zodiacSi: zodiacDetails?.si || null,
                      zodiacSymbol: zodiacDetails?.symbol || null,
                      zodiacImgUrl: zodiacImgUrl || null,
                      zodiacIconPath: zodiacDetails?.iconPath || (zodiacDetails?.si ? ZODIAC_PATH_MAP[zodiacDetails.si] : null),
                      superNumber,
                      numbers: regularNumbers,
                      logoUrl: null,
                      board: 'DLB',
                      rawBlockPreview: ulContent.replace(/\s+/g, ' ').slice(0, 250),
                      rawSpecialImgUrl,
                    });
                  }

                  // Sequential OCR for special draw bonus numbers to avoid worker concurrency lock
                  const runSequentialOcr = async () => {
                    for (const l of lotteries) {
                      if (l.rawSpecialImgUrl && l.matchedLotteryId) {
                        try {
                          const bonus = await extractSpecialNumberFromDlbImage(l.rawSpecialImgUrl, l.matchedLotteryId);
                          if (bonus) {
                            l.superNumber = bonus;
                          }
                        } catch (err) {
                          console.warn(`[DLB Special OCR] Error for ${l.matchedLotteryId}:`, err);
                        }
                      }
                    }
                  };

                  await Promise.race([
                    runSequentialOcr(),
                    new Promise((resolve) => setTimeout(resolve, 28000)),
                  ]);

                  return {
                    success: true,
                    sourceUrl: targetUrl,
                    fetchedAt: new Date().toISOString(),
                    drawDate: detectedDrawDate,
                    totalLotteries: lotteries.length,
                    matchedCount: lotteries.filter(l => !!l.matchedLotteryId).length,
                    lotteries,
                    boards: ['DLB'],
                    handshakeDetails: {
                      responseTimeMs,
                      htmlLength: html.length,
                      notes: 'Direct HTTP extraction from dlb.lk/result/2/',
                    },
                  };
                  homepageLotteries.push({
                    officialName,
                    matchedLotteryId: matchedDef ? matchedDef.id : null,
                    lotteryNameSi: matchedDef?.nameSi,
                    lotteryNameEn: matchedDef?.nameEn,
                    drawNo,
                    drawDate,
                    letter,
                    zodiacEn: zodiacDetails?.en || null,
                    zodiacSi: zodiacDetails?.si || null,
                    zodiacSymbol: zodiacDetails?.symbol || null,
                    zodiacImgUrl: zodiacImgUrl || null,
                    zodiacIconPath: zodiacDetails?.iconPath || (zodiacDetails?.si ? ZODIAC_PATH_MAP[zodiacDetails.si] : null),
                    superNumber,
                    numbers: regularNumbers,
                    logoUrl: null,
                    board: 'DLB',
                    rawBlockPreview: ulContent.replace(/\s+/g, ' ').slice(0, 250),
                    rawSpecialImgUrl,
                  });
                }

                // Step 2: Target date archive query for DLB lotteries via result/pagination_re
                const dlbLotteriesPagination = [
                  { officialName: 'Ada Kotipathi', dlbId: 11, id: 'ada_kotipathi' },
                  { officialName: 'Shanida', dlbId: 1, id: 'shanida_wasana' },
                  { officialName: 'Lagna Wasana', dlbId: 2, id: 'lagna_wasana' },
                  { officialName: 'Supiri Dhana Sampatha', dlbId: 17, id: 'supiri_dhana_sampatha' },
                  { officialName: 'Supiri Dhana Sampatha', dlbId: 17, id: 'dhana_sampatha' },
                  { officialName: 'Super Ball', dlbId: 3, id: 'super_ball' },
                  { officialName: 'Kapruka', dlbId: 12, id: 'kapruka' },
                  { officialName: 'Waasi', dlbId: 19, id: 'waasi' },
                  { officialName: 'Waasi', dlbId: 19, id: 'vasi' },
                  { officialName: 'Sasiri', dlbId: 13, id: 'sasiri' },
                  { officialName: 'Jaya Sampatha', dlbId: 18, id: 'jaya_sampatha' },
                ];

                const historicalPromises = dlbLotteriesPagination.map(async (lot): Promise<OfficialFetchedLottery | null> => {
                  try {
                    const pagRes = await fetch('https://www.dlb.lk/result/pagination_re', {
                      method: 'POST',
                      headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                        'X-Requested-With': 'XMLHttpRequest',
                      },
                      body: `pageId=0&resultID=&lotteryID=${lot.dlbId}&lastsegment=2`,
                      cache: 'no-store',
                      signal: AbortSignal.timeout(8000),
                    });
                    if (!pagRes.ok) return null;
                    const pagHtml = await pagRes.text();
                    const rows = pagHtml.split('<tr>').filter(r => r.trim());
                    const foundDlbIds = new Set(homepageLotteries.map(l => l.matchedLotteryId).filter(Boolean));
                    const missingDlbLots = targetIso ? dlbLotteriesPagination.filter(lot => !foundDlbIds.has(lot.id)) : [];

                    for (const r of rows) {
                      const dm = r.match(/(\d+)\s*\|\s*([^<]+)/);
                      if (dm) {
                        const drawNo = dm[1].trim();
                        const rawDate = dm[2].trim();
                        if (parseToIsoDate(rawDate) === targetIso) {
                          const matchedDef = STANDARD_LOTTERIES.find(d => d.id === lot.id) || findMatchingLottery(lot.officialName, 'DLB');
                          let archivedLotteries: OfficialFetchedLottery[] = [];
                          if (missingDlbLots.length > 0) {
                            // Step 2: Hybrid archive query ONLY for DLB lotteries missing from homepage for targetIso
                            const historicalPromises = missingDlbLots.map(async (lot): Promise<OfficialFetchedLottery | null> => {
                              try {
                                const pagRes = await fetchWithRetry('https://www.dlb.lk/result/pagination_re', {
                                  method: 'POST',
                                  headers: {
                                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                                    'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                                    'X-Requested-With': 'XMLHttpRequest',
                                  },
                                  body: `pageId=0&resultID=&lotteryID=${lot.dlbId}&lastsegment=2`,
                                  cache: 'no-store',
                                }, 12000, 1);
                                if (!pagRes.ok) return null;
                                const pagHtml = await pagRes.text();
                                const rows = pagHtml.split('<tr>').filter(r => r.trim());

                                const letter = r.match(/<li[^>]*class="[^"]*res_eng_letter[^"]*"[^>]*>([\s\S]*?)<\/li>/i)?.[1]?.trim() || null;
                                const numbers = [...r.matchAll(/<li[^>]*class="[^"]*res_number[^"]*"[^>]*>([\s\S]*?)<\/li>/gi)]
                                  .map(m => m[1].trim())
                                  .filter(n => n.length > 0);
                                for (const r of rows) {
                                  const dm = r.match(/(\d+)\s*\|\s*([^<]+)/);
                                  if (dm) {
                                    const drawNo = dm[1].trim();
                                    const rawDate = dm[2].trim();
                                    if (parseToIsoDate(rawDate) === targetIso) {
                                      const matchedDef = STANDARD_LOTTERIES.find(d => d.id === lot.id) || findMatchingLottery(lot.officialName, 'DLB');

                                      let zodiacDetails: ZodiacMatchInfo | null = null;
                                      let zodiacImgUrl: string | null = null;
                                      const isZodiacLottery = matchedDef?.requiresZodiac || lot.officialName.toLowerCase().includes('lagna');
                                      if (isZodiacLottery) {
                                        const imgMatches = [...r.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)];
                                        for (const m of imgMatches) {
                                          const src = m[1];
                                          const match = identifyZodiac(src);
                                          if (match) {
                                            zodiacDetails = match;
                                            zodiacImgUrl = src.startsWith('http') ? src : `https://www.dlb.lk/${src.replace(/^\//, '')}`;
                                            break;
                                            const letter = r.match(/<li[^>]*class="[^"]*res_eng_letter[^"]*"[^>]*>([\s\S]*?)<\/li>/i)?.[1]?.trim() || null;
                                            const numbers = [...r.matchAll(/<li[^>]*class="[^"]*res_number[^"]*"[^>]*>([\s\S]*?)<\/li>/gi)]
                                              .map(m => m[1].trim())
                                              .filter(n => n.length > 0);

                                            let zodiacDetails: ZodiacMatchInfo | null = null;
                                            let zodiacImgUrl: string | null = null;
                                            const isZodiacLottery = matchedDef?.requiresZodiac || lot.officialName.toLowerCase().includes('lagna');
                                            if (isZodiacLottery) {
                                              const imgMatches = [...r.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)];
                                              for (const m of imgMatches) {
                                                const src = m[1];
                                                const match = identifyZodiac(src);
                                                if (match) {
                                                  zodiacDetails = match;
                                                  zodiacImgUrl = src.startsWith('http') ? src : `https://www.dlb.lk/${src.replace(/^\//, '')}`;
                                                  break;
                                                }
                                              }
                                            }
                                          }

                                          let superNumber: string | null = null;
                                          let regularNumbers = [...numbers];
                                          let superNumber: string | null = null;
                                          let regularNumbers = [...numbers];

                                          const rawSpecialImgUrl = matchedDef?.id ? extractDlbSpecialImgUrl(r) : null;
                                          const rawSpecialImgUrl = matchedDef?.id ? extractDlbSpecialImgUrl(r) : null;

                                          if (lot.officialName.toLowerCase().includes('waasi') && regularNumbers.length === 3) {
                                            superNumber = regularNumbers[2];
                                            regularNumbers = [regularNumbers[0], regularNumbers[1]];
                                          } else if (lot.officialName.toLowerCase().includes('kapruka') && regularNumbers.length === 5) {
                                            superNumber = regularNumbers[4];
                                            regularNumbers = regularNumbers.slice(0, 4);
                                          }
                                          if (lot.officialName.toLowerCase().includes('waasi') && regularNumbers.length === 3) {
                                            superNumber = regularNumbers[2];
                                            regularNumbers = [regularNumbers[0], regularNumbers[1]];
                                          } else if (lot.officialName.toLowerCase().includes('kapruka') && regularNumbers.length === 5) {
                                            superNumber = regularNumbers[4];
                                            regularNumbers = regularNumbers.slice(0, 4);
                                          }

                                          if (matchedDef?.isTieredDigits || matchedDef?.fieldType === 'tiered_digits_letter') {
                                            if (regularNumbers.length === 4) {
                                              const d4 = regularNumbers.join('');
                                              regularNumbers = [d4.slice(2), d4.slice(1), d4];
                                            } else if (regularNumbers.length === 9) {
                                              regularNumbers = [
                                                regularNumbers.slice(0, 2).join(''),
                                                regularNumbers.slice(2, 5).join(''),
                                                regularNumbers.slice(5, 9).join(''),
                                              ];
                                              if (matchedDef?.isTieredDigits || matchedDef?.fieldType === 'tiered_digits_letter') {
                                                if (regularNumbers.length === 4) {
                                                  const d4 = regularNumbers.join('');
                                                  regularNumbers = [d4.slice(2), d4.slice(1), d4];
                                                } else if (regularNumbers.length === 9) {
                                                  regularNumbers = [
                                                    regularNumbers.slice(0, 2).join(''),
                                                    regularNumbers.slice(2, 5).join(''),
                                                    regularNumbers.slice(5, 9).join(''),
                                                  ];
                                                }
                                              }

                                              return {
                                                officialName: lot.officialName,
                                                matchedLotteryId: matchedDef ? matchedDef.id : lot.id,
                                                lotteryNameSi: matchedDef?.nameSi,
                                                lotteryNameEn: matchedDef?.nameEn,
                                                drawNo,
                                                drawDate: rawDate,
                                                letter,
                                                zodiacEn: zodiacDetails?.en || null,
                                                zodiacSi: zodiacDetails?.si || null,
                                                zodiacSymbol: zodiacDetails?.symbol || null,
                                                zodiacImgUrl: zodiacImgUrl || null,
                                                zodiacIconPath: zodiacDetails?.iconPath || (zodiacDetails?.si ? ZODIAC_PATH_MAP[zodiacDetails.si] : null),
                                                superNumber,
                                                numbers: regularNumbers,
                                                logoUrl: null,
                                                board: 'DLB' as BoardType,
                                                rawBlockPreview: r.slice(0, 200),
                                                rawSpecialImgUrl,
                                              };
                                            }

                                            return {
                                              officialName: lot.officialName,
                                              matchedLotteryId: matchedDef ? matchedDef.id : lot.id,
                                              lotteryNameSi: matchedDef?.nameSi,
                                              lotteryNameEn: matchedDef?.nameEn,
                                              drawNo,
                                              drawDate: rawDate,
                                              letter,
                                              zodiacEn: zodiacDetails?.en || null,
                                              zodiacSi: zodiacDetails?.si || null,
                                              zodiacSymbol: zodiacDetails?.symbol || null,
                                              zodiacImgUrl: zodiacImgUrl || null,
                                              zodiacIconPath: zodiacDetails?.iconPath || (zodiacDetails?.si ? ZODIAC_PATH_MAP[zodiacDetails.si] : null),
                                              superNumber,
                                              numbers: regularNumbers,
                                              logoUrl: null,
                                              board: 'DLB' as BoardType,
                                              rawBlockPreview: r.slice(0, 200),
                                              rawSpecialImgUrl,
                                            };
                                          }
                                        }
                                        return null;
                                      } catch (err) {
                                        console.warn(`[DLB Fetcher] Failed historical fetch for ${lot.officialName}:`, err);
                                        return null;
                                      }
                                      return null;
                                    } catch (err) {
                                      console.warn(`[DLB Fetcher] Failed historical fetch for ${lot.officialName}:`, err);
                                      return null;
                                    }
                                  });
                          });

                const settled = await Promise.all(historicalPromises);
                const lotteries: OfficialFetchedLottery[] = settled.filter((item): item is OfficialFetchedLottery => item !== null);
                const settled = await Promise.all(historicalPromises);
                archivedLotteries = settled.filter((item): item is OfficialFetchedLottery => item !== null);
              }

              // Sequential OCR for historical matches to avoid worker concurrency lock
              const runSequentialOcrHistorical = async () => {
                const lotteries: OfficialFetchedLottery[] = [...homepageLotteries, ...archivedLotteries];

                // Sequential OCR for special draw bonus numbers across all matched DLB lotteries
                const runSequentialOcr = async () => {
                  for (const l of lotteries) {
                    if (l.rawSpecialImgUrl && l.matchedLotteryId) {
                      try {
                        const bonus = await extractSpecialNumberFromDlbImage(l.rawSpecialImgUrl, l.matchedLotteryId);
                        if (bonus) {
                          l.superNumber = bonus;
                        }
                      } catch (err) {
                        console.warn(`[DLB Special OCR Historical] Error for ${l.matchedLotteryId}:`, err);
                        console.warn(`[DLB Special OCR] Error for ${l.matchedLotteryId}:`, err);
                      }
                    }
                  }
                };

                await Promise.race([
                  runSequentialOcrHistorical(),
                  new Promise((resolve) => setTimeout(resolve, 28000)),
                  runSequentialOcr(),
                  new Promise((resolve) => setTimeout(resolve, 25000)),
                ]);

                return {
                  success: lotteries.length > 0,
                  sourceUrl: targetUrl,
                  fetchedAt: new Date().toISOString(),
                  drawDate: targetDate || homepageDrawDate,
                  drawDate: lotteries[0]?.drawDate || targetDate || homepageDrawDate,
                  totalLotteries: lotteries.length,
                  matchedCount: lotteries.filter(l => !!l.matchedLotteryId).length,
                  lotteries,
                  boards: ['DLB'],
                  handshakeDetails: {
                    responseTimeMs: Date.now() - startTime,
                    htmlLength: html.length,
                    notes: `Date-specific archive lookup for ${targetDate}`,
                    notes: targetIso
                      ? `Hybrid DLB lookup for ${targetDate}: ${homepageLotteries.length} homepage, ${archivedLotteries.length} archive`
                      : 'Direct HTTP extraction from dlb.lk/result/2/',
                  },
                };
              } catch (error: any) {
                console.error('Error fetching DLB results:', error);
                return {
                  success: false,
                  sourceUrl: targetUrl,
                  fetchedAt: new Date().toISOString(),
                  drawDate: null,
                  totalLotteries: 0,
                  matchedCount: 0,
                  lotteries: [],
                  error: error.message || 'Unknown network or parsing error on DLB',
                };
              }
            }

            /**
             * Fetch both NLB and DLB concurrently to provide 100% full coverage (18 lotteries)
             * Supports targeting a specific date (live or archive).
             * Enforces resilient 12s per-board cutoff so one slow board never blocks the other.
             */
            export async function fetchAllOfficialResults(targetDate?: string): Promise<OfficialFetchResponse> {
              const startTime = Date.now();

              const safeBoardFetch = (fetcher: () => Promise<OfficialFetchResponse>, boardName: BoardType) => {
                return Promise.race([
                  fetcher(),
                  new Promise<OfficialFetchResponse>((resolve) =>
                    setTimeout(() => {
                      console.warn(`[Official Lottery Fetcher] ${boardName} exceeded 25s safety limit, continuing with available data.`);
                      console.warn(`[Official Lottery Fetcher] ${boardName} exceeded 50s safety limit, continuing with available data.`);
                      resolve({
                        success: false,
                        sourceUrl: boardName === 'NLB' ? 'https://www.nlb.lk/results' : 'https://www.dlb.lk/result/2/',
                        fetchedAt: new Date().toISOString(),
                        drawDate: null,
                        totalLotteries: 0,
                        matchedCount: 0,
                        lotteries: [],
                        boards: [boardName],
                        error: `${boardName} portal response timed out after 25s`,
                        error: `${boardName} portal response timed out after 50s`,
                      });
                    }, 25000)
        }, 50000)
      )
    ]);
            };

            const [nlbResult, dlbResult] = await Promise.allSettled([
              safeBoardFetch(() => fetchNlbOfficialResults(targetDate), 'NLB'),
              safeBoardFetch(() => fetchDlbOfficialResults(targetDate), 'DLB'),
            ]);

            const nlb = nlbResult.status === 'fulfilled' ? nlbResult.value : null;
            const dlb = dlbResult.status === 'fulfilled' ? dlbResult.value : null;

            const combinedLotteries: OfficialFetchedLottery[] = [];
            if (nlb?.lotteries) combinedLotteries.push(...nlb.lotteries);
            if (dlb?.lotteries) combinedLotteries.push(...dlb.lotteries);

            // If a targetDate was requested, ensure lotteries belong to targetDate
            const targetIso = targetDate ? parseToIsoDate(targetDate) : null;
            const filteredLotteries = targetIso
              ? combinedLotteries.filter(l => parseToIsoDate(l.drawDate) === targetIso)
              : combinedLotteries;

            const matchedCount = filteredLotteries.filter(l => !!l.matchedLotteryId).length;
            const drawDate = targetDate || nlb?.drawDate || dlb?.drawDate || null;

            return {
              success: filteredLotteries.length > 0,
              sourceUrl: 'https://www.nlb.lk/results & https://www.dlb.lk/result/2/',
              fetchedAt: new Date().toISOString(),
              drawDate,
              totalLotteries: filteredLotteries.length,
              matchedCount,
              lotteries: filteredLotteries,
              boards: ['NLB', 'DLB'],
              handshakeDetails: {
                responseTimeMs: Date.now() - startTime,
                htmlLength: (nlb?.handshakeDetails?.htmlLength || 0) + (dlb?.handshakeDetails?.htmlLength || 0),
                notes: `Combined NLB (${nlb?.lotteries.length || 0}) and DLB (${dlb?.lotteries.length || 0}) for ${targetDate || 'latest'}`,
              },
            };
          }

          /**
           * Converts fetched official lotteries into standard LotteryResultItem rows for daily sheets
           * with full security validation and overlap prevention.
           */
          export function convertOfficialToSheetRows(fetchedLotteries: OfficialFetchedLottery[]): LotteryResultItem[] {
            return fetchedLotteries.map(item => {
              const matchedDef = STANDARD_LOTTERIES.find(d => d.id === item.matchedLotteryId) ||
                findMatchingLottery(item.officialName, item.board);

              if (matchedDef) {
                const isBoxedSuper = matchedDef.id === 'mega_power' || matchedDef.id === 'kapruka' || matchedDef.id === 'vasi';
                const promoBonus = item.promotions?.map(p => p.number).join(' / ') || undefined;
                const officialBonus = isBoxedSuper ? promoBonus : (item.superNumber || promoBonus || undefined);
                return secureFormatLotteryItem({
                  lotteryId: matchedDef.id,
                  drawNo: item.drawNo,
                  letter: item.letter || undefined,
                  zodiac: item.zodiacSi || item.zodiacEn || undefined,
                  numbers: item.numbers,
                  superNumber: item.superNumber || undefined,
                  bonusNumber: (matchedDef.hasBonusNumber || !!officialBonus) ? officialBonus : undefined,
                  promotions: item.promotions,
                  isNoDraw: false,
                  isCheckedAgainstSource: true,
                  officialVerified: true,
                  officialDrawNo: item.drawNo,
                  officialMatchedAt: new Date().toISOString(),
                }, matchedDef);
              }

              return {
                lotteryId: item.matchedLotteryId || item.officialName.toLowerCase().replace(/[^a-z0-9]/g, '_'),
                drawNo: item.drawNo,
                letter: item.letter || undefined,
                zodiac: item.zodiacSi || undefined,
                numbers: item.numbers,
                bonusNumber: undefined,
                isNoDraw: false,
                isCheckedAgainstSource: true,
                officialVerified: true,
                officialDrawNo: item.drawNo,
              } as LotteryResultItem;
            });
          }


          /**
           * Normalizes Sinhala Zodiac signs to match canonical names
           */
          function normalizeZodiacSi(val?: string | null): string {
            if (!val) return '';
            const clean = val.replace(/[\s\t\r\n\u0000]/g, '').trim();
            if (clean.includes('කන්‍යා') || clean.includes('කනා') || clean.includes('කන') || clean.toLowerCase().includes('virgo')) {
              return 'කන්‍යා';
            }
            const match = ZODIAC_SIGNS.find(z => z.si === clean || z.en.toLowerCase() === clean.toLowerCase());
            return match ? match.si : clean;
          }

          /**
           * Compares an array of daily sheet lotteries against live official government lotteries from NLB & DLB
           */
          export function compareSheetWithOfficial(
            sheetLotteries: LotteryResultItem[],
            officialLotteries: OfficialFetchedLottery[]
          ): OfficialVerificationSummary {
            const results: OfficialLotteryMatchResult[] = [];
            let matchedCount = 0;
            let discrepancyCount = 0;
            let notFoundCount = 0;

            for (const def of STANDARD_LOTTERIES) {
              const sheetItem = sheetLotteries.find(l => l.lotteryId === def.id) || {
                lotteryId: def.id,
                drawNo: '',
                numbers: [],
                isNoDraw: false,
                isCheckedAgainstSource: false,
              };

              const officialItem = officialLotteries.find(o => o.matchedLotteryId === def.id)
                || officialLotteries.find(o => {
                  const normO = normalizeName(o.officialName);
                  return normO === normalizeName(def.nameEn) || def.aliases.some(a => normalizeName(a) === normO);
                });

              if (!officialItem) {
                notFoundCount++;
                results.push({
                  lotteryId: def.id,
                  nameSi: def.nameSi,
                  nameEn: def.nameEn,
                  board: def.board,
                  officialFound: false,
                  status: 'not_found',
                  drawNoMatch: false,
                  numbersMatch: false,
                  letterMatch: false,
                  zodiacMatch: false,
                  bonusMatch: false,
                  sheetValues: {
                    drawNo: sheetItem.drawNo || '',
                    letter: sheetItem.letter,
                    zodiac: sheetItem.zodiac,
                    numbers: sheetItem.numbers || [],
                    bonusNumber: sheetItem.bonusNumber,
                    isNoDraw: !!sheetItem.isNoDraw,
                  },
                  discrepancies: ['Not found in live results from official government portal for this date'],
                });
                continue;
              }

              const discrepancies: string[] = [];
              let drawNoMatch = true;
              let letterMatch = true;
              let zodiacMatch = true;
              let numbersMatch = true;
              let bonusMatch = true;

              // 1. Draw Number check (tolerant of leading zeroes e.g. 0906 vs 906, 0007 vs 7)
              const normSheetDraw = (sheetItem.drawNo || '').replace(/\D/g, '').replace(/^0+/, '') || '0';
              const normOfficialDraw = (officialItem.drawNo || '').replace(/\D/g, '').replace(/^0+/, '') || '0';
              if (normSheetDraw !== normOfficialDraw) {
                drawNoMatch = false;
                discrepancies.push(`Draw No: Sheet has "${sheetItem.drawNo}", Official has "${officialItem.drawNo}"`);
              }

              // 2. Letter check
              if (def.requiresLetter) {
                const sheetLetter = (sheetItem.letter || '').trim().toUpperCase();
                const officialLetter = (officialItem.letter || '').trim().toUpperCase();
                if (sheetLetter !== officialLetter) {
                  letterMatch = false;
                  discrepancies.push(`Letter: Sheet has "${sheetItem.letter || ''}", Official has "${officialItem.letter || ''}"`);
                }
              }

              // 3. Zodiac check
              if (def.requiresZodiac) {
                const normSheetZodiac = normalizeZodiacSi(sheetItem.zodiac);
                const normOfficialZodiac = normalizeZodiacSi(officialItem.zodiacSi || officialItem.zodiacEn);
                if (normSheetZodiac !== normOfficialZodiac) {
                  zodiacMatch = false;
                  discrepancies.push(`Zodiac: Sheet has "${sheetItem.zodiac || ''}", Official has "${officialItem.zodiacSi || officialItem.zodiacEn || ''}"`);
                }
              }

              // 4. Numbers check
              const sheetNums = sheetItem.numbers || [];
              const officialNums = officialItem.numbers || [];

              if (def.isTieredDigits) {
                // Ada Sampatha / Jaya Sampatha
                // "one row mean 1 number" -> e.g. ["55", "855", "4855"]
                const normalizeTiered = (arr: string[]): string[] => {
                  if (arr.length === 9) {
                    return [arr.slice(0, 2).join(''), arr.slice(2, 5).join(''), arr.slice(5, 9).join('')];
                  }
                  if (arr.length === 4) {
                    const d4 = arr.join('');
                    return [d4.slice(2), d4.slice(1), d4];
                  }
                  return arr;
                };

                const normS = normalizeTiered(sheetNums);
                const normO = normalizeTiered(officialNums);

                if (normS.join('/') !== normO.join('/')) {
                  numbersMatch = false;
                  discrepancies.push(`Tiered digits mismatch: Sheet has [${normS.join(' / ')}], Official has [${normO.join(' / ')}]`);
                }
              } else if (def.fieldType === 'letter_and_digits') {
                // Single-digit stream (e.g. Mahajana Sampatha 6 digits, Ayubo 4 digits, NLB Jaya 4 digits, Dhana Sampatha 6 digits)
                const sheetDigits = sheetNums.join('').replace(/\D/g, '');
                const officialDigits = officialNums.join('').replace(/\D/g, '');
                if (sheetDigits !== officialDigits) {
                  numbersMatch = false;
                  discrepancies.push(`Digits mismatch: Sheet has "${sheetDigits}", Official has "${officialDigits}"`);
                }
              } else if (def.id === 'mega_power' || def.id === 'kapruka' || def.id === 'vasi') {
                // Lotteries with a special boxed/super ball that may be stored in numbers or bonusNumber
                const toUniqueSortedInts = (nums: string[], bonus?: string | null) => {
                  const set = new Set<number>();
                  for (const n of nums) {
                    const val = parseInt(n, 10);
                    if (!isNaN(val)) set.add(val);
                  }
                  if (bonus) {
                    const val = parseInt(bonus, 10);
                    if (!isNaN(val)) set.add(val);
                  }
                  return Array.from(set).sort((a, b) => a - b);
                };

                const normS = toUniqueSortedInts(sheetNums, sheetItem.bonusNumber);
                const normO = toUniqueSortedInts(officialNums, officialItem.superNumber);

                if (normS.length !== normO.length || !normS.every((val, i) => val === normO[i])) {
                  numbersMatch = false;
                  discrepancies.push(`Numbers mismatch: Sheet has [${normS.join(', ')}], Official has [${normO.join(', ')}]`);
                }
              } else {
                // Standard regular 4 numbers or 3 numbers (Sasiri, Suba Dawasak)
                const normS = sheetNums.map(n => parseInt(n, 10)).filter(n => !isNaN(n));
                const normO = officialNums.map(n => parseInt(n, 10)).filter(n => !isNaN(n));
                if (normS.length !== normO.length || !normS.every((val, i) => val === normO[i])) {
                  numbersMatch = false;
                  discrepancies.push(`Numbers mismatch: Sheet has [${sheetNums.join(', ')}], Official has [${officialNums.join(', ')}]`);
                }
              }

              // 5. Bonus / Promotional Number check (applies whenever def.hasBonusNumber OR official portal provides promotional/bonus numbers)
              const isBoxedSuper = def.id === 'mega_power' || def.id === 'kapruka' || def.id === 'vasi';
              const promoBonusStr = officialItem.promotions?.map(p => p.number).join(' / ') || undefined;
              const officialExtraBonus = isBoxedSuper ? promoBonusStr : (officialItem.superNumber || promoBonusStr);

              if ((def.hasBonusNumber && !isBoxedSuper) || officialExtraBonus) {
                if (officialExtraBonus) {
                  const normBonus = (b?: string) => (b || '').replace(/[^\d/]/g, '').split('/').map(p => p.trim().replace(/^0+/, '') || '0').filter(Boolean).join('/');
                  const cleanSheetBonus = normBonus(sheetItem.bonusNumber);
                  const cleanOfficialBonus = normBonus(officialExtraBonus);
                  if (!cleanSheetBonus && cleanOfficialBonus) {
                    bonusMatch = false;
                    discrepancies.push(`Official has Promotional / Bonus "${officialExtraBonus}"`);
                  } else if (cleanSheetBonus && cleanOfficialBonus && cleanSheetBonus !== cleanOfficialBonus) {
                    bonusMatch = false;
                    discrepancies.push(`Bonus No: Sheet has "${sheetItem.bonusNumber}", Official has "${officialExtraBonus}"`);
                  }
                }
              }

              const isMatch = drawNoMatch && letterMatch && zodiacMatch && numbersMatch && bonusMatch;

              if (isMatch) {
                matchedCount++;
              } else {
                discrepancyCount++;
              }

              // Prepare suggested fix from official government result with strict security formatting
              let suggestedFix: Partial<LotteryResultItem> | undefined;
              if (!isMatch) {
                const resolvedBonus = officialExtraBonus || (def.hasBonusNumber && !isBoxedSuper ? sheetItem.bonusNumber : undefined);
                suggestedFix = secureFormatLotteryItem({
                  lotteryId: def.id,
                  drawNo: officialItem.drawNo || sheetItem.drawNo,
                  letter: officialItem.letter || sheetItem.letter,
                  zodiac: officialItem.zodiacSi || officialItem.zodiacEn || sheetItem.zodiac,
                  numbers: officialNums,
                  superNumber: officialItem.superNumber || undefined,
                  bonusNumber: resolvedBonus,
                  promotions: officialItem.promotions || sheetItem.promotions,
                  isNoDraw: false,
                  isCheckedAgainstSource: true,
                  officialVerified: true,
                  officialDrawNo: officialItem.drawNo,
                  officialMatchedAt: new Date().toISOString(),
                }, def);
              }


              results.push({
                lotteryId: def.id,
                nameSi: def.nameSi,
                nameEn: def.nameEn,
                board: def.board,
                officialFound: true,
                status: isMatch ? 'match' : 'discrepancy',
                drawNoMatch,
                numbersMatch,
                letterMatch,
                zodiacMatch,
                bonusMatch,
                sheetValues: {
                  drawNo: sheetItem.drawNo || '',
                  letter: sheetItem.letter,
                  zodiac: sheetItem.zodiac,
                  numbers: sheetItem.numbers || [],
                  bonusNumber: sheetItem.bonusNumber,
                  isNoDraw: !!sheetItem.isNoDraw,
                },
                officialValues: {
                  officialName: officialItem.officialName,
                  drawNo: officialItem.drawNo,
                  drawDate: officialItem.drawDate,
                  letter: officialItem.letter,
                  zodiacEn: officialItem.zodiacEn,
                  zodiacSi: officialItem.zodiacSi,
                  zodiacSymbol: officialItem.zodiacSymbol,
                  zodiacImgUrl: officialItem.zodiacImgUrl,
                  zodiacIconPath: officialItem.zodiacIconPath,
                  numbers: officialItem.numbers,
                  superNumber: officialItem.superNumber,
                  board: officialItem.board,
                },
                discrepancies,
                suggestedFix,
              });
            }

            const overallStatus = discrepancyCount === 0 && notFoundCount === 0
              ? 'all_matched'
              : discrepancyCount > 0
                ? 'discrepancies_found'
                : 'partial_found';

            const summary = discrepancyCount === 0
              ? `All ${matchedCount} lotteries 100% matched with official government portals (NLB & DLB Ground Truth).`
              : `${discrepancyCount} discrepancy found between uploaded sheet and live official government results.`;

            return {
              timestamp: new Date().toISOString(),
              fetchedAt: new Date().toISOString(),
              drawDate: officialLotteries[0]?.drawDate || null,
              totalLotteries: results.length,
              matchedCount,
              discrepancyCount,
              notFoundCount,
              overallStatus,
              summary,
              results,
            };
          }

          /**
           * Convenience function to fetch official results live and run full verification against sheet
           */
          export async function verifySheetAgainstOfficialLive(sheetLotteries: LotteryResultItem[]): Promise<OfficialVerificationSummary> {
            const officialRes = await fetchAllOfficialResults();
            return compareSheetWithOfficial(sheetLotteries, officialRes.lotteries);
          }

