---
title: "Selling SaaS Abroad: Service Export & Invoicing Guide"
description: "How Turkish SaaS companies can sell abroad: the service export exemption, invoice type, VAT and foreign currency collection explained in plain language."
date: "2027-01-01"
category: "SaaS Growth"
image: "https://images.pexels.com/photos/7245797/pexels-photo-7245797.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Selling SaaS Abroad: Service Export and Invoicing Guide"
alt: "saas-yurt-disi-satis-fatura-rehberi"
---

**When a SaaS company based in Turkey sells a software subscription to a customer abroad, the sale counts as a "service export" provided certain conditions are met. In that case, the invoice is issued without VAT (exempt under Article 11/1-a of the VAT Law) and can be denominated in a foreign currency.** There are two core conditions: the customer must be resident abroad, and the service must be used abroad. Structured correctly, a service export offers more than a VAT advantage. It also unlocks a significant corporate tax deduction.

In practice, though, things get complicated in plenty of places. The most common pain points are not being able to use Stripe, withholding tax deducted in the customer's country, the "reverse charge" note EU customers ask for, exchange rate differences, and "is this an export or not?" debates with your accountant. In this guide, we walk step by step through the framework a B2B SaaS company needs, from its first international invoice to a scalable global sales operation. Because tax legislation changes frequently, we recommend using the information here as a general roadmap and always confirming specific decisions with your accountant.

## What is a service export in SaaS, and which sales qualify?

A service export is when a company resident in Turkey provides a service to a customer resident abroad. Because SaaS products are not physical goods, they do not pass through customs and are not exported with a customs declaration. For tax purposes, they fall under the "service" category.

For a B2B SaaS company, typical revenue items that qualify include:

- **Monthly or annual subscription fees** (per user, usage-based or flat-rate packages)
- **Setup and onboarding fees** (if delivered remotely)
- **Custom development and integration services**
- **Consulting and training packages** (if delivered remotely)
- **Invoices issued to an intermediary platform abroad (e.g., a Merchant of Record)**

Here is the critical point: your customer being foreign is not enough on its own. For example, if the Istanbul office of a Germany-based company uses your product and the invoice is issued to the Turkish entity, the transaction is not a service export. It is an ordinary domestic sale. Conversely, a sale to a company that a Turkish entrepreneur founded in the Netherlands and that operates there may qualify as a service export.

## What are the conditions for a sale to qualify as a service export?

Under the VAT General Implementation Communiqué, two core conditions must be met together for a transaction to qualify as a service export:

1. **The service must be performed for a customer abroad.** The customer's domicile, place of business, legal seat or business center must be outside Turkey. The invoice must also be issued in the name of this foreign customer.
2. **The service must be used abroad.** For SaaS, this means the product is used for the customer's operations outside Turkey.

To be able to document both conditions, we recommend keeping the following records in order:

- The customer's registered company name and address abroad, and their tax number if available (VAT ID for the EU)
- A signed contract, order form, or a record of accepted Terms of Service (ToS)
- Bank or payment provider records showing that payment came from a foreign account or card
- Where possible, in-product usage data (login countries, user locations)

In a tax audit, these documents are the strongest way to prove that "the service was used abroad." In particular, making country, tax number and contract details required fields for every international account in your CRM will save you hours of document hunting later.

## How do you invoice a customer abroad?

If you are registered for e-Invoice or e-Archive in Turkey, you must also issue electronic invoices to your international customers. The process follows these steps.

1. **Choose the invoice type.** Service export invoices are generally issued as e-Archive invoices, with the invoice type set to "Exemption." The "Export" scenario used for goods exports is not used for service sales such as SaaS.
2. **Enter the exemption code.** For service exports, select the exemption code corresponding to Article 11/1-a of the VAT Law. In your integrator's (invoicing software's) list, this code usually appears as "Service Export."
3. **Fill in the buyer details.** Since foreign customers do not have a Turkish tax ID number, e-Archive systems use a generic number designated specifically for foreigners. The customer's country, full address and tax number in their own country should be added to the description field.
4. **Set the currency.** The invoice can be issued in a foreign currency such as USD, EUR or GBP. The system also requires you to show the exchange rate and the TL equivalent on the invoice.
5. **Complete the description field in full.** Include the statement "Exempt from VAT as a service export pursuant to Article 11/1-a of the VAT Law" along with the service period (e.g., "Subscription fee for the period March 1–31").
6. **Send the invoice to the customer as a PDF.** e-Archive invoices are sent to foreign customers by email. Since the customer may struggle to understand a Turkish invoice, it is common practice to attach an English "commercial invoice" or "invoice copy." The legal document is still your Turkish e-Archive invoice.

### What should appear on the invoice?

International customers, especially mid-sized and large companies with an accounting department, expect to see certain information on the invoice. Missing information leads to payment delays. The invoice should include:

- Your registered company name, address and tax number
- The customer's registered company name, address and VAT/Tax ID
- Invoice number and date, due date
- Service description (e.g., "SaaS subscription – Pro Plan – 25 seats")
- Service period
- Amount in foreign currency and bank details (IBAN, SWIFT/BIC, correspondent bank if required)
- A "Reverse charge" note for EU customers (explained in detail below)

### A concrete example

Let's say an Istanbul-based project management SaaS sells a 25-user annual plan to an agency in the Netherlands. The monthly price per user is USD 20.

- Annual fee: 25 × 20 × 12 = **USD 6,000**
- Invoice type: e-Archive, Exemption, service export code
- VAT: **0** (if this were a domestic sale, 20% VAT would add an extra USD 1,200)
- Description: "Annual SaaS subscription, 01.04–31.03, 25 seats. VAT exempt under Turkish VAT Law art. 11/1-a. Reverse charge – customer to account for VAT."
- If the exchange rate on the invoice date is, say, USD 1 = TL 38.00, the TL equivalent is: **TL 228,000**

This amount is counted as part of your service export income for corporate tax purposes.

## How is the exchange rate determined on a foreign currency invoice?

For invoices issued in a foreign currency, the TL equivalent is generally calculated using **the Central Bank of the Republic of Turkey (CBRT) foreign exchange buying rate on the invoice date**. When payment is received on a different day from the invoice date, an exchange rate difference arises:

- If the rate has risen by the payment date, you record **foreign exchange gain**.
- If the rate has fallen, you record **foreign exchange loss**.

In the example above, the USD 6,000 invoice was recorded as TL 228,000 at a rate of TL 38.00. If the customer pays 30 days later and the rate is TL 38.80, the TL equivalent of the payment is TL 232,800. The TL 4,800 difference is booked as foreign exchange gain. How exchange rate differences should be treated for VAT purposes in transactions covered by the service export exemption needs to be assessed separately. Clarify this with your accountant.

Whether you should set your pricing in foreign currency or in TL from the outset is a separate strategic decision. In [our guide on choosing between TL and dollar pricing for SaaS](/blog/saas-pricing-try-or-usd-turkey), we cover the sales and finance dimensions of this decision in detail.

## What are the tax advantages of service exports?

When properly documented, service exports offer SaaS companies in Turkey three major advantages.

### 1. VAT exemption

You invoice your foreign customer without VAT. This is a direct advantage in price competition, since the customer already declares the tax in their own country.

### 2. Refund of input VAT

Service exports fall under "full exemption." If you cannot offset the VAT you paid to deliver the product (on expenses such as servers, software licenses, office rent and consulting) against your revenue, you can request a refund. As the share of international revenue in your total turnover grows, carried-forward VAT accumulates and the refund process becomes more important. Refunds may be subject to conditions such as certain amount thresholds, a guarantee, or a report from a sworn financial advisor (YMM).

### 3. Corporate tax deduction

Article 10/1-ğ of the Corporate Tax Law allows a certain percentage of the income earned from services such as software, design, engineering and data hosting provided to customers abroad to be deducted from the corporate tax base. There is a similar provision in the Income Tax Law for sole proprietorships. To apply this deduction, conditions such as the following generally apply:

- The service is provided to a customer abroad and used there,
- Service export income can be tracked separately,
- The income is brought into Turkey by the tax return filing deadline.

Because the deduction rate and scope change from time to time through legislative amendments, check the current rate with your accountant every year. This deduction can significantly reduce the effective tax burden of a profitable SaaS company. That is why you need to track your international revenue in separate accounts in your bookkeeping.

## Will there be tax in the customer's country?

Yes, there may be. Even if everything is done correctly on the Turkish side, tax rules in the customer's country can bring surprises. Two main issues stand out.

### Withholding tax

Some countries deduct withholding tax from payments made abroad for software, licenses or technical services. In that case, a smaller amount lands in your account against your USD 1,000 invoice. For example, if the country applies 15% withholding, you collect USD 850.

Ways to reduce this loss include:

- **Check Double Taxation Avoidance Agreements (DTAAs).** The agreements Turkey has signed with many countries can reduce the withholding rate or eliminate it entirely.
- **Obtain a certificate of residence.** A certificate of residence from your tax office is usually required for your customer to apply the reduced treaty rate. Some countries also require a form in their own format.
- **Ask for proof of the withholding tax deducted.** Tax paid abroad can, under certain conditions, be credited against your corporate tax in Turkey. To do so, you need a payment receipt from the customer.
- **Add a clause to the contract.** Use a "Prices are exclusive of any withholding taxes" or "gross-up" clause to make it clear from the start who bears the withholding burden.

The relationship between commissions and withholding raises similar questions for domestic partner payments as well. We cover this topic separately in [our guide to withholding and invoicing for partner commissions](/blog/partner-commission-withholding-tax-invoicing-turkey).

### VAT and reverse charge in the EU

When you sell digital services to a **company** (B2B) in the European Union, EU VAT is generally paid by the customer in their own country through the "reverse charge" mechanism. You do not need to register for VAT in the EU. However:

- You must verify that the customer has a valid VAT ID (the EU's VIES system is used for this).
- The invoice must include a "Reverse charge" note.

If you sell to individual users (B2C), the picture changes completely. Non-EU companies selling digital services to consumers in the EU must collect and remit VAT in the consumer's country. Even a B2B-focused SaaS can face this obligation if it picks up individual customers through self-serve sign-up. This is where Merchant of Record solutions come in.

## How should you set up your payment collection infrastructure?

The most common problem Turkish companies face when collecting payments from abroad is payment infrastructure. Since Stripe does not open accounts directly for companies incorporated in Turkey, other routes are used.

### Option 1: Bank transfer (SWIFT)

This is the most common method for enterprise and annual contracts. You add the IBAN and SWIFT details of your foreign currency account to the invoice.

- **Pros:** Simple, low fees, suitable for large invoices.
- **Cons:** Not practical for small monthly subscriptions, correspondent bank deductions may apply, payment tracking is manual.

### Option 2: Merchant of Record (MoR) platforms

Platforms such as Paddle act as the seller (Merchant of Record) to the customer. The customer pays the platform. The platform calculates, collects and remits VAT/sales tax in the customer's country. It then deducts its commission and pays the rest to you.

In this model, your invoice is issued **to the MoR platform, not to the end customer**. Since the platform is resident abroad, this invoice can also be treated as a service export. From an accounting perspective, this approach offers significant simplicity: instead of hundreds of small customers, you issue a single international invoice per month.

- **Pros:** Global tax compliance, automatic card-based subscription billing, a single invoice.
- **Cons:** Commission rates are higher than traditional payment providers, and a third party sits between you and your customer.

### Option 3: Turkish payment institutions

Some Turkish payment institutions allow foreign currency collection from international cards. This can be practical for self-serve plans. However, you will need to manage obligations such as EU consumer VAT yourself.

**Practical recommendation:** A hybrid model that uses MoR for self-serve, low-ticket plans and direct invoicing with bank transfer for enterprise contracts above USD 5,000 per year is a good starting point for many B2B SaaS companies.

## Should you stay in Turkey or set up a company abroad?

Many founders selling internationally ask, "Should I set up a company in Delaware or the UK?" There is no single right answer, but the decision criteria are clear:

- **Fundraising plans:** If you aim to raise from US-based funds, a Delaware structure is often expected.
- **Customer perception:** Some enterprise buyers prefer a local entity or local bank account for vendor registration.
- **Tax advantage:** Turkey's service export incentives sometimes offset, or even outweigh, the advantages of a foreign structure.
- **Operational cost:** A foreign entity means separate bookkeeping, annual reporting, transfer pricing and compliance costs in two countries.

For most early-stage SaaS companies, invoicing your first international customers as service exports through your Turkish company is a sufficient and efficient starting point. Once international revenue reaches a meaningful size or a fundraising process begins, the structure can be reassessed.

## How do you build an international sales operation step by step?

Once invoicing and tax are set up correctly, the real work begins: building a repeatable sales engine in international markets. Here is the sequence we recommend.

1. **Narrow your target market.** Instead of going "global," start with two or three countries and a single industry. Define a clear ICP, such as "digital agencies with 20–200 employees in the Netherlands and Germany."
2. **Localize your pricing page.** Show prices in USD or EUR, a "VAT excluded" note and an annual billing discount.
3. **Prepare your contract template.** It should include an English MSA or ToS, a data processing agreement (a DPA under GDPR for EU customers), a withholding and gross-up clause, governing law and billing terms.
4. **Configure your CRM for international sales.** Make country, currency, VAT ID, tax status (domestic / service export / MoR) and contract date required fields. You should be able to filter your reports by currency.
5. **Build outbound and inbound channels together.** Since your brand awareness abroad is low, outbound plays a critical role in the first months. Data platforms such as [Apollo.io](https://get.apollo.io/679irkzm35ya) are commonly used to find decision-makers' contact details and set up personalized email sequences. Teams that want to outsource this process end to end can work with [Sales Corner, which offers data-driven B2B sales and lead generation services](https://salescorner.co). On the inbound side, foreign buyers check independent reviews before purchasing. [Our guide to getting listed on G2 and Capterra](/blog/g2-capterra-listing-b2b-saas-guide) explains how to take this step.
6. **Automate your billing calendar.** For annual contracts, set up a flow such as a reminder 60 days before the renewal date, a draft invoice 30 days before, and a payment check on the due date.
7. **Track metrics by currency.** Converting international MRR into TL and mixing it with domestic revenue can lead you to mistake exchange rate swings for growth. Report at a fixed rate or directly in USD. We recommend applying the formulas in [our guide to calculating MRR, ARR and churn](/blog/saas-mrr-arr-churn-calculation) with a currency split.

## What are the most common mistakes?

These are the mistakes we frequently see among SaaS companies selling from Turkey to international markets:

- **Issuing a service export invoice to a foreign company's Turkish branch.** If the customer and the place of use are in Turkey, a domestic invoice with VAT is required.
- **Forgetting the exemption code or statement on the invoice.** This creates the risk of the exemption being rejected in an audit.
- **Missing out on the corporate tax deduction.** If international income is not tracked separately, claiming the deduction becomes difficult.
- **Not addressing withholding in the contract.** Having something like 10–20% of an invoice unexpectedly withheld seriously hurts profitability on low-margin plans.
- **Not collecting VAT from individual users in the EU.** This risk is often overlooked in B2B products with open self-serve sign-up.
- **Bringing in your accountant too late.** Clarifying the invoicing scenario with your accountant before signing your first international contract is far cheaper than fixing things afterward.
- **Leaving the certificate of residence until the last minute.** Some countries' forms and approval processes can take weeks.

## Frequently asked questions

### Is VAT charged on a SaaS invoice issued to a customer abroad?

If the customer is resident abroad and uses the service abroad, the invoice is issued without VAT as a service export under Article 11/1-a of the VAT Law. The invoice must include the exemption code and a reference to the relevant article of law. If the customer is in Turkey, a regular invoice with VAT is required, even if the company is foreign-owned.

### In which currency should a SaaS service export invoice be issued?

The invoice can be issued in a foreign currency such as USD, EUR or GBP. The TL equivalent is generally calculated using the CBRT foreign exchange buying rate on the invoice date. If the rate has changed by the payment date, the difference is recorded as foreign exchange gain or loss.

### How can you collect subscription payments from abroad without Stripe?

Companies in Turkey can use Merchant of Record platforms such as Paddle, local payment institutions that accept international cards, or SWIFT transfers for enterprise customers. In the MoR model, the invoice is issued to the platform rather than the end customer, and tax obligations in the customer's country are handled by the platform. A common combination is MoR for low-ticket plans and direct bank transfer for large enterprise contracts.

### How do you claim the corporate tax advantage on service exports?

Article 10/1-ğ of the Corporate Tax Law allows a certain percentage of income earned from software and similar services provided abroad to be deducted from the tax base. This requires international income to be tracked separately and generally brought into Turkey by the tax return filing deadline. Since rates and conditions can change, confirm the current situation with your accountant.

## Conclusion

Selling SaaS internationally is one of the most efficient moves a company in Turkey can make, both for growth and for taxes. A properly structured service export invoice eliminates the VAT burden, enables a refund of input VAT and provides a significant corporate tax deduction. To get there, you need to document the customer and the place of use, issue the invoice with the correct exemption code, learn the withholding and VAT rules in the customer's country in advance, and choose a payment infrastructure that fits your sales model.

But invoicing is only half the job. The other half is finding the right customers in foreign markets and building a repeatable sales process. If you would like support with target market selection, outbound setup, CRM configuration and partner strategy as you expand internationally, [get in touch with the SAAS Corner team](/en/contact). Let's turn your international growth plan into concrete steps together.
