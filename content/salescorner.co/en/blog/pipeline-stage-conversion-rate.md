---
title: "How to Calculate Pipeline Stage Conversion Rate (Example)"
description: "Learn how to calculate the conversion rate for each pipeline stage using a simple formula, and find bottlenecks step by step with a real B2B example."
date: "2026-12-14"
category: "Pipeline"
image: "https://images.pexels.com/photos/8171183/pexels-photo-8171183.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "How to Calculate Pipeline Stage Conversion Rate, with an Example"
alt: "pipeline-asama-donusum-orani-hesaplama"
---

Pipeline stage conversion rate shows what percentage of the opportunities entering a stage move on to the next one. The formula is: **Stage conversion rate = (Number of opportunities that moved to the next stage ÷ Number of opportunities that entered the stage) × 100.** For example, if 160 opportunities entered the discovery call stage and 96 of them moved on to the demo stage, that stage's conversion rate is 60%.

This simple ratio shows where your sales team is losing opportunities, how many leads you need to hit your target, and which stage will generate the most revenue if you focus on it. In this post, we walk step by step through the formula, how to choose the right dataset, a realistic B2B example, how to calculate it in Excel, and the most common calculation mistakes.

## What does pipeline stage conversion rate measure?

Most sales teams look at a single metric: win rate. "What percentage of our opportunities do we close?" is an important question, but on its own it isn't enough. Win rate tells you the outcome. It doesn't tell you where the problem is.

Stage conversion rate, on the other hand, breaks the pipeline into parts. It shows where opportunities drop out:

- **Qualified lead to discovery call:** Prospecting and the quality of first contact
- **Discovery call to demo:** The depth of needs analysis and choosing the right customers
- **Demo to proposal:** How well the solution fits the customer's problem
- **Proposal to negotiation:** Pricing, value messaging and access to decision-makers
- **Negotiation to closed-won:** Closing skills, objection handling and competition

Your win rate might be 4.5%. But is that low because demos are going badly, or because proposals are getting stuck on price? Only stage-level rates can tell you. If you're curious about the different ways to calculate overall win rate, our [guide to calculating win rate in sales](/blog/how-to-calculate-sales-win-rate) is a good companion to this post.

## What is the stage conversion rate formula?

The basic formula:

**Stage conversion rate (%) = (Number of opportunities that reached stage N+1 ÷ Number of opportunities that reached stage N) × 100**

The key word here is "reached." You don't count the opportunities currently sitting in a stage; you count the opportunities that have **reached that stage at least once**. This distinction is the foundation of an accurate calculation, and we'll see why it matters below.

### The difference between stage-to-stage and cumulative rates

You calculate two different rates, and both are useful:

1. **Stage-to-stage rate:** The move from one stage to the very next. For example, demo → proposal: 50%.
2. **Cumulative (stage-to-close) rate:** The total conversion from a given stage all the way to a won deal. For example, the probability that an opportunity in the demo stage is won: 18.75%.

The cumulative rate is found by multiplying the stage-to-stage rates. This second rate is used directly in forecasting and weighted pipeline calculations.

## How do you calculate it, step by step?

### 1. Clarify your stage definitions

Before you start calculating, every stage should have written entry and exit criteria. If "demo completed" means a screen-share walkthrough of the product to one sales rep and sending a 10-minute intro video to another, your rates will be meaningless. You can use the sample exit criteria in our [guide to defining sales pipeline stages](/blog/how-to-define-sales-pipeline-stages).

### 2. Choose a cohort

A cohort is a group of opportunities that entered the pipeline during the same time period, for example, "all opportunities created between January 1 and March 31." The cohort method lets you track each opportunity from start to finish and produces the most reliable results.

### 3. Let the cohort mature

If your sales cycle averages 75 days, most of the opportunities created at the end of March will still be open in early April. If you measure the cohort too early, the conversion rates for the later stages will come out artificially low. A practical rule: **Wait at least one average sales cycle after the cohort's last opportunity was created**, or set open opportunities aside and note them separately from the calculation.

### 4. Pull the "highest stage reached" for each opportunity

Export the furthest stage each opportunity reached from your CRM. If a lost opportunity was lost at the proposal stage, its highest stage reached is "Proposal." That opportunity is counted as having passed through the qualified lead, discovery and demo stages.

### 5. Count the opportunities that reached each stage and calculate the ratios

For each stage, count the opportunities that "reached this stage or a later one." Then divide each stage's count by the count for the stage before it.

### 6. Calculate the cumulative rates

Multiply the rates backward from the last stage to find the probability that each stage converts to a win.

## Example: Calculating rates in a 5-stage B2B pipeline

Let's look at the opportunities a B2B software company created in the first quarter. After the cohort matured, the data looks like this:

| Stage | Opportunities that reached this stage | Conversion to next stage |
|---|---|---|
| 1. Qualified lead (SQL) | 400 | 160 ÷ 400 = **40%** |
| 2. Discovery call | 160 | 96 ÷ 160 = **60%** |
| 3. Demo / solution presentation | 96 | 48 ÷ 96 = **50%** |
| 4. Proposal | 48 | 30 ÷ 48 = **62.5%** |
| 5. Negotiation | 30 | 18 ÷ 30 = **60%** |
| Won | 18 | – |

**End-to-end conversion:** 18 ÷ 400 = **4.5%**

Let's check the math: 0.40 × 0.60 × 0.50 × 0.625 × 0.60 = 0.045. The product of the stage rates equals the end-to-end conversion. If this doesn't hold, there's an inconsistency in your dataset (for example, mixed cohorts or missing stage records).

### Calculating the cumulative rates

The probability that an opportunity in each stage is won:

- **Negotiation → Won:** 60%
- **Proposal → Won:** 0.625 × 0.60 = **37.5%**
- **Demo → Won:** 0.50 × 0.375 = **18.75%**
- **Discovery → Won:** 0.60 × 0.1875 = **11.25%**
- **SQL → Won:** 0.40 × 0.1125 = **4.5%**

These figures now become the basis for forecasting. If you have a 500,000 TL opportunity in the proposal stage, its expected value is 500,000 × 0.375 = 187,500 TL. Apply this logic across the entire pipeline and you get your weighted pipeline value.

## How do you use these rates to find how many opportunities you need to hit your target?

The most powerful use of stage conversion rates is the **reverse funnel calculation**. You work backward from your revenue target to find how many opportunities you need at each stage.

Let's say the same company's target for the next quarter is 2,400,000 TL in new sales, with an average deal size of 120,000 TL.

1. **Won deals needed:** 2,400,000 ÷ 120,000 = **20 deals**
2. **Negotiation-stage opportunities needed:** 20 ÷ 0.60 = 33.3 → **34 opportunities**
3. **Proposals needed:** 20 ÷ 0.375 = 53.3 → **54 proposals**
4. **Demos needed:** 20 ÷ 0.1875 = 106.7 → **107 demos**
5. **Discovery calls needed:** 20 ÷ 0.1125 = 177.8 → **178 calls**
6. **SQLs needed:** 20 ÷ 0.045 = 444.4 → **445 qualified leads**

This breakdown answers the sales manager's question, "How much activity do we need to hit the target?", with hard numbers. If you know at the start of the quarter that you can only generate 300 SQLs, you'll see right away that you need to either increase lead generation or improve your conversion rates. This calculation also ties directly into setting a coverage target, as explained in our post on [how to calculate pipeline coverage ratio](/blog/how-to-calculate-pipeline-coverage-ratio).

If top-of-funnel volume is the problem, meaning you can't generate enough qualified leads, outside support often solves it faster. [SAAS Corner, which provides outbound sales and lead generation services](https://saascorner.co) for B2B SaaS companies, focuses on closing exactly these kinds of volume gaps.

## Which stage will generate more revenue if you improve it?

Once you know your stage rates, you can compare improvement scenarios with numbers. Let's look at two different scenarios using the same 400 SQLs:

**Scenario A – Discovery → Demo rate rises from 60% to 70%:**
0.40 × 0.70 × 0.50 × 0.625 × 0.60 = 5.25% → 400 × 0.0525 = **21 deals**

**Scenario B – SQL volume increases by 10% (440 SQLs), rates unchanged:**
440 × 0.045 = 19.8 → **about 20 deals**

A 10-point improvement in a single stage produces more deals than a 10% increase in lead volume. What's more, improving conversion is usually less expensive: a better discovery call framework, clearer qualification criteria or a better-prepared demo script often doesn't require additional ad spend or another SDR salary.

The 3 additional deals in Scenario A, at an average value of 120,000 TL, add up to **360,000 TL** in additional revenue. Calculations like these make a strong case when you need to answer the board's or the founder's question, "Why should we invest in this stage?"

## How can you tell which stage has a problem?

A rate on its own is neither good nor bad. It only becomes meaningful through comparison. Make four kinds of comparisons:

1. **Over time:** If this quarter's demo → proposal rate dropped from 55% to 42% compared with last quarter, something has changed. Did a new competitor emerge, did pricing change, or did the person running demos change?
2. **By rep:** If the team average for discovery → demo is 60% but one rep is at 35%, that rep is either running shallow discovery calls or letting unqualified leads into the pipeline. Conversely, if a rep shows 90%, they may be advancing stages without those stages actually happening.
3. **By source:** Inbound and outbound leads typically convert at different rates. If you measure them in the same pool, rates will appear to fluctuate for no reason whenever your channel mix changes.
4. **By segment:** Conversion behavior differs between SMB and enterprise customers, across industries and across product packages. Enterprise opportunities may have a high proposal → negotiation rate but a long negotiation period.

Opportunities sitting in a stage for a long time is just as much a warning sign as a falling conversion rate. Even if the rate looks normal, if opportunities stay in the same stage for months, the real problem may be hidden. To catch this, take a look at our [guide to identifying stalled opportunities in your pipeline](/blog/how-to-spot-stalled-deals-in-pipeline).

## How do you calculate it in Excel?

If your CRM's reporting module falls short, or if you want to verify the data independently, Excel or Google Sheets is all you need.

**Data structure:** Export the following columns from your CRM:

- Column A: Opportunity name
- Column B: Created date
- Column C: Highest stage reached, as a number (1 = SQL, 2 = Discovery, 3 = Demo, 4 = Proposal, 5 = Negotiation, 6 = Won)
- Column D: Status (Open / Won / Lost)
- Column E: Source (Inbound / Outbound / Referral, etc.)

**Number of opportunities that reached each stage:** Use the following formulas in Excel:

- Reached the discovery stage: `=COUNTIF(C:C,">=2")`
- Reached the demo stage: `=COUNTIF(C:C,">=3")`

**Stage conversion rate (Discovery → Demo):**

`=COUNTIF(C:C,">=3")/COUNTIF(C:C,">=2")`

Format the cell as a percentage and the rate will appear.

**Breakdown by source:** For outbound opportunities only:

`=COUNTIFS(C:C,">=3",E:E,"Outbound")/COUNTIFS(C:C,">=2",E:E,"Outbound")`

**Excluding open opportunities:** If the cohort hasn't matured yet, it may be more reliable to look only at closed opportunities for the later stages. To do this, add a condition on column D for anything other than "Open":

`=COUNTIFS(C:C,">=6",D:D,"<>Open")/COUNTIFS(C:C,">=5",D:D,"<>Open")`

The advantage of storing "highest stage reached" as a single number for each opportunity is that the formulas stay simple and cases like skipped stages are automatically counted correctly.

## What are the most common calculation mistakes?

### Calculating with snapshot data

Saying "There are 40 opportunities in the demo stage and 20 in the proposal stage right now, so conversion is 50%" is wrong. Those two numbers represent opportunities that entered the pipeline at different times and are moving at different speeds. Most of the 20 opportunities in the proposal stage didn't come from the 40 currently in demo. A snapshot is useful for understanding the shape of your pipeline, but not for conversion rates.

### Miscounting opportunities that skip stages

Some opportunities go straight from discovery to proposal; the customer asks for pricing without needing a demo. If you don't count that opportunity in the demo stage, your demo → proposal rate will be artificially high, because the proposal count grows independently of the demo count. The "highest stage reached" method solves this problem: an opportunity that reached the proposal stage is considered to have passed through demo as well.

### Double-counting opportunities that move backward

An opportunity can be moved back from the proposal stage to the demo stage (for example, when a new decision-maker gets involved). If you count stage history on an event basis, this opportunity will appear to have entered the demo stage twice. Count each opportunity only once per stage.

### Treating open opportunities as losses

In a calculation done before the cohort matures, opportunities still in negotiation show up as "not won," and the final stage's rate comes out lower than it really is. Either wait for the cohort to mature or calculate the later stages using only closed opportunities.

### Making decisions based on very small samples

If 5 opportunities reached the negotiation stage and 3 were won, the rate is 60%, but if just one opportunity had gone the other way, the rate would be 40% or 80%. When working with small numbers, calculate rates by combining several quarters, and don't change strategy based on a single month's fluctuation.

### Stage definitions that vary from person to person

If everyone on the team interprets the "Proposal" stage differently, the result will be misleading no matter how accurately you calculate. Back up your stage exit criteria with required fields in your CRM. For example, require the "proposal document attached" field to be filled in before an opportunity can move to the proposal stage.

## What is a good stage conversion rate?

There's no one-size-fits-all number. Conversion rates vary widely depending on your sales model, average deal size, target segment, lead source and how strict your stage definitions are. Comparing another company's rates with your own pipeline often means comparing stages that share the same name but contain very different things.

A more useful approach:

- **Use your own history as the benchmark.** The average of the last 3–4 quarters is your realistic point of comparison.
- **Look at the shape of the funnel.** If one stage's rate is noticeably lower than the others, that's most likely where the bottleneck is.
- **Be skeptical of very high rates, too.** If nearly every opportunity advances through a stage, that stage may not be doing any real filtering. In that case, the stage is either unnecessary or its entry criteria are too loose.
- **Low rates in the early stages are normal.** The whole point of qualification is to filter out poor-fit opportunities. The problem starts when filtering happens in the later stages, because by then too much selling time has already been spent.

## How are conversion rates used in forecasting?

Cumulative stage-based rates form the basis of one of the most common sales forecasting methods. The value of each opportunity in the pipeline is multiplied by the win probability of the stage it's in, and the results are added up.

Example pipeline:

- Negotiation stage total: 600,000 TL × 60% = 360,000 TL
- Proposal stage total: 900,000 TL × 37.5% = 337,500 TL
- Demo stage total: 1,200,000 TL × 18.75% = 225,000 TL
- Discovery stage total: 1,600,000 TL × 11.25% = 180,000 TL

**Total expected value:** 1,102,500 TL

Making sure these probabilities come from your own historical data rather than your CRM's default values (for example, an automatic 10%, 25%, 50%, 75% per stage) significantly improves the realism of your forecast. To combine this method with factors such as close dates, rep judgment and seasonality, check out our [guide to building a realistic sales forecast from your pipeline](/blog/sales-forecasting-from-pipeline).

One thing to keep in mind: cumulative rates are averages. The outcome of a single large opportunity can be very different from its expected value. If your pipeline contains a small number of large deals, use the weighted total alongside a deal-by-deal assessment.

## What do AI and automation add to this process?

Calculating stage conversion rates once is easy. The hard part is repeating it consistently every month, for every rep, every source and every segment. Manual tracking creates three problems: data is entered incompletely, stage changes are recorded late, and by the time reports are ready, the opportunity has passed.

This is where automation delivers concrete benefits:

- **Automatic logging of stage transitions:** Stage change suggestions can be generated based on meeting calendars, email engagement or document sends. This reduces lags like "the demo happened, but the CRM still shows discovery."
- **Required field checks:** When an opportunity is moved to a stage, the system automatically checks whether the exit criteria have been met.
- **Weekly conversion reports:** Cohort-based rates, broken down by rep and source, can be prepared automatically every week and sent to the sales manager.
- **Anomaly alerts:** An alert is triggered when a rep's or channel's conversion rate deviates significantly from its historical average.
- **Classification of loss reasons:** Call notes and email threads are analyzed with AI so that the stage at which opportunities were lost, and why, are tagged more consistently.

This way, the sales manager can focus on the problem the numbers reveal rather than on preparing reports.

## Frequently asked questions

### Is stage conversion rate the same as win rate?

No. Win rate is a single number showing what percentage of opportunities that entered the pipeline, or that closed, were won. Stage conversion rate measures each stage transition separately; multiplying all the stage rates together gives you the end-to-end win rate.

### How often should stage conversion rates be calculated?

For most B2B teams, monthly tracking and a quarterly deep-dive analysis are sufficient. If your sales cycle is long, working with quarterly or six-month datasets, so that cohorts have time to mature, produces more reliable results.

### How should opportunities that skip stages be counted?

The most reliable method is to base the count on the highest stage each opportunity reached. An opportunity that goes straight from discovery to proposal is considered to have passed through the demo stage as well, so the rates for the later stages aren't artificially inflated.

### How do I improve a stage with a low conversion rate?

Start by examining the loss reasons for opportunities lost at that stage, along with the breakdowns by rep and source. The problem usually stems from weak qualification in the previous stage, a vague stage definition or the structure of the conversation at that stage; plan your improvements based on that diagnosis.

## Conclusion

Pipeline stage conversion rate is the most practical diagnostic tool for showing where your sales team is strong and where it's weak. The formula is simple: divide the number of opportunities that reached the next stage by the number that reached the stage in question. The real difference comes from doing the calculation with the right dataset: cohort-based data, highest-stage-reached logic, clear stage definitions and matured opportunities.

Once these rates are calculated correctly, it becomes possible to work out how many leads you need to hit your target, see which stage will generate more revenue if you invest in it, and produce realistic forecasts from your pipeline. In our example, we saw that a 10-point improvement in a single stage produced more deals than a 10% increase in lead volume.

If you'd rather pull your stage conversion rates automatically from your CRM instead of calculating them manually every month, report rep- and source-level breakdowns on a regular basis, and catch bottlenecks in time, Sales Corner can help you set up pipeline automation. [Schedule a call with us](/en/contact), and let's design the right setup for your sales process together.
