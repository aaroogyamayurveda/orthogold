const SHEET_NAME = 'Ortho Gold Website Inquiries';
const SHEET_PROPERTY = 'ORTHOGOLD_INQUIRY_SHEET_ID';
const HEADERS = ['Submitted At', 'Name', 'Mobile', 'Source URL'];
const ORDER_SHEET_NAME = 'Ortho Gold Website Orders';
const ORDER_SHEET_PROPERTY = 'ORTHOGOLD_ORDER_SHEET_ID';
const ORDER_HEADERS = ['Submitted At', 'Order ID', 'Name', 'Mobile', 'Address', 'City', 'State', 'PIN Code', 'Product', 'Quantity', 'Amount', 'Payment Method', 'Source URL'];

function setupInquirySheet() {
  const sheet = getOrCreateSheet_();
  Logger.log('Inquiry spreadsheet: ' + sheet.getParent().getUrl());
  return sheet.getParent().getUrl();
}

function doPost(e) {
  let requestId = '';
  try {
    const params = (e && e.parameter) || {};
    requestId = String(params.requestId || '').slice(0, 100);
    if (String(params.website || '').trim()) {
      return resultPage_(true, 'Thank you.', requestId);
    }
    if (String(params.formType || '') === 'order') return handleOrder_(params, requestId);

    const name = String(params.name || '').trim().slice(0, 100);
    const mobile = String(params.mobile || '').replace(/\\D/g, '');
    const sourceUrl = String(params.sourceUrl || '').slice(0, 1000);
    if (!/^[6-9][0-9]{9}$/.test(mobile)) return resultPage_(false, 'कृपया सही 10 अंकों का मोबाइल नंबर दर्ज करें।', requestId);

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sheet = getOrCreateSheet_();
      sheet.appendRow([new Date(), safeCell_(name), mobile, safeCell_(sourceUrl)]);
    } finally { lock.releaseLock(); }
    return resultPage_(true, 'आपकी inquiry सफलतापूर्वक दर्ज हो गई है।', requestId);
  } catch (error) {
    console.error('Form submission failed: ' + error);
    return resultPage_(false, 'अभी जानकारी सेव नहीं हो सकी। कृपया WhatsApp से संपर्क करें।', requestId);
  }
}

function handleOrder_(params, requestId) {
  const name = String(params.name || '').trim().slice(0, 100);
  const mobile = String(params.mobile || '').replace(/\\D/g, '');
  const address = String(params.address || '').trim().slice(0, 500);
  const city = String(params.city || '').trim().slice(0, 80);
  const state = String(params.state || '').trim().slice(0, 80);
  const pincode = String(params.pincode || '').replace(/\\D/g, '');
  const product = 'Ortho Gold Complete Pack';
  const quantity = 1;
  const amount = 1999;
  const paymentMethod = String(params.paymentMethod || '');
  const sourceUrl = String(params.sourceUrl || '').slice(0, 1000);
  if (!name || !/^[6-9][0-9]{9}$/.test(mobile) || !address || !city || !state || !/^[1-9][0-9]{5}$/.test(pincode)) {
    return orderResultPage_(false, 'कृपया सभी जानकारी सही तरीके से भरें।', requestId, '');
  }
  if (paymentMethod !== 'COD' || String(params.amount || '') !== '1999') {
    return orderResultPage_(false, 'अभी केवल ₹1,999 का Cash on Delivery order उपलब्ध है।', requestId, '');
  }
  const orderId = 'OG' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyMMddHHmmss') + Math.floor(100 + Math.random() * 900);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getOrCreateOrderSheet_();
    sheet.appendRow([new Date(), orderId, safeCell_(name), mobile, safeCell_(address), safeCell_(city), safeCell_(state), pincode, safeCell_(product), quantity, amount, paymentMethod, safeCell_(sourceUrl)]);
  } finally { lock.releaseLock(); }
  return orderResultPage_(true, 'आपका COD order दर्ज हो गया है।', requestId, orderId);
}

function getOrCreateSheet_() {
  const properties = PropertiesService.getScriptProperties();
  const savedId = properties.getProperty(SHEET_PROPERTY);
  if (savedId) {
    try {
      const existing = SpreadsheetApp.openById(savedId);
      let sheet = existing.getSheetByName(SHEET_NAME);
      if (!sheet) sheet = existing.insertSheet(SHEET_NAME);
      ensureHeaders_(sheet);
      return sheet;
    } catch (error) { properties.deleteProperty(SHEET_PROPERTY); }
  }
  const spreadsheet = SpreadsheetApp.create(SHEET_NAME);
  const sheet = spreadsheet.getSheets()[0];
  sheet.setName(SHEET_NAME); ensureHeaders_(sheet); sheet.setFrozenRows(1);
  sheet.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');
  sheet.getRange('C:C').setNumberFormat('@');
  properties.setProperty(SHEET_PROPERTY, spreadsheet.getId());
  return sheet;
}

function getOrCreateOrderSheet_() {
  const properties = PropertiesService.getScriptProperties();
  const savedId = properties.getProperty(ORDER_SHEET_PROPERTY);
  if (savedId) {
    try {
      const existing = SpreadsheetApp.openById(savedId);
      let sheet = existing.getSheetByName(ORDER_SHEET_NAME);
      if (!sheet) sheet = existing.insertSheet(ORDER_SHEET_NAME);
      ensureOrderHeaders_(sheet);
      return sheet;
    } catch (error) { properties.deleteProperty(ORDER_SHEET_PROPERTY); }
  }
  const spreadsheet = SpreadsheetApp.create(ORDER_SHEET_NAME);
  const sheet = spreadsheet.getSheets()[0];
  sheet.setName(ORDER_SHEET_NAME); ensureOrderHeaders_(sheet); sheet.setFrozenRows(1);
  sheet.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');
  sheet.getRange('D:D').setNumberFormat('@');
  sheet.getRange('H:H').setNumberFormat('@');
  properties.setProperty(ORDER_SHEET_PROPERTY, spreadsheet.getId());
  return sheet;
}

function ensureHeaders_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS); sheet.setFrozenRows(1);
    sheet.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');
    sheet.getRange('C:C').setNumberFormat('@');
  }
}
function ensureOrderHeaders_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(ORDER_HEADERS); sheet.setFrozenRows(1);
    sheet.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');
    sheet.getRange('D:D').setNumberFormat('@');
    sheet.getRange('H:H').setNumberFormat('@');
  }
}
function safeCell_(value) {
  const text = String(value || '');
  return /^[=+@\\-]/.test(text) ? "'" + text : text;
}
function resultPage_(ok, message, requestId) {
  const payload = JSON.stringify({type:'orthogold-inquiry-result',ok:Boolean(ok),message:String(message||''),requestId:String(requestId||'')});
  return HtmlService.createHtmlOutput('<!doctype html><html><head><meta charset="utf-8"></head><body><script>window.top.postMessage('+payload+', "*");</script></body></html>').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function orderResultPage_(ok, message, requestId, orderId) {
  const payload = JSON.stringify({type:'orthogold-order-result',ok:Boolean(ok),message:String(message||''),requestId:String(requestId||''),orderId:String(orderId||'')});
  return HtmlService.createHtmlOutput('<!doctype html><html><head><meta charset="utf-8"></head><body><script>window.top.postMessage('+payload+', "*");</script></body></html>').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
