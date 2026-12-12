import { NextRequest, NextResponse } from 'next/server';
import { STANDARD_LOTTERIES } from '@/lib/constants';
import { fetchAllOfficialResults } from '@/lib/official-lottery-fetcher';
import { fetchAndExtractLkLotteryPdf } from '@/lib/lklottery-fetcher';
import { buildSheetFromOfficialData, secureFormatLotteryItem } from '@/lib/lottery-format-security';
import { loadSheetFromCloud, saveSheetToCloud } from '@/lib/cloud-service';
import { DailySheet, LotteryResultItem } from '@/types/lottery';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Returns yesterday's date in Sri Lanka Time (IST = UTC+5:30) as YYYY-MM-DD.
 * At 3:00 AM IST, yesterday's night draw is the latest complete draw ready for morning printing.
 */
function getYesterdayIstIso(): string {
  const nowIstMs = Date.now() + 5.5 * 60 * 60 * 1000;
  const yesterdayIst = new Date(nowIstMs - 24 * 60 * 60 * 1000);
  return yesterdayIst.toISOString().slice(0, 10);
}

function isLotteryFilled(item?: LotteryResultItem): boolean {
  if (!item) return false;
  if (item.isNoDraw) return true;
  const hasDraw = !!(item.drawNo && item.drawNo.trim().length > 0);
  const hasNums = Array.isArray(item.numbers) && item.numbers.some(n => n && n.trim().length > 0);
  return hasDraw && hasNums;
}

function buildEmailSummary(params: {
  date: string;
  status: 'already_complete' | 'complete' | 'partial' | 'failed';
  filledCount: number;
  officialCount: number;
  pdfFallbackCount: number;
  missingLotteries: string[];
  cloudSaved: boolean;
  cloudError?: string;
  durationMs: number;
}) {
  const {
    date,
    status,
    filledCount,
    officialCount,
    pdfFallbackCount,
    missingLotteries,
    cloudSaved,
    cloudError,
    durationMs,
  } = params;

  const total = STANDARD_LOTTERIES.length;
  const durationSec = (durationMs / 1000).toFixed(1);

  let emailSubject = '';
  if (status === 'complete' || status === 'already_complete') {
    emailSubject = `✅ Lottery Results Ready (${date}): ${filledCount}/${total} Filled`;
  } else if (status === 'partial') {
    emailSubject = `⚠️ Partial Lottery Results (${date}): ${filledCount}/${total} Filled`;
  } else {
    emailSubject = `❌ Auto-Fetch Failed (${date}): 0/${total} Results`;
  }

  const lines: string[] = [
    `Result Generator — 3:00 AM Automated Fetch Report`,
    `Date: ${date}`,
    `Status: ${status.toUpperCase()} (${filledCount}/${total} lotteries filled)`,
    `Official NLB/DLB Portal Verified: ${officialCount}/${total}`,
  ];

  if (pdfFallbackCount > 0) {
    lines.push(`LKlottery PDF Fallback Filled: ${pdfFallbackCount}`);
  }

  lines.push(`Cloud Firestore Sync: ${cloudSaved ? 'Saved OK' : `FAILED (${cloudError || 'Unknown error'})`}`);
  lines.push(`Execution Time: ${durationSec}s`);

  if (missingLotteries.length > 0) {
    lines.push('', `Missing Lotteries (${missingLotteries.length}):`, ...missingLotteries.map(n => ` - ${n}`));
  }

  lines.push('', `Open Editor: https://aloka-alpha.vercel.app/editor?date=${date}`);

  return {
    emailSubject,
    emailBody: lines.join('\n'),
  };
}

async function handleAutoFetch(req: NextRequest, bodyDate?: string, bodyForce?: boolean) {
  const startTime = Date.now();

  // Optional secret guard (only enforced if CRON_SECRET env var is configured)
  const expectedSecret = process.env.CRON_SECRET?.trim();
  if (expectedSecret) {
    const { searchParams } = new URL(req.url);
    const authHeader = req.headers.get('authorization') || '';
    const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
    const querySecret = searchParams.get('secret') || searchParams.get('key') || '';
    if (bearer !== expectedSecret && querySecret !== expectedSecret) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
  }

  const { searchParams } = new URL(req.url);
  const rawDate = (bodyDate || searchParams.get('date') || '').trim();
  const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : getYesterdayIstIso();
  const force = bodyForce === true || searchParams.get('force') === 'true' || searchParams.get('refresh') === 'true';

  // 1. Load existing sheet from Cloud Firestore
  const existingSheet = await loadSheetFromCloud(targetDate);

  // Fast idempotent short-circuit if 18/18 are already officially verified in Firestore
  if (!force && existingSheet && Array.isArray(existingSheet.lotteries)) {
    const alreadyOfficialCount = STANDARD_LOTTERIES.filter(def => {
      const item = existingSheet.lotteries.find(l => l.lotteryId === def.id);
      return isLotteryFilled(item) && !!item?.officialVerified;
    }).length;

    if (alreadyOfficialCount === STANDARD_LOTTERIES.length) {
      const { emailSubject, emailBody } = buildEmailSummary({
        date: targetDate,
        status: 'already_complete',
        filledCount: STANDARD_LOTTERIES.length,
        officialCount: STANDARD_LOTTERIES.length,
        pdfFallbackCount: 0,
        missingLotteries: [],
        cloudSaved: true,
        durationMs: Date.now() - startTime,
      });

      return NextResponse.json({
        success: true,
        status: 'already_complete',
        skipped: true,
        date: targetDate,
        totalLotteries: STANDARD_LOTTERIES.length,
        filledCount: STANDARD_LOTTERIES.length,
        officialCount: STANDARD_LOTTERIES.length,
        pdfFallbackCount: 0,
        missingLotteries: [],
        cloudSaved: true,
        emailSubject,
        emailBody,
      });
    }
  }

  // 2. Fetch live/archive results from Official NLB & DLB Portals
  const officialRes = await fetchAllOfficialResults(targetDate);
  let updatedSheet: DailySheet = buildSheetFromOfficialData(targetDate, officialRes.lotteries || [], existingSheet);

  // 3. Identify any lotteries still missing after official portal fetch
  const getMissingDefs = (sheet: DailySheet) =>
    STANDARD_LOTTERIES.filter(def => {
      const item = sheet.lotteries.find(l => l.lotteryId === def.id);
      return !isLotteryFilled(item);
    });

  let missingDefs = getMissingDefs(updatedSheet);
  let pdfFallbackCount = 0;

  // 4. Automatic LKlottery PDF fallback ONLY if any lotteries are still missing
  if (missingDefs.length > 0) {
    try {
      const pdfRes = await fetchAndExtractLkLotteryPdf(targetDate);
      if (pdfRes.success && pdfRes.extraction?.matchedLotteries?.length) {
        const missingIds = new Set(missingDefs.map(d => d.id));
        const pdfMatches = pdfRes.extraction.matchedLotteries;

        updatedSheet = {
          ...updatedSheet,
          lotteries: updatedSheet.lotteries.map(existingItem => {
            if (!missingIds.has(existingItem.lotteryId)) return existingItem;
            const def = STANDARD_LOTTERIES.find(d => d.id === existingItem.lotteryId);
            const pdfItem = pdfMatches.find(m => m.lotteryId === existingItem.lotteryId);
            if (def && pdfItem && pdfItem.drawNo && Array.isArray(pdfItem.numbers) && pdfItem.numbers.length > 0) {
              pdfFallbackCount++;
              return secureFormatLotteryItem({
                ...pdfItem,
                lotteryId: def.id,
                isCheckedAgainstSource: true,
                officialVerified: false,
                sourceFileName: pdfRes.fileName || `lklottery_${targetDate}.pdf`,
              }, def);
            }
            return existingItem;
          }),
          updatedAt: new Date().toISOString(),
        };
      }
    } catch (pdfErr) {
      console.warn(`[Auto-Fetch Cron] LKlottery PDF fallback error for ${targetDate}:`, pdfErr);
    }
  }

  missingDefs = getMissingDefs(updatedSheet);
  const filledCount = STANDARD_LOTTERIES.length - missingDefs.length;
  const officialCount = updatedSheet.lotteries.filter(l => isLotteryFilled(l) && !!l.officialVerified).length;
  const missingLotteries = missingDefs.map(d => `${d.nameEn} (${d.board})`);

  // 5. Save to Cloud Firestore (only save if we actually filled at least 1 lottery, or preserve existing)
  let cloudSaved = false;
  let cloudError: string | undefined;
  if (filledCount > 0) {
    const saveRes = await saveSheetToCloud(updatedSheet);
    cloudSaved = saveRes.success;
    cloudError = saveRes.error;
  } else {
    cloudError = 'No lotteries retrieved to save';
  }

  const status: 'complete' | 'partial' | 'failed' =
    filledCount === STANDARD_LOTTERIES.length && cloudSaved
      ? 'complete'
      : filledCount > 0
        ? 'partial'
        : 'failed';

  const { emailSubject, emailBody } = buildEmailSummary({
    date: targetDate,
    status,
    filledCount,
    officialCount,
    pdfFallbackCount,
    missingLotteries,
    cloudSaved,
    cloudError,
    durationMs: Date.now() - startTime,
  });

  return NextResponse.json({
    success: filledCount > 0 && cloudSaved,
    status,
    skipped: false,
    date: targetDate,
    totalLotteries: STANDARD_LOTTERIES.length,
    filledCount,
    officialCount,
    pdfFallbackCount,
    missingLotteries,
    cloudSaved,
    cloudError,
    emailSubject,
    emailBody,
  });
}

export async function GET(req: NextRequest) {
  try {
    return await handleAutoFetch(req);
  } catch (error: any) {
    console.error('[Auto-Fetch Cron] GET error:', error);
    return NextResponse.json(
      {
        success: false,
        status: 'failed',
        error: error?.message || 'Internal auto-fetch cron error',
        emailSubject: '❌ Lottery Auto-Fetch Crashed',
        emailBody: `Error running 3:00 AM auto-fetch: ${error?.message || String(error)}`,
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    return await handleAutoFetch(req, body?.date, body?.force);
  } catch (error: any) {
    console.error('[Auto-Fetch Cron] POST error:', error);
    return NextResponse.json(
      {
        success: false,
        status: 'failed',
        error: error?.message || 'Internal auto-fetch cron error',
        emailSubject: '❌ Lottery Auto-Fetch Crashed',
        emailBody: `Error running 3:00 AM auto-fetch: ${error?.message || String(error)}`,
      },
      { status: 500 }
    );
  }
}
