---
title: "How Does a Won Deal Become an Invoice? An n8n Guide"
description: "A step-by-step n8n guide to turning B2B Closed Won deals into e-invoice drafts, covering CRM setup, data mapping and error handling."
date: "2026-12-25"
category: "Automation"
image: "https://images.pexels.com/photos/6814352/pexels-photo-6814352.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "How Does a Won Deal Become an Invoice? An n8n Guide"
alt: "kazanilan-firsat-faturaya-n8n-otomasyon"
---

The most reliable way to turn a won deal into an invoice is to build an n8n workflow triggered when a deal's status in your CRM changes to "Closed Won." The workflow pulls customer and product data from the CRM, checks for missing or incorrect fields, and determines whether an e-Fatura or an e-Arşiv invoice is required. It then creates a draft in your accounting or e-invoicing software and writes the invoice number back to the CRM. Set up correctly, it cuts the time between a sales rep saying "the deal is done" and the customer receiving the invoice from days to minutes. It also largely eliminates the back-and-forth emails between sales and accounting.

In this guide, we walk through how a B2B SME using HubSpot, Pipedrive or Zoho can build this workflow step by step. We cover the required CRM fields, n8n nodes, VAT calculation, the approval step, error handling and costs, all with concrete examples. The goal is to make invoicing a natural extension of the sales process.

## Why does manual invoicing quietly cost you money?

In most SMEs, turning a won deal into an invoice goes like this: The sales rep marks the deal as "Closed Won" in the CRM. They send accounting an email or a WhatsApp message. The accounting team asks for the customer's tax ID, address and the agreed price. The rep tracks down the quote file and forwards it. Finally, someone enters all this information into the accounting software by hand.

There are plenty of places where this chain can break:

- **Delays:** A rep rushing to their next meeting may forget to notify accounting. The invoice may not go out for several days, sometimes not until the end of the month. A late invoice means the payment term starts late, and collection is pushed back.
- **Data errors:** The quote included a 15% discount, but it never made it into the information sent to accounting. Or the tax office is entered incorrectly, and the invoice has to be cancelled and reissued.
- **Duplicate entries:** Both the rep and the sales manager notify accounting about the same deal, and two invoices are issued.
- **Lack of visibility:** The sales team doesn't know whether the invoice has been issued. When the customer asks, "Where's our invoice?", nobody can give a clear answer.
- **Commission and reporting chaos:** Sales bonuses are usually calculated on invoiced or collected amounts. When CRM and accounting data don't match, your [sales commission plan](/blog/b2b-sales-commission-plan-guide) becomes a point of contention every month.

None of these problems looks big on its own. But for a team closing dozens of deals a month, the combined effect directly disrupts cash flow.

## What does the automated workflow look like end to end?

Before getting into the setup details, let's look at the big picture. A typical "deal-to-invoice" n8n workflow consists of the following stages:

1. **Trigger:** A deal's stage in the CRM changes to "Closed Won."
2. **Data collection:** The deal, associated company, contact and line items are pulled from the CRM API.
3. **Validation:** Required fields such as tax ID, address, line items and amount are checked.
4. **Taxpayer type check:** The workflow routes the invoice as an e-Fatura if the customer is registered for e-Fatura, or as an e-Arşiv invoice if not.
5. **Calculation:** Line items, discounts, VAT and any currency conversion are calculated.
6. **Draft creation:** A draft invoice is created in your accounting or e-invoicing software (via your e-invoice provider's API).
7. **Approval:** For amounts above a certain threshold or for first-time customers, approval is obtained from the finance lead.
8. **Finalization and write-back:** The invoice is officially issued. The invoice number, date and PDF link are written to the deal in the CRM.
9. **Notification and follow-up:** The sales team gets a Slack/Teams notification, the invoice is sent to the customer, and a payment check is scheduled for the due date.

This workflow is a natural continuation of your quoting process. If you've already automated your quotes (as described in [our guide to automating the B2B quoting process with n8n](/blog/automate-b2b-quote-process-n8n)), the line items from the quote can flow straight into the invoice, and no data ever has to be re-entered by hand.

## What data should be ready in the CRM before you start?

An automation is only as good as the data it runs on. To issue an invoice, at a minimum the following fields should exist in your CRM and be mandatory.

**At the Company/Organization level:**

- Official legal name (the name on the tax certificate, not the brand name)
- Tax identification number (VKN, 10 digits) or, for sole proprietorships, the national ID number (TCKN, 11 digits)
- Tax office
- Billing address (province, district, full address)
- Billing email address (usually the accounting department)
- e-Fatura registration status (can be populated by the automation)

**At the Deal level:**

- Product/service line items, unit price and quantity
- Line-level or overall discount rate
- VAT rate (may differ by line item)
- Currency (TRY, USD, EUR)
- Payment terms (e.g., 30 days)
- Billing type: one-time, monthly subscription, installments
- Purchase order number, if any (the customer's PO number)

A practical tip: Make these fields mandatory for moving a deal to the "Closed Won" stage. You can define stage-based required properties in HubSpot, required fields in Pipedrive, and similar validation rules in Zoho. That way, a rep can't mark a deal as won without entering a tax ID, and the missing-data problem is solved before it ever reaches the automation.

If your existing CRM data is messy, we recommend a cleanup pass before building the automation. Ensuring that company names and tax IDs are consistent across company records will significantly reduce your error rate down the line.

## How do you build the workflow in n8n step by step?

The steps below use HubSpot as the example. The logic is the same for Pipedrive and Zoho; only the node names and field names differ.

### 1. Trigger: Start the workflow when a deal is won

There are two main options in n8n:

- **CRM trigger node:** You can use HubSpot Trigger, Pipedrive Trigger, or webhook-based triggers for Zoho CRM. In HubSpot, you listen for the "deal property change" event and monitor the `dealstage` field.
- **Webhook node + CRM workflow:** In your CRM's own automation tool, you define a rule like "when the stage becomes Closed Won, POST to this URL." On the n8n side, a Webhook node receives the request. This approach is generally more controlled, because the filtering happens on the CRM side.

Immediately after the trigger, add an **IF node** to confirm that the stage really is "Closed Won." Some CRMs also send events when a stage is reverted or when another field changes. This filter prevents unnecessary runs.

### 2. Data collection: Pull the deal, company and line items

The trigger usually sends only the deal ID and a few basic fields. Use a sequence of HTTP Request or CRM nodes to gather all the data needed for the invoice:

- Deal details (amount, currency, payment terms, billing type)
- The company record associated with the deal (legal name, VKN, tax office, address)
- The line items associated with the deal
- The contact or accounting email the invoice should be sent to

At this stage, combining all the data into a single JSON object with a **Merge node** simplifies the subsequent steps.

### 3. Validation: Catch missing or incorrect fields

Even if you've defined required fields in the CRM, a second layer of checks is essential. You can run the following checks with a **Code node**:

- Is the VKN 10 digits, or the TCKN 11 digits?
- Are the billing address and tax office filled in?
- Is there at least one line item, and is the total amount greater than zero?
- Does the sum of the line items match the deal amount?

If any check fails, stop the workflow. Send the relevant sales rep a message via Slack or email saying something like "The tax ID is missing on this deal; invoicing is on hold," and tag the deal in the CRM with "Billing Status: Missing Data." We covered how to design these kinds of internal notification flows in detail in [our guide to automating B2B sales team communication with n8n](https://cornergroup.co/blog/n8n-ile-b2b-satis-ekibi-i-letisiminde-otomasyon-verimlilik-rehberi).

### 4. Taxpayer type: e-Fatura or e-Arşiv?

In Turkey, if the buyer is registered in the e-Fatura system, an e-Fatura is issued; if not, an e-Arşiv invoice is issued. Most private e-invoice providers and accounting software offer an API for checking whether a given VKN is registered for e-Fatura. Some perform this check automatically when the invoice is created.

There are two possible approaches on the n8n side:

- Call the provider's taxpayer lookup endpoint with an HTTP Request and split the result into two branches with a **Switch node**
- Write the lookup result to the company record in the CRM so it doesn't need to be queried again for future invoices (with periodic updates)

Both the customer's e-Fatura alias (mailbox) and the correct scenario (basic/commercial) must be sent in the format your provider expects. Since these details vary from provider to provider, rely on your own provider's API documentation.

### 5. Calculation: Line items, discounts and VAT

Let's work through a concrete example. Say a B2B software company has closed the following deal:

- Annual license: 1 × 90,000 TL
- Setup and integration service: 1 × 25,000 TL
- Training: 2 days × 7,500 TL
- 10% discount on the entire deal

The calculation works out as follows:

- Subtotal: 90,000 + 25,000 + 15,000 = **130,000 TL**
- Discount (10%): **13,000 TL**
- Taxable amount: **117,000 TL**
- VAT (20%): **23,400 TL**
- Grand total: **140,400 TL**

It's important to do this calculation per line item in the n8n Code node, because the e-invoice format shows discounts and VAT separately for each line. A simplified example:

```javascript
const items = $json.lineItems;
const discountRate = $json.dealDiscount || 0; // e.g. 0.10

const lines = items.map(item => {
  const gross = item.quantity * item.unitPrice;
  const discount = +(gross * discountRate).toFixed(2);
  const net = gross - discount;
  const vatRate = item.vatRate ?? 0.20;
  const vat = +(net * vatRate).toFixed(2);
  return { ...item, gross, discount, net, vatRate, vat, total: net + vat };
});

const totals = lines.reduce((acc, l) => ({
  net: acc.net + l.net,
  vat: acc.vat + l.vat,
  total: acc.total + l.total
}), { net: 0, vat: 0, total: 0 });

return [{ json: { lines, totals } }];
```

**Important note:** Certain types of services may be subject to VAT withholding, and certain transactions may involve exemptions or different rates. Before adding these rules to the automation, clarify with your accountant which product/service codes are subject to which tax rules, and add that information as a field in your CRM product catalog.

### 6. Creating the draft invoice

Send the calculated data to your accounting software's or e-invoice provider's API using an HTTP Request node. Many of the cloud accounting and bookkeeping tools widely used in Turkey offer a REST API. Enterprise ERPs, on the other hand, are usually integrated via web services or middleware.

At this step, we recommend creating the invoice as a **draft** rather than finalizing it right away. Cancelling a finalized e-invoice is far more cumbersome than correcting a draft. Especially in the first months of the automation, having a human review every invoice builds trust.

Another critical point is the **customer (account) record**. If the customer doesn't exist in the accounting system, an account card must be created first; if it does, the existing record should be used. An IF node that searches by VKN and chooses the "create" or "use existing" branch based on the result prevents duplicate account cards.

### 7. Approval step: Keep a human in the loop

Sending every invoice for approval reduces the benefit of automation. Sending none is risky. A balanced set of rules might look like this:

- **Finalize automatically:** Existing customer, standard product, amount under 50,000 TL
- **Send for approval:** First-time customer, discount above 20%, foreign-currency invoice, or amount above a set threshold

For approval, you can use n8n's **Wait node** in "resume on webhook call" mode. You send the finance lead an invoice summary with "Approve / Reject" links via Slack or email. Clicking a link resumes the workflow on the corresponding branch. If rejected, the draft is deleted and the reason is passed on to the sales rep.

### 8. Finalization and writing back to the CRM

Once the approved invoice has been officially issued through the provider, write the following information back to the deal in the CRM:

- Invoice number
- Invoice date
- Invoice amount (including and excluding VAT)
- Due date
- Invoice PDF link
- Billing status: "Invoiced"

This write-back lets the sales team see the invoice status without having to ask accounting. It's also the foundation for keeping revenue reports in the CRM consistent with accounting data. We explored two-way data flows between the CRM and other systems in a broader context in [our guide to CRM data synchronization and reporting automation with n8n](https://cornergroup.co/blog/n8n-ile-crm-veri-senkronizasyonu-ve-raporlama-otomasyonu-rehberi).

### 9. Notification and payment follow-up

In the final step:

- Send an "Invoice issued" notification to the sales rep and the account manager.
- For e-Arşiv invoices, email the PDF to the customer's billing address. An e-Fatura lands directly in the buyer's system, but a notification email is still good practice.
- Set up a separate scheduled (Schedule) workflow that runs on the due date. It should check the accounting system to see whether payment has arrived and, if not, kick off the reminder process.

Payment follow-up is really a separate automation topic, but since it uses the same data structure as the invoicing workflow, it makes sense to design them together.

## How do you handle foreign-currency, subscription and installment invoices?

One-time invoices in TL are the simplest scenario. In real life, things are usually a bit more complex.

**Foreign-currency deals:** If the quote was given in USD or EUR, the contract should specify which exchange rate will be used on the invoice. This is usually the Central Bank's foreign exchange selling rate on the invoice date. In n8n, you can pull the rate with an HTTP Request and show both the foreign-currency amount and its TL equivalent on the invoice. Settle on the rate source and rate type once and keep them fixed in the workflow.

**Subscription (monthly/annual recurring) invoices:** Here, the "Closed Won" trigger issues only the first invoice and creates a subscription record. Subsequent invoices are issued by a scheduled workflow that runs on a specific day each month. The most manageable approach is to keep subscription records in a data table (n8n's built-in data tables, Google Sheets, Airtable or a database) and, on each run, query for "active subscriptions due for invoicing this month."

**Installment or milestone-based invoices:** For example, a project might have a payment plan of 40% upfront, 30% on delivery and 30% on acceptance. In this case, only the first installment is invoiced at the "Closed Won" moment. For the remaining installments, you define separate rules triggered when the project stage changes in the CRM, or date-based schedulers.

## How do you avoid issuing the same invoice twice?

The biggest risk in invoice automation is issuing more than one invoice for the same deal. This usually happens when:

- A rep accidentally moves the deal back a stage and then marks it "Closed Won" again.
- The CRM sends the same event twice due to a network error.
- The workflow fails midway and someone reruns it manually.

The solution is **idempotency**, the principle that running the same operation again doesn't change the outcome. In practice:

1. At the very start of the workflow, check whether the "Invoice Number" field on the deal is already filled in. If it is, stop the workflow.
2. Just before creating the invoice, write "Billing Status: Processing" to the deal. This prevents a concurrent second run from starting the job again.
3. If possible, use the deal ID as a unique reference in the request you send to the provider. Some systems reject a second request with the same reference.
4. Set up an **Error Trigger** workflow in n8n. Whenever any step fails, send the deal ID, the error message and the step where the error occurred to the finance and operations teams.

Designing error handling from the outset prevents most of the problems you'd otherwise hit in the automation's first month.

## What should you watch out for regarding KVKK and security?

The invoicing workflow carries sensitive data such as tax IDs, addresses and contact details. For sole proprietorships, the TCKN is directly personal data. Therefore:

- **Store API keys** in n8n's credential management; never write them as plain text inside Code nodes.
- **Limit permission scopes:** Create separate integration users for the CRM and accounting integrations, with only the read/write permissions they need.
- **Manage execution logs:** By default, n8n may store execution data. Since these logs will contain TCKNs and addresses, limit the retention period or don't save data for successful executions.
- **Choose your hosting deliberately:** Where data is processed matters under KVKK. When making this decision, take a look at [our guide addressing the n8n Cloud vs. self-hosted question from a KVKK and cost perspective](/blog/n8n-cloud-vs-self-hosted-kvkk-cost).

In processes where contracts are completed with a digital signature, you can also use signature completion as the trigger. That way, no invoice is issued for an unsigned deal. For the legal background of this integration, [our guide to electronic signatures in B2B contracts](/blog/e-signatures-b2b-contracts-sme-guide) is a useful starting point.

## How much does it cost?

The cost consists of three components:

**1. n8n license/hosting costs:** On n8n Cloud, you pay a subscription that varies with your monthly number of executions. With a self-hosted setup, there may be no license cost, but you'll have server and maintenance costs. For a volume of a few hundred invoices a month, entry-level plans are generally sufficient. We recommend checking current pricing on n8n's own website.

**2. Setup effort:** This varies with scope, but roughly speaking:

- One-time TL invoices, a single CRM, a single provider, basic validation and notifications: **a few days** of development and testing
- A workflow with an approval step, foreign-currency support, error handling and payment follow-up added: **1-2 weeks** of work
- A comprehensive setup including subscriptions, installments, multiple companies/brands and ERP integration: **a project of several weeks**

**3. API access for existing tools:** Some CRM and accounting software offer API access only on certain plans. Before you start, check whether your current plan supports the API.

You can use a simple method to estimate the return: Multiply your number of won deals per month by the average manual time spent per invoice. If each invoice takes 20-30 minutes, including data gathering, back-and-forth, entry and checking, a team issuing 60 invoices a month saves 20-30 hours. On top of that, add the impact on collection times of issuing invoices within minutes instead of days.

## Which metrics should you use to measure success?

Once the automation is live, track these indicators monthly:

- **Closed Won → Invoice time:** The average time between a deal closing and the invoice being issued. The target, barring exceptions, is the same day.
- **Straight-through rate:** The share of invoices finalized without human intervention. It should increase over time.
- **Rate of deals stalled due to missing data:** If it's high, the problem isn't the automation but your CRM data discipline.
- **Number of cancellation/correction invoices:** An indicator of incorrect invoices. It should approach zero.
- **CRM-accounting revenue alignment:** The difference at month-end between invoiced revenue in the CRM and revenue in accounting.

These metrics also help you bridge the gap between pipeline and realized revenue in your weekly sales meetings. If you're looking for support with pipeline discipline and data-driven sales management, you can also talk to the [Sales Corner team, which builds data-driven B2B sales processes](https://salescorner.co).

## Frequently asked questions

### Can n8n send an e-Fatura directly to GİB?

In practice, n8n doesn't connect directly to GİB. It creates the invoice through the API of the private e-invoice provider or accounting software you use. n8n acts as the orchestration layer here: it takes data from the CRM, processes it and passes it to the provider, while the official issuance happens through the provider.

### Which CRMs are compatible with this workflow?

n8n has ready-made nodes for HubSpot, Pipedrive and Zoho CRM. Other CRMs that offer an API can be integrated using the HTTP Request node. What matters is that the CRM can report deal stage changes via webhook and provides API access to line items.

### If the automation makes a mistake, will an incorrect invoice be issued?

In a properly designed workflow, this risk is very low. Validation steps catch missing data, idempotency checks prevent duplicate invoices, and high-value or exceptional invoices are routed for approval. In the first weeks, creating all invoices as drafts and finalizing them with manual approval is the safest approach until trust is established.

### Will the accounting team's job disappear?

No, the accounting team's role changes. The data entry and back-and-forth workload decreases. The team can devote its time to managing exceptions, making approval decisions, following up on payments and financial analysis. Tax rules and special cases will always require an expert eye.

## Conclusion

Turning a won deal into an invoice is the most neglected link in the sales process, yet the one with the most direct impact on cash flow. A workflow built with n8n uses the "Closed Won" moment in the CRM as its trigger. It validates the data, distinguishes between e-Fatura and e-Arşiv, calculates VAT, gets human approval when needed and writes the result back to the CRM. That way, sales, finance and management are all looking at the same data.

The key to success lies more in preparation than in technology. Define required fields in your CRM, map your product catalog to tax rules, design error handling from the outset, and roll out the automation gradually using a draft-and-approve model.

If you want to build a seamless n8n workflow from sales to collection that connects your CRM to your accounting and e-invoicing infrastructure, the Corner Group team can map out your process with you. Reach out via our [contact page](/en/contact) to discuss your needs.
