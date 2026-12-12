/**
 * Google Apps Script — Automated 3:00 AM Result Fetch, Email & WhatsApp Notifier
 * Target App: https://aloka-alpha.vercel.app
 * Notification Email: alokasilva2021@gmail.com
 * Notification WhatsApp: Green-API (auto-detects your linked WhatsApp number)
 *
 * SETUP:
 * 1. Make sure Green-API Status shows "Authorized" (scan QR in Linked Devices).
 * 2. Paste this full file into Code.gs on https://script.google.com and press Ctrl+S.
 * 3. Select "testRunNow" -> click "Run" to test Email + WhatsApp immediately!
 *    (Run "setup3amTriggers" only if you haven't set up the 3:00 AM triggers yet.)
 */

const APP_URL = 'https://aloka-alpha.vercel.app/api/cron/auto-fetch';
const NOTIFY_EMAIL = 'alokasilva2021@gmail.com';

// GREEN-API WhatsApp configuration (fill these in inside Google Apps Script, never commit real tokens)
const GREEN_API_URL = 'https://YOUR_SERVER.api.greenapi.com';
const GREEN_ID_INSTANCE = 'YOUR_ID_INSTANCE';
const GREEN_API_TOKEN = 'YOUR_API_TOKEN_INSTANCE';
// Optional: put e.g. '94771234567' to message a specific number; leave empty '' to auto-send to your own linked WhatsApp
const WHATSAPP_TARGET = '';

function resolveWhatsAppChatId() {
  if (WHATSAPP_TARGET && WHATSAPP_TARGET.trim()) {
    const clean = WHATSAPP_TARGET.trim();
    if (clean.indexOf('@') !== -1) return clean;
    const digits = clean.replace(/[^0-9]/g, '');
    return digits ? digits + '@c.us' : '';
  }

  try {
    const waRes = UrlFetchApp.fetch(
      GREEN_API_URL + '/waInstance' + GREEN_ID_INSTANCE + '/getWaSettings/' + GREEN_API_TOKEN,
      { method: 'get', muteHttpExceptions: true }
    );
    if (waRes.getResponseCode() === 200) {
      const waData = JSON.parse(waRes.getContentText());
      if (waData && waData.chatId) return waData.chatId;
      if (waData && waData.phone) return String(waData.phone).replace(/[^0-9]/g, '') + '@c.us';
    }
  } catch (e) {
    Logger.log('getWaSettings error: ' + e);
  }

  try {
    const setRes = UrlFetchApp.fetch(
      GREEN_API_URL + '/waInstance' + GREEN_ID_INSTANCE + '/getSettings/' + GREEN_API_TOKEN,
      { method: 'get', muteHttpExceptions: true }
    );
    if (setRes.getResponseCode() === 200) {
      const setData = JSON.parse(setRes.getContentText());
      if (setData && setData.wid) return setData.wid;
    }
  } catch (e) {
    Logger.log('getSettings fallback error: ' + e);
  }

  return '';
}

function sendWhatsAppNotification(subject, body) {
  if (!GREEN_ID_INSTANCE || !GREEN_API_TOKEN) return;

  try {
    const chatId = resolveWhatsAppChatId();
    if (!chatId) {
      Logger.log('WhatsApp skipped: Green-API instance is not authorized yet or chatId not found.');
      return;
    }

    const message = '*' + subject + '*\n\n' + body;
    const res = UrlFetchApp.fetch(
      GREEN_API_URL + '/waInstance' + GREEN_ID_INSTANCE + '/sendMessage/' + GREEN_API_TOKEN,
      {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify({
          chatId: chatId,
          message: message,
        }),
        muteHttpExceptions: true,
      }
    );
    Logger.log('WhatsApp response (' + res.getResponseCode() + '): ' + res.getContentText());
  } catch (err) {
    Logger.log('WhatsApp send failed (non-fatal): ' + (err && err.message ? err.message : String(err)));
  }
}

function sendNotifications(subject, body) {
  MailApp.sendEmail(NOTIFY_EMAIL, subject, body);
  sendWhatsAppNotification(subject, body);
}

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

    // If 3:00 AM already got 18/18, backup retry skips silently without duplicate alerts
    if (data && data.status === 'already_complete' && data.skipped === true) {
      Logger.log('Already complete (18/18) for ' + data.date + '. Skipping duplicate notification.');
      return;
    }

    if (data && data.emailSubject && data.emailBody) {
      // On first ~3 AM try, only notify immediately if 18/18 complete; otherwise wait for backup retry
      const hour = Number(Utilities.formatDate(new Date(), 'Asia/Colombo', 'H'));
      const minute = Number(Utilities.formatDate(new Date(), 'Asia/Colombo', 'm'));
      const isFinalRetry = hour > 3 || (hour === 3 && minute >= 25);

      if (data.status === 'complete' || isFinalRetry) {
        sendNotifications(data.emailSubject, data.emailBody);
      } else {
        Logger.log('Partial/Failed on early attempt (' + data.filledCount + '/18); waiting for retry.');
      }
      return;
    }

    sendNotifications(
      '❌ Lottery Auto-Fetch Error (HTTP ' + code + ')',
      'Server returned HTTP ' + code + ':\n\n' + raw.slice(0, 1000)
    );
  } catch (err) {
    sendNotifications(
      '❌ Lottery Auto-Fetch Script Failed',
      'Error: ' + (err && err.message ? err.message : String(err))
    );
  }
}

/**
 * Run this ONCE to automatically create daily 3:00 AM and 4:00 AM triggers.
 */
function setup3amTriggers() {
  const existing = ScriptApp.getProjectTriggers();
  for (let i = 0; i < existing.length; i++) {
    if (existing[i].getHandlerFunction() === 'runNightlyAutoFetch') {
      ScriptApp.deleteTrigger(existing[i]);
    }
  }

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

  sendNotifications(
    '✅ 3:00 AM Lottery Auto-Fetch Activated',
    'Your automatic lottery fetcher is now scheduled daily between 3:00 AM - 4:00 AM (Asia/Colombo).\n\n' +
    'Endpoint: ' + APP_URL + '\n' +
    'Editor: https://aloka-alpha.vercel.app/editor'
  );
}

/**
 * Optional: Run this anytime to test Email + WhatsApp immediately.
 */
function testRunNow() {
  const response = UrlFetchApp.fetch(APP_URL, {
    method: 'get',
    muteHttpExceptions: true,
  });
  const data = JSON.parse(response.getContentText());
  sendNotifications(
    data.emailSubject || 'Lottery Auto-Fetch Test',
    data.emailBody || response.getContentText()
  );
}
