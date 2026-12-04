---
title: "How to Calculate Weighted Pipeline Value (Excel Example)"
description: "Weighted pipeline value is each deal's amount multiplied by its win probability. Learn the formula with a step-by-step Excel example."
date: "2026-12-05"
category: "Pipeline"
image: "https://images.pexels.com/photos/7869320/pexels-photo-7869320.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "How to Calculate Weighted Pipeline Value: An Excel Example"
alt: "agirlikli-pipeline-degeri-nasil-hesaplanir"
---

Weighted pipeline value is calculated by **multiplying the amount of each open opportunity by its probability of closing and adding up the results**: **Weighted Pipeline = Σ (Opportunity Amount × Win Probability)**. For example, a 200,000 TL opportunity in the demo stage with a 40% probability contributes 80,000 TL to the pipeline. This method gives a realistic, rather than inflated, answer to the question "How much business is actually on the table?"

In this post, we walk through the formula, how to set stage probabilities and a 10-opportunity Excel example step by step. In the example, you'll find Turkish-locale Excel formulas you can copy directly, a stage-based summary table, a quarter filter and an adjustment factor for stalled deals. The goal is to let you walk into Monday morning's meeting and tell your manager "our realistic expectation for this quarter is around 420K" instead of "our pipeline is 1.2 million."

## What is weighted pipeline value?

Weighted pipeline value is a metric that discounts the opportunities in your sales funnel according to their likelihood of closing. In a raw pipeline, every opportunity is added up as if it were certain to be won. A weighted pipeline, on the other hand, assigns each opportunity a probability based on its stage or on the rep's assessment.

Think of it this way: a raw pipeline is like a football team saying at the start of the season, "If we win every match, we'll finish with 114 points." A weighted pipeline asks, "Based on our past performance, how many points can we realistically expect from each match on average?"

This metric is used primarily for three things:

- **Revenue forecasting:** The first and simplest reference point for how much revenue to expect in the coming period.
- **Resource planning:** Deciding whether to launch new outbound campaigns if the pipeline is thin, or to focus on closing if it's sufficient.
- **Comparing reps and teams:** Seeing which of two reps with the same raw pipeline is carrying more mature opportunities.

## Why is the raw pipeline total misleading?

A raw pipeline easily gets inflated by large early-stage opportunities. A 300,000 TL opportunity where the rep has only just had the first call carries the same weight in the raw total as a 300,000 TL opportunity in negotiation. Yet the likelihood of closing these two deals usually differs by several times over.

Typical consequences of relying on the raw pipeline include:

1. **End-of-quarter surprises:** The pipeline looks "full," but when the period closes, you fall short of target.
2. **Poor investment decisions:** Because the pipeline is assumed to be sufficient, new lead generation gets postponed, leaving a gap in the following quarter.
3. **Distorted rep behavior:** When the raw total is what gets measured, unqualified opportunities get entered into the CRM "to make the pipeline look bigger."

Weighted value doesn't eliminate these problems entirely, but it makes the imbalance visible. Even the ratio between the raw and weighted pipeline is a useful health indicator on its own: if the weighted value is only a very small fraction of the raw value, your pipeline is most likely piled up in the early stages.

## What is the weighted pipeline formula?

The basic formula is:

**Weighted Pipeline Value = Σ (Opportunity Amount × Stage Probability)**

Where:

- **Opportunity amount** is the expected revenue if the deal is won (annual contract value, project fee or first order amount—whichever is standard at your company).
- **Stage probability** is the historical win rate of opportunities at that stage (as a percentage).
- **Σ** denotes the sum across all open opportunities. Won and lost opportunities are excluded from the calculation.

A simple example: say your pipeline contains three opportunities.

- 100,000 TL, in the discovery stage (10%) → 10,000 TL
- 80,000 TL, in the proposal stage (60%) → 48,000 TL
- 50,000 TL, in the negotiation stage (80%) → 40,000 TL

The raw pipeline is 230,000 TL, while the weighted pipeline is **98,000 TL**. The second figure is the one a manager should use for planning.

## How are stage probabilities determined?

This is the most critical part of the formula—and the one where mistakes are made most often. Probabilities should be based on historical data wherever possible, not on a "feels like 50% to me" approach.

### Method 1: Calculating from historical conversion data

The soundest method is to look at how many of the opportunities that reached each stage were ultimately won. For example, if 64 of the 200 opportunities that reached the demo stage over the past 12 months were won, the demo stage probability is 64 / 200 = **32%**.

This calculation requires your CRM to keep a stage history. If an opportunity passed through the demo stage and was then lost at the proposal stage, it must be included in the demo stage's denominator; otherwise, the probabilities will come out higher than they really are. We explain how to calculate your overall win rate correctly and which opportunities belong in the denominator in detail in our [guide to calculating sales win rate](/blog/how-to-calculate-sales-win-rate).

### Method 2: Default probabilities to get started

A newly formed sales team or a company that has just moved to a CRM may not have enough historical data. In that case, a practical solution is to use a reasonable starting table and update it with real data after 2–3 quarters. We'll use the following assumptions in this post's example:

| Stage | Probability |
|---|---|
| Discovery | 10% |
| Needs Analysis | 20% |
| Demo | 40% |
| Proposal | 60% |
| Negotiation | 80% |

These rates vary significantly by industry, sales cycle length and average contract size. Don't copy your own figures straight from this table; think of it only as a starting framework.

### Method 3: Rep estimates

Some teams use the probability entered by the rep for each opportunity instead of a stage probability. This method captures context better (for example, an opportunity where direct contact has been established with the decision-maker), but it is highly susceptible to optimism bias. A practical middle ground is to treat the stage probability as the default and allow the rep to deviate within a set range (e.g. ±20 points) only by documenting their reasoning.

For probabilities to be meaningful, stages also need clear exit criteria. If the "Demo" stage means "demo scheduled" to one rep and "demo delivered and approved by the technical team" to another, you end up applying the same probability to two different situations. That's why you first need to [define your sales pipeline stages with clear criteria](/blog/how-to-define-sales-pipeline-stages).

## How do you calculate weighted pipeline in Excel step by step?

Now let's work through an example with 10 opportunities. The formulas are written for the **Turkish version of Excel** and use a semicolon (;) as the argument separator. If you use English Excel, we've listed the equivalents in parentheses.

### Step 1: Put the probability table on a separate sheet

Create a sheet named "Probabilities" in your workbook. Enter the stage names in column A and the probabilities in column B:

- A2: Discovery — B2: 10%
- A3: Needs Analysis — B3: 20%
- A4: Demo — B4: 40%
- A5: Proposal — B5: 60%
- A6: Negotiation — B6: 80%

The advantage of keeping probabilities in a separate table rather than hard-coding them into formulas is this: when you update the demo probability from 40% to 32% a quarter later, the entire file recalculates automatically.

### Step 2: Build the opportunity list

Create a second sheet named "Pipeline" and set up the following columns:

- **A:** Opportunity ID
- **B:** Company
- **C:** Stage
- **D:** Amount (TL)
- **E:** Probability
- **F:** Weighted Value
- **G:** Expected Close
- **H:** Days in Stage

Sample data (company names are illustrative):

| ID | Company | Stage | Amount | Probability | Weighted | Close | Days |
|---|---|---|---|---|---|---|---|
| F-01 | Company A | Discovery | 120,000 | 10% | 12,000 | 15.10 | 8 |
| F-02 | Company B | Needs Analysis | 85,000 | 20% | 17,000 | 20.08 | 12 |
| F-03 | Company C | Demo | 200,000 | 40% | 80,000 | 25.07 | 10 |
| F-04 | Company D | Proposal | 60,000 | 60% | 36,000 | 18.07 | 9 |
| F-05 | Company E | Negotiation | 150,000 | 80% | 120,000 | 30.07 | 75 |
| F-06 | Company F | Discovery | 45,000 | 10% | 4,500 | 28.10 | 5 |
| F-07 | Company G | Needs Analysis | 300,000 | 20% | 60,000 | 22.09 | 14 |
| F-08 | Company H | Demo | 95,000 | 40% | 38,000 | 14.08 | 11 |
| F-09 | Company I | Proposal | 70,000 | 60% | 42,000 | 27.08 | 16 |
| F-10 | Company J | Negotiation | 110,000 | 80% | 88,000 | 12.07 | 18 |

Enter dates in Excel in a true date format (day.month.year); otherwise, the quarter filter below won't work.

### Step 3: Pull the probability automatically

Enter the following formula in cell E2 and copy it down:

**=DÜŞEYARA(C2;Probabilities!$A$2:$B$6;2;0)**

(English: =VLOOKUP(C2;Probabilities!$A$2:$B$6;2;FALSE))

If you use Microsoft 365, you may prefer this more flexible alternative:

**=ÇAPRAZARA(C2;Probabilities!$A$2:$A$6;Probabilities!$B$2:$B$6;0)**

The trailing 0 sets the probability to zero if no match is found. This way, "Won" or a misspelled stage name won't break the total. To prevent typos in the stage column, we recommend adding a drop-down menu to column C via **Data > Data Validation > List**.

### Step 4: Calculate the weighted value

In cell F2:

**=D2*E2**

Copy the formula down to F11. For Company C, the result is 200,000 × 0.40 = 80,000 TL.

### Step 5: Calculate the totals

For the raw pipeline:

**=TOPLA(D2:D11)** → **1,235,000 TL**

There are two ways to get the weighted pipeline. You can either sum column F:

**=TOPLA(F2:F11)**

Or use a single formula without a helper column:

**=TOPLA.ÇARPIM(D2:D11;E2:E11)** (English: SUMPRODUCT)

Both formulas return **497,500 TL**. In other words, about 40% of the raw pipeline translates into a "real" weighted expectation.

### Step 6: Build a stage-based summary table

Add a small summary table next to the Pipeline sheet. You can calculate the raw and weighted value for each stage with these formulas:

- Raw: **=ETOPLA($C$2:$C$11;"Demo";$D$2:$D$11)**
- Weighted: **=ETOPLA($C$2:$C$11;"Demo";$F$2:$F$11)**

(English: SUMIF)

With our sample data, the summary table looks like this:

| Stage | Raw Value | Weighted Value |
|---|---|---|
| Discovery | 165,000 | 16,500 |
| Needs Analysis | 385,000 | 77,000 |
| Demo | 295,000 | 118,000 |
| Proposal | 130,000 | 78,000 |
| Negotiation | 260,000 | 208,000 |
| **Total** | **1,235,000** | **497,500** |

This table reveals something important: the largest share of raw value sits in the Needs Analysis stage (385,000 TL), but nearly half of the weighted value comes from the Negotiation stage (208,000 TL). In other words, this quarter's result depends heavily on two negotiation-stage deals. That makes it clear where the manager needs to focus.

### Step 7: Add a period filter

On its own, weighted pipeline doesn't answer the question "when?" If you're forecasting a quarter, you need to sum only the opportunities expected to close in that quarter.

Enter the quarter start date (e.g. 01.07) in cell J1 and the quarter end date (e.g. 30.09) in cell J2, then use this formula:

**=ÇOKETOPLA(F2:F11;G2:G11;">="&J1;G2:G11;"<="&J2)**

(English: SUMIFS)

In our example, Company A and Company F are expected to close in October, so they are excluded from Q3. The result:

- Q3 raw pipeline: **1,070,000 TL**
- Q3 weighted pipeline: 497,500 − 12,000 − 4,500 = **481,000 TL**

### Step 8: Apply an adjustment factor for stalled deals

The standard weighted pipeline doesn't account for how long an opportunity has been sitting in its stage. Yet it isn't realistic for a deal that has been idle in negotiation for 75 days to carry the same probability as one that entered the stage 10 days ago.

In our example, Company E has been in the negotiation stage for 75 days. Let's say negotiation typically takes 20–30 days on your team, and you've decided to halve the probability for deals that exceed 45 days. To do this, add an "Adjusted Weighted Value" in column I:

**=D2*E2*EĞER(H2>45;0,5;1)**

(English: =D2*E2*IF(H2>45;0.5;1))

Company E's contribution drops from 120,000 TL to 60,000 TL. As a result:

- Adjusted total weighted pipeline: 497,500 − 60,000 = **437,500 TL**
- Adjusted Q3 weighted pipeline: 481,000 − 60,000 = **421,000 TL**

In a more advanced version, you can set the threshold separately for each stage (such as 30 days for discovery and 21 days for proposal) and add a "maximum days" column to the probability table. We cover which signals indicate that a deal has stalled in detail in our post on [how to identify stalled deals in your pipeline](/blog/how-to-spot-stalled-deals-in-pipeline).

## How should you interpret the final figure?

We now have three different figures: a raw quarterly pipeline of 1,070,000 TL, a standard weighted value of 481,000 TL and an adjusted weighted value of 421,000 TL. Let's assume this quarter's sales target is 400,000 TL.

- **Raw pipeline / target:** 1,070,000 / 400,000 = **2.7x**. Slightly below the 3x level many teams aim for.
- **Adjusted weighted pipeline / target:** 421,000 / 400,000 = **1.05x**. On paper, the target is covered, but the margin is very thin.
- **Concentration risk:** 148,000 TL of the adjusted value (Company E 60,000 + Company J 88,000) comes from two negotiation-stage deals. If either one is lost, you'll fall below target.

The actions that follow from this are clear: find out what's blocking Company E this week, assess whether the 300,000 TL opportunity at Company G can be accelerated and increase pipeline generation for next quarter. We explain how to compare raw and weighted pipeline against your target more broadly in our [guide to calculating pipeline coverage ratio](/blog/how-to-calculate-pipeline-coverage-ratio).

## Is weighted pipeline the same as a sales forecast?

No. Weighted pipeline is **one of the inputs** to a forecast, not the forecast itself. The distinction matters especially for small and mid-sized B2B teams.

Weighted pipeline is a statistical expected value. If you have a large number of opportunities (e.g. hundreds per quarter), the probabilities balance each other out and the total ends up close to reality. But for a team managing 10–15 opportunities per quarter, things are different: a 150,000 TL deal with an 80% probability will bring in either 150,000 TL or nothing—it will never bring in "120,000 TL." The fewer opportunities you have, the more the weighted total will deviate.

That's why mature sales organizations typically use weighted pipeline alongside deal-level categories:

- **Commit:** Deals the rep is confident will close.
- **Best case:** Deals that could close this period if things go well.
- **Pipeline:** Open deals that aren't expected to close this period.

The weighted value serves as a "sanity check" to verify whether a category-based forecast is reasonable. If the commit total is well above the weighted pipeline, the team is probably too optimistic. We walk through how to combine these methods to [build a realistic sales forecast from your pipeline](/blog/sales-forecasting-from-pipeline) step by step in a separate post.

## What are the most common mistakes?

Because weighted pipeline is a simple formula, mistakes usually arise not in the formula but in the data itself.

1. **Including won deals:** If deals in the "Won" stage are added to the total at 100%, realized revenue gets mixed up with expected revenue. Weighted pipeline should cover open opportunities only.
2. **Never updating probabilities:** Rates set two years ago lose their meaning once your product, pricing or target audience changes. Review your probability table at least once a quarter.
3. **Pushing out close dates:** If reps quietly move missed close dates to the following month, the period filter becomes meaningless. It's useful to add a column that tracks how many times the close date has changed.
4. **Inflating amounts:** Early-stage deals get entered with a "maximum potential" amount, and then the real figure emerges at the proposal stage. Using the average contract value for early-stage amounts produces more consistent results.
5. **Applying a single probability table to every product:** Conversion rates for new-customer sales and upsells to existing customers are usually very different. Consider using separate probability tables for each deal type.
6. **Interpreting the figure in isolation:** If the weighted value is rising while the number of opportunities is falling, your pipeline isn't growing—it's concentrating. Concentration always means additional risk.

## Can you move weighted pipeline out of Excel and automate it?

Excel is excellent for learning and getting started quickly, but it struggles in three areas: data freshness, tracking stage history and recurring reporting. As the number of opportunities grows, pulling data from the CRM and refreshing formulas every week takes time and increases the risk of errors.

A practical automation workflow is usually set up like this:

- **Data source:** Opportunities, stages, amounts and dates are kept in the CRM. Most modern CRMs can tie probability to stage and calculate weighted value natively.
- **Daily sync:** Days in stage and close date changes are updated automatically.
- **Alerts:** Deals that exceed the threshold or are past their close date trigger notifications to the relevant rep and manager.
- **Weekly summary:** Raw, weighted and adjusted pipeline, stage distribution and week-over-week changes are shared in a single report.
- **AI layer:** By analyzing call notes, email threads and activity frequency, a deal-level risk signal can be generated in addition to the stage probability. For example, a deal where the decision-maker hasn't responded for the last three weeks gets flagged, regardless of its stage.

Calculating weighted pipeline regularly will often reveal an uncomfortable truth as well: the problem isn't closing—it's the top of the pipeline. If your adjusted weighted value consistently falls short of target, the priority is getting more qualified opportunities into the funnel. For B2B SaaS companies, strengthening this side externally with [SAAS Corner's outbound sales and lead generation service](https://saascorner.co) is also an option.

## Frequently asked questions

### How often should weighted pipeline value be calculated?

For most B2B sales teams, a weekly calculation is sufficient and serves as the core input for the weekly pipeline meeting. Teams with very short sales cycles (a few days) may track it daily. What matters is that the figure is calculated the same way, with the same data cut-off time, every time.

### How much historical data do you need to set stage probabilities?

As a general rule, having at least a few dozen closed (won or lost) opportunities per stage is a reasonable threshold for the rates to start becoming meaningful. If you haven't reached that number yet, start with default probabilities and update them at the end of each quarter by comparing them with actual conversion rates. When your product, pricing or target segment changes significantly, consider excluding older data from the calculation.

### Why doesn't weighted pipeline value match actual sales?

Weighted value is an expected value, and it naturally deviates when the number of opportunities is small; winning or losing a single large deal can change the result significantly. Beyond that, outdated probabilities, pushed-out close dates and inflated amounts are the most common causes of deviation. If you track the deviation over several quarters, you can see whether there's systematic optimism.

### Can the same calculation be done in Google Sheets instead of Excel?

Yes, every formula in this post has an equivalent in Google Sheets: DÜŞEYARA, TOPLA.ÇARPIM, ETOPLA and ÇOKETOPLA work the same way. If your language setting is Turkish, the formula names and semicolon separator are largely the same as well. If your team needs to work on the same file simultaneously, Sheets is a practical alternative.

## Conclusion

Weighted pipeline value is calculated by multiplying each opportunity's amount by its probability of closing and adding up the results, and it gives your sales team an honest answer to the question "What's really on the table?" In our example, a raw pipeline of 1,235,000 TL dropped to 497,500 TL with stage probabilities, and to 421,000 TL with the quarter filter and the stalled-deal adjustment. This smaller figure is far more useful than the larger one, because you can actually make decisions based on it.

You don't need a complex system to get started: a probability table, a ten-row opportunity list and a few formulas are enough. The real difference comes from regularly updating probabilities with real data, keeping a disciplined eye on close dates and flagging stalled deals early.

If you'd like to move your pipeline data out of Excel into a setup that updates automatically, generates alerts and is enriched with AI-powered risk signals, [schedule a call](/en/contact) with our team and we can review your current process together.
