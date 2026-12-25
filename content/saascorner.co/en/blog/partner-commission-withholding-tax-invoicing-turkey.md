---
title: "Partner Commission Withholding & Invoicing: Turkey Guide"
description: "A step-by-step guide to withholding tax rates, invoicing and e-ledger processes for commission payments to SaaS partners in Turkey."
date: "2026-12-25"
category: "Partner Ecosystem"
image: "https://images.pexels.com/photos/8297221/pexels-photo-8297221.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Withholding tax and invoicing for partner commissions in Turkey"
alt: "partner-komisyonunda-stopaj-ve-fatura-turkiye-rehberi"
---

In Turkey, withholding tax and invoicing obligations on partner commissions depend on the partner's tax status. **A partner that is a company or earns commercial income issues you an invoice, and withholding tax is generally not applied. A self-employed professional issues a self-employment receipt, and 20% withholding tax is deducted from the payment. An individual who is not a registered taxpayer is documented with an expense voucher (gider pusulası), and 20% withholding tax generally applies, since the payment counts as occasional income.** For partners based abroad, the main issues are usually reverse-charge VAT and double taxation treaties rather than withholding tax.

On paper, this distinction looks simple. In practice, it is one of the most common operational problems in B2B SaaS partner programs. A referral partner who was promised "10,000 TL net" receives 8,000 TL. Commissions sit unpaid for three months because the invoice never arrived. A VAT return is forgotten on a payment to a foreign partner. In this guide, we walk through the tax side of partner commissions step by step, from document types and calculation examples to contract clauses and the monthly operating workflow.

> **Important note:** This article is for general information purposes only. Tax legislation, rates and exemption thresholds are updated regularly. Always confirm with your financial advisor before putting anything into practice.

## Why does the tax side of partner commissions matter so much?

A partner program's success depends heavily on trust. Partners want to know that the commission they've earned will be paid on time and in the amount they expect. However attractive your commission rate is, that trust erodes quickly if the amount on payment day is lower than expected. We covered how to set rates in detail in our article on [how to set the commission rate in a SaaS partner program](/blog/saas-partner-program-commission-rates). This article focuses on what that rate actually puts in the partner's pocket after taxes.

Getting the tax side right has three main benefits:

- **Partner satisfaction:** When net and gross are clearly defined from the start, there are no surprises on payment day.
- **Tax risk management:** Withholding tax that is not deducted or not filed is the responsibility of the company making the payment. In a tax audit, it comes back to you along with late-payment interest and penalties.
- **Deductibility as an expense:** A commission payment that has not been properly documented may not be deductible from your corporate tax base.

## What is your partner's tax status? Four core scenarios

Everything starts with correctly classifying who you are paying the commission to. Partner profiles in Turkish partner programs generally fall into four groups.

### 1. Corporate taxpayers (A.Ş., Ltd. Şti.)

Resellers, integrators, consulting firms and agencies belong to this group. These partners issue you an **invoice** for the commission amount.

- Document: e-invoice (if the partner is registered for e-invoicing) or e-archive invoice
- VAT: The standard rate of 20% applies
- Withholding tax: Commission payments that count as commercial income are generally not subject to withholding tax
- VAT withholding: Brokerage and commission services are generally not on the VAT withholding list. However, if the service also covers another item (such as consulting or labor supply), check with your financial advisor.

### 2. Sole proprietorships (individuals earning commercial income)

This group covers small businesses that carry out commercial activity and are registered taxpayers in their own name. For tax purposes, they are treated much like companies. They issue invoices, VAT is added, and commission payments are generally not subject to withholding tax.

The point to watch here: different documentation and withholding rules may apply to taxpayers under the **simplified method** or those **benefiting from the tradesman's exemption**. Always request their tax certificate during onboarding.

### 3. Self-employed professionals (independent consultants, financial advisors, software consultants)

This is a very common profile in the SaaS world: independent consultants who recommend CRM, ERP or accounting software to their clients. These individuals earn **self-employment income**, not commercial income.

- Document: **Self-employment receipt** (nowadays mostly an e-SMM)
- VAT: 20%
- Withholding tax: The paying company deducts **20% income tax withholding** from the gross amount and reports it on the withholding tax return

### 4. Individuals who are not registered taxpayers (referral partners)

This group covers people who recommend a customer but have no regular commercial activity. Examples include an employee of one of your existing customers, an industry contact or someone making a one-off referral.

- Document: **Expense voucher** (prepared by the paying company and signed by the individual)
- Withholding tax: Generally **20% withholding tax** is deducted, since the payment counts as occasional commercial income (brokerage)
- VAT: Generally not charged on occasional transactions

There is an important threshold in this scenario. If the person starts receiving commissions regularly and continuously, the activity stops being "occasional" and may become a commercial activity. In that case, the person needs to register as a taxpayer. Someone who makes one or two referrals a year should not be treated the same way as someone who brings in five customers every month.

The partner model you choose directly affects this classification. If you haven't yet decided whether to build a reseller relationship or run a referral partnership, we recommend reading [our guide to the differences between reselling and referral partnerships](/blog/reseller-vs-referral-saas-partner-model).

## How much is the withholding tax? Concrete calculation examples

Working through the numbers makes the concepts clearer. The examples below show how the same commission plays out for different partner types. The assumption: the partner earned a 20% commission on an annual subscription sale of 250,000 TL excluding VAT. So the **commission amount is 50,000 TL**.

### Example 1: A limited company partner

| Item | Amount |
|---|---|
| Commission (excluding VAT) | 50,000 TL |
| VAT (20%) | 10,000 TL |
| Invoice total | 60,000 TL |
| Withholding tax | None |
| **Paid to partner** | **60,000 TL** |

You deduct the 10,000 TL as input VAT. The partner reports this VAT on its own return.

### Example 2: A self-employed consultant

| Item | Amount |
|---|---|
| Gross commission | 50,000 TL |
| Income tax withholding (20%) | -10,000 TL |
| VAT (20%) | +10,000 TL |
| **Paid to partner** | **50,000 TL** |
| Withholding tax to be reported on the withholding tax return | 10,000 TL |

An interesting equation appears here. Because the withholding and VAT rates are the same, the amount the partner receives appears equal to the gross commission. But this is an illusion. The partner will pay the VAT to the state and offset the withheld tax on their annual income tax return.

### Example 3: An individual who is not a registered taxpayer

The most common mistake here is mixing up net and gross.

**Scenario A, gross agreement:** If you said "Your commission is 50,000 TL":

- Gross: 50,000 TL
- Withholding tax (20%): 10,000 TL
- **Paid to the individual: 40,000 TL**

**Scenario B, net agreement:** If you said "You'll receive 50,000 TL", you need to gross it up:

- Gross = 50,000 / 0.80 = **62,500 TL**
- Withholding tax (20%): 12,500 TL
- Paid to the individual: 50,000 TL

As you can see, promising a net amount costs the company an extra 12,500 TL. A single word in the contract decides this difference.

Occasional income also has an **exemption threshold** that is updated every year. The individual may not have to file a return for occasional income below this threshold. However, the exemption does not remove your obligation to withhold tax. Remember that the exemption only concerns the individual's own tax return.

### Example 4: A partner based abroad

A partner company in Germany issued you a commission invoice of 2,000 USD for customer acquisition in Turkey. To keep the calculation simple, let's assume an exchange rate of 40 TL:

- Invoice amount: 2,000 USD × 40 = 80,000 TL
- Paid to partner: 2,000 USD (no VAT is added and the invoice carries no VAT)
- **Reverse-charge VAT:** Because the service is used in Turkey, you file and pay 80,000 × 20% = 16,000 TL on **VAT Return No. 2**. You can deduct the same amount on VAT Return No. 1. This usually makes it cash-flow neutral, but filing is mandatory.
- **Withholding tax:** Withholding tax applies to payments for professional services and intangible rights made to non-resident companies. Commission payments of a commercial nature may be assessed differently. In addition, if there is a **double taxation treaty** with the country concerned, a lower rate or an exemption may apply once you obtain a **certificate of tax residence** from the partner.

For cross-border payments, the nature of the payment (commercial, professional services or licensing) can change the outcome entirely. So in international partner programs, always classify the transaction with expert advice.

## Which document is issued, and when?

Timing matters as much as the document type. The date the document is issued must match when the commission payment becomes taxable.

- **Invoice:** Must be issued within the legal deadline from the date the service is completed, meaning the date the commission is earned. Under the Tax Procedure Law, this deadline is generally 7 days. However, special rules apply to e-invoices and e-archive invoices. Give your partners a clear rule, such as "issue your invoice within X days of the month-end commission statement."
- **Self-employment receipt:** Issued at the time of payment. In other words, the partner must issue the e-SMM when you make the payment.
- **Expense voucher:** Issued by the paying company. It requires the individual's identity details, address and signature. The withholding tax amount is shown on the document.

### Is "self-billing" possible in Turkey?

Short answer: generally, no. In some countries, the paying company can generate an invoice on the partner's behalf. In Turkey, however, the invoice is issued by the party providing the service. That's why your partner program needs a clear principle: **"no invoice, no payment."** The only exception is the expense voucher, and that applies only to individuals who are not registered taxpayers.

## How is withholding tax reported and paid?

The tax you withhold belongs to the state, not to you. You simply act as an intermediary in your capacity as the "tax-responsible party."

1. **Deduction:** When making the payment, you deduct the withholding tax from the gross amount.
2. **Filing:** The withheld tax is reported on the **Withholding and Social Security Premium Return**, generally by the 26th of the month following the payment.
3. **Payment:** The reported amount is paid within the same deadline.
4. **Reporting:** The return includes the partner's Turkish ID number or tax ID number, the gross amount and the withholding details. This lets the partner offset the withheld tax on their annual return.

Practical tip: at the end of each month, send your accounting team a separate report listing **"partners paid with withholding tax this month."** If this list can be generated automatically from your CRM or partner portal, the margin for error drops significantly.

## Which tax clauses should the partner agreement include?

Most tax disputes stem from clauses that weren't clarified in the contract from the start. Your partner agreement should cover at least the following:

- **Commission basis:** Is the commission calculated on the amount paid by the customer **excluding VAT**? Are discounts, refunds and uncollectible receivables deducted?
- **Gross/net wording:** A clear sentence such as "Commission amounts are gross; statutory deductions and taxes are applied to this amount."
- **Documentation obligation:** Which document the partner will issue, and within what timeframe.
- **Payment terms:** When the commission will be paid. For example, "the 15th of the month following customer payment" or "within 10 business days of receiving the document."
- **Notification of status changes:** The partner's obligation to notify you if their tax status changes (for example, an individual setting up a company).
- **Currency and exchange rate:** For commissions in foreign currency, which date and which rate will apply (usually the CBRT foreign exchange buying rate).
- **Stamp duty:** Stamp duty may arise if the contract states a specific amount. Specify who will bear it.

Making these clauses clear from the partner's first day should be part of the onboarding process. [When planning the first 90 days of partner onboarding](/blog/saas-partner-onboarding-90-day-plan), we recommend putting tax and payment information on the agenda in the first week.

## How do you set up a monthly commission operation? A step-by-step workflow

Knowing the tax rules isn't enough. You need a recurring, error-resistant monthly process. The workflow below is a practical template for the partner program of a mid-sized B2B SaaS company.

### Step 1: Collect the tax profile during onboarding

Make the following information mandatory fields during partner registration:

- Partner type (company / sole proprietorship / self-employed / individual / foreign)
- Tax certificate or identity details
- e-invoice registration status
- Bank details (IBAN, with the account holder name matching the legal entity name)
- Certificate of tax residence for foreign partners

### Step 2: Close the commission period

In the first business days of the month, calculate the previous month's commissions. If it's disputed which sale belongs to which partner, resolve it at this stage. To reduce disputes over lead ownership, [preventing lead conflicts with a deal registration process](/blog/partner-deal-registration-prevent-lead-conflicts) is a critical prerequisite.

### Step 3: Send the commission statement

Send each partner a statement that includes:

- Customers closed during the period and their amounts
- The commission rate applied
- Gross commission
- VAT and withholding tax applicable to the partner type
- The document type the partner must issue and the deadline

Delivering this statement through a partner portal improves transparency and cuts down on email traffic. If you haven't built the infrastructure yet, [our partner portal setup guide](/blog/how-to-build-a-partner-portal-b2b-saas) is a good starting point.

### Step 4: Check the document

Compare the invoice or receipt from the partner with the commission statement:

- Does the amount match?
- Is the VAT rate correct?
- Are the legal name and tax number correct?
- Does the description field state the nature of the service (e.g., "sales brokerage commission for the period ...")?

### Step 5: Make the payment and record the withholding tax

After payment, report the transactions with withholding tax to the accounting team. Send this list without waiting for the withholding tax return deadline.

### Step 6: Quarterly reconciliation

At the end of each quarter, run a brief reconciliation with your partners. Get mutual confirmation on total gross paid, tax withheld and outstanding documents. This step also prevents confusion when partners prepare their income tax returns at year-end.

## What are the most common mistakes?

These are the mistakes that teams running partner programs encounter again and again:

1. **Paying individuals without withholding tax:** Payments made without withholding because "it's a small amount, it won't matter" come back as the company's liability in an audit.
2. **Net/gross ambiguity:** The sales team quotes the partner a "net" figure, while the finance team calculates "gross."
3. **Treating regular individual partners as occasional:** Paying an individual who receives commissions every month with expense vouchers for years. This person may need to register as a taxpayer.
4. **Forgetting VAT Return No. 2 on foreign payments:** Even if the cash impact is neutral, failing to file creates a penalty risk.
5. **Paying before receiving the document:** Asking for documents after the fact is always harder. And payments without documentation may not be deductible as expenses.
6. **Calculating commission on the VAT-inclusive amount:** Calculating commission on the VAT-inclusive total of the customer invoice means overpaying the partner.
7. **Not tracking status changes:** Continuing to pay the old way after an individual referral partner sets up a company.

## Is it different for influencer and content creator partners?

Some SaaS companies work with people who create content on LinkedIn or YouTube under an affiliate model. In Turkey, the Income Tax Law includes a special exemption for social media content creators, along with a system in which withholding tax is applied through the bank. However, whether an affiliate commission earned from selling a B2B SaaS product falls within this scope can depend on the nature of the income and is not always clear-cut.

The practical approach: clarify your content creator partner's tax status just as you would for any other partner. If there's any uncertainty, get expert advice. For the operational management of collaborations with content creators, getting support from specialized services such as [influencer marketing platform Brand Corner](https://www.brandcorner.co) can make it easier to standardize contract and payment processes.

## What should you automate as your partner program grows?

An Excel spreadsheet may be enough when you're working with 10 partners. Once you reach 100, manual processes lead to both lost time and errors. During the growth phase, prioritize automating these areas:

- **Automatic calculation by partner type:** The status entered in the partner profile should automatically calculate VAT and withholding tax on the commission statement.
- **Document tracking:** Automatic reminders to partners whose invoices haven't arrived.
- **Accounting integration:** Transferring approved commissions to your accounting software.
- **Withholding tax report:** A ready-made report for the monthly withholding tax return.
- **Status alert:** An alert to the finance team when an individual partner's annual total commission exceeds a certain threshold. This is useful for tracking the occasional vs. commercial distinction.

These automations directly improve your partners' experience of working with you. A partner who gets paid on the same day every month, with the same transparency, puts their energy into selling.

## Frequently asked questions

### What is the withholding tax rate on partner commissions?

The rate depends on the partner's status. Commission payments to self-employed professionals and to individuals who are not registered taxpayers are generally subject to 20% withholding tax. Commission payments made against an invoice to companies and to individuals earning commercial income are generally not subject to withholding tax.

### How do you pay a referral commission to someone who is not a registered taxpayer?

The paying company prepares an expense voucher, collects the person's identity details and withholds tax from the gross amount. The withheld tax is reported and paid on the following month's withholding tax return. If the person starts receiving commissions regularly, they may need to register as a taxpayer.

### Do you pay VAT when paying commission to a partner abroad?

If the service is used in Turkey, the Turkish paying company files and pays VAT under the reverse-charge mechanism on VAT Return No. 2. Since this amount can generally be deducted in the same period, the cash impact stays limited. For withholding tax, the nature of the payment and any double taxation treaty with the country concerned are the deciding factors.

### Should partner commission be calculated on the VAT-inclusive amount?

The common practice is to calculate the commission on the amount paid by the customer excluding VAT. Because VAT is a tax passed on to the state, it doesn't represent company revenue. Stating this rule clearly in the partner agreement prevents future disputes.

## Conclusion

Withholding tax and invoicing on partner commissions may look like a job for the accounting team at first glance. In reality, they are among the cornerstones of the partner experience and the program's long-term sustainability. Classifying your partners correctly, clarifying the gross/net distinction in the contract, standardizing the document and payment schedule, and automating the process as you grow will both reduce your tax risk and strengthen your partners' trust in you.

In summary, remember:

- **Company and sole proprietorship:** Invoice + VAT, generally no withholding tax.
- **Self-employed professional:** e-SMM + VAT + 20% withholding tax.
- **Individual:** Expense voucher + generally 20% withholding tax.
- **Foreign partner:** Reverse-charge VAT + withholding tax assessment based on the treaty and the nature of the payment.

If you'd like to design your partner program's commission structure, payment operations and partner portal infrastructure together, the SAAS Corner team is here to help. [Get in touch with us](/en/contact) to build a scalable program that partners can trust.
