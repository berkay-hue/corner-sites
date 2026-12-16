---
title: "How to Calculate NRR: Net Revenue Retention in B2B SaaS"
description: "How to calculate net revenue retention (NRR) in SaaS: formula, worked example, expansion and churn impact, and tips for companies in Turkey."
date: "2026-12-17"
category: "SaaS Growth"
image: "https://images.pexels.com/photos/39205099/pexels-photo-39205099.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "How to Calculate NRR: A Guide to Net Revenue Retention in B2B SaaS"
alt: "nrr-nasil-hesaplanir-b2b-saas-net-gelir-tutma"
---

**NRR (Net Revenue Retention) shows what percentage of the recurring revenue you had from existing customers at the start of a period you still retain at the end of it.** The formula is: **NRR = (Starting MRR + Expansion − Contraction − Churn) ÷ Starting MRR × 100.** Revenue from new customers is excluded from this calculation. An NRR above 100% means your revenue is growing even if you don't win a single new customer.

In B2B SaaS, NRR is one of the metrics investors, boards and growth teams watch most closely. The reason is simple: in a single number, NRR tells you whether your product truly creates value for customers, whether your post-sale processes are working and whether your growth is sustainable. In this guide, we walk through how to calculate NRR step by step with examples, cover the most common calculation mistakes and share concrete ways to improve the metric.

## What is NRR and why does it matter so much?

NRR measures whether your existing customer base is growing in revenue terms over time. If a customer pays you 10,000 TL a month and, a year later, is paying 14,000 TL after adding users and buying an extra module, that customer contributes positively to your NRR. If another customer downgrades their plan or cancels their subscription, that pulls NRR down.

So why does it matter so much?

- **It shows the quality of growth.** A company that grows by acquiring new customers but can't retain them is constantly pouring water into a leaky bucket. NRR measures the size of that leak.
- **It determines the return on acquisition costs.** The marketing and sales budget you spend to win a customer becomes more profitable the longer that customer stays and the more they grow.
- **It directly affects valuation.** Investors see a high NRR as proof of product-market fit and pricing power.
- **It gives teams a shared language.** Sales, customer success, product and finance teams can align around the same metric.

To interpret NRR correctly, you first need a solid grasp of the core revenue metrics. If you haven't yet nailed down MRR, ARR and churn, we recommend reading [our guide to calculating MRR, ARR and churn in SaaS](/blog/saas-mrr-arr-churn-calculation); NRR is built on top of these metrics.

## What goes into the NRR formula?

The NRR formula has four core components. Defining each one clearly is critical to an accurate calculation.

### Starting MRR (or ARR)

This is the total recurring revenue from your existing customers on the first day of the measurement period. For example, if the monthly total of all your active subscriptions on January 1 is 1,000,000 TL, that is your starting MRR. This figure is the reference point that stays fixed throughout the period.

### Expansion

This is the additional recurring revenue generated from existing customers during the period. It includes:

- **Upsell:** The customer moving to a higher-tier plan.
- **Cross-sell:** The customer purchasing an additional product or module.
- **User/seat growth:** New users added under seat-based pricing.
- **Usage-based growth:** Growth in consumption metrics such as API calls, transaction volume or storage.
- **Price increases:** List price updates applied to existing customers (it's important to report this item separately, as we'll discuss below).

### Contraction

This is a decline in revenue without losing the customer. Downgrades, reducing the number of users, cancelling a module or applying a permanent discount all fall into this category.

### Churn

This is the recurring revenue lost from customers who cancel their subscription entirely. If a customer paying 8,000 TL a month cancels, 8,000 TL is added to churn.

Using these four components, the formula looks like this:

**NRR = (Starting MRR + Expansion − Contraction − Churn) ÷ Starting MRR × 100**

The most important point to note here: **Revenue from new customers acquired during the period does not enter the formula in any way.** NRR measures only the accounts that were already your customers at the start of the period.

## How do you calculate NRR? A step-by-step example

To make the theory concrete, let's work through a fictional B2B SaaS company. This company offers a CRM add-on for sales teams and charges a monthly per-user fee.

1. **Define the measurement period.** In this example, we're looking at one quarter: January 1 – March 31.

2. **Determine starting MRR.** As of January 1, the total monthly revenue from 200 active customers is **1,000,000 TL**.

3. **Add up expansion revenue.** Over the quarter:
   - 15 customers added users worth a total of 60,000 TL.
   - 8 customers upgraded to a higher plan, bringing in 40,000 TL of additional MRR.
   - 5 customers purchased the reporting module, adding 20,000 TL of MRR.
   - **Total expansion: 120,000 TL**

4. **Calculate contraction.** 6 customers reduced their user count or downgraded; the total decline was **30,000 TL**.

5. **Calculate churn.** 7 customers cancelled their subscriptions; their combined MRR was **50,000 TL**.

6. **Apply the formula.**
   - (1,000,000 + 120,000 − 30,000 − 50,000) ÷ 1,000,000 × 100
   - 1,040,000 ÷ 1,000,000 × 100 = **104%**

Even if this company won 20 new customers during the quarter and added 150,000 TL of new MRR, that figure doesn't count toward NRR. The company's total MRR may have risen to 1,190,000 TL, but NRR only tells you that the existing base grew to 104%.

What does this result tell us? The company lost 80,000 TL to churn and contraction, but more than offset that loss by generating 120,000 TL in expansion from existing customers. In other words, the existing customer base is growing on its own.

## Should you calculate it monthly, quarterly or annually?

NRR can be calculated over different periods, but the most widely accepted approach in the industry is **annual NRR**. There are several reasons for this:

- **It reduces seasonality.** In B2B, purchasing behavior fluctuates around budget cycles, year-end closes and holiday months.
- **It accurately reflects annual contracts.** Many B2B customers sign annual contracts; expansion and churn mostly happen at renewal dates.
- **It enables comparability.** Investors and industry reports generally use annual NRR as the benchmark.

### Cohort-based annual NRR

The most reliable method is a cohort-based calculation:

1. Define all customers who were active 12 months ago as a cohort.
2. Record their total MRR at that date (e.g., 800,000 TL).
3. Calculate the current total MRR of those same customers. Churned customers count as zero (e.g., 880,000 TL).
4. Divide current MRR by starting MRR: 880,000 ÷ 800,000 = **110%**.

This method automatically captures all expansion, contraction and churn movements in between, and is less error-prone than adding up individual line items.

### A word of caution when annualizing monthly NRR

You can't get an annual figure by multiplying monthly NRR by 12; you need to account for the compounding effect. For example, if your monthly NRR is consistently 101%, the annual equivalent is roughly 1.01¹² ≈ **112.7%**. Likewise, a monthly NRR of 99% corresponds to about **88.6%** on an annual basis. Seeing how much small monthly differences grow by year-end gives teams a sense of urgency.

## What's the difference between NRR and GRR?

The sister metric you should always track alongside NRR is **GRR (Gross Revenue Retention)**. GRR measures only losses, without counting expansion revenue:

**GRR = (Starting MRR − Contraction − Churn) ÷ Starting MRR × 100**

Going back to the example above:

- (1,000,000 − 30,000 − 50,000) ÷ 1,000,000 × 100 = **92%**

GRR can never exceed 100%. Reading the two metrics together gives you a much richer picture:

- **High NRR + high GRR:** The healthiest picture. Customers are staying and growing.
- **High NRR + low GRR:** Expansion is strong, but churn is serious. Growth from a few large customers may be masking many losses. This situation is fragile.
- **Low NRR + high GRR:** Customers are staying but not growing. The product's expansion potential or pricing structure should be questioned.
- **Low NRR + low GRR:** There's both a retention and a growth problem; the priority should be fixing product value and onboarding.

## What's a good NRR?

There's no single right answer to this question; your target audience, pricing model and company stage are the deciding factors. Still, there are some generally accepted frameworks in the industry:

- **Below 100%:** Your existing customer base is shrinking. You have to keep winning new customers to grow, which can make acquisition costs unsustainable.
- **Around 100%:** You're offsetting your losses with expansion. It's a solid foundation, but growth depends entirely on new sales.
- **Well above 100%:** Your existing customer base has become a growth engine in its own right. Many investors view this level as a strong signal.

Expectations also vary by segment:

- In **SMB-focused SaaS** products, customers switch providers or go out of business more often and have limited budgets, so NRR generally runs lower.
- In **enterprise-focused SaaS** products, contracts are longer, switching costs are high and there's more potential for cross-departmental expansion, so NRR is generally higher.
- At companies with **usage-based pricing**, revenue naturally increases as the customer's business grows, which supports NRR.

For small-scale products operating in niche markets, the dynamics work differently still. Our article on [B2B micro-SaaS strategies for growing independently in niche markets](https://saascorner.co/blog/b2b-micro-saas-nislerde-bagimsiz-buyume-stratejileri-2026) covers revenue retention with a limited customer base.

The best approach is to use your own historical performance as the benchmark and aim for quarter-over-quarter improvement.

## What are the most common NRR calculation mistakes?

Although NRR has a seemingly simple formula, many companies calculate it incorrectly in practice. The most common mistakes are:

### 1. Including new customer revenue

This is the most fundamental mistake. Customers acquired during the period don't count toward that period's NRR, even if they expand from their very first month. They are, however, included in the starting cohort of the next measurement period.

### 2. Including one-time revenue

Non-recurring revenue such as setup fees, consulting, training and custom development should not be included in NRR. NRR measures only **recurring** revenue.

### 3. Not separating currency and inflation effects

This is a critical issue for SaaS companies operating in Turkey. If you price in TL and apply regular price increases during periods of high inflation, your NRR may look very high on paper. But a significant part of that growth is compensation for inflation, not a real increase in value. Suggested solutions:

- Report expansion from price increases as a **separate line item** from expansion driven by usage or upsell.
- If possible, calculate NRR both in TL and on a foreign-currency or inflation-adjusted basis.
- If you price in a foreign currency, keep your reporting currency constant.

### 4. Misclassifying returning customers

When a customer who churned six months ago comes back, that revenue should be tracked separately as **reactivation**, not expansion. Otherwise, your expansion figures will be inflated.

### 5. Misrepresenting multi-year contracts

Counting the full value of a three-year prepaid contract as a single month's MRR completely distorts the calculation. Contract value should be divided by its term and normalized to a monthly figure.

### 6. Ignoring discounts

Permanent discounts should be counted as contraction. Temporary promotional discounts, on the other hand, should be flagged separately, and the revenue increase when they expire should not be counted as expansion.

## How do you track NRR in your CRM?

The key to tracking NRR reliably is having data flow from a single source with consistent definitions. Manual calculations in Excel work at small scale, but as your customer count grows, so does the margin for error.

We recommend setting up the following structure in your CRM and billing system:

1. **Account-level MRR field:** Each customer's current MRR should be pulled automatically from the billing system.
2. **Revenue movement types:** Every MRR change should be tagged as "new," "expansion," "contraction," "churn," "reactivation" or "price update."
3. **Movement reason field:** For contraction and churn, selecting a reason from a drop-down menu (budget constraints, switch to a competitor, missing product functionality, company closure, etc.) should be mandatory.
4. **Cohort report:** Build a report that groups customers by their initial subscription date and tracks the MRR development of each cohort.
5. **Dashboard:** NRR, GRR, expansion rate and churn rate should be visible on a single screen, on both a monthly and annual basis.

This infrastructure does more than calculate the metric; it also reveals which segment, which sales rep's portfolio or which acquisition channel produces higher NRR. If you sell through a partner channel, breaking NRR down by partner provides highly valuable insights; we covered this topic in detail in [our guide to partner-specific data analytics](https://saascorner.co/blog/partnerlere-ozel-veri-analitigi-b2b-saas-ta-buyume-rehberi).

For companies looking to build a more comprehensive setup for revenue operations automation and reporting architecture, [the strategy and automation solutions of Corner Group](https://cornergroup.co), our group's parent company, can also be a good starting point.

## What should you do to increase NRR?

There are two levers for increasing NRR: **reducing losses** (churn and contraction) and **increasing expansion**. Here are concrete steps you can take on both sides:

### Reducing losses

- **Strengthen your onboarding process.** Having customers experience the product's core value in the first few weeks is the strongest predictor of long-term retention. Measure "time to first value" and shorten it.
- **Build a customer health score.** Combine signals such as login frequency, active user ratio, core feature usage, number of support tickets and late payments to assign each account a risk score.
- **Intervene proactively with at-risk accounts.** Require the customer success team to reach out within a set timeframe to accounts whose health score drops.
- **Start the renewal process early.** For annual contracts, begin renewal conversations at least 90 days before the contract ends. By the final week, it's usually too late to fix dissatisfaction you've only just noticed.
- **Analyze churn reasons systematically.** Categorize churn reasons every quarter and bring the three most frequently recurring reasons onto the product roadmap.

### Increasing expansion

- **Align pricing with value.** Build a model in which the fee a customer pays naturally increases as the value they get increases. Per-user, usage-based or hybrid models support this.
- **Design clear plan tiers.** Each higher tier should include features that a customer at a specific growth stage will genuinely need.
- **Monitor expansion signals.** Automatically flag accounts that are approaching their user limit, using certain features heavily or adding users from new departments, and notify the account manager.
- **Develop a multi-product strategy.** Selling a second or third product to an existing customer is usually far more efficient than acquiring a new one. We covered this approach in detail in our article on [growing with multiple products and SaaS portfolio selling](https://saascorner.co/blog/saas-portfoy-satisi-coklu-urunlerle-buyume-stratejileri).
- **Plan for business-unit-level spread (land and expand).** With enterprise customers, starting with a single team and gradually expanding to other departments is one of the most powerful engines of NRR. Turn your existing users into internal champions.
- **Give the customer success team expansion targets.** The customer success team should be incentivized not only to prevent churn but also to create expansion opportunities. Just be careful that the team doesn't lose its advisory role and turn into salespeople.

### A concrete example scenario

Consider a fictional SaaS company with an annual NRR of 95%. Their analysis reveals that a large share of churn comes from customers who don't use the product enough in the first 90 days, and that expansion comes almost entirely from a handful of large accounts. The company takes the following steps:

1. It launches a structured onboarding program covering the first 30 days.
2. It builds a health score based on usage data and creates a weekly intervention plan for at-risk accounts.
3. It designs a new "growth plan" for mid-market customers.
4. It rolls out automated notifications and account manager calls for accounts that have used most of their user limit.

The impact of a program like this typically becomes visible in cohort reports within a few quarters. What matters is setting up, from the outset, a reporting infrastructure that can measure the impact of each step individually.

## Frequently asked questions

### Can NRR be above 100%?

Yes, it can, and that's a highly desirable outcome. NRR rises above 100% when expansion revenue from existing customers exceeds losses from churn and contraction. This means your revenue is growing even if you don't win any new customers.

### Are new customers included in the NRR calculation?

No, they aren't. NRR measures only the revenue change of customers who were already active at the start of the measurement period. Customers acquired during the period are added to the starting cohort of the next period.

### What's the difference between NRR and churn rate?

Churn rate measures only lost customers or revenue. NRR, by contrast, factors in contraction and expansion alongside losses to show the net revenue change of the existing customer base. NRR can be high despite high churn thanks to strong expansion, which is why the two metrics should be tracked together.

### Should an early-stage SaaS company track NRR?

Yes, but it should be interpreted with care. When the customer count is low, the loss or growth of a single customer can cause NRR to swing significantly. At this stage, reading NRR together with logo retention and usage metrics gives a more reliable picture.

## Conclusion

NRR is one of the clearest indicators of how solid a foundation your B2B SaaS company's growth rests on. To calculate it correctly, you need to exclude new customer revenue and one-time payments, clearly define expansion, contraction and churn, and—especially in Turkey—report price increases and inflation effects separately. Reading NRR alongside GRR, running cohort-based analysis and building a consistent revenue movement structure in your CRM turn this metric from a mere reporting figure into a genuine management tool.

The real value lies in the steps you take to improve NRR once you've measured it: strong onboarding, proactive customer success, value-aligned pricing and systematic expansion processes. If you want to restructure your sales, customer success and revenue operations around NRR, [get in touch with the SAAS Corner team](/en/contact) and let's build your growth infrastructure together.
