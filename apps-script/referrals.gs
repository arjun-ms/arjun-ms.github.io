/**
 * Referral ledger for the portfolio.
 *
 * Add these functions to the SAME Google Apps Script project that handles the
 * newsletter URL in public/script.js. If that project already has doGet(e),
 * merge the three action cases into it instead of pasting a second doGet().
 * Deploy a new version; the /exec URL stays the same.
 */

var REFERRAL_REFERRERS_SHEET = 'Referrers';
var REFERRAL_ENGAGEMENTS_SHEET = 'Engagements';
var REFERRAL_HEADERS = ['Token', 'Referrer Email', 'Registered At', 'Link Visits', 'Paid Engagements', 'Current Tier %'];
var REFERRAL_ENGAGEMENT_HEADERS = ['Token', 'Referred Visitor', 'Contacted At', 'Engagement', 'Fee Paid At', 'Fee Amount', 'Tier Applied', 'Notes'];

function doGet(e) {
  var params = e && e.parameter ? e.parameter : {};
  var action = String(params.action || '');
  var callback = String(params.callback || 'arjunRef');

  if (action === 'register') return referralRegister(params, callback);
  if (action === 'lookup') return referralLookup(params, callback);
  if (action === 'visit') return referralVisit(params, callback);

  return ContentService.createTextOutput('ok');
}

function referralJsonpOutput(callback, payload) {
  var safeCallback = /^[A-Za-z0-9_]+$/.test(callback) ? callback : 'arjunRef';
  return ContentService.createTextOutput(safeCallback + '(' + JSON.stringify(payload) + ');')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function referralPayloadFromRow(values) {
  var paid = Number(values[4]) || 0;
  return {
    ok: true,
    token: String(values[0]),
    paidEngagements: paid,
    tier: referralTierForPaidCount(paid)
  };
}

function referralTierForPaidCount(count) {
  if (count >= 5) return 50;
  if (count >= 3) return 45;
  return 40;
}

function referralNormalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function referralIsValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function referralIsValidToken(token) {
  return /^[A-Z0-9]{8}$/.test(String(token || ''));
}

function referralMakeToken() {
  return Utilities.getUuid().replace(/-/g, '').toUpperCase().slice(0, 8);
}

function referralEnsureSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var referrers = ss.getSheetByName(REFERRAL_REFERRERS_SHEET);
  var engagements = ss.getSheetByName(REFERRAL_ENGAGEMENTS_SHEET);

  if (!referrers) {
    referrers = ss.insertSheet(REFERRAL_REFERRERS_SHEET);
    referrers.appendRow(REFERRAL_HEADERS);
  }
  if (!engagements) {
    engagements = ss.insertSheet(REFERRAL_ENGAGEMENTS_SHEET);
    engagements.appendRow(REFERRAL_ENGAGEMENT_HEADERS);
  }

  return { referrers: referrers, engagements: engagements };
}

function referralFindByEmail(sheet, email) {
  var values = sheet.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][1]).trim().toLowerCase() === email) {
      return { row: i + 1, values: values[i] };
    }
  }
  return null;
}

function referralFindByToken(sheet, token) {
  var values = sheet.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0]).trim().toUpperCase() === token) {
      return { row: i + 1, values: values[i] };
    }
  }
  return null;
}

function referralRegister(params, callback) {
  var email = referralNormalizeEmail(params.email);
  var token = String(params.token || '').toUpperCase();

  if (!referralIsValidEmail(email) || !referralIsValidToken(token)) {
    return referralJsonpOutput(callback, { ok: false, reason: 'invalid_input' });
  }

  var sheets = referralEnsureSheets();
  var existing = referralFindByEmail(sheets.referrers, email);
  if (existing) return referralJsonpOutput(callback, referralPayloadFromRow(existing.values));

  if (referralFindByToken(sheets.referrers, token)) token = referralMakeToken();

  var row = sheets.referrers.getLastRow() + 1;
  sheets.referrers.appendRow([token, email, new Date(), 0, 0, 40]);
  sheets.referrers.getRange(row, 5).setFormula(
    '=COUNTIFS(' + REFERRAL_ENGAGEMENTS_SHEET + '!$A:$A,$A' + row + ',' +
    REFERRAL_ENGAGEMENTS_SHEET + '!$F:$F,">0")'
  );

  return referralJsonpOutput(callback, { ok: true, token: token, paidEngagements: 0, tier: 40 });
}

function referralLookup(params, callback) {
  var email = referralNormalizeEmail(params.email);
  if (!referralIsValidEmail(email)) {
    return referralJsonpOutput(callback, { ok: false, reason: 'invalid_email' });
  }

  var sheets = referralEnsureSheets();
  var row = referralFindByEmail(sheets.referrers, email);
  if (!row) return referralJsonpOutput(callback, { ok: false, reason: 'not_found' });

  return referralJsonpOutput(callback, referralPayloadFromRow(row.values));
}

function referralVisit(params, callback) {
  var token = String(params.token || '').toUpperCase();
  if (!referralIsValidToken(token)) {
    return referralJsonpOutput(callback, { ok: false, reason: 'invalid_token' });
  }

  var sheets = referralEnsureSheets();
  var row = referralFindByToken(sheets.referrers, token);
  if (row) {
    var visits = Number(row.values[3]) || 0;
    sheets.referrers.getRange(row.row, 4).setValue(visits + 1);
  }

  return referralJsonpOutput(callback, { ok: true });
}
