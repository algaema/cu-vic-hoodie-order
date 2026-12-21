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
   and allow the permissions.
4. The log shows the form's edit link, the members' link and the order spreadsheet.
   If the edit page has a **Publish** button, click it.
5. Submit these from the members' link, using your own email:

| # | Quantities in the grid | 備註／其他數量 |
|---|---|---|
| 1 | Navy M: 1 | (blank) |
| 2 | Oatmeal XL: 2, Gunmetal L: 1 | (blank) |
| 3 | (none) | 試身後再決定 |

6. Check:
   - The three pictures show, each under the right colour.
   - The try-on notice (for alumni who missed the BBQ) shows before the grid.
   - `Orders` has HOODIE001 to 003. Orders 2 and 3 are flagged "Same email".
   - `Supplier summary`: Ordered total is 4, Paid is 0. Tick **Paid** on order 2: Paid is 3.
7. Run `closeOrders`, reload the members' link and check that it shows the closed notice.

If something fails, open **Executions** (left menu) and copy the error message.

## Go live
1. Run `resetSetup`. Delete the test form and spreadsheet in Google Drive.
2. Set `TEST_MODE = false` and fill in `CONFIG.tryOn` (date 26 or 27 Dec, time, place)
   and `CONFIG.payment` (price, bank details, email, WhatsApp). Save.
3. Run `createOrderForm`, publish, and share the members' link.

## Changing something
Small wording changes: edit the form directly. To rebuild it, run `resetSetup`, delete the
old form and spreadsheet, change `CONFIG`, and run `createOrderForm` again (the members'
link changes).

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
- Look at any row flagged in **Check**, and read **Notes / other quantities**: those are
  not counted in `Supplier summary`.
- After closing, order from the **Paid** column of `Supplier summary`.
- Tick **Handed over** as hoodies go out.
