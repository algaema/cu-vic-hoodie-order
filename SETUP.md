# Hoodie pre-order form: testing and setup

The script builds its own new form. It does not change the committee's existing form.

## Test (practice form; nothing to fill in)
First upload the three files in `images/` to the same account's Google Drive, keeping their
names. Keep only one copy of each.

1. Sign in to the association's Google account and open https://script.google.com.
2. New project. Replace the code with the contents of `order-form.gs`. Save.
3. Check `TEST_MODE = true`. Choose `createOrderForm` next to **Run**, click **Run**,
   and allow the permissions.
4. The log shows the form's edit link, the members' link and the order spreadsheet.
   If the edit page has a **Publish** button, click it.
5. Submit these from the members' link, using your own email:

| # | Hoodie 1 | Hoodie 2 | Receive by | Expected total ($30 each, dummy $1 postage) |
|---|---|---|---|---|
| 1 | Navy S | (blank) | Event | $30 |
| 2 | Light grey M | Charcoal L | Mail | $61 |
| 3 | Navy L | Navy L | Event | $60 |

6. Check:
   - The three pictures show, each under the right colour.
   - Only the mail order asks for an address.
   - Each submission brings a `[TEST]` email with both languages (check spam).
   - `Orders` has HOODIE001 to 003, and orders 2 and 3 are flagged "Same email".
   - `Supplier summary`: Ordered total is 5, Paid is 0. Tick **Paid** on order 2: Paid is 2.
7. Run `closeOrders`, reload the members' link and check that it shows the closed notice.

If something fails, open **Executions** (left menu) and copy the error message.

## Go live
1. Run `resetSetup`. Delete the test form and spreadsheet in Google Drive.
2. Set `TEST_MODE = false` and fill in postage fees, bank details, contact email,
   size chart and closing date (both languages). Save.
3. Run `createOrderForm`, add the size chart image, publish, and share the
   members' link.

## Running the orders
- When money arrives, match the reference and tick **Paid**.
- Look at any row flagged in **Check**: the two-hoodie limit applies to each submission,
  so someone could submit twice.
- After closing, order from the **Paid** column of `Supplier summary`.
- Tick **Handed over / sent** as hoodies go out.
- A free Google account can email about 100 recipients a day.
