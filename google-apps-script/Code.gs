/**
 * Google Apps Script — gắn vào Google Sheet của bạn.
 *
 * Cách dùng:
 * 1. Tạo Google Sheet mới, đặt tên sheet đầu tiên là "Entries" (hoặc để mặc định).
 * 2. Extensions → Apps Script → dán toàn bộ file này → Save.
 * 3. Deploy → New deployment → Type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. Copy URL web app → dán vào js/config.js (SCRIPT_URL).
 *
 * Cột ghi: Thời gian | Tên | SĐT | Địa chỉ
 */

var SHEET_NAME = "Entries";

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var sheet = getOrCreateSheet_();
    ensureHeader_(sheet);

    sheet.appendRow([
      data.timestamp || new Date().toISOString(),
      data.name || "",
      data.phone || "",
      data.address || "",
    ]);

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet() {
  return json_({
    ok: true,
    message: "Noel lottery endpoint sẵn sàng. Dùng POST để gửi dữ liệu.",
  });
}

function getOrCreateSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  return sheet;
}

function ensureHeader_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Thời gian", "Tên", "SĐT", "Địa chỉ"]);
    sheet.getRange(1, 1, 1, 4).setFontWeight("bold");
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
