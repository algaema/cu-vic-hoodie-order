# Hoodie order form: testing and setup

The script builds a new form laid out like the committee's Google Form
(香港中文大學校友 Hoodie 訂購登記). It does not change that existing form.
Colours: Oatmeal / Navy / Gunmetal. Sizes: M / L / XL. Orders close 10 January 2027.

## Pictures
Upload one picture per colour to the same account's Google Drive, with exactly these names
(keep only one copy of each):
`hoodie-oatmeal.jpg`, `hoodie-navy.jpg`, `hoodie-gunmetal.jpg`.
All three are in `images/`.

## Test (practice form)
1. Sign in to the association's Google account and open https://script.google.com.
2. New project. Replace the code with the contents of `order-form.gs`. Save.
3. Check `TEST_MODE = true`. Choose `createOrderForm` next to **Run**, click **Run**,
   and allow the permissions (these include sending email, for the confirmation emails).
4. The log shows the form's edit link, the members' link and the order spreadsheet.
   If the edit page has a **Publish** button, click it.
5. Submit these from the members' link, using your own email:

| # | Sizes ticked in the grid | 備註 |
|---|---|---|
| 1 | Navy: M | (blank) |
| 2 | Oatmeal: L, Navy: L, Gunmetal: L | (blank) |
| 3 | (none) | 試身後再決定 |

6. Check:
   - The three pictures show, each under the right colour.
   - The try-on notice (26-27/12, 12 - 4 pm, 22 Wares Avenue, Preston, or text 0433 66 28 00)
     and then 尺寸表 (M/L/XL, in cm) show before the grid, and 取送方式 shows just before
     備註.
   - 付款資料 is last, with the price (AUD $30) and the association's bank account
     (BSB 033-385, Account 988 275).
   - Typing an address without "@" in 聯絡電郵 is refused.
   - The grid has one row per colour and the columns M, L, XL. Each row takes only one tick,
     so nobody can order two of the same colour.
   - `Orders` has HOODIE001 to 003. Orders 2 and 3 are flagged "Same email", and order 3
     is also flagged "See notes".
   - `Supplier summary`: Ordered total is 4, Paid is 0. Tick **Paid** on order 2: Paid is 3.
7. Check the confirmation emails: see **Email test** below.
8. Run `closeOrders`, reload the members' link and check that it shows the closed notice.

### Email test
`TEST_MODE = true` still sends the emails; only the subject starts with `[TEST]`. They are
sent from the Google account that runs the script, and replies go back to it.

1. In the inbox you used in step 5, find three emails titled
   `[TEST] Hoodie 訂購確認 HOODIE001` to `003`. If they are missing, look in Spam, then in
   **Executions** for an error, and in `Orders` for "Confirmation email not sent" in **Check**.
2. Each email should show:

| Email | 訂購數量 | 合共 | 應付金額 |
|---|---|---|---|
| HOODIE001 | 深藍色 Navy－M × 1 | 1 件 | AUD $30 |
| HOODIE002 | 燕麥色 Oatmeal－L × 1, 深藍色 Navy－L × 1, 鐵灰色 Gunmetal－L × 1 | 3 件 | AUD $90 |
| HOODIE003 | （未有選擇）, and 備註：試身後再決定 | 0 件 | AUD $0 |

3. In every email, check:
   - 取送方式 (自取 recommended, Aus Post at own cost).
   - 付款資料: AUD $30 each, CUHK Alumni Association of Australia - Victoria,
     BSB 033-385, Account 988 275.
   - The payment note asks for **that email's own** order number, e.g.
     "請在付款備註填寫訂單編號 HOODIE002 及姓名".
   - 截單日期 2027年1月10日 and 貨到墨爾本日期 大約2027年3月30日前後 at the end.
4. Reply to one of the emails and check that the reply arrives in the association's inbox
   (members are told to reply to change an order).
5. Test recovering a lost order: in `Orders`, delete the HOODIE001 row. Run
   `addMissedOrders`. The log says "Added 1 missed order(s): HOODIE004", `Orders` has a
   new HOODIE004 row for Navy M, and a new `[TEST] Hoodie 訂購確認 HOODIE004` email arrives.
   (The number is new because numbers are never reused.)
6. Test a corrected email: in the HOODIE002 row, change Gunmetal－L to 0 and type `resend`
   in its **Check** cell. Run `resendConfirmations`. **Hoodies** becomes 2, Check says
   "Corrected email sent", and a `[TEST] 更正：Hoodie 訂購確認 HOODIE002` email arrives
   showing 2 件, AUD $60.

To send to more than one inbox, submit again using a second email address: that order is
not flagged "Same email".

If something fails, open **Executions** (left menu) and copy the error message.

## Go live
1. Run `resetSetup`. Delete the test form and spreadsheet in Google Drive.
2. Set `TEST_MODE = false` and check `CONFIG.tryOn` (date, time, place, contact number). Save.
   Price (AUD $30) and bank details are in `CONFIG.payment`.
3. Run `createOrderForm`, publish, and share the members' link.

## Changing something
Small wording changes: edit the form directly. Do not rename, add or remove rows in the
colour/size grid: answers are matched to the spreadsheet by row name, and a row the
spreadsheet does not know is flagged in **Check** and not counted. To rebuild it, run `resetSetup`, delete the
old form and spreadsheet, change `CONFIG`, and run `createOrderForm` again (the members'
link changes).

## Updating the script while the form is live
`resetSetup` closes the form, so the members' link stops taking orders. To update the code
and keep the same link:
1. Replace the code with the new `order-form.gs`. Keep `TEST_MODE` and `CONFIG` as they were. Save.
2. Choose `upgradeExistingForm`, click **Run**, and allow the new permission (sending email).
3. Read the log. It shows the next order number and any rows it could not match to a form
   response.

It adds the **Response ID** column, carries the order numbers on from the highest one used,
updates the form (email check, "Clear selection" hint, colour × size grid, description, try-on details, 尺寸表, 取送方式
section, Aus Post hint on 備註, and the 付款資料 bank details in place of the old demo payment section), and adds the `WhatsApp paste`
tab if it is missing. Running it again does no harm. It stops without changing anything if
the colours or sizes in `CONFIG` no longer match the spreadsheet's columns.

If the form still has the old grid (rows like 深藍色 Navy－L, columns 1／2／3), it is
replaced by the colour × size grid. The old grid's answers are deleted with it, so the
upgrade first checks that every form response is already in `Orders`; if not, it stops
and asks you to run `addMissedOrders` first.

## WhatsApp orders (接龍)
1. Copy the whole 接龍 message from WhatsApp.
2. In the order spreadsheet, open the `WhatsApp paste` tab, click A2 and paste.
3. In the script editor, run `importWhatsAppOrders`.

Each line that starts with `•`, `-`, `*` or a number is added to `Orders` with its own
order number. The original line is kept in **Notes / other quantities**, starting
`WhatsApp:`. Examples it reads:
- `Rose: M; Oatmeal, 1件` → Oatmeal M x1
- `Leo: L； 每色一件` → one each of Oatmeal, Navy and Gunmetal in L
- `Bob: XL 深藍 兩件` → Navy XL x2

If a line has no size (M/L/XL) or no colour, it is still added with zero quantities and
flagged in **Check**: type in the quantities by hand. A name that already has an order is
flagged too. When the list grows, paste the whole list again and rerun: lines already
imported are skipped. A line someone edited counts as new, so look out for the
"Same name" flag and delete the old row.

## Running the orders
- When money arrives, tick **Paid**.
- Members are asked to put their order number (from the confirmation email) in the
  transfer description, so you can match each payment to its row.
- Look at any row flagged in **Check**, and read **Notes / other quantities**: those are
  not counted in `Supplier summary`.
- If **Executions** shows a failed `onOrder` (e.g. "was not recorded"), run
  `addMissedOrders`. It adds every form response that is not yet in `Orders` and emails
  those members. Leave the **Response ID** column alone; it is how this works.
- Deleting a row in `Orders` is fine: order numbers are never reused.
- To correct an order and email the member again: fix the numbers in its row, type `resend`
  in its **Check** cell, and run `resendConfirmations`. It recalculates **Hoodies**, sends a
  "更正：" email with the corrected order and amount, and writes "Corrected email sent" in
  Check. You can mark several rows and send them all in one run.
- A row flagged "More than one of a colour" came from WhatsApp or the old grid: check with
  the member, since each colour is limited to one.
- After closing, order from the **Paid** column of `Supplier summary`.
- Tick **Handed over** as hoodies go out.
