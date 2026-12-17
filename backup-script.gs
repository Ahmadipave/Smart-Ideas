/**
 * بک‌اند برنامه «ایده‌ها و کارها» (Google Apps Script)
 * - پشتیبان‌گیری در Google Drive: پوشه ideas-backup / فایل ideas-backup.json (هر بار جایگزین می‌شود؛ درایو نسخه‌های قبلی را خودش نگه می‌دارد)
 * - ثبت/ویرایش/حذف یادآورها در Google Calendar
 * نیازی به Google Cloud Console و OAuth Client ID ندارد.
 *
 * مراحل نصب (یک‌بار):
 * 1) برو به script.google.com ← New project ← کل این کد را جایگزین Code.gs کن.
 * 2) مقدار SECRET را به یک رشته طولانی و تصادفی تغییر بده (همان را در تنظیمات برنامه وارد می‌کنی).
 * 3) از منوی بالا تابع «authorize» را انتخاب و Run بزن؛ دسترسی Drive و Calendar را تأیید کن
 *    (اگر هشدار «unverified» آمد: Advanced ← Go to project (unsafe). برنامه مال خودت است).
 * 4) Deploy ← New deployment ← Select type: Web app
 *    Execute as: Me  |  Who has access: Anyone ← Deploy
 * 5) آدرس Web app (که به /exec ختم می‌شود) را در تنظیمات برنامه بگذار.
 * بعد از هر تغییر در این کد: Deploy ← Manage deployments ← Edit ← Version: New version ← Deploy.
 */
const SECRET = "CHANGE-ME-TO-A-LONG-RANDOM-STRING";
const FOLDER_NAME = "ideas-backup";
const FILE_NAME = "ideas-backup.json";

function authorize() {
  DriveApp.getRootFolder();
  CalendarApp.getDefaultCalendar();
}

function doPost(e) {
  let res;
  try {
    const d = JSON.parse(e.postData.contents);
    if (!d || SECRET === "CHANGE-ME-TO-A-LONG-RANDOM-STRING" || d.secret !== SECRET) throw new Error("auth");
    if (d.action === "ping") res = { ok: true };
    else if (d.action === "backup") res = backup_(d.content);
    else if (d.action === "get") res = getBackup_();
    else if (d.action === "cal") res = cal_(d);
    else throw new Error("unknown action");
  } catch (err) {
    res = { ok: false, error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return ContentService.createTextOutput("ideas backend is running");
}

function folder_() {
  const it = DriveApp.getRootFolder().getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}

function backup_(content) {
  if (typeof content !== "string" || content.length < 2) throw new Error("empty content");
  JSON.parse(content); // مطمئن می‌شویم JSON معتبر است
  const f = folder_(), files = f.getFilesByName(FILE_NAME);
  if (files.hasNext()) files.next().setContent(content);
  else f.createFile(FILE_NAME, content, MimeType.PLAIN_TEXT);
  return { ok: true, t: Date.now() };
}

function getBackup_() {
  const files = folder_().getFilesByName(FILE_NAME);
  return { ok: true, content: files.hasNext() ? files.next().getBlob().getDataAsString("UTF-8") : "" };
}

function cal_(d) {
  const cal = CalendarApp.getDefaultCalendar();
  if (d.op === "del") {
    if (d.ev) { try { const ev = cal.getEventById(d.ev); if (ev) ev.deleteEvent(); } catch (x) {} }
    return { ok: true };
  }
  if (d.op === "set") {
    const start = new Date(d.start), end = new Date(d.end);
    if (isNaN(start) || isNaN(end)) throw new Error("bad date");
    const title = String(d.title || "یادآور").slice(0, 100), desc = String(d.desc || "");
    let ev = null;
    if (d.ev) { try { ev = cal.getEventById(d.ev); } catch (x) {} }
    if (ev) { ev.setTitle(title); ev.setDescription(desc); ev.setTime(start, end); }
    else ev = cal.createEvent(title, start, end, { description: desc });
    ev.removeAllReminders();
    ev.addPopupReminder(0);
    ev.addPopupReminder(30);
    return { ok: true, ev: ev.getId() };
  }
  throw new Error("bad op");
}
