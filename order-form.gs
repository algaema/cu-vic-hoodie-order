/**
 * Hoodie order registration form for CUHK alumni (Victoria).
 * Builds the same form as the committee's Google Form
 * (香港中文大學校友 Hoodie 訂購登記), with the changes agreed since.
 * Fill in CONFIG, then run createOrderForm() once. See SETUP.md.
 */
// true = practice run: "[TEST]" title, placeholders allowed. Set to false for the real form.
const TEST_MODE = true;

const CONFIG = {
  colours: ['燕麥色 Oatmeal', '深藍色 Navy', '鐵灰色 Gunmetal'],
  sizes: ['M', 'L', 'XL'],
  // Example pictures, in the same order as colours. Upload these files to Google Drive first.
  images: ['hoodie-oatmeal.jpg', 'hoodie-navy.jpg', 'hoodie-gunmetal.jpg'],
  // Orders close at this time. +11:00 is Melbourne daylight time.
  closes: '2027-01-10T23:59:00+11:00',
  closesText: '2027年1月10日',
  // Expected arrival in Melbourne, shown on the form and in the confirmation email.
  arrivalText: '大約2027年3月30日前後',
  // Viewing / try-on session for alumni who missed the BBQ.
  tryOn: {
    date: '26-27/12',
    time: '12 - 4 pm',
    place: '22 Wares Avenue, Preston',
    contact: '0433 66 28 00'
  },
  // Bank account for payment by transfer.
  payment: {
    price: 30,  // AUD per hoodie
    accountName: 'CUHK Alumni Association of Australia - Victoria',
    bsb: '033-385',
    account: '988 275'
  }
};

const HEAD = ['Submitted', 'Order no', 'Name', 'Email', 'Mobile / WhatsApp'];

function variants() {
  const out = [];
  CONFIG.colours.forEach(c => CONFIG.sizes.forEach(s => out.push(c + '－' + s)));
  return out;
}

function checkConfig() {
  if (!TEST_MODE) {
    const text = JSON.stringify(CONFIG.tryOn);
    if (/待確認|待定|示範|example\.com/.test(text)) {
      throw new Error('Fill in the try-on details in CONFIG first.');
    }
  }
  if (new Date(CONFIG.closes) <= new Date()) throw new Error('The closing date is in the past.');
}

/** Reads the pictures from Google Drive, so a missing file stops the run early. */
function loadImages() {
  return CONFIG.images.map(name => {
    const files = DriveApp.getFilesByName(name);
    if (!files.hasNext()) throw new Error('Upload ' + name + ' to Google Drive first.');
    return files.next().getBlob();
  });
}

function description() {
  return '請填寫聯絡資料及各色、尺碼的訂購數量。現有款式及顏色為示意，並非最終版本；' +
    '提供 M、L、XL 三個尺碼，尺寸表見下文。每件售價 AUD $' + CONFIG.payment.price +
    '，以銀行轉帳付款（戶口資料見下文）。資料只用於本次訂購及聯絡跟進。\n\n' +
    datesText();
}

function datesText() {
  return '截單日期：\n' + CONFIG.closesText + '\n\n' +
    '貨到墨爾本日期：\n' + CONFIG.arrivalText;
}

const TRY_ON_TITLE = '試身安排（未有出席 BBQ 的校友）';

function tryOnText() {
  const t = CONFIG.tryOn;
  return '未有出席 BBQ 的校友，可於以下時間親身看、摸及試穿樣板，才決定尺碼及顏色：\n' +
    '日期：' + t.date + '\n' +
    '時間：' + t.time + '\n' +
    '地點：' + t.place + '\n\n' +
    '或 text 至：\n' + t.contact + ' 約';
}

const SIZE_TITLE = '尺寸表';
// Supplier's chart. Garment measured flat, in cm, except 胸圍 (doubled to the
// full chest circumference). Values are M / L / XL.
const SIZE_TEXT = [
  '單位：厘米（衣服平放量度；胸圍為一圈）',
  '尺碼：M／L／XL',
  '後中身長：68／70／72',
  '胸圍：116／120／124',
  '下擺：45／47／49',
  '肩寬：54.5／56.5／58.5',
  '領寬：23.5／24.5／25.5',
  '前領深：10／10.5／11',
  '後領深：2／2／2',
  '袖長：54.5／56.5／58.5',
  '袖肥：22.5／23.5／24.5',
  '袖口：9.5／10／10.5',
  '帽高：38.5／39／39.5',
  '帽寬：28.5／29／29.5'
].join('\n');

const DELIVERY_TITLE = '取送方式';
const DELIVERY_TEXT = '推薦在校友會活動自取；\n' +
  '可選 Aus Post 郵寄，郵費自付，請在下單時備註。';
const NOTES_TITLE = '備註';
const NOTES_HELP = '如需 Aus Post 郵寄，請在此註明並填寫郵寄地址。';

const PAYMENT_TITLE = '付款資料';

function paymentText() {
  const p = CONFIG.payment;
  return '每件售價：AUD $' + p.price + '\n\n' +
    '戶口號碼：\n' +
    p.accountName + '\n' +
    'BSB ' + p.bsb + '\n' +
    'Account: ' + p.account + '\n\n' +
    '轉帳時請在付款備註填寫訂單編號（見確認電郵）及姓名。如選 Aus Post 郵寄，郵費另計。';
}

// One row per colour, one column per size: Google Forms allows one tick per row,
// so a member can order at most one hoodie of each colour.
const GRID_TITLE = '請選擇每款顏色所需的尺碼（每色最多一件，不需要的顏色留空，如需多於一件請在備註註明）';

const GRID_HELP = '如選錯，可按此題下方的「Clear selection」，清除此題的選擇後再重新選擇。';

function addGrid(form) {
  return form.addGridItem()
    .setTitle(GRID_TITLE)
    .setHelpText(GRID_HELP)
    .setRows(CONFIG.colours)
    .setColumns(CONFIG.sizes);
}

/** True if any colour has more than one hoodie (all sizes together). */
function tooManyOfAColour(qty) {
  const n = CONFIG.sizes.length;
  return CONFIG.colours.some((c, ci) => qty.slice(ci * n, ci * n + n).reduce((a, b) => a + b, 0) > 1);
}

function setUpEmailItem(item) {
  return item.setTitle('聯絡電郵（訂單確認會發送至此）')
    .setValidation(FormApp.createTextValidation()
      .setHelpText('請輸入有效的電郵地址')
      .requireTextIsEmail()
      .build());
}

function createOrderForm() {
  checkConfig();
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('formId')) {
    throw new Error('A form was already created. See SETUP.md, "Changing something".');
  }

  const images = loadImages();
  const form = FormApp.create((TEST_MODE ? '[TEST] ' : '') + '香港中文大學校友 Hoodie 訂購登記');
  form.setDescription(description());

  const ids = {};
  const text = (key, title, required) => {
    const item = form.addTextItem().setTitle(title).setRequired(required);
    ids[key] = item.getId();
    return item;
  };
  text('name', '校友姓名', true);
  setUpEmailItem(text('email', '', true));
  text('mobile', '手提電話／WhatsApp', false);

  images.forEach((blob, i) => {
    form.addImageItem()
      .setTitle(CONFIG.colours[i] + '（示意圖）')
      .setImage(blob);
  });

  form.addSectionHeaderItem().setTitle(TRY_ON_TITLE).setHelpText(tryOnText());
  form.addSectionHeaderItem().setTitle(SIZE_TITLE).setHelpText(SIZE_TEXT);

  ids.grid = addGrid(form).getId();

  form.addSectionHeaderItem().setTitle(DELIVERY_TITLE).setHelpText(DELIVERY_TEXT);

  ids.notes = form.addParagraphTextItem()
    .setTitle(NOTES_TITLE)
    .setHelpText(NOTES_HELP)
    .getId();

  form.addSectionHeaderItem()
    .setTitle(PAYMENT_TITLE)
    .setHelpText(paymentText());

  const ss = SpreadsheetApp.create('Hoodie orders');
  setUpSheets(ss);

  props.setProperties({
    formId: form.getId(),
    sheetId: ss.getId(),
    ids: JSON.stringify(ids)
  });
  ScriptApp.newTrigger('onOrder').forForm(form).onFormSubmit().create();
  ScriptApp.newTrigger('closeOrders').timeBased().at(new Date(CONFIG.closes)).create();

  Logger.log('Edit the form: ' + form.getEditUrl());
  Logger.log('Link for members: ' + form.getPublishedUrl());
  Logger.log('Order spreadsheet: ' + ss.getUrl());
}

function setUpSheets(ss) {
  const orders = ss.getSheets()[0].setName('Orders');
  const head = sheetHead();
  orders.appendRow(head);
  orders.setFrozenRows(1);
  orders.getRange(1, 1, 1, head.length).setFontWeight('bold');

  const paidCol = columnLetter(head.indexOf('Paid') + 1);
  const summary = ss.insertSheet('Supplier summary');
  summary.appendRow(['Colour - size', 'Paid', 'Ordered (paid or not)']);
  variants().forEach((v, i) => {
    const col = columnLetter(HEAD.length + i + 1);
    const range = 'Orders!' + col + '2:' + col;
    summary.appendRow([
      v,
      '=SUMIF(Orders!' + paidCol + '2:' + paidCol + ',TRUE,' + range + ')',
      '=SUM(' + range + ')'
    ]);
  });
  const last = variants().length + 1;
  summary.appendRow(['Total', '=SUM(B2:B' + last + ')', '=SUM(C2:C' + last + ')']);
  summary.appendRow(['Check "Notes / other quantities" in Orders for anything not counted here.']);
  summary.getRange('A1:C1').setFontWeight('bold');

  whatsAppSheet(ss);
}

const WA_SHEET = 'WhatsApp paste';

function whatsAppSheet(ss) {
  let sheet = ss.getSheetByName(WA_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(WA_SHEET);
    sheet.getRange('A1').setValue('Paste the WhatsApp order list below, from A2 down, ' +
      'then run importWhatsAppOrders. Lines already imported are skipped.');
  }
  return sheet;
}

function sheetHead() {
  return HEAD.concat(variants(),
    ['Hoodies', 'Notes / other quantities', 'Paid', 'Handed over', 'Check', 'Response ID']);
}

function columnLetter(n) {
  let s = '';
  for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s;
  return s;
}

/** Stops typed answers being read as spreadsheet formulas or losing leading zeros. */
function asText(v) {
  return v ? "'" + v : '';
}

function onOrder(e) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(300000)) {
    throw new Error('Busy for 5 minutes, so response ' + e.response.getId() +
      ' was not recorded. Run addMissedOrders.');
  }
  let order;
  try {
    order = recordResponse(openAll(), e.response);
  } finally {
    lock.releaseLock();
  }
  sendConfirmation(order);
}

/** Adds any form response that is not in Orders yet (e.g. after an error), and emails it. */
function addMissedOrders() {
  const lock = LockService.getScriptLock();
  lock.waitLock(300000);
  const added = [];
  try {
    const ctx = openAll();
    const col = sheetHead().indexOf('Response ID') + 1;
    const last = ctx.sheet.getLastRow();
    const done = new Set(last > 1
      ? ctx.sheet.getRange(2, col, last - 1, 1).getValues().map(r => String(r[0]))
      : []);
    ctx.form.getResponses().forEach(r => {
      if (!done.has(r.getId())) added.push(recordResponse(ctx, r));
    });
  } finally {
    lock.releaseLock();
  }
  added.forEach(sendConfirmation);
  Logger.log('Added ' + added.length + ' missed order(s): ' + added.map(o => o.orderNo).join(', '));
}

/**
 * Sends a corrected confirmation email for every row in Orders whose Check cell contains
 * "resend". Fix the quantities in the row first. Hoodies is recalculated from them.
 */
function resendConfirmations() {
  const lock = LockService.getScriptLock();
  lock.waitLock(300000);
  const toSend = [];
  try {
    const sheet = openAll().sheet;
    const head = sheetHead();
    const col = name => head.indexOf(name);
    const first = HEAD.length, n = variants().length;
    const last = sheet.getLastRow();
    const rows = last > 1 ? sheet.getRange(2, 1, last - 1, head.length).getValues() : [];
    rows.forEach((r, i) => {
      const check = String(r[col('Check')]);
      if (!/resend/i.test(check)) return;
      const row = i + 2;
      const email = String(r[col('Email')]).trim();
      const rest = check.split(';').map(x => x.trim()).filter(x => x && !/resend/i.test(x));
      if (!email) {
        sheet.getRange(row, col('Check') + 1).setValue(rest.concat('No email address: not re-sent').join('; '));
        return;
      }
      const qty = r.slice(first, first + n).map(v => Number(v) || 0);
      const count = qty.reduce((a, b) => a + b, 0);
      sheet.getRange(row, col('Hoodies') + 1).setValue(count);
      sheet.getRange(row, col('Check') + 1).setValue(rest.concat('Corrected email sent').join('; '));
      toSend.push({
        sheet: sheet, row: row, orderNo: String(r[col('Order no')]), corrected: true,
        name: String(r[col('Name')]).trim(), email: email, count: count,
        notes: String(r[col('Notes / other quantities')]),
        items: variants().map((v, k) => qty[k] ? v + ' × ' + qty[k] : '').filter(Boolean)
      });
    });
  } finally {
    lock.releaseLock();
  }
  toSend.forEach(sendConfirmation);
  Logger.log('Corrected emails sent: ' + (toSend.map(o => o.orderNo).join(', ') || 'none') +
    '. (Type "resend" in a row\'s Check cell to choose it.)');
}

function openAll() {
  const props = PropertiesService.getScriptProperties();
  return {
    props: props,
    ids: JSON.parse(props.getProperty('ids')),
    form: FormApp.openById(props.getProperty('formId')),
    sheet: SpreadsheetApp.openById(props.getProperty('sheetId')).getSheetByName('Orders')
  };
}

/**
 * Order numbers come from a counter, so deleting rows never reuses a number.
 * Call only while holding the script lock.
 */
function nextOrderNo(props) {
  const next = Number(props.getProperty('lastOrder') || 0) + 1;
  props.setProperty('lastOrder', String(next));
  return 'HOODIE' + String(next).padStart(3, '0');
}

/** Writes one response to Orders. Call only while holding the script lock. */
function recordResponse(ctx, response) {
  const answer = key => {
    const r = response.getResponseForItem(ctx.form.getItemById(ctx.ids[key]));
    return r ? r.getResponse() : '';
  };

  // Match grid answers by row title, so editing the grid's rows cannot shift columns.
  // Rows are colours and the answer is a size. (Rows named colour－size with a number
  // as the answer come from forms made before this change, and are still understood.)
  const gridRows = ctx.form.getItemById(ctx.ids.grid).asGridItem().getRows();
  const grid = answer('grid') || [];
  const qty = variants().map(() => 0);
  const unknown = [];
  gridRows.forEach((title, i) => {
    const a = grid[i];
    if (!a) return;
    const colour = CONFIG.colours.indexOf(title);
    const size = CONFIG.sizes.indexOf(String(a));
    const oldRow = variants().indexOf(title);
    if (colour >= 0 && size >= 0) qty[colour * CONFIG.sizes.length + size] += 1;
    else if (oldRow >= 0 && Number(a)) qty[oldRow] += Number(a);
    else unknown.push(title + '：' + a);
  });
  const count = qty.reduce((a, b) => a + b, 0);
  const notes = answer('notes');

  const orderNo = nextOrderNo(ctx.props);

  const sheet = ctx.sheet;
  const row = sheet.getLastRow() + 1;
  const email = String(answer('email')).trim();
  const repeat = row > 2 && sheet.getRange(2, 4, row - 2, 1).getValues()
    .some(r => String(r[0]).trim().toLowerCase() === email.toLowerCase());
  const check = [
    repeat ? 'Same email has another order' : '',
    notes ? 'See notes' : '',
    tooManyOfAColour(qty) ? 'More than one of a colour' : '',
    unknown.length ? 'Not counted (grid row not in sheet): ' + unknown.join(', ') : '',
    count === 0 && !notes && !unknown.length ? 'No hoodies chosen' : ''
  ].filter(Boolean).join('; ');

  const head = sheetHead();
  const values = [response.getTimestamp(), orderNo,
    asText(answer('name')), asText(email), asText(answer('mobile'))]
    .concat(qty, [count, asText(notes), false, false, check, asText(response.getId())]);
  sheet.getRange(row, 1, 1, values.length).setValues([values]);
  sheet.getRange(row, head.indexOf('Paid') + 1, 1, 2).insertCheckboxes();

  return {
    sheet: sheet, row: row, orderNo: orderNo, name: String(answer('name')).trim(),
    email: email, count: count, notes: notes,
    items: variants().map((v, i) => qty[i] ? v + ' × ' + qty[i] : '').filter(Boolean).concat(unknown)
  };
}

function sendConfirmation(o) {
  const body =
    o.name + ' 校友您好：\n\n' +
    (o.corrected ? '此電郵更正較早前發出的訂購確認，請以此電郵為準。\n\n' : '') +
    '多謝訂購 Hoodie！您的訂單編號是 ' + o.orderNo + '。\n\n' +
    '訂購款式：\n' + (o.items.length ? o.items.join('\n') : '（未有選擇）') + '\n' +
    '合共：' + o.count + ' 件\n' +
    '應付金額：AUD $' + o.count * CONFIG.payment.price + '\n' +
    (o.notes ? NOTES_TITLE + '：' + o.notes + '\n' : '') +
    '\n' + DELIVERY_TITLE + '：\n' + DELIVERY_TEXT + '\n\n' +
    PAYMENT_TITLE + '：\n' + paymentText().replace('（見確認電郵）', ' ' + o.orderNo + ' ') + '\n\n' +
    '如需更改訂單，請直接回覆此電郵，並註明訂單編號 ' + o.orderNo + '。\n\n' +
    datesText();
  try {
    MailApp.sendEmail(o.email,
      (TEST_MODE ? '[TEST] ' : '') + (o.corrected ? '更正：' : '') + 'Hoodie 訂購確認 ' + o.orderNo, body);
  } catch (err) {
    console.error('Confirmation email for ' + o.orderNo + ' not sent: ' + err);
    const cell = o.sheet.getRange(o.row, sheetHead().indexOf('Check') + 1);
    cell.setValue([cell.getValue(), 'Confirmation email not sent'].filter(Boolean).join('; '));
  }
}

const COLOUR_WORDS = [
  /oatmeal|燕麥/i,
  /navy|深藍|藍/i,
  /gunmetal|鐵灰|槍灰|灰/i
];
const CHINESE_NUMBERS = { '一': 1, '兩': 2, '二': 2, '三': 3 };

/**
 * Reads one line of a WhatsApp order list, such as "•  Rose: M; Oatmeal, 1件"
 * or "•  Leo: L； 每色一件". Returns null for lines that are not list entries.
 * qty is null when the size or colour cannot be worked out.
 */
function parseWhatsAppLine(line) {
  const m = String(line).trim().match(/^(?:[•·*\-–]|\d+[.)、])\s*([^:：]+)[:：]\s*(.*)$/);
  if (!m) return null;
  const name = m[1].trim();
  const rest = m[2].trim();

  const sizeMatch = rest.toUpperCase().match(/(?:^|[^A-Z])(XL|L|M)(?![A-Z])/);
  const size = sizeMatch ? sizeMatch[1] : null;
  const colours = /每色|各色|每款|each colou?r|all colou?rs/i.test(rest)
    ? CONFIG.colours.map((c, i) => i)
    : COLOUR_WORDS.map((re, i) => re.test(rest) ? i : -1).filter(i => i >= 0);
  const numMatch = rest.replace(/XL|[LM]/gi, ' ').match(/(\d+)|([一兩二三])\s*件/);
  const each = numMatch ? Number(numMatch[1]) || CHINESE_NUMBERS[numMatch[2]] : 1;

  if (!size || colours.length === 0 || !each) return { name, line: String(line).trim(), qty: null };
  const qty = variants().map(() => 0);
  colours.forEach(c => { qty[c * CONFIG.sizes.length + CONFIG.sizes.indexOf(size)] = each; });
  return { name, line: String(line).trim(), qty };
}

/**
 * Adds the orders pasted into the "WhatsApp paste" sheet to the Orders sheet.
 * Safe to run again after pasting a longer list: lines already imported are skipped.
 */
function importWhatsAppOrders() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const props = PropertiesService.getScriptProperties();
    const ss = SpreadsheetApp.openById(props.getProperty('sheetId'));
    const paste = whatsAppSheet(ss);
    const sheet = ss.getSheetByName('Orders');
    const head = sheetHead();
    const notesCol = head.indexOf('Notes / other quantities') + 1;

    const existing = sheet.getLastRow() > 1
      ? sheet.getRange(2, 1, sheet.getLastRow() - 1, notesCol).getValues() : [];
    const done = new Set(existing.map(r => String(r[notesCol - 1])));
    const names = existing.map(r => String(r[2]).trim().toLowerCase());

    const lines = paste.getLastRow() > 1
      ? paste.getRange(2, 1, paste.getLastRow() - 1, 1).getValues()
          .map(r => String(r[0])).join('\n').split('\n') : [];
    let added = 0, unread = 0;
    lines.forEach(line => {
      const order = parseWhatsAppLine(line);
      if (!order || done.has('WhatsApp: ' + order.line)) return;
      done.add('WhatsApp: ' + order.line);

      const qty = order.qty || variants().map(() => 0);
      const count = qty.reduce((a, b) => a + b, 0);
      const check = [
        names.includes(order.name.toLowerCase()) ? 'Same name has another order' : '',
        tooManyOfAColour(qty) ? 'More than one of a colour' : '',
        order.qty ? '' : 'Could not read size or colour: enter quantities by hand'
      ].filter(Boolean).join('; ');
      names.push(order.name.toLowerCase());

      const row = sheet.getLastRow() + 1;
      const values = [new Date(), nextOrderNo(props), asText(order.name), '', '']
        .concat(qty, [count, asText('WhatsApp: ' + order.line), false, false, check, '']);
      sheet.getRange(row, 1, 1, values.length).setValues([values]);
      sheet.getRange(row, head.indexOf('Paid') + 1, 1, 2).insertCheckboxes();
      added++;
      if (!order.qty) unread++;
    });
    Logger.log('Added ' + added + ' WhatsApp orders. ' + unread + ' need quantities entered by hand.');
  } finally {
    lock.releaseLock();
  }
}

function closeOrders() {
  const id = PropertiesService.getScriptProperties().getProperty('formId');
  FormApp.openById(id)
    .setCustomClosedFormMessage('Hoodie 訂購登記已於 ' + CONFIG.closesText + ' 截單。' +
      '貨到墨爾本日期：' + CONFIG.arrivalText + '。多謝支持！')
    .setAcceptingResponses(false);
}

/** Run after testing, so that createOrderForm() can be run again. */
function resetSetup() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('formId')) closeOrders();
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  props.deleteAllProperties();
}

/**
 * Run once after pasting new code over a live form, instead of resetSetup, so the
 * members' link keeps working. Safe to run more than once. See SETUP.md.
 */
function upgradeExistingForm() {
  const lock = LockService.getScriptLock();
  lock.waitLock(300000);
  try {
    const props = PropertiesService.getScriptProperties();
    if (!props.getProperty('formId')) throw new Error('No form set up yet: run createOrderForm instead.');
    const ctx = openAll();
    if (!ctx.ids.grid || !ctx.ids.notes || !ctx.ids.email) {
      throw new Error('This form was made by an older version without the colour/size grid. ' +
        'It cannot be upgraded: use resetSetup and createOrderForm (the link will change).');
    }
    const sheet = ctx.sheet;
    const head = sheetHead();

    // 1. Headings: everything up to Check must already match; add Response ID.
    const old = sheet.getRange(1, 1, 1, head.length).getValues()[0].map(String);
    head.slice(0, -1).forEach((h, i) => {
      if (old[i] !== h) {
        throw new Error('Orders column ' + columnLetter(i + 1) + ' is "' + old[i] + '", expected "' + h +
          '". The sheet does not match this code (colours or sizes changed?), so it was not upgraded.');
      }
    });
    sheet.getRange(1, head.length).setValue('Response ID').setFontWeight('bold');

    // 2. Fill in Response ID on earlier form orders, so addMissedOrders does not add them twice.
    //    Matched by email and submission time (within 2 seconds).
    const idCol = head.indexOf('Response ID') + 1;
    const last = sheet.getLastRow();
    const rows = last > 1 ? sheet.getRange(2, 1, last - 1, head.length).getValues() : [];
    const unused = ctx.form.getResponses().map(r => ({
      id: r.getId(),
      time: r.getTimestamp().getTime(),
      email: String((r.getResponseForItem(ctx.form.getItemById(ctx.ids.email)) || { getResponse: () => '' })
        .getResponse()).trim().toLowerCase()
    }));
    const used = new Set(rows.map(r => String(r[idCol - 1])).filter(Boolean));
    let filled = 0;
    const unmatched = [];
    rows.forEach((r, i) => {
      const notes = String(r[head.indexOf('Notes / other quantities')]);
      if (r[idCol - 1] || notes.indexOf('WhatsApp:') === 0 || !(r[0] instanceof Date)) return;
      const email = String(r[3]).trim().toLowerCase();
      const match = unused.find(u => !used.has(u.id) && u.email === email &&
        Math.abs(u.time - r[0].getTime()) < 2000);
      if (!match) { unmatched.push(r[1]); return; }
      used.add(match.id);
      sheet.getRange(i + 2, idCol).setValue(asText(match.id));
      filled++;
    });

    // 3. Order counter: carry on from the highest number already used.
    const highest = rows.reduce((max, r) => {
      const m = String(r[1]).match(/^HOODIE(\d+)$/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, Number(props.getProperty('lastOrder') || 0));
    props.setProperty('lastOrder', String(highest));

    // 4. Form: email check, "Clear selection" hint, colour × size grid, description, try-on details, size chart,
    //    delivery section, notes hint and bank details (replacing the old demo payment section).
    const form = ctx.form;
    // form.deleteItem() needs a plain Item (or an index), not a GridItem.
    const oldItem = form.getItemById(ctx.ids.grid);
    const isNewLayout = item => item.asGridItem().getRows().join('|') === CONFIG.colours.join('|');
    if (isNewLayout(oldItem)) {
      oldItem.asGridItem().setTitle(GRID_TITLE).setHelpText(GRID_HELP).setColumns(CONFIG.sizes);
    } else {
      // Old colour－size × quantity grid: replace it with colour × size. Deleting the old
      // grid deletes its answers in the form, so every response must already be in Orders.
      const missing = unused.filter(u => !used.has(u.id)).length;
      if (missing) {
        throw new Error(missing + ' form response(s) are not in Orders yet. Run addMissedOrders, ' +
          'then run upgradeExistingForm again. (Nothing on the form was changed.)');
      }
      // Reuse a colour × size grid left by an earlier run that stopped part-way.
      const leftover = form.getItems(FormApp.ItemType.GRID)
        .filter(item => item.getId() !== oldItem.getId() && isNewLayout(item));
      leftover.slice(1).forEach(item => form.deleteItem(item));
      const newItem = leftover.length ? leftover[0] : form.getItemById(addGrid(form).getId());
      newItem.asGridItem().setTitle(GRID_TITLE).setHelpText(GRID_HELP).setColumns(CONFIG.sizes);
      form.moveItem(newItem.getIndex(), oldItem.getIndex());
      form.deleteItem(oldItem);
      ctx.ids.grid = newItem.getId();
      props.setProperty('ids', JSON.stringify(ctx.ids));
    }
    setUpEmailItem(form.getItemById(ctx.ids.email).asTextItem());
    form.setDescription(description());
    const notesItem = form.getItemById(ctx.ids.notes);
    notesItem.asParagraphTextItem().setTitle(NOTES_TITLE).setHelpText(NOTES_HELP);
    let hasDelivery = false, hasSize = false, hasPayment = false;
    form.getItems(FormApp.ItemType.SECTION_HEADER).forEach(item => {
      const title = item.getTitle();
      if (title.indexOf('試身安排') === 0) {
        item.asSectionHeaderItem().setTitle(TRY_ON_TITLE).setHelpText(tryOnText());
      } else if (title.indexOf('付款及確認訂單') === 0) {
        form.deleteItem(item);  // old demo payment section
      } else if (title.indexOf(PAYMENT_TITLE) === 0) {
        item.asSectionHeaderItem()
          .setTitle(PAYMENT_TITLE)
          .setHelpText(paymentText());
        hasPayment = true;
      } else if (title === DELIVERY_TITLE) {
        item.asSectionHeaderItem().setHelpText(DELIVERY_TEXT);
        hasDelivery = true;
      } else if (title === SIZE_TITLE) {
        item.asSectionHeaderItem().setHelpText(SIZE_TEXT);
        hasSize = true;
      }
    });
    if (!hasDelivery) {
      const delivery = form.addSectionHeaderItem().setTitle(DELIVERY_TITLE).setHelpText(DELIVERY_TEXT);
      form.moveItem(delivery.getIndex(), notesItem.getIndex());
    }
    if (!hasPayment) {
      form.addSectionHeaderItem()
        .setTitle(PAYMENT_TITLE)
        .setHelpText(paymentText());
    }
    if (!hasSize) {
      const size = form.addSectionHeaderItem().setTitle(SIZE_TITLE).setHelpText(SIZE_TEXT);
      form.moveItem(size.getIndex(), form.getItemById(ctx.ids.grid).getIndex());
    }

    // 5. WhatsApp paste tab, if the sheet was made before it existed.
    whatsAppSheet(SpreadsheetApp.openById(props.getProperty('sheetId')));

    // 6. Asks for the email permission now, rather than failing inside a member's submission.
    const quota = MailApp.getRemainingDailyQuota();

    Logger.log('Upgraded. Next order number: HOODIE' + String(highest + 1).padStart(3, '0') + '. ' +
      'Response IDs filled in: ' + filled + '. Emails left today: ' + quota + '.' +
      (unmatched.length ? ' Not matched to a form response: ' + unmatched.join(', ') +
        '. If addMissedOrders later adds a copy of one of these, delete the copy.' : ''));
  } finally {
    lock.releaseLock();
  }
}
