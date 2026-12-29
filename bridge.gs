/* Gabby P dashboard connector. Made to live inside the To Do List sheet (Extensions > Apps Script).
   It answers only when the dashboard proves that the owner of this sheet is signed in there.
   It reads this sheet and the names of recent Google files. The only thing it can change is the Status of a to-do. */
const KEY = 'DASHBOARD_KEY', DAYS = 30, MOST = 12;

function doPost(e) {
  let out;
  try {
    const ask = JSON.parse(e.postData.contents);
    if (!isOwner(ask.token)) out = { error: 'account' };
    else if (ask.do === 'status') out = setStatus(ask);
    else out = { todos: todos(), sheet: SpreadsheetApp.getActive().getUrl(), files: files() };
  } catch (err) { console.error(err); out = { error: String(err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return ContentService.createTextOutput('Your dashboard connector is on. Copy this page\'s address into your dashboard.'); }

/* Google itself checks the sign-in and says whose it is */
function isOwner(token) {
  if (typeof token !== 'string' || !token) return false;
  const r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + KEY,
    { method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken: token }), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return false;
  const u = (JSON.parse(r.getContentText()).users || [])[0], me = Session.getEffectiveUser().getEmail().toLowerCase();
  return !!(me && u && u.emailVerified === true && String(u.email).toLowerCase() === me
    && (u.providerUserInfo || []).some(p => p.providerId === 'google.com'));
}
function grid() {
  const sheet = SpreadsheetApp.getActive().getSheets()[0], rows = sheet.getDataRange().getDisplayValues();
  const head = rows[0].map(h => h.trim().toLowerCase()), col = n => head.indexOf(n);
  if (col('task') < 0 || col('status') < 0) throw new Error('The first tab needs a Task column and a Status column.');
  return { sheet, rows, col };
}
/* The next five are the first five rows that aren't Done or Waiting, in the order of the sheet */
function todos() {
  const g = grid(), at = (r, n) => g.col(n) < 0 ? '' : r[g.col(n)].trim(), out = [];
  for (let i = 1; i < g.rows.length && out.length < 5; i++) {
    const r = g.rows[i];
    if (at(r, 'task') && !/^(done|waiting)$/i.test(at(r, 'status')))
      out.push({ row: i + 1, task: at(r, 'task'), owner: at(r, 'owner'), due: at(r, 'due'), status: at(r, 'status') });
  }
  return out;
}
function setStatus(ask) {
  if (['Done', 'To do', 'Ready'].indexOf(ask.status) < 0) throw new Error('Unknown status');
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const g = grid(), t = g.col('task'), is = i => i > 0 && g.rows[i] && g.rows[i][t].trim() === ask.task;
    let i = ask.row - 1; if (!is(i)) i = g.rows.findIndex((r, k) => is(k)); // the row moved
    if (i < 0) throw new Error('That to-do is no longer in the sheet.');
    g.sheet.getRange(i + 1, g.col('status') + 1).setValue(ask.status); SpreadsheetApp.flush();
    return { todos: todos() };
  } finally { lock.releaseLock(); }
}
function files() {
  const kinds = { document: 'doc', spreadsheet: 'sheet', presentation: 'slides' }, type = 'application/vnd.google-apps.';
  const since = new Date(Date.now() - DAYS * 864e5).toISOString().slice(0, 19);
  const find = field => {
    const it = DriveApp.searchFiles('(' + Object.keys(kinds).map(k => "mimeType = '" + type + k + "'").join(' or ') + ") and trashed = false and 'me' in owners and " + field + " > '" + since + "'"), out = [];
    while (it.hasNext() && out.length < 200) { const f = it.next(); out.push({ name: f.getName(), kind: kinds[f.getMimeType().replace(type, '')], url: f.getUrl(), at: f.getLastUpdated().getTime() }); }
    return out;
  };
  let all; try { all = find('modifiedDate'); } catch (e) { all = find('modifiedTime'); }
  return all.filter(f => !/^archive\b/i.test(f.name)).sort((a, b) => b.at - a.at).slice(0, MOST);
}
