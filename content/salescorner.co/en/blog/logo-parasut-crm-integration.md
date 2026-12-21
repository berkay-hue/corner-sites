---
title: "How to Integrate Logo and Paraşüt with Your CRM"
description: "A step-by-step guide for SMEs on which data to sync when connecting Logo and Paraşüt to your CRM, and the most common mistakes to avoid."
date: "2026-12-22"
category: "Sales Automation"
image: "https://images.pexels.com/photos/36764804/pexels-photo-36764804.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "How to set up a CRM integration with Logo and Paraşüt"
alt: "logo-ve-parasut-ile-crm-entegrasyonu"
---

To connect Logo or Paraşüt to your CRM, you first decide **which system will be the "master" record for customer, product, quote, invoice and payment data**. Then you match the two systems using the same customer identifier, usually the tax ID number. Finally, you sync the data on a trigger basis through an API or a middleware layer. Because Paraşüt is cloud-based and offers an open REST API, the integration is relatively quick to set up. With Logo products such as Tiger, Go, Netsis and j-Platform, the setup has to be planned around the server architecture, the license and the service layer in use.

In this article, we explain why the integration is critical for the sales team, which data should flow in which direction, the step-by-step setup process, a realistic cost and timeline framework, and the mistakes we see most often in the field. Our goal is simple. A sales rep should be able to see a customer's outstanding balance without leaving the CRM. The accounting team should no longer have to field emails asking "can you open a customer account card?" every time a deal is won.

## Why do you need a CRM integration with Logo or Paraşüt?

Most B2B companies in Turkey have two separate worlds. The sales team tracks opportunities, quotes and call notes in the CRM. Accounting manages customer accounts, invoices and payments in Logo or Paraşüt. When these two worlds don't talk to each other, familiar problems appear:

- **Double data entry:** For every won deal, customer details are retyped by hand into the accounting software. Inconsistencies creep into company names, addresses and tax office details.
- **Hidden collection risk:** A sales rep sends a new order quote to a customer who hasn't paid in 90 days. They only find out when accounting pushes back.
- **Inaccurate reporting:** The amount marked "won" in the CRM doesn't match the amount invoiced. Sales forecasts and commission calculations become a source of dispute.
- **Missed renewal and upsell opportunities:** The record of which customer bought which product and when sits in the accounting system. Because the sales team can't see it, renewal windows get missed.

Integration closes this gap. It also lays the groundwork for the sales automations you'll build next, such as payment alerts, renewal reminders and risk-based approval workflows.

## Which data should flow in which direction?

The most critical decision in an integration project is organizational, not technical: **defining a single "source of truth" for each data type.** Setups where both systems can edit the same field sooner or later turn into data that keeps overwriting itself and that nobody trusts.

The default split that works for most B2B companies looks like this:

- **Leads, contacts and opportunities:** Created in the CRM and kept in the CRM. They are not transferred to the accounting system.
- **Customer account card:** Created **once** in the accounting system from the CRM when a deal is won. Any later changes to official details (legal name, tax office, billing address) are made on the accounting side and flow back to the CRM.
- **Product and service catalog, price list:** Usually managed in accounting or the ERP and pushed one way to the CRM. Sales reps can only choose from this list when building a quote.
- **Quote:** Prepared in the CRM. Once accepted, it is created as an order or draft invoice on the accounting side.
- **Invoice, e-Fatura/e-Arşiv status:** Created in the accounting system. The invoice number, amount and status are written back to the related opportunity and company in the CRM.
- **Payments and outstanding balance:** Created in the accounting system. Summary information (outstanding balance, overdue amount, last payment date) is pushed to the CRM as read-only.

Turning this table into a one-page document and having it signed off jointly by the sales and finance managers makes every technical step that follows much easier.

## How do Logo and Paraşüt differ in their integration capabilities?

Both products are accounting software. From an integration perspective, however, they have different architectures, and that difference directly shapes the project plan.

### On the Paraşüt side

Paraşüt is a cloud-based bookkeeping solution. For developers, it offers a REST API that uses OAuth 2.0 authorization and works with JSON. Through this API you can access core objects such as customer/supplier records, products, sales invoices, payments and e-document operations. In practice, this means:

- No server installation or VPN is required. The integration layer connects directly over the internet.
- Workflows can be built quickly with HTTP requests in tools like Zapier, Make or n8n.
- Which plans include API access, as well as rate limits and authorization details, may change over time. Before starting the project, check Paraşüt's current developer documentation and subscription terms.

### On the Logo side

The Logo family is broader and more varied. At most companies, products such as Tiger, Go and Netsis run on a local server (on-premise). j-Platform and the cloud solutions offer a different architecture. Integration typically uses one of the following approaches:

- **Object/service layers provided by Logo:** Records are created and updated through official layers that enforce Logo's business rules. Depending on the product and version, this layer may be a component similar to Logo Objects or a REST service.
- **Reading from the database:** Data for reporting purposes (balances, invoice lists) is often read through SQL views.
- **Development with a Logo partner:** Because of licensing, versions and customizations, many companies run the integration together with a Logo solution partner.

An important warning: **writing records directly to the Logo database via SQL** may look easy in the short term, but it can compromise accounting integrity, cause problems during updates and jeopardize your support coverage. Use the official service layer for write operations. Limit direct database access to reads only.

When the server is on-premise, how a cloud CRM reaches Logo is a separate decision. Typically, a small intermediary service (agent) running on the company network picks up jobs from the CRM via a queue and processes them in Logo. That way, you don't have to expose the Logo server to the internet.

## How do you set up the integration step by step?

The steps below apply to both Logo and Paraşüt. Where they differ, we point it out.

### 1. Map the current process end to end

Before any technical work, write down today's workflow: When is an opportunity considered "won"? Who opens the customer account card, and with what information? How many days after quote acceptance is the invoice issued? How does payment information reach sales?

This map usually reveals 3-5 manual handoff points. These points form the initial scope of the integration. Trying to sync everything from day one is where projects most often stall. We covered the typical pitfalls in detail in [our article on why sales automation projects fail](/blog/why-sales-automation-projects-fail).

### 2. Define the matching key and clean up the data

You need a key that reliably matches the same customer across both systems. For B2B companies in Turkey, the strongest candidate is the **tax ID number (VKN)**, and for sole proprietorships, the **national ID number (TCKN)**. The company name should not be used as a matching key. "ABC Teknoloji A.Ş." and "ABC Teknoloji Anonim Şirketi" look like two separate records.

Practical steps:

1. Make the VKN field mandatory for all customer companies in the CRM. This requirement should kick in at the "won" stage at the latest.
2. Export the customer account cards from the accounting system and compare them with CRM records by VKN.
3. Collect unmatched, duplicate or VKN-less records in a list and clean them up manually.
4. For matched records, write the accounting-side account code into the CRM, and (if possible) write the CRM record ID into a custom field on the accounting side.

Example: In a company with 1,200 customer account cards, it's not surprising for the first comparison to turn up a few hundred records that are missing a VKN or are duplicates. This cleanup can take a few days. But if you skip it, the integration will start automatically multiplying bad records.

### 3. Choose an integration method

There are three main options:

- **Off-the-shelf connector:** Some CRMs or local integrators offer ready-made connections for Paraşüt or Logo. It's fast, but field mapping and business rules may be limited.
- **Automation platform (iPaaS):** Workflows are built on Zapier, Make or n8n. This is a very good fit for Paraşüt. For Logo, an additional intermediary service is needed to access the local server. You can find out which tool makes sense when in [our Zapier, Make and n8n comparison](/blog/zapier-vs-make-vs-n8n-sales-automation).
- **Custom middleware:** A small service with queuing, logging and retry logic is built. This is the healthiest route for high-volume scenarios, when Logo runs on-premise, or when there are complex business rules.

A rough rule of thumb: if you have a few hundred invoices a month and a single Paraşüt account, iPaaS is usually enough. If you're dealing with an on-premise ERP like Logo Tiger, a multi-company/multi-branch structure or thousands of transactions a month, consider custom middleware. If you'd like to take your first steps with n8n, which is a frequent choice for Logo scenarios because it can be self-hosted, take a look at [our beginner's guide to B2B sales automation with n8n](/blog/b2b-sales-automation-with-n8n-guide).

### 4. Document the field mapping

For each object, prepare a mapping table that lists the CRM field and the accounting field side by side. Typical fields for the customer account card are:

- Company name → legal name
- VKN/TCKN → tax number
- Tax office → tax office
- Billing address (province, district, street address) → billing address
- Accounting email → e-invoice/contact email
- Payment term in days → payment terms
- Assigned sales rep → salesperson/special code (useful for reporting in Logo)

Details to watch out for:

- **Province/district format:** Province data stored as free text in the CRM must be mapped to the code list on the accounting side.
- **Currency and exchange rate:** For quotes in foreign currency, which date is the exchange rate based on? The quote date or the invoice date? This decision should be made together with finance.
- **VAT and withholding:** Product-level VAT rates should come from accounting. Sales reps should be prevented from changing them manually in quotes.
- **Product codes:** Product records in the CRM must match the stock/service codes in accounting one to one. Otherwise, invoice lines can't be created.

### 5. Define triggers and sync frequency

Clarify when each workflow will run:

- **Event-based (real-time):** When an opportunity moves to the "won" stage, check for a customer account card and create an order/draft invoice.
- **Periodic:** Push outstanding balances and overdue amounts to the CRM. For most teams, once or a few times a day is enough. Second-by-second updates are rarely a real need.
- **Nightly batch:** Product catalog and price list updates.

In Paraşüt, webhook support and rate limits affect whether workflows are built as event-based or with periodic polling. In Logo, the local intermediary service is designed to pull CRM changes from the queue at set intervals.

### 6. Set up error handling and logging

The integration will fail at some point. A VKN gets entered incorrectly, a product code can't be found, the accounting period has been closed, or the API is temporarily unresponsive. A robust setup should include:

- A log that explains in plain language **why each failed operation failed**
- Automatic retries for temporary errors (e.g., 3 attempts with increasing wait times)
- Notifications to the responsible person (sales operations or accounting) for permanent errors
- **A check that prevents duplicate records:** Search by VKN before creating a customer account card. A second draft invoice should never be created for the same opportunity.

Sample notification: "Opportunity #4821 was won, but the customer account card could not be created in Logo: the tax office field is empty. Please add the tax office to the company in the CRM; the operation will be retried automatically."

### 7. Test, then go live gradually

1. Use a separate test account in Paraşüt, and a test company or test database in Logo. **Never experiment on live accounting data.**
2. Test at least 20-30 realistic scenarios (new customer, existing customer, foreign-currency quote, multi-line quote, cancelled opportunity).
3. Go live initially with just one sales team or one product group.
4. For the first two weeks, check the integration logs and the records on the accounting side every day.

## Sample workflow: from quote acceptance to payment

Let's walk through a concrete scenario. Picture a 15-person B2B company that sells software and services and uses Paraşüt:

1. The sales rep prepares the quote in the CRM. Products are selected from the catalog that is synced from Paraşüt every night.
2. The customer approves the quote. The rep moves the opportunity to the "Won" stage.
3. The integration searches Paraşüt using the company's VKN. If no record exists, it creates a new customer record; if one exists, it uses the existing record.
4. A **draft** sales invoice is created in Paraşüt with the quote line items. The invoice is not issued automatically. Accounting reviews and approves it. This intermediate approval step prevents errors from turning into official documents during the first months.
5. Once the invoice is finalized, the invoice number and amount are written to the opportunity in the CRM.
6. The daily sync pushes the customer's outstanding balance and overdue amount to the company record in the CRM.
7. For amounts more than 15 days overdue, a task is created for the assigned sales rep. The rep sends a reminder without damaging the customer relationship.

For a company using Logo, the workflow is the same. The difference is that in steps 3 and 4, operations are passed through the local intermediary service to Logo's official service layer, and a **sales order** is usually created first instead of an invoice.

## Which sales automations become possible after integration?

Once accounting data flows into the CRM, the door opens to valuable automations on the sales side:

- **Risk-based quote approval:** Before a new quote is sent to a customer whose outstanding balance exceeds a set limit, the sales manager's approval is required.
- **Renewal reminders:** Based on annual license or maintenance contract invoices, a renewal opportunity is automatically opened 60-90 days before expiry. We covered the pipeline side of this approach in [our guide to tracking renewal opportunities in the pipeline](/blog/track-renewal-opportunities-pipeline).
- **Upsell signals:** Customers who bought a certain product but not its complementary product are listed, and a task is assigned to the relevant rep.
- **Commission based on actual revenue:** Commission is calculated on the invoiced and collected amount rather than the "won" amount in the CRM. This eliminates one of the most common disputes between sales and finance.
- **More accurate forecasting:** Historical billing data shows which types of opportunities actually turn into revenue.

## How much does it cost and how long does it take?

Giving an exact figure would be misleading, as it depends heavily on scope and existing infrastructure. Still, the items that drive the cost are clear:

- **Software licenses:** The CRM plan that offers API access, the Paraşüt subscription tier that includes API access, the iPaaS subscription or server costs for the intermediary service
- **Logo side:** Additional module or service licenses required for the integration and, in most cases, consulting hours from a Logo solution partner
- **Development and setup:** Field mapping, workflow development, testing
- **Data cleanup:** Internal effort that often takes longer than expected
- **Maintenance:** A few hours of operations per month for API changes, new product fields and error tracking

In terms of timing, a general framework can be given. A one-way, limited-scope Paraşüt integration (customer account card and draft invoice creation) can go live in a few weeks. A bidirectional project with an on-premise ERP like Logo Tiger, including order and balance sync, usually takes a few months. We detailed typical budget items in Turkey in [our sales automation cost guide](/blog/sales-automation-cost-turkey). To calculate the return on investment, a good starting point is the hours spent on manual data entry, delayed invoices and missed renewals.

## What are the most common mistakes?

- **Allowing bidirectional writes:** Letting both systems edit the same field quickly leads to data conflicts.
- **Matching by company name:** This is the number one cause of duplicate customer account cards.
- **Finalizing invoices directly:** Issuing e-Fatura automatically without a draft and approval step in the first months creates a burden of cancellations and corrections.
- **Bringing the accounting team in too late:** The integration starts out like a sales project, but its effects show up in accounting. The finance team should be at the table from the first meeting.
- **Not assigning error notifications to anyone:** Logs are kept, but nobody reads them. Assign an owner for each type of error.
- **Having chosen the wrong CRM:** Some CRMs have limited APIs, weak custom field support or problems with Turkish characters. If you're still selecting a CRM, treat accounting integration as a selection criterion. For this, see [our guide to choosing a CRM for B2B sales](/blog/how-to-choose-crm-b2b-sales-sme-guide).

## What should you watch out for regarding KVKK and security?

Accounting data can contain sensitive personal data, such as TCKN numbers for sole proprietorships, payment history and contact details. When setting up the integration:

- Push only the summary information that sales genuinely needs to the CRM. For example, the outstanding balance and last invoice date may be enough instead of all invoice line items.
- Don't write API keys and OAuth credentials into workflows as plain text. Use secure credential storage.
- Give the integration user only the permissions it needs in the accounting system. Don't use a full admin account.
- Assess with your legal counsel which servers the data is processed on (especially if you use an iPaaS based abroad).

These decisions are as strategic as they are technical. On the strategy and automation side of [our parent group, Corner Group](https://cornergroup.co), the first thing we address in similar projects is which systems the data will move between, and for what reason.

## Frequently asked questions

### Do you need a developer for a CRM integration with Logo or Paraşüt?

For Paraşüt, simple one-way workflows can be built with tools like Zapier, Make or n8n by someone with intermediate technical skills. For Logo, issues such as the local server, licensing and the service layer usually require support from a developer or a Logo solution partner. In both cases, we recommend a technical review of error handling and duplicate record checks.

### What is the most reliable field for matching customer records?

The tax ID number (VKN) for corporate customers and the national ID number (TCKN) for sole proprietorships are the most reliable matching keys. Company names lead to duplicate records due to spelling differences. The VKN field should be mandatory in the CRM by the time the opportunity is won at the latest.

### Should invoices be issued automatically from the CRM?

Not in the first phase. The recommended approach is to send a draft invoice or order from the CRM to the accounting system and leave the approval to finalize it with the accounting team. Once the integration has run error-free for a few months, full automation can be considered for standard, recurring invoices.

### Can you do sales automation with Logo or Paraşüt data without a CRM?

Partially. For example, it's possible to pull overdue invoices from accounting data and send notifications to the sales team via email or a spreadsheet. However, for opportunity tracking, quotes and renewal management, a CRM, or at least a structured pipeline tool, offers a more sustainable setup in the long run.

## Conclusion

A CRM integration with Logo or Paraşüt is less a software connection and more a process project that gets the sales and finance teams looking at the same data. The keys to success, in order, are: defining a single source of truth for each data type, matching reliably by VKN, starting with a small scope, limiting risk with draft and approval steps, and assigning an owner who takes responsibility for errors. Once this foundation is in place, automations such as payment alerts, renewal opportunities and revenue-based reporting become much easier to roll out.

If you want to connect your accounting system to your CRM and turn that data into sales automations, let's review your current setup together. [Schedule a call with the Sales Corner team](/en/contact), and we'll clarify the right integration path and first steps for you.
