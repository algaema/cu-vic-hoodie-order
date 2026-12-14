/**
 * Hoodie pre-order form for the CUHK Alumni Association (Victoria).
 * Bilingual: Traditional Chinese and English.
 * Fill in CONFIG, then run createOrderForm() once. See SETUP.md.
 */
// true = practice run with dummy postage and bank details. Set to false for the real form.
const TEST_MODE = true;

const CONFIG = {
  colours: ['深藍色 Navy', '淺灰色 Light grey', '深灰色 Charcoal'],
  sizes: ['M', 'L', 'XL'],
  price: 30,                      // AUD per hoodie
  // Example pictures, in the same order as colours. Upload these files to Google Drive first.
  images: ['hoodie-navy.jpg', 'hoodie-light-grey.jpg', 'hoodie-charcoal.jpg'],
  // Mailing fee per order, for 1 or 2 hoodies.
  postage: [
    { upTo: 1, fee: 0 },
    { upTo: 2, fee: 0 }
  ],
  // Orders close at this time. +11:00 is Melbourne daylight time; use +10:00 from 4 April 2027.
  closes: '2027-02-28T23:59:00+11:00',
  closesText: '28 February 2027',
  closesTextZh: '2027年2月28日',
  eta: 'end of April 2027 (tentative)',
  etaZh: '2027年4月底（暫定）',
  bank: 'TBD account name, BSB, account number or PayID',
  contactEmail: 'TBD@example.com',
  // Garment measured flat, in cm.
  sizeChart: [
    '（衣服平放量度，厘米 garment measured flat, cm）M / L / XL',
    '後中身長 Back length: 68 / 70 / 72',
    '胸寬 Chest width: 58 / 60 / 62',
    '下擺 Hem width: 45 / 47 / 49',
    '肩寬 Shoulder: 54.5 / 56.5 / 58.5',
    '袖長 Sleeve length: 54.5 / 56.5 / 58.5',
    '袖肥 Upper sleeve: 22.5 / 23.5 / 24.5',
    '袖口 Cuff: 9.5 / 10 / 10.5',
    '領寬 Neck width: 23.5 / 24.5 / 25.5',
    '前領深 Front neck drop: 10 / 10.5 / 11',
    '後領深 Back neck drop: 2 / 2 / 2',
    '帽高 Hood height: 38.5 / 39 / 39.5',
    '帽寬 Hood width: 28.5 / 29 / 29.5'
  ].join('\n')
};

if (TEST_MODE) {
  CONFIG.postage.forEach(p => p.fee = 1);
  CONFIG.bank = 'TEST ONLY 測試，請勿付款';
}

const PICKUP = '於校友活動領取（免費） Collect at an alumni event (free)';
const MAIL = '郵寄（另收郵費） Mail it to me (extra cost)';

const HEAD = ['Submitted', 'Order no', 'Name', 'Email', 'Mobile', 'Graduation year / college'];

function variants() {
  const out = [];
  CONFIG.colours.forEach(c => CONFIG.sizes.forEach(s => out.push(c + ' - ' + s)));
  return out;
}

function checkConfig() {
  if (TEST_MODE) CONFIG.contactEmail = Session.getEffectiveUser().getEmail();
  const text = [CONFIG.bank, CONFIG.contactEmail, CONFIG.sizeChart].join();
  if (text.indexOf('TBD') > -1 || CONFIG.price <= 0 || CONFIG.postage.some(p => p.fee <= 0)) {
    throw new Error('Fill in every TBD, the price and the postage fees in CONFIG first.');
  }
  if (new Date(CONFIG.closes) <= new Date()) throw new Error('The closing date is in the past.');
}

function postageFor(qty) {
  return CONFIG.postage.find(p => qty <= p.upTo).fee;
}

/** Reads the pictures from Google Drive, so a missing file stops the run early. */
function loadImages() {
  return CONFIG.images.map(name => {
    const files = DriveApp.getFilesByName(name);
    if (!files.hasNext()) throw new Error('Upload ' + name + ' to Google Drive first.');
    return files.next().getBlob();
  });
}

function createOrderForm() {
  checkConfig();
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('formId')) {
    throw new Error('A form was already created. See SETUP.md, "Changing something".');
  }

  const images = loadImages();
  const form = FormApp.create((TEST_MODE ? '[TEST] ' : '') + '中大校友衞衣預訂 CUHK Alumni Hoodie Pre-order');
  const postageZh = CONFIG.postage
    .map(p => p.upTo + '件：$' + p.fee).join('；');
  const postageEn = CONFIG.postage
    .map(p => p.upTo + ' hoodie(s): $' + p.fee).join('; ');
  form.setDescription(
    '香港中文大學澳洲維省校友會\n' +
    '價錢：每件 $' + CONFIG.price + ' 澳元（每人最多兩件）\n' +
    '截止日期：' + CONFIG.closesTextZh + '\n' +
    '預計到貨：' + CONFIG.etaZh + '\n' +
    '可於校友活動免費領取，或郵寄（每張訂單另收郵費，' + postageZh + '）。\n' +
    '閣下資料只用於處理是次訂單。查詢：' + CONFIG.contactEmail + '\n\n' +
    'CUHK Alumni Association, Victoria\n' +
    'Price: $' + CONFIG.price + ' AUD per hoodie (maximum two per person)\n' +
    'Orders close: ' + CONFIG.closesText + '\n' +
    'Expected arrival: ' + CONFIG.eta + '\n' +
    'Collect free at an alumni event, or have it mailed (extra cost per order, ' + postageEn + ').\n' +
    'Your details are used only for this order. Questions: ' + CONFIG.contactEmail + '\n\n' +
    '尺碼表 Size guide\n' + CONFIG.sizeChart
  );
  form.setConfirmationMessage(
    '多謝訂購。總金額及付款資料將電郵給您；如一小時內未收到，請查看垃圾郵件或聯絡 ' +
    CONFIG.contactEmail + '。\n' +
    'Thank you. Check your email for your total and payment details. ' +
    'If it has not arrived within an hour, check spam or contact ' + CONFIG.contactEmail + '.'
  );

  images.forEach((blob, i) => {
    form.addImageItem()
      .setTitle(CONFIG.colours[i] + '（示意圖 Example only）')
      .setImage(blob);
  });

  const ids = {};
  const text = (key, title, required) => {
    const item = form.addTextItem().setTitle(title).setRequired(required);
    ids[key] = item.getId();
    return item;
  };
  text('name', '姓名 Full name', true);
  text('email', '電郵 Email', true)
    .setValidation(FormApp.createTextValidation()
      .setHelpText('請輸入有效電郵 Please enter a valid email address')
      .requireTextIsEmail().build());
  text('mobile', '手提電話 Mobile number', true);
  text('year', '畢業年份及書院（選填） Graduation year and college (optional)', false);

  ids.hoodie1 = form.addListItem()
    .setTitle('第一件：顏色及尺碼 Hoodie 1: colour and size')
    .setChoiceValues(variants())
    .setRequired(true)
    .getId();
  ids.hoodie2 = form.addListItem()
    .setTitle('第二件（選填） Hoodie 2 (optional)')
    .setHelpText('只訂一件請留空。Leave blank if you want only one.')
    .setChoiceValues(variants())
    .getId();

  const method = form.addMultipleChoiceItem()
    .setTitle('領取方式 How would you like to receive your order?')
    .setRequired(true);
  ids.method = method.getId();

  const addressPage = form.addPageBreakItem().setTitle('郵寄地址 Mailing address');
  ids.address = form.addParagraphTextItem()
    .setTitle('郵寄地址（只限澳洲） Mailing address (within Australia)')
    .setRequired(true)
    .getId();

  const confirmPage = form.addPageBreakItem().setTitle('付款及確認 Payment and confirmation');
  form.addCheckboxItem()
    .setTitle('請確認 Please confirm')
    .setChoiceValues([
      '本人會以銀行轉賬付款，並以電郵所示的訂單編號作參考。' +
      '本人明白截止日期後不能更改訂單，到貨日期為暫定。\n' +
      'I will pay by bank transfer using the order number emailed to me. ' +
      'I understand orders cannot be changed after the closing date, ' +
      'and the arrival date is tentative.'
    ])
    .setRequired(true);

  method.setChoices([
    method.createChoice(PICKUP, confirmPage),
    method.createChoice(MAIL, addressPage)
  ]);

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
  const head = HEAD.concat(variants(), [
    'Hoodies', 'Delivery', 'Address', 'Hoodie cost', 'Postage', 'Total AUD',
    'Paid', 'Handed over / sent', 'Check'
  ]);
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
  summary.getRange('A1:C1').setFontWeight('bold');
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
  lock.waitLock(30000);
  try {
    const props = PropertiesService.getScriptProperties();
    const ids = JSON.parse(props.getProperty('ids'));
    const form = FormApp.openById(props.getProperty('formId'));
    const answer = key => {
      const r = e.response.getResponseForItem(form.getItemById(ids[key]));
      return r ? r.getResponse() : '';
    };

    const picked = [answer('hoodie1'), answer('hoodie2')];
    const qty = variants().map(v => picked.filter(x => x === v).length);
    const count = qty.reduce((a, b) => a + b, 0);
    const mail = answer('method') === MAIL;
    const cost = count * CONFIG.price;
    const postage = mail ? postageFor(count) : 0;

    const sheet = SpreadsheetApp.openById(props.getProperty('sheetId')).getSheetByName('Orders');
    const row = sheet.getLastRow() + 1;
    const orderNo = 'HOODIE' + String(row - 1).padStart(3, '0');
    const email = String(answer('email')).toLowerCase();
    const repeat = row > 2 && sheet.getRange(2, 4, row - 2, 1).getValues()
      .some(r => String(r[0]).toLowerCase() === email);
    const values = [e.response.getTimestamp(), orderNo]
      .concat(['name', 'email', 'mobile', 'year'].map(k => asText(answer(k))))
      .concat(qty, [
        count, mail ? 'Mail' : 'Event pickup', asText(mail ? answer('address') : ''),
        cost, postage, cost + postage, false, false,
        repeat ? 'Same email has another order' : ''
      ]);
    sheet.getRange(row, 1, 1, values.length).setValues([values]);
    sheet.getRange(row, values.length - 2, 1, 2).insertCheckboxes();

    sendConfirmation(answer, orderNo, qty, mail, postage, cost + postage);
  } finally {
    lock.releaseLock();
  }
}

function sendConfirmation(answer, orderNo, qty, mail, postage, total) {
  const lines = variants()
    .map((v, i) => qty[i] ? '  ' + qty[i] + ' x ' + v : null)
    .filter(Boolean);
  const name = answer('name');
  const list = lines.join('\n');
  const zh = name + '：\n\n' +
      '我們已收到您的訂單 ' + orderNo + '：\n' + list + '\n\n' +
      (mail ? '郵寄地址：\n' + answer('address') + '\n郵費：$' + postage + '\n'
            : '領取方式：校友活動領取（詳情將另行電郵通知）\n') +
      '總金額：$' + total + ' 澳元\n\n' +
      '請於 ' + CONFIG.closesTextZh + ' 或之前轉賬至：\n' + CONFIG.bank + '\n' +
      '付款參考編號：' + orderNo + '\n\n' +
      '收到款項後訂單方作實。預計到貨：' + CONFIG.etaZh + '。\n' +
      '查詢：' + CONFIG.contactEmail;
  const en = 'Dear ' + name + ',\n\n' +
      'We have received your order ' + orderNo + ':\n' + list + '\n\n' +
      (mail ? 'Mailed to:\n' + answer('address') + '\nPostage: $' + postage + '\n'
            : 'Collection: at an alumni event (we will email you the details).\n') +
      'Total: $' + total + ' AUD\n\n' +
      'Please pay by ' + CONFIG.closesText + ' to:\n' + CONFIG.bank + '\n' +
      'Payment reference: ' + orderNo + '\n\n' +
      'Your order is confirmed once payment is received. Expected arrival: ' + CONFIG.eta + '.\n' +
      'Questions: ' + CONFIG.contactEmail;
  const body = zh + '\n\n----------\n\n' + en;

  MailApp.sendEmail({
    to: answer('email'),
    replyTo: CONFIG.contactEmail,
    name: '中大校友會 CUHK Alumni Association',
    subject: (TEST_MODE ? '[TEST] ' : '') + '衞衣訂單 Hoodie order ' + orderNo,
    body: body
  });
}

function closeOrders() {
  const id = PropertiesService.getScriptProperties().getProperty('formId');
  FormApp.openById(id)
    .setCustomClosedFormMessage('衞衣訂購已截止。查詢：' + CONFIG.contactEmail + '\n' +
      'Hoodie orders have closed. Contact ' + CONFIG.contactEmail + '.')
    .setAcceptingResponses(false);
}

/** Run after testing, so that createOrderForm() can be run again. */
function resetSetup() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('formId')) closeOrders();
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  props.deleteAllProperties();
}
