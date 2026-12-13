---
title: "How to Calculate MRR, ARR and Churn in SaaS: Formula Guide"
description: "A step-by-step guide to calculating MRR, ARR and churn rate for B2B SaaS companies, with formulas, worked examples and common mistakes to avoid."
date: "2026-12-14"
category: "SaaS Growth"
image: "https://images.pexels.com/photos/7108759/pexels-photo-7108759.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "How to Calculate MRR, ARR and Churn in SaaS: Formula Guide"
alt: "saas-mrr-arr-churn-nasil-hesaplanir"
---

In a SaaS company, **MRR (Monthly Recurring Revenue)** is the sum of the recurring revenue from all active subscriptions, normalized to a monthly amount. **ARR (Annual Recurring Revenue)** is usually calculated as MRR × 12. **Churn rate** is calculated by dividing the number of customers (or MRR) lost during a period by the number of customers (or MRR) at the start of that period, then multiplying by 100. The formulas look simple, but once annual contracts, discounts, mid-period upgrades and one-time fees come into play, the numbers can easily become misleading.

In this guide, we cover the formulas for all three metrics, their components and the most common mistakes. We'll also build a monthly metrics report from start to finish using a numerical example. The goal is to help you use the same reliable number everywhere, from your investor deck to your sales team's quota plan.

## What is MRR and how is it calculated?

MRR shows the predictable subscription revenue the company will generate "this month, if everything stays as it is." It is not the same as accrued revenue in your accounting or the cash that lands in your bank account. MRR is an operational metric, and it shows the direction of your growth.

### The basic MRR formula

In its simplest form, the formula is:

**MRR = Number of active customers × Average revenue per account (ARPA)**

A more accurate method is to add up the monthly value of each subscription individually:

**MRR = Σ (Monthly normalized amount of each active subscription)**

For example, if you have 40 customers paying 3,000 TL per month and 15 customers paying 8,000 TL per month:

- 40 × 3,000 = 120,000 TL
- 15 × 8,000 = 120,000 TL
- **Total MRR = 240,000 TL**

### How do you normalize annual and multi-month contracts?

In B2B SaaS, a significant share of customers pay annually upfront. Adding that amount to the MRR of the month in which it was paid is the most common and most dangerous mistake. The correct approach is to divide the contract value by the number of months in the contract:

- 60,000 TL annual upfront payment → **5,000 TL MRR**
- 27,000 TL 6-month contract → **4,500 TL MRR**
- 96,000 TL 2-year contract → **4,000 TL MRR**

Discounts should also be reflected in MRR on a net basis. If you give a 20% discount on a plan with a list price of 10,000 TL per month, you record 8,000 TL in MRR. For temporary discounts given for the first three months, there are two approaches. The conservative approach is to record the discounted amount and log the increase as "expansion" once the discount ends. Whichever method you choose, consistency is what matters.

### What is excluded from MRR?

Every non-recurring item should be left out of MRR:

- **Setup, onboarding and training fees:** These are one-time.
- **Consulting and custom development projects:** These are project-based.
- **Trial users:** They don't count as customers until payment begins.
- **VAT and taxes:** MRR is always calculated excluding taxes.
- **Uncollectible or suspended accounts:** Set a rule for flagging accounts as churned once they have gone unpaid for longer than a certain period (e.g., 30–60 days).

Usage-based pricing is a bit more complicated. The fixed base fee is included in MRR. For the variable portion, companies typically use the average of the last three months or report it as a separate metric.

An additional note for companies in Türkiye that price in dollars or euros: Exchange rate fluctuations can inflate or shrink MRR in TL terms even when nothing has changed on the customer side. Using a **fixed exchange rate** for reporting (e.g., the rate at the start of the year) or tracking MRR in the pricing currency lets you separate real growth from currency effects.

## What are the components of MRR?

A single MRR figure tells you "how much," but not "why" it changed. That's why MRR movement needs to be broken down into five components:

1. **New MRR:** MRR from customers who started paying for the first time this month.
2. **Expansion MRR:** The increase from existing customers upgrading their plan, adding users or purchasing additional modules.
3. **Contraction MRR:** MRR lost when existing customers downgrade their plan or reduce users.
4. **Churned MRR:** MRR lost from customers who cancel their subscription entirely.
5. **Reactivation MRR:** MRR from customers who previously left and have come back.

These components give us the following formula:

**Net New MRR = New + Expansion + Reactivation − Contraction − Churned**

**End-of-period MRR = Start-of-period MRR + Net New MRR**

This breakdown is extremely valuable strategically. Two companies can show the same 50,000 TL of net growth in a given month. For one, that growth may come from healthy expansion, while the other may be masking high churn with aggressive new sales. The second company will start shrinking the moment its sales engine slows down.

One of the most effective ways to grow Expansion MRR is to offer additional products and modules to existing customers. We covered this topic in detail in our article on [growth through multiple products and SaaS portfolio sales](https://saascorner.co/blog/saas-portfoy-satisi-coklu-urunlerle-buyume-stratejileri).

## How is ARR calculated and how does it differ from MRR?

ARR is the annual equivalent of recurring revenue. The standard formula:

**ARR = MRR × 12**

Alternatively, companies that work primarily with annual contracts can calculate ARR directly:

**ARR = Σ (Annual normalized value of each active contract)**

A company with a monthly MRR of 550,000 TL has an ARR of 6,600,000 TL.

### Which metric should each company emphasize?

- **SMB-focused products with mostly monthly subscriptions:** MRR is more meaningful, because things change quickly and require monthly tracking.
- **Companies selling to enterprises on annual and multi-year contracts:** ARR is more meaningful. Investors and senior management usually talk about scale in terms of ARR.

### Concepts often confused with ARR

- **Run-rate revenue:** Multiplying the last month's total revenue (including one-time fees) by 12. This is not ARR.
- **Bookings:** The total value of signed contracts. A 3-year contract worth 300,000 TL creates 300,000 TL in bookings but adds only 100,000 TL to ARR.
- **Contracted ARR (CARR):** Also includes contracts that have been signed but have not yet started. It must always be stated separately in reporting.

Mixing these concepts up in the same presentation causes a serious loss of credibility, especially in investor meetings.

## How is churn calculated?

Churn shows the rate at which you lose customers or revenue. There are two main types of churn in B2B SaaS, and they often tell very different stories.

### How is customer churn (logo churn) calculated?

**Customer churn rate = (Number of customers lost during the period ÷ Number of customers at the start of the period) × 100**

If you had 200 customers at the start of the month and 6 customers canceled their subscriptions during the month:

6 ÷ 200 × 100 = **3% monthly customer churn**

One point to watch: New customers acquired during the month are not added to the denominator. These customers are very unlikely to churn that month, so they inflate the denominator and make churn look better than it is.

### How is revenue churn calculated?

Logo churn gives every customer equal weight. But losing a customer paying 1,500 TL per month is not the same as losing one paying 40,000 TL. That's why revenue churn should be measured as well.

**Gross Revenue Churn = ((Churned MRR + Contraction MRR) ÷ Start-of-period MRR) × 100**

**Net Revenue Churn = ((Churned MRR + Contraction MRR − Expansion MRR) ÷ Start-of-period MRR) × 100**

Net revenue churn can be negative. This means expansion from your existing customers exceeds your losses, and it's one of the strongest growth positions a SaaS company can achieve. Your revenue grows even if you don't win a single new customer.

### What are NRR and GRR?

These two retention metrics, which look at churn from the opposite side, are among the metrics investors ask about most often:

- **NRR (Net Revenue Retention) = ((Start-of-period MRR + Expansion − Contraction − Churned) ÷ Start-of-period MRR) × 100**
- **GRR (Gross Revenue Retention) = ((Start-of-period MRR − Contraction − Churned) ÷ Start-of-period MRR) × 100**

GRR can never exceed 100%, because it doesn't account for expansion. NRR, however, can go above 100%. NRR is usually calculated annually and on a cohort basis: you look at how much MRR the customer group from a year ago generates today. Reactivation MRR and new customers are excluded from this calculation.

### How do you convert monthly churn to annual churn?

Multiplying 3% monthly churn by 12 and calling it "36% annual churn" is wrong. Churn compounds, because each month's losses come from a smaller remaining base. The correct formula:

**Annual churn = 1 − (1 − monthly churn)^12**

For 3% monthly churn: 1 − (0.97)^12 = 1 − 0.694 = **approximately 30.6%**

For 1% monthly churn, annual churn comes to approximately 11.4%. The difference may look small, but it leads to significant deviations in customer lifetime value calculations.

## Step by step: How do you prepare a monthly metrics report?

To make the theory concrete, let's work through one month of data from a fictional B2B SaaS company.

**Start of the month:**
- Active customers: 200
- MRR: 500,000 TL

**Movements during the month:**
- 12 new customers, each paying 5,000 TL per month → New MRR: 60,000 TL
- Plan upgrades from existing customers → Expansion MRR: 25,000 TL
- Plan downgrades → Contraction MRR: 10,000 TL
- 6 customers canceled → Churned MRR: 30,000 TL
- 1 former customer came back → Reactivation MRR: 5,000 TL

### Step 1: Calculate Net New MRR

60,000 + 25,000 + 5,000 − 10,000 − 30,000 = **50,000 TL**

### Step 2: Find end-of-period MRR and ARR

- End-of-period MRR: 500,000 + 50,000 = **550,000 TL**
- ARR: 550,000 × 12 = **6,600,000 TL**
- Monthly MRR growth: 50,000 ÷ 500,000 = **10%**

### Step 3: Calculate customer churn

- 6 ÷ 200 = **3% monthly logo churn**
- Annual equivalent: approximately **30.6%**
- End-of-period customer count: 200 − 6 + 12 + 1 = **207**

### Step 4: Calculate revenue churn and retention

- Gross revenue churn: (30,000 + 10,000) ÷ 500,000 = **8%**
- Net revenue churn: (30,000 + 10,000 − 25,000) ÷ 500,000 = **3%**
- Monthly NRR: (500,000 + 25,000 − 10,000 − 30,000) ÷ 500,000 = **97%**
- Monthly GRR: (500,000 − 10,000 − 30,000) ÷ 500,000 = **92%**

### Step 5: Interpret the results

At first glance, 10% monthly growth looks impressive. Once you drill into the components, the picture changes. The company lost 40,000 TL of the 60,000 TL it gained from new sales to losses in its existing base. The fact that gross revenue churn is much higher than logo churn (8% vs. 3%) indicates that the lost customers were accounts paying above average, or that there were significant plan downgrades. In this situation, here's what needs to be done:

- Examine the segment, sales source and usage data of the 6 churned customers
- Talk to customers who downgraded to understand their perception of value
- Question whether the sales team is targeting customers with the right profile

The last point is often overlooked. Yet a significant share of churn begins at the sales stage, the moment a deal is signed with the wrong customer. We examined this topic in detail in our article on [finding qualified customers to prevent churn at the sales stage](https://saascorner.co/blog/b2b-saas-satista-churn-onleyici-nitelikli-musteri-bulmak).

## How do MRR and churn data shape growth decisions?

These metrics are not just line items in a report. They feed into many decisions, from the marketing budget to the hiring plan.

### Customer lifetime value (LTV)

**LTV = (ARPA × Gross margin) ÷ Monthly customer churn rate**

In our example, if ARPA is 2,500 TL (500,000 ÷ 200), gross margin is 80% and monthly churn is 3%:

(2,500 × 0.80) ÷ 0.03 = **approximately 66,667 TL**

When churn drops from 3% to 2%, LTV rises to 100,000 TL. A one-point improvement in churn increases value per customer by roughly 50%. That's why reducing churn is often a more profitable investment than acquiring new customers.

### CAC payback period

**CAC Payback (months) = CAC ÷ (New customer ARPA × Gross margin)**

If the total cost of acquiring a customer (CAC) is 20,000 TL and new customers pay 5,000 TL per month:

20,000 ÷ (5,000 × 0.80) = **5 months**

For this calculation to be sound, CAC needs to be measured correctly. And one of the most important inputs to CAC is lead cost. We explained this calculation step by step in our [guide to calculating cost per lead (CPL) in B2B](/blog/b2b-cost-per-lead-cpl-calculation).

### Tracking MRR by channel

MRR should be tracked not only as a total but also by the channel the customer came from: inbound, outbound, partner and referral. Some channels may bring in more new MRR while producing higher churn. Others bring in customers more slowly, but those customers are more loyal. For those who want to track the MRR, expansion and churn performance of customers from the partner channel separately, our article on [partner-specific data analytics](https://saascorner.co/blog/partnerlere-ozel-veri-analitigi-b2b-saas-ta-buyume-rehberi) is a good place to start.

Teams that want to increase the outbound channel's contribution to New MRR can get support from specialist teams such as [Sales Corner, which offers data-driven B2B sales and lead generation services](https://salescorner.co), to fill their pipeline with companies that fit the right profile. The real goal here is not simply more customers, but customers who stay, with lower churn.

## Which tools should you use to track these metrics?

Knowing the right formula is useless unless the data is kept in the right place. A healthy metrics infrastructure typically consists of three layers:

1. **Billing system:** Subscription amounts, start and end dates, discounts and cancellations are stored here. This should be the single source of truth for MRR.
2. **CRM:** This is where you record which channel the customer came from, which sales rep closed the deal, and the customer's segment and industry. Matching billing data with the CRM makes channel- and segment-based churn analysis possible.
3. **Reporting layer:** Subscription analytics tools, BI dashboards or, in the early stages, a well-structured spreadsheet. What matters is that MRR movements are automatically broken down into the five components.

For early-stage companies, a well-designed spreadsheet is enough. Each row is a subscription, each column is a month, and the cells contain the normalized monthly amount. New, Expansion, Contraction and Churn can easily be derived from this structure. Once your customer count reaches the hundreds, manual tracking starts producing errors and it's time to move to automation.

## What are the most common calculation mistakes?

These are the mistakes that recur in the reports of many SaaS companies:

- **Recording an annual upfront payment in a single month's MRR:** You see a big spike in the month of payment, followed by declines in the months after.
- **Including one-time fees in MRR:** Setup and training revenue makes growth look better than it is.
- **Adding new customers acquired during the month to the churn denominator:** Churn looks lower than it is.
- **Multiplying monthly churn by 12:** This overstates annual churn and distorts the LTV calculation.
- **Confusing the cancellation date with the contract end date:** If a customer gives notice of cancellation in March but their contract ends in June, the churn is recorded in June. In the meantime, it is tracked separately as at-risk MRR.
- **Looking only at logo churn:** The loss of large accounts hides behind a small percentage.
- **Mistaking currency effects for growth:** With foreign-currency pricing, an increase in TL is not operational growth.
- **Definitions that vary from team to team:** If finance, sales and customer success teams use different churn definitions, meetings turn into arguments over numbers. Write a single metrics glossary and share it with everyone.

## Frequently asked questions

### Is MRR the same as revenue?

No. MRR is an operational metric that shows only recurring subscription revenue, normalized to a monthly amount. Accounting revenue also includes one-time fees, consulting and project revenue. Collections, on the other hand, refer to cash inflows. A customer who pays annually upfront generates high collections in the month of payment but contributes only one-twelfth of the annual amount to MRR.

### What is a good churn rate for B2B SaaS?

There's no single right number. An acceptable churn rate varies by customer segment, contract structure and price level. SMB-focused products with monthly subscriptions naturally see higher churn. Companies with annual contracts and enterprise customers are expected to have much lower churn. The healthiest approach is to track your own churn rate on a cohort basis and focus on improving the trend over time.

### Should churn on annual contracts be measured monthly or annually?

If you work primarily with annual contracts, it makes more sense to measure churn by renewal period. Monthly churn is misleading in this case, because customers can only leave at their renewal date. In this model, the renewal rate and cohort-based NRR are more reliable indicators than the monthly churn percentage.

### What does negative net revenue churn mean?

It means expansion from your existing customers (plan upgrades, additional users, additional modules) exceeds your total losses and contraction. In this case, NRR is above 100% and your MRR grows even if you don't win any new customers. It's a strong signal that the product is spreading within customer accounts and that your pricing scales with the value delivered.

## Conclusion

MRR, ARR and churn are the three core indicators that take the pulse of a SaaS company. The formulas themselves are simple. The real difference comes from applying them with consistent definitions, correct normalization and a breakdown into their components. An executive looking at total MRR sees only the size of the business. An executive who tracks New, Expansion, Contraction and Churn separately sees where growth is coming from, where it's leaking and which channel is truly creating value.

With the steps in this guide, you can build your own monthly metrics report, break churn down by logo and revenue, and put your LTV and CAC payback calculations on a solid foundation. If you want to set up your metrics infrastructure, bring your CRM and billing data together, or build a growth plan focused on acquiring low-churn customers, [get in touch with the SAAS Corner team](/en/contact). Let's read your numbers together and plan your next growth move.
