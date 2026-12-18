/**
 * Jurnal Ledger — Google Apps Script Backend
 *
 * Konfigurasi akun langsung di kode (tanpa database user).
 * Untuk mengganti password:
 * 1. Jalankan fungsi `printPasswordHash()` di Apps Script Editor (lihat Logs).
 * 2. Salin `salt` dan `passwordHash` ke objek `USERS` di bawah ini.
 */
const USERS = {
  jupiter: {
    role: 'Chief Editor',
    salt: 'jurnal-salt-2026',
    passwordHash: 'f40ccf49fb580abb6069a13f16f1d78f1516f21083d2471b2351730065492cda',
  },
};

const SESSION_TTL_SECONDS = 21600; // 6 jam
const VALID_STATUSES = ['submission', 'review', 'production', 'published', 'rejected'];

const MANUSCRIPTS_SHEET = 'Manuscripts';
const LOGS_SHEET = 'Logs';
const VOLUMES_SHEET = 'Volumes';

const VOLUME_HEADERS = ['name', 'description', 'createdAt'];

const MANUSCRIPT_HEADERS = [
  'id',
  'title',
  'author',
  'email',
  'status',
  'targetVolume',
  'driveUrl',
  'notes',
  'submittedAt',
  'updatedAt',
];

const LOG_HEADERS = [
  'logId',
  'manuscriptId',
  'fromStatus',
  'toStatus',
  'actor',
  'notes',
  'timestamp',
];

/**
 * Jalankan fungsi ini sekali dari Apps Script Editor untuk membuat sheet & header awal.
 */
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(ss, MANUSCRIPTS_SHEET, MANUSCRIPT_HEADERS);
  ensureSheet_(ss, LOGS_SHEET, LOG_HEADERS);
  ensureSheet_(ss, VOLUMES_SHEET, VOLUME_HEADERS);
}

/**
 * Helper untuk membuat hash password baru di Apps Script Editor.
 */
function printPasswordHash() {
  const salt = 'ganti-salt-unik-anda';
  const password = 'ganti-password-kuat-anda';
  Logger.log('SHA-256 Hash: ' + computeSha256_(salt + ':' + password));
}

function doGet() {
  return jsonResponse_({ ok: true, service: 'Jurnal Ledger GAS API' });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, error: 'EMPTY_BODY' });
    }

    const req = JSON.parse(e.postData.contents);
    const action = req.action;

    if (action === 'login') {
      return handleLogin_(req.username, req.password);
    }

    const session = verifyToken_(req.token);
    if (!session) {
      return jsonResponse_({ ok: false, error: 'UNAUTHORIZED' });
    }

    if (action === 'list') {
      return handleList_();
    }
    if (action === 'create') {
      return handleCreate_(req.payload, session);
    }
    if (action === 'updateStatus') {
      return handleUpdateStatus_(req, session);
    }
    if (action === 'delete') {
      return handleDelete_(req.id);
    }
    if (action === 'createVolume') {
      return handleCreateVolume_(req);
    }
    if (action === 'deleteVolume') {
      return handleDeleteVolume_(req.name);
    }

    return jsonResponse_({ ok: false, error: 'UNKNOWN_ACTION' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err && err.message ? err.message : 'SERVER_ERROR' });
  }
}

function handleLogin_(username, password) {
  const key = String(username || '').trim();
  const user = USERS[key];
  if (!user || !password) {
    return jsonResponse_({ ok: false, error: 'INVALID_CREDENTIALS' });
  }

  const incomingHash = computeSha256_(user.salt + ':' + String(password));
  if (incomingHash !== user.passwordHash) {
    return jsonResponse_({ ok: false, error: 'INVALID_CREDENTIALS' });
  }

  const token = Utilities.getUuid();
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
  const sessionData = { username: key, role: user.role, expiresAt: expiresAt };

  CacheService.getScriptCache().put('session:' + token, JSON.stringify(sessionData), SESSION_TTL_SECONDS);

  return jsonResponse_({
    ok: true,
    token: token,
    username: key,
    role: user.role,
    expiresAt: expiresAt,
  });
}

function verifyToken_(token) {
  if (!token) return null;
  const raw = CacheService.getScriptCache().get('session:' + String(token));
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function handleList_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const msSheet = ensureSheet_(ss, MANUSCRIPTS_SHEET, MANUSCRIPT_HEADERS);
  const logSheet = ensureSheet_(ss, LOGS_SHEET, LOG_HEADERS);
  const volSheet = ensureSheet_(ss, VOLUMES_SHEET, VOLUME_HEADERS);

  const manuscripts = readRowsAsObjects_(msSheet, MANUSCRIPT_HEADERS).reverse();
  const logs = readRowsAsObjects_(logSheet, LOG_HEADERS).reverse();
  const volumes = readRowsAsObjects_(volSheet, VOLUME_HEADERS);

  return jsonResponse_({ ok: true, manuscripts: manuscripts, logs: logs, volumes: volumes });
}

function handleCreate_(payload, session) {
  if (!payload || !String(payload.title || '').trim() || !String(payload.author || '').trim()) {
    return jsonResponse_({ ok: false, error: 'TITLE_AND_AUTHOR_REQUIRED' });
  }
  if (!String(payload.targetVolume || '').trim()) {
    return jsonResponse_({ ok: false, error: 'TARGET_VOLUME_REQUIRED' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const msSheet = ensureSheet_(ss, MANUSCRIPTS_SHEET, MANUSCRIPT_HEADERS);
    const logSheet = ensureSheet_(ss, LOGS_SHEET, LOG_HEADERS);

    const nowIso = new Date().toISOString();
    const datePart = nowIso.slice(0, 10).replace(/-/g, '');
    const randPart = Math.floor(1000 + Math.random() * 9000);
    const id = 'MS-' + datePart + '-' + randPart;

    const manuscript = {
      id: id,
      title: String(payload.title).trim(),
      author: String(payload.author).trim(),
      email: payload.email ? String(payload.email).trim() : '',
      status: 'submission',
      targetVolume: payload.targetVolume ? String(payload.targetVolume).trim() : '',
      driveUrl: payload.driveUrl ? String(payload.driveUrl).trim() : '',
      notes: payload.notes ? String(payload.notes).trim() : '',
      submittedAt: nowIso,
      updatedAt: nowIso,
    };

    msSheet.appendRow(MANUSCRIPT_HEADERS.map(function (h) { return manuscript[h]; }));

    const log = {
      logId: 'LOG-' + Utilities.getUuid().slice(0, 8),
      manuscriptId: id,
      fromStatus: 'new',
      toStatus: 'submission',
      actor: session.username,
      notes: manuscript.notes || 'Naskah masuk dicatat.',
      timestamp: nowIso,
    };

    logSheet.appendRow(LOG_HEADERS.map(function (h) { return log[h]; }));

    if (manuscript.targetVolume) {
      syncVolumeSheet_(ss, manuscript.targetVolume);
    }

    return jsonResponse_({ ok: true, manuscript: manuscript });
  } finally {
    lock.releaseLock();
  }
}

function handleUpdateStatus_(req, session) {
  const id = String(req.id || '').trim();
  const toStatus = String(req.toStatus || '').trim();

  if (!id || VALID_STATUSES.indexOf(toStatus) === -1) {
    return jsonResponse_({ ok: false, error: 'INVALID_STATUS_OR_ID' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const msSheet = ensureSheet_(ss, MANUSCRIPTS_SHEET, MANUSCRIPT_HEADERS);
    const logSheet = ensureSheet_(ss, LOGS_SHEET, LOG_HEADERS);

    const values = msSheet.getDataRange().getValues();
    let rowIndex = -1;
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][0]) === id) {
        rowIndex = i + 1;
        break;
      }
    }

    if (rowIndex === -1) {
      return jsonResponse_({ ok: false, error: 'NOT_FOUND' });
    }

    const currentRow = values[rowIndex - 1];
    const fromStatus = String(currentRow[4]);
    const oldVolume = String(currentRow[5] || '');
    const nowIso = new Date().toISOString();

    const targetVolume =
      req.targetVolume !== undefined ? String(req.targetVolume).trim() : oldVolume;
    const notes =
      req.notes !== undefined ? String(req.notes).trim() : String(currentRow[7] || '');

    msSheet.getRange(rowIndex, 5).setValue(toStatus);
    msSheet.getRange(rowIndex, 6).setValue(targetVolume);
    msSheet.getRange(rowIndex, 8).setValue(notes);
    msSheet.getRange(rowIndex, 10).setValue(nowIso);

    const updated = {
      id: id,
      title: String(currentRow[1]),
      author: String(currentRow[2]),
      email: String(currentRow[3] || ''),
      status: toStatus,
      targetVolume: targetVolume,
      driveUrl: String(currentRow[6] || ''),
      notes: notes,
      submittedAt: String(currentRow[8]),
      updatedAt: nowIso,
    };

    const log = {
      logId: 'LOG-' + Utilities.getUuid().slice(0, 8),
      manuscriptId: id,
      fromStatus: fromStatus,
      toStatus: toStatus,
      actor: session.username,
      notes: req.notes !== undefined ? notes : '',
      timestamp: nowIso,
    };

    logSheet.appendRow(LOG_HEADERS.map(function (h) { return log[h]; }));

    if (oldVolume && oldVolume !== targetVolume) {
      syncVolumeSheet_(ss, oldVolume);
    }
    if (targetVolume) {
      syncVolumeSheet_(ss, targetVolume);
    }

    return jsonResponse_({ ok: true, manuscript: updated, log: log });
  } finally {
    lock.releaseLock();
  }
}

function handleDelete_(rawId) {
  const id = String(rawId || '').trim();
  if (!id) {
    return jsonResponse_({ ok: false, error: 'ID_REQUIRED' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const msSheet = ensureSheet_(ss, MANUSCRIPTS_SHEET, MANUSCRIPT_HEADERS);
    const logSheet = ensureSheet_(ss, LOGS_SHEET, LOG_HEADERS);

    const msValues = msSheet.getDataRange().getValues();
    let deleted = false;
    const affectedVolumes = {};
    for (var i = msValues.length - 1; i >= 1; i--) {
      if (String(msValues[i][0]) === id) {
        var vol = String(msValues[i][5] || '').trim();
        if (vol) affectedVolumes[vol] = true;
        msSheet.deleteRow(i + 1);
        deleted = true;
      }
    }

    if (!deleted) {
      return jsonResponse_({ ok: false, error: 'NOT_FOUND' });
    }

    const logValues = logSheet.getDataRange().getValues();
    for (var j = logValues.length - 1; j >= 1; j--) {
      if (String(logValues[j][1]) === id) {
        logSheet.deleteRow(j + 1);
      }
    }

    Object.keys(affectedVolumes).forEach(function (volName) {
      syncVolumeSheet_(ss, volName);
    });

    return jsonResponse_({ ok: true, deletedId: id });
  } finally {
    lock.releaseLock();
  }
}

function handleCreateVolume_(req) {
  const name = String(req.name || '').trim();
  const description = req.description ? String(req.description).trim() : '';

  if (!name || name.length > 100 || /[/\\?*\[\]:]/.test(name)) {
    return jsonResponse_({ ok: false, error: 'INVALID_VOLUME_NAME' });
  }
  if ([MANUSCRIPTS_SHEET, LOGS_SHEET, VOLUMES_SHEET].map(function (s) { return s.toLowerCase(); }).indexOf(name.toLowerCase()) !== -1) {
    return jsonResponse_({ ok: false, error: 'RESERVED_VOLUME_NAME' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const volSheet = ensureSheet_(ss, VOLUMES_SHEET, VOLUME_HEADERS);
    const existing = readRowsAsObjects_(volSheet, VOLUME_HEADERS);

    for (var i = 0; i < existing.length; i++) {
      if (existing[i].name.toLowerCase() === name.toLowerCase()) {
        return jsonResponse_({ ok: false, error: 'VOLUME_ALREADY_EXISTS' });
      }
    }

    const volume = {
      name: name,
      description: description,
      createdAt: new Date().toISOString(),
    };

    volSheet.appendRow(VOLUME_HEADERS.map(function (h) { return volume[h]; }));
    ensureSheet_(ss, name, MANUSCRIPT_HEADERS);
    syncVolumeSheet_(ss, name);

    return jsonResponse_({ ok: true, volume: volume });
  } finally {
    lock.releaseLock();
  }
}

function syncVolumeSheet_(ss, volumeName) {
  const name = String(volumeName || '').trim();
  if (!name) return;

  const volSheet = ss.getSheetByName(name);
  if (!volSheet) return;

  const msSheet = ensureSheet_(ss, MANUSCRIPTS_SHEET, MANUSCRIPT_HEADERS);
  const allRows = msSheet.getDataRange().getValues();
  const matchingRows = [];

  for (var i = 1; i < allRows.length; i++) {
    if (String(allRows[i][5] || '').trim() === name) {
      matchingRows.push(allRows[i]);
    }
  }

  const lastRow = volSheet.getLastRow();
  if (lastRow > 1) {
    volSheet.getRange(2, 1, lastRow - 1, MANUSCRIPT_HEADERS.length).clearContent();
  }

  if (matchingRows.length > 0) {
    volSheet.getRange(2, 1, matchingRows.length, MANUSCRIPT_HEADERS.length).setValues(matchingRows);
  }
}

function handleDeleteVolume_(rawName) {
  const name = String(rawName || '').trim();
  if (!name) {
    return jsonResponse_({ ok: false, error: 'VOLUME_NAME_REQUIRED' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const volSheet = ensureSheet_(ss, VOLUMES_SHEET, VOLUME_HEADERS);
    const volValues = volSheet.getDataRange().getValues();
    let deleted = false;

    for (var i = volValues.length - 1; i >= 1; i--) {
      if (String(volValues[i][0]).trim() === name) {
        volSheet.deleteRow(i + 1);
        deleted = true;
      }
    }

    if (!deleted) {
      return jsonResponse_({ ok: false, error: 'NOT_FOUND' });
    }

    const msSheet = ensureSheet_(ss, MANUSCRIPTS_SHEET, MANUSCRIPT_HEADERS);
    const msValues = msSheet.getDataRange().getValues();
    for (var r = 1; r < msValues.length; r++) {
      if (String(msValues[r][5] || '').trim() === name) {
        msSheet.getRange(r + 1, 6).setValue('');
      }
    }

    const tab = ss.getSheetByName(name);
    if (tab && ss.getSheets().length > 1) {
      ss.deleteSheet(tab);
    }

    return jsonResponse_({ ok: true, deletedVolume: name });
  } finally {
    lock.releaseLock();
  }
}

function ensureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sheet;
}

function readRowsAsObjects_(sheet, headers) {
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  const rows = [];
  for (var i = 1; i < values.length; i++) {
    const obj = {};
    for (var c = 0; c < headers.length; c++) {
      var val = values[i][c];
      obj[headers[c]] = val instanceof Date ? val.toISOString() : String(val || '');
    }
    rows.push(obj);
  }
  return rows;
}

function computeSha256_(input) {
  const rawHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, input, Utilities.Charset.UTF_8);
  return rawHash
    .map(function (b) {
      const hex = (b < 0 ? b + 256 : b).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    })
    .join('');
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
