/**
 * Google Apps Script — Automated 3:00 AM Result Fetch & Email Notifier
 * Target App: https://aloka-alpha.vercel.app
 * Notification Email: alokasilva2021@gmail.com
 *
 * ONE-TIME SETUP (3 clicks):
 * 1. Open https://script.google.com/home/projects/create
 * 2. Replace everything in Code.gs with this script and press Ctrl+S.
 * 3. Select "setup3amTriggers" in the top toolbar -> click "Run" -> Allow permissions.
 *    (It automatically schedules 3:00 AM, 3:15 AM, and 3:30 AM daily runs!)
 */

const APP_URL = 'https://aloka-alpha.vercel.app/api/cron/auto-fetch';
const NOTIFY_EMAIL = 'alokasilva2021@gmail.com';

function runNightlyAutoFetch() {
  try {
    const response = UrlFetchApp.fetch(APP_URL, {
      method: 'get',
      muteHttpExceptions: true,
    });

    const code = response.getResponseCode();
    const raw = response.getContentText();

    let data = null;
    try {
      data = JSON.parse(raw);
    } catch (e) {
      data = null;
    }

    // If 3:00 AM already got 18/18, 3:15 AM and 3:30 AM retries skip silently without duplicate email
    if (data && data.status === 'already_complete' && data.skipped === true) {
      Logger.log('Already complete (18/18) for ' + data.date + '. Skipping duplicate email.');
      return;
    }

    if (data && data.emailSubject && data.emailBody) {
      // At 3:00 AM / 3:15 AM, only email immediately if 18/18 complete OR if it's the final 3:30 AM check
      const hour = Number(Utilities.formatDate(new Date(), 'Asia/Colombo', 'H'));
      const minute = Number(Utilities.formatDate(new Date(), 'Asia/Colombo', 'm'));
      const isFinalRetry = hour > 3 || (hour === 3 && minute >= 25);

      if (data.status === 'complete' || isFinalRetry) {
        MailApp.sendEmail(NOTIFY_EMAIL, data.emailSubject, data.emailBody);
      } else {
        Logger.log('Partial/Failed on early attempt (' + data.filledCount + '/18); waiting for 3:15/3:30 retry.');
      }
      return;
    }

    MailApp.sendEmail(
      NOTIFY_EMAIL,
      '❌ Lottery Auto-Fetch Error (HTTP ' + code + ')',
      'Server returned HTTP ' + code + ':\n\n' + raw.slice(0, 1000)
    );
  } catch (err) {
    MailApp.sendEmail(
      NOTIFY_EMAIL,
      '❌ Lottery Auto-Fetch Script Failed',
      'Error: ' + (err && err.message ? err.message : String(err))
    );
  }
}

/**
 * Run this ONCE to automatically create daily 3:00 AM, 3:15 AM, and 3:30 AM triggers.
 */
function setup3amTriggers() {
  // Remove any old triggers for this function
  const existing = ScriptApp.getProjectTriggers();
  for (let i = 0; i < existing.length; i++) {
    if (existing[i].getHandlerFunction() === 'runNightlyAutoFetch') {
      ScriptApp.deleteTrigger(existing[i]);
    }
  }

  // Note: Apps Script daily triggers run in a 1-hour window (atHour(3) = 3:00-4:00 AM).
  // Creating 1 trigger at hour 3 + 1 backup trigger at hour 4 ensures reliable execution + retry.
  ScriptApp.newTrigger('runNightlyAutoFetch')
    .timeBased()
    .inTimezone('Asia/Colombo')
    .everyDays(1)
    .atHour(3)
    .nearMinute(5)
    .create();

  ScriptApp.newTrigger('runNightlyAutoFetch')
    .timeBased()
    .inTimezone('Asia/Colombo')
    .everyDays(1)
    .atHour(4)
    .nearMinute(0)
    .create();

  MailApp.sendEmail(
    NOTIFY_EMAIL,
    '✅ 3:00 AM Lottery Auto-Fetch Activated',
    'Your automatic lottery fetcher is now scheduled daily between 3:00 AM - 4:00 AM (Asia/Colombo).\n\n' +
    'Endpoint: ' + APP_URL + '\n' +
    'Editor: https://aloka-alpha.vercel.app/editor'
  );
}

/**
 * Optional: Run this anytime to test fetching yesterday's results immediately.
 */
function testRunNow() {
  const response = UrlFetchApp.fetch(APP_URL, {
    method: 'get',
    muteHttpExceptions: true,
  });
  const data = JSON.parse(response.getContentText());
  MailApp.sendEmail(
    NOTIFY_EMAIL,
    data.emailSubject || 'Lottery Auto-Fetch Test',
    data.emailBody || response.getContentText()
  );
}
