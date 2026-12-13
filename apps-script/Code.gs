/**
 * Wiregrass Machine Works - quote request receiver
 *
 * Runs in Logan's Google Workspace as a Web App. The website's quote form
 * POSTs JSON here. For each request it:
 *   1. makes a folder in Drive (Wiregrass Machine Works / 05 Quote Requests / <date> <name>)
 *      and saves the uploaded drawings/photos there
 *   2. adds a row to the "Quote Requests" Google Sheet
 *   3. emails Logan the details with links
 *   4. sends the customer a short "got it" email
 *
 * Setup: run setup() once from the editor, then Deploy > New deployment > Web app,
 * Execute as: Me, Who has access: Anyone. Copy the Web app URL into
 * assets/js/config.js (quoteEndpoint) on the website.
 */

var NOTIFY_EMAIL = 'Logan@wiregrassmachineworks.com';
var ROOT_FOLDER_NAME = 'Wiregrass Machine Works';
var QUOTE_FOLDER_NAME = '05 Quote Requests';
var SHEET_NAME = 'Quote Requests';
var MAX_TOTAL_BYTES = 25 * 1024 * 1024;
var HEADERS = ['Received', 'Ref', 'Name', 'Company', 'Email', 'Phone', 'Work type', 'Material',
               'Quantity', 'Needed by', 'Delivery', 'Repeat part', 'Description', 'Files', 'Folder', 'Status'];

function setup() {
  var folder = getQuoteFolder_();
  var sheet = getSheet_();
  Logger.log('Quote folder: ' + folder.getUrl());
  Logger.log('Quote sheet: ' + sheet.getParent().getUrl());
}

function doGet() {
  return ContentService.createTextOutput('Wiregrass Machine Works quote receiver is running.');
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var data = JSON.parse(e.postData.contents);
    if (data.website) return json_({ ok: true }); // honeypot: bots fill the hidden field
    var name = clean_(data.name, 120), email = clean_(data.email, 200);
    if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !clean_(data.description, 5000)) {
      return json_({ ok: false, error: 'Please fill in your name, a valid email and a description.' });
    }
    var files = Array.isArray(data.files) ? data.files.slice(0, 10) : [];
    var total = files.reduce(function (s, f) { return s + (f.data ? f.data.length * 0.75 : 0); }, 0);
    if (total > MAX_TOTAL_BYTES) return json_({ ok: false, error: 'Files are too large (25 MB total max).' });

    lock.waitLock(20000);
    var now = new Date();
    var ref = 'Q' + Utilities.formatDate(now, 'America/Chicago', 'yyMMdd-HHmm');
    var folder = getQuoteFolder_().createFolder(ref + ' ' + name + (data.company ? ' - ' + clean_(data.company, 80) : ''));
    var links = files.map(function (f) {
      var blob = Utilities.newBlob(Utilities.base64Decode(f.data), f.type || 'application/octet-stream', clean_(f.name, 150) || 'file');
      return folder.createFile(blob).getUrl();
    });

    var row = [now, ref, name, clean_(data.company, 120), email, clean_(data.phone, 40), clean_(data.process, 200),
               clean_(data.material, 200), clean_(data.quantity, 60), clean_(data.needed_by, 40), clean_(data.delivery, 80),
               data.repeat ? 'Yes' : 'No', clean_(data.description, 5000), files.length, folder.getUrl(), 'New'];
    getSheet_().appendRow(row);
    lock.releaseLock();

    var lines = [];
    for (var i = 2; i < HEADERS.length - 1; i++) lines.push(HEADERS[i] + ': ' + (row[i] === '' ? '-' : row[i]));
    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      replyTo: email,
      subject: 'New quote request ' + ref + ': ' + name + (data.company ? ' (' + data.company + ')' : ''),
      body: lines.join('\n') + '\n\nFiles:\n' + (links.join('\n') || 'none') + '\n\nReply to this email to answer the customer.'
    });
    MailApp.sendEmail({
      to: email,
      replyTo: NOTIFY_EMAIL,
      name: 'Wiregrass Machine Works',
      subject: 'We got your quote request (' + ref + ')',
      body: 'Hi ' + name.split(' ')[0] + ',\n\nThanks for reaching out to Wiregrass Machine Works. We received your request' +
            (files.length ? ' and ' + files.length + ' file(s)' : '') + ' and will get back to you within one business day, usually sooner.\n\n' +
            'Your reference number is ' + ref + '. Just reply to this email if you have anything to add.\n\n' +
            'Logan\nWiregrass Machine Works\nDothan, Alabama\nwiregrassmachineworks.com'
    });
    return json_({ ok: true, ref: ref });
  } catch (err) {
    try { lock.releaseLock(); } catch (x) {}
    console.error(err);
    return json_({ ok: false, error: 'Something went wrong on our end.' });
  }
}

function getQuoteFolder_() {
  var roots = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
  var root = roots.hasNext() ? roots.next() : DriveApp.createFolder(ROOT_FOLDER_NAME);
  var it = root.getFoldersByName(QUOTE_FOLDER_NAME);
  return it.hasNext() ? it.next() : root.createFolder(QUOTE_FOLDER_NAME);
}

function getSheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id).getSheets()[0]; } catch (e) {} }
  var ss = SpreadsheetApp.create(SHEET_NAME);
  DriveApp.getFileById(ss.getId()).moveTo(getQuoteFolder_());
  var sh = ss.getSheets()[0];
  sh.setName('Requests');
  sh.appendRow(HEADERS);
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#0f2539').setFontColor('#ffffff');
  props.setProperty('SHEET_ID', ss.getId());
  return sh;
}

function clean_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
