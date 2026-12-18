---
title: "How to Track Renewal Opportunities in Your Pipeline"
description: "Learn how to track renewal dates for subscription and maintenance contracts in your pipeline, with early-warning stages and risk signals."
date: "2026-12-18"
category: "Pipeline"
image: "https://images.pexels.com/photos/6016350/pexels-photo-6016350.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "How to Track Renewal Opportunities in Your Pipeline"
alt: "yenileme-firsatlari-pipeline-nasil-takip-edilir"
---

Renewal opportunities should be tracked in your pipeline as a distinct opportunity type, separate from new business, with their own stages and opened automatically **at least 90-120 days before** the contract end date. Every renewal opportunity should have four required fields: contract end date, current annual value, termination notice period and a risk score. Renewals should also be reported weekly under "committed," "at risk" and "lost." In short, a renewal is not something to manage on the assumption that "they're already our customer, they'll renew anyway." It is a pipeline item that deserves at least as much discipline as new business.

At many B2B companies, renewals either never show up in the CRM or live on accounting's invoice list. The result is all too familiar. The account manager calls the customer two weeks before the end date and learns that the decision-maker has changed, the budget has been moved to another tool or the termination notice was sent long ago. In this article, we walk step by step through how to bring renewal opportunities into your pipeline, which stages and fields to use, how to measure risk and how to make the process sustainable with automation.

## Why should renewal opportunities be tracked separately from new business?

New business and renewals can sit in the same CRM, but they can't be managed with the same logic. There are three fundamental differences between them.

**First, the starting point is different.** In new business, probability starts at zero and rises as the deal moves through the stages. Renewals work the other way around. The customer is already working with you, so the default probability is high. That probability then drops as risk signals appear. In a pipeline built on new-business logic, starting a renewal in a "discovery" stage at 10% probability makes the forecast meaningless.

**Second, the timeline is fixed.** For a new opportunity, the rep estimates the close date. For a renewal, the close date is written in the contract. So the real question for renewals isn't "when will it close?" but "will it close, and at what value?" On the new-business side, we discuss [why close dates keep slipping](/blog/why-close-dates-keep-slipping). In a renewal, a slipping date usually means something else: the customer isn't making a decision, wants an extension or is building negotiating leverage.

**Third, the metrics are different.** New business is measured by win rate and pipeline velocity. Renewals are measured by gross revenue retention (GRR), net revenue retention (NRR) and churn rate. Mixing the two in the same report blurs both new-business performance and customer retention performance.

That's why the first thing to do is create an **"Opportunity Type"** field in your CRM and define at least three values: New Business, Renewal and Expansion (upsell/cross-sell). This lets you report separately on opportunities that progress under different logic within the same account record.

## When should a renewal opportunity be opened in the pipeline?

When to open a renewal opportunity should depend on the contract size and the length of the customer's decision-making process. As a rule of thumb, the following framework works well:

- **Small contracts (e.g., under 100,000 TL per year):** 60 days before the end date
- **Mid-sized contracts (100,000 - 500,000 TL):** 90 days before the end date
- **Large contracts (over 500,000 TL) or enterprise customers with multiple stakeholders:** 120-180 days before the end date

Be sure to factor in two things when setting these timelines.

**Termination notice period:** If your contract includes a clause such as "renews automatically unless written notice is given 60 days before the end date," you should open the opportunity at least 30-45 days before that notice deadline. Otherwise, by the time you learn the customer has decided to cancel, you'll have no chance to intervene.

**The customer's budget cycle:** Most enterprise customers plan the following year's budget in the fall. Even if your contract ends in March, the relevant budget line may be set the previous October or November. In that case, you need to open the renewal opportunity based on the budget calendar, not the contract calendar.

Here's a concrete example. You have a contract worth 360,000 TL per year that ends on June 30 and has a 60-day termination notice period. The last day to give notice is May 1. If you open the opportunity 45 days before May 1, around March 15, the account manager has enough time to hold a value review with the customer, identify risks and bring in executive support if needed.

## Which stages should a renewal pipeline use?

Copying new-business stages over to renewals is one of the most common mistakes. Stages like "Discovery," "Demo" and "Proposal" make no sense for an existing customer. The core principle you use when [defining sales pipeline stages](/blog/how-to-define-sales-pipeline-stages) applies here too. Each stage should be defined by an action the customer takes, not the rep.

Here's the five-stage structure we recommend for a renewal pipeline:

1. **Renewal Opened (default probability: 70%):** The opportunity was created automatically. Current value, end date and notice period are recorded. No renewal conversation has taken place with the customer yet.
2. **Value Review Held (75%):** Results from the past term were discussed with the customer. It's clear which goals were achieved, how usage is trending and what the expectations are for the next term. The decision-maker and purchasing process have been confirmed.
3. **Renewal Proposal Sent (80%):** A proposal covering price, scope and term was sent to the customer. Any price increase or package change is finalized here.
4. **Negotiation / In Approval (90%):** The customer is inclined to accept the proposal, and procurement, legal or finance approval is pending.
5. **Renewed / Lost:** The contract was signed or the customer churned. Partial renewals (fewer users, a smaller package) should be flagged with a separate subcategory.

Note that probabilities start at 70%. You should calibrate these figures against your own historical data. Look at what share of customers who came up for renewal over the last two years actually renewed, and set the starting probability close to that rate.

One important detail: **Risk status should be kept as a separate field, independent of the stage.** An opportunity may be in the "Proposal Sent" stage, but if the customer's champion has left the company, the real probability isn't 80%. That's why the stage probability needs to be adjusted with a risk score. We cover this in detail below.

## Which fields should be required on every renewal opportunity?

The quality of renewal tracking depends on data discipline in the CRM. Don't let an opportunity move forward without making the following fields required:

- **Contract End Date:** The close date should be derived automatically from this field.
- **Termination Notice Deadline:** Should be calculated automatically by subtracting the notice period from the end date.
- **Current Annual Value (ARR):** The annual amount the customer currently pays.
- **Proposed Renewal Value:** The expected amount after any price increase, package change or change in user count.
- **Auto-Renewal?:** Yes/No. Risk is managed differently for contracts that renew automatically.
- **Risk Level:** Low / Medium / High, or a score from 0-100.
- **Risk Reason:** As a dropdown list with options such as "Low usage," "Champion left," "Budget cut," "Evaluating competitor," "Late payment," "Product dissatisfaction."
- **Decision-Maker and Champion:** Linked to contact records.
- **Expansion Potential:** Whether a separate expansion opportunity needs to be opened.

The decision-maker field is especially critical. The person who chose you a year ago may not be in the same role today. Redrawing the [decision-maker map](/blog/b2b-decision-maker-map) during the renewal period is one of the most valuable 30-minute exercises you can do, especially for large accounts. Who will sign? Who will approve the budget? Who will be the voice of the users? The answers to these questions may have changed.

## How do you identify renewal risk?

Leaving the risk score to the rep's gut feeling dooms the forecast to optimism. Instead, build a simple scoring model based on measurable signals. Here's a sample model:

| Signal | Points |
|---|---|
| Product usage dropped by more than 30% in the last 60 days | +25 |
| Champion or primary user left the company | +25 |
| More than 3 escalated support tickets in the last 90 days | +15 |
| Invoice overdue by more than 30 days | +15 |
| No executive-level contact in the last 60 days | +10 |
| Merger, acquisition or restructuring on the customer's side | +10 |

**0-20 points: Low risk, 21-45 points: Medium risk, 46 and above: High risk.**

Under this model, if a customer's usage has dropped 40% (25 points) and you've only spoken with the operational team for the last two months (10 points), the customer falls into the medium-risk category with a total of 35 points. The account manager needs to schedule an executive-level value review for this opportunity.

Point weightings will differ from company to company. Start with this table, then after six months look at the renewals you lost to test which signals are actually predictive. The method you use for [lost opportunity analysis](/blog/lost-deal-analysis-guide) applies just as well to lost renewals. In fact, lost renewals are usually more instructive, because they mean the customer decided to leave after experiencing you for a full year.

### Silence is a risk signal too

Many teams only treat complaints as risk. Yet the most dangerous customer is the one who never complains and never gets in touch. An account that hasn't replied to your emails in the last 60 days, keeps postponing meeting invites or where contact is limited to junior staff is a prime candidate for a surprise at renewal time. Apply the "days since last activity" metric you use to [identify stalled opportunities](/blog/how-to-spot-stalled-deals-in-pipeline) in your new-business pipeline to renewals as well.

## How do you forecast renewals? A sample calculation

The renewal forecast should be the most reliable part of the company's overall revenue forecast. Unlike new business, you already know the customer, the value and the date.

Let's work through a hypothetical example. Say a software company has 20 customers coming up for renewal next quarter:

- **12 customers, low risk:** Total current ARR of 1,200,000 TL
- **5 customers, medium risk:** Total current ARR of 600,000 TL
- **3 customers, high risk:** Total current ARR of 450,000 TL

Total renewable ARR: **2,250,000 TL**

Now let's assign probabilities by risk level (these are sample values and should be adjusted to your own historical data):

- Low risk: 95% → 1,200,000 × 0.95 = **1,140,000 TL**
- Medium risk: 70% → 600,000 × 0.70 = **420,000 TL**
- High risk: 35% → 450,000 × 0.35 = **157,500 TL**

Weighted renewal forecast: **1,717,500 TL**

From this figure, you can also derive a gross revenue retention forecast: 1,717,500 / 2,250,000 = roughly **76%**. This method is an adaptation of [calculating weighted pipeline value](/blog/weighted-pipeline-value-excel) for renewals. The only difference is that the probability comes from the risk level rather than the stage.

### Calculate expansion separately

If 4 of the 12 low-risk customers are expected to add users and that growth will bring in 180,000 TL in additional revenue, open it as a separate expansion opportunity instead of adding it to the renewal opportunity. Why? Because expansion has a different decision-making process from renewal. The customer may be ready to renew the existing scope, but approval for additional budget may have to go through a different executive. If you keep both in the same opportunity, a delay in the expansion creates the impression that the renewal is delayed too.

Once you make this distinction, you can also calculate net revenue retention cleanly: (Renewed ARR + Expansion ARR) / Starting ARR.

### Forecast categories

In weekly reporting, place each renewal opportunity into one of these four categories:

- **Commit:** The customer has given verbal or written approval, and only the signature process remains.
- **Best Case:** The value review went well, and there are no major risk signals.
- **At Risk:** There is a medium or high risk score, and an action plan is needed.
- **Expected Loss:** The customer has stated an intention to leave or has sent a termination notice.

These categories let you speak the same language as your overall [sales forecasting process](/blog/sales-forecasting-from-pipeline) and allow leadership to see new business and renewals in a single table.

## How do you automate renewal tracking?

Manually managed renewal tracking starts to break down once a company passes 30-40 active customers. Fortunately, this process is extremely well suited to automation, because most of the triggers are based on dates and data.

These are the core automations to set up:

1. **Automatic opportunity creation:** A set number of days before the contract end date, a renewal opportunity should open automatically in the CRM with the current value, account owner and end date.
2. **Termination date alerts:** Notifications should go to the account manager and sales manager 45, 30 and 14 days before the termination notice deadline. If the opportunity is still in the "Renewal Opened" stage, the alert should be escalated to a higher level.
3. **Risk signal integration:** Data from product usage, the support system and accounting software should update the risk score automatically. A task should be created when the score crosses a threshold.
4. **Champion change tracking:** An alert should be triggered when emails to the primary contact start bouncing or when their LinkedIn profile shows a company change.
5. **Value summary preparation:** Before the renewal meeting, the customer's usage data, results achieved and open support tickets from the last 12 months should be compiled into a single summary document.

The last item is where AI especially makes a difference. A [sales AI agent](/blog/what-is-a-sales-ai-agent) can scan CRM notes, email threads, meeting recordings and usage data to prepare a summary for the account manager in a "five things you need to know before talking to this customer" format. The same agent can contribute to the risk score by detecting emails that have gone unanswered for the last three months or phrases like "budget," "alternative" or "re-evaluation" that come up in meetings.

A word of caution here: Automation should not replace the relationship. Leaving renewal emails entirely to automated sequences sends customers, especially large accounts, the message that "you're just a number." Design automation as infrastructure that helps the account manager show up in front of the customer at the right time with the right information.

## How should renewals be handled in the weekly pipeline meeting?

In pipeline meetings, renewals are usually either never discussed or only brought up at the last minute. To prevent this, add a standing renewal section to the meeting agenda and work through it in this order:

1. **Opportunities with a termination deadline in the next 30 days:** Status and next step for each. If this list isn't empty and the opportunities are still in early stages, it's the meeting's top priority.
2. **Opportunities whose risk score rose this week:** What changed, what's the action plan and whose support is needed?
3. **Action follow-up on high-risk opportunities:** Were last week's agreed actions completed?
4. **Quarterly renewal forecast:** How has the total value in commit, best case and at risk changed compared with last week?

This section shouldn't exceed 10-15 minutes. Only exceptions should be discussed. Reviewing low-risk renewals that are progressing as planned one by one is a waste of time.

## What are the most common mistakes in renewal tracking?

Here's a summary of the mistakes we see most often in the field and how to fix them:

- **Treating auto-renewals as "risk-free":** An auto-renewal clause doesn't stop the customer from canceling. It only sets a deadline for cancellation. Tracking the termination date on these contracts is even more important than on the others.
- **Announcing a price increase at the last minute:** A customer who first hears about a price update at the proposal stage gets defensive. If an increase is planned, raise it during the value review along with the rationale.
- **Combining renewal and expansion in a single opportunity:** As explained above, this distorts both the forecast and the rep's prioritization.
- **Not analyzing lost renewals:** Every lost renewal carries information about the product, customer success and the sales process. Instead of closing it out with a superficial reason like "budget," find the real cause.
- **Mixing renewal targets with new-business targets:** If reps carry both new business and renewals, define a separate quota and commission structure for renewals. Otherwise, attention will naturally drift toward new business.

One more note on that last point: If your renewal rates are healthy but growth is slow, the problem most likely lies in your new-business pipeline. Renewals protect the existing base, while growth comes from new customers. For B2B SaaS companies, one way to feed the new-business side is to bring in outside support, such as [SAAS Corner's outbound sales and lead generation service](https://saascorner.co). That way, the in-house team can focus on existing customers while the new pipeline keeps growing.

## Frequently asked questions

### How many days in advance should a renewal opportunity be opened?

As a general rule, it should be opened 60 days before the end date for small contracts, 90 days for mid-sized contracts and 120-180 days for large, multi-stakeholder contracts. If the contract has a termination notice period, the opportunity should be opened at least 30-45 days before that notice deadline. If the customer's budget cycle runs earlier than the contract calendar, go by the budget calendar.

### How is the probability of a renewal opportunity determined?

Unlike new business, renewal probability starts at a high default value and is lowered based on risk signals. Set the starting probability based on your own historical renewal rate, then adjust it with a risk score built from signals such as declining usage, a champion change or late payment. That way, the forecast is based on measurable data rather than the rep's gut feeling.

### Should a renewal and an upsell be tracked in the same opportunity?

No, we recommend tracking them as separate opportunities. Renewing the existing scope and purchasing additional scope usually go through different approval processes and may close at different times. Tracking them separately lets you calculate both gross and net revenue retention accurately.

### Who should own renewal tracking: the sales team or the customer success team?

It depends on the company's structure, but what matters is that the opportunity has a single, clear owner. At many B2B companies, the customer success team monitors risk and manages the relationship, while commercial negotiation and signature stay with the account manager. Whichever model you choose, the opportunity owner field in the CRM should make this responsibility clear.

## Conclusion

Tracking renewal opportunities in your pipeline really comes down to three simple disciplines: opening the opportunity on time and automatically, monitoring risk with measurable signals and reporting the forecast separately from new business but in the same language. Once these three are in place, the question "why did the customer leave?" gives way to the statement "we saw the risk three months ago and took this action."

Your existing customer base is your most reliable source of revenue. Once you start managing it in your pipeline rather than on an invoice list, both your forecast accuracy and your growth rate will improve noticeably. If you want to build a system that opens your renewal opportunities automatically, monitors risk signals with AI and prepares weekly reports on its own, [schedule a call with the Sales Corner team](/en/contact). Let's review your current process together and map out a roadmap tailored to you.
