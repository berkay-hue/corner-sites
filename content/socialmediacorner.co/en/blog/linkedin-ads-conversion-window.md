---
title: "How to Choose a Conversion Window for LinkedIn Ads"
description: "Learn how to choose a LinkedIn Ads conversion window that fits your B2B sales cycle and how to read delayed conversions correctly."
date: "2026-12-21"
category: "Measurement"
image: "https://images.pexels.com/photos/7876664/pexels-photo-7876664.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "How to Choose a Conversion Window for LinkedIn Ads"
alt: "linkedin-reklaminda-donusum-penceresi-nasil-secilir"
---

For LinkedIn ads, choose your conversion window **based on the length of your sales cycle and the type of conversion you're tracking**. For quick actions such as form fills or demo requests, a 7–30 day post-click window is usually enough. For enterprise deals with long decision cycles, 30–90 days gives a more realistic picture. Keeping the view-through window shorter than the click window is the safest way to make LinkedIn's contribution visible without inflating it.

Although you can change this setting in Campaign Manager with a few clicks, it directly affects your budget decisions. If the window is too narrow, you'll shut down campaigns that are actually working. If it's too wide, you'll credit LinkedIn with conversions driven by other channels. In this post, we walk step by step through what a conversion window is, the options LinkedIn offers, which window makes sense in which B2B scenario, and how to validate that decision with data.

## What exactly is a conversion window?

A conversion window (also called an attribution window) is **the maximum period during which a conversion can be attributed to an ad** after a user interacts with it. If the user converts within this period, the conversion is credited to your campaign. If they convert after the period ends, LinkedIn doesn't associate that conversion with your campaign.

LinkedIn has two separate windows:

- **Post-click window:** The period during which a conversion is counted after a user clicks your ad. For example, with a 30-day window, someone who clicks the ad on March 1 and requests a demo on March 25 is attributed to the campaign.
- **View-through window:** The period during which a conversion is counted if the user only saw your ad and converted without clicking. For example, with a 7-day window, someone who saw the ad in their feed without clicking, then searched for your brand on Google 4 days later and filled out a form, is attributed to the campaign.

These two windows are set independently of each other. They also appear in separate columns in reports: in Campaign Manager, you can review post-click and view-through conversions separately. This distinction is the most important basis for your window decision.

## What window options does LinkedIn offer?

When you create or edit a conversion in Campaign Manager, both the post-click and view-through windows typically offer **1, 7, 30 and 90-day** options. In most accounts, the default setting is **30 days post-click and 7 days view-through**.

The window is set **per conversion**, not per campaign. This means you can define one window for your "Demo Request" conversion and a different one for your "E-book Download" conversion. This flexibility is extremely valuable in B2B accounts, because decision times vary widely across conversion types.

Alongside the window setting, you'll come across two other settings:

- **Attribution model:** Determines whether a conversion is credited to every campaign the user interacted with, or only to the campaign of the last interaction.
- **Conversion value:** Lets you assign a monetary value to each conversion. It's required for calculating ROAS.

For these settings to work properly, your tracking infrastructure for website conversions must be solid. If you haven't set it up yet, we recommend first completing the [step-by-step LinkedIn Insight Tag setup](/blog/linkedin-insight-tag-installation-guide). Without the tag, the window you choose is meaningless.

## Why is window selection so critical in B2B?

In B2C, a user sees an ad, clicks and buys on the same day. B2B is different:

- The decision doesn't belong to a single person; the buying committee often includes multiple stakeholders.
- The person who sees the ad may not be the person who fills out the form.
- A user sees the ad on mobile during working hours, then converts weeks later on desktop, arriving through a different channel.
- Budget approvals, internal meetings and vendor comparisons stretch the process out for weeks or even months.

This dynamic brings two risks at once:

1. **If the window is too narrow:** Conversions that LinkedIn genuinely influenced go unrecorded. The campaign looks expensive on paper, so you cut its budget. A few months later, you're trying to figure out why your pipeline has weakened.
2. **If the window is too wide:** Conversions driven by other channels (organic search, your sales team's outbound efforts, events) are credited to LinkedIn. The campaign looks more successful than it is, and you allocate too much budget to an inefficient area.

The goal isn't to find the window that "shows the most conversions." The goal is to find the window that **most reasonably reflects actual impact**.

## Which window suits which conversion type?

The recommendations below are starting points. Don't apply them as hard rules before validating them with your own data.

### Top-of-funnel conversions: content downloads, webinar registrations, newsletter sign-ups

- **Post-click:** 7–30 days
- **View-through:** 1–7 days

These conversions require low commitment. If a user is interested, they usually act quickly. Nobody deliberates for 60 days before downloading a guide. Here, a 90-day window will most likely credit LinkedIn with downloads that came from other touchpoints.

### Mid-funnel conversions: pricing page visits, product tours, case study reads

- **Post-click:** 30 days
- **View-through:** 7 days

These actions signal interest during the research stage. The default settings often work well here.

### Bottom-of-funnel conversions: demo requests, quote requests, contact forms

- **Post-click:** 30–90 days
- **View-through:** 7–30 days

At companies with long sales cycles (enterprise software, industrial equipment, consulting services), a demo request may come weeks after the first touchpoint. Here, a 7-day click window will seriously understate the real impact.

### LinkedIn Lead Gen Form conversions

Because Lead Gen Forms are completed on the platform, users typically open the ad and fill out the form on the spot. For these conversions, the window debate is less critical than for website conversions. The real question is whether the person who filled out the form later turns into a sale. Measuring this requires sending the forms to your CRM. For details, see our [guide to connecting LinkedIn lead forms to your CRM](/blog/connect-linkedin-lead-gen-form-to-crm).

## How do you set the window based on your sales cycle?

To make the decision with data instead of guesswork, follow these steps:

1. **Pull won opportunities from the last 6–12 months out of your CRM.** Calculate the gap between the first-touch date and the date of the relevant conversion (for example, the demo request).
2. **Find the median and the 75th percentile.** Use the median rather than the average, because a few extremely long cycles skew the average.
3. **Round the window to the LinkedIn option closest to the 75th percentile.** For example, if the time from first touch to demo request has a median of 18 days and a 75th percentile of 41 days, 30 days is a bit narrow; 90 days may be more appropriate. However, balance this by keeping the view-through window short.
4. **Calculate separately for each conversion type.** The 75th percentile might be 5 days for e-book downloads and 45 days for demo requests. Giving both conversions the same window makes no sense.
5. **Document the decision.** Write down which window you chose for each conversion and why in a document shared across the team. If whoever interprets the reports six months from now doesn't know this, they'll draw the wrong conclusions.

If you don't have CRM data, or it's very new, start with the default settings (30/7). Run the analysis above once you have your first 60–90 days of data.

## How long should you keep the view-through window?

This is the biggest point of debate in window decisions. View-through conversions can reflect real impact: B2B decision-makers see an ad, don't click, but remember the brand and later come directly to the site. On the other hand, a wide view-through window can easily inflate LinkedIn's contribution. If your target audience consists of people who already visit your site and know your brand, the fact that they "saw" the ad may not be what caused the conversion.

Here's our practical approach:

- **Always keep the view-through window shorter than the click window.** 90 days post-click with 30 days view-through is a reasonable upper limit. 30 days post-click with 90 days view-through makes no sense.
- **Be more cautious with retargeting campaigns.** For ads shown to people who have already visited your site, view-through conversions naturally come out high. Most of these people would have come back even without seeing the ad. Here, 1–7 days is enough.
- **You can be a bit more flexible with cold-audience campaigns.** Among an audience that has never heard of your brand, view-through conversions are a stronger indicator of genuine awareness impact.
- **Always read the two columns separately in reports.** Don't make decisions based on total conversions. If the vast majority of a campaign's conversions are view-through, question whether this is real impact or attribution inflation before increasing the budget.

The most reliable way to test whether view-through impact is real is a controlled experiment: run the campaign in one of two similar regions, or for one of two equivalent account lists, and turn it off for the other, then compare total conversions. This approach isn't suitable for every budget, but it's definitely worthwhile for high-spend accounts.

## How does the attribution model affect window selection?

When creating a conversion on LinkedIn, there are typically two attribution options:

- **Each campaign:** If the user interacted with more than one of your campaigns during the window, the conversion is counted in each of those campaigns.
- **Last campaign (single campaign):** The conversion is credited only to the campaign the user last interacted with.

This choice should be considered together with the window. If you combine a wide window with the "each campaign" model, the same conversion will appear in multiple campaigns. When you add up conversion counts across campaigns, you'll get a figure far above the actual number of conversions.

Example: Over 90 days, a user sees your awareness video, your case study ad and your demo retargeting ad, then requests a demo. Under the "each campaign" model, this single demo is counted in all three campaigns. A manager who adds up the reports for the three campaigns sees 3 demos, while the CRM shows 1.

Our recommendation:

- If you're going to compare campaigns against each other and allocate budget, the **last campaign** model gives a cleaner picture.
- If you want to see which campaigns contribute to conversions across the funnel, the **each campaign** model is useful, but never calculate total conversions by adding up campaign reports.

If you'd like a broader perspective on multi-channel attribution models, we cover this topic in detail in our post on [attribution measurement in B2B social media](/blog/b2b-social-media-attribution).

## How does changing the window affect reports?

Changing the window setting is easy, but it requires care on the reporting side:

- **Period-over-period comparisons break.** If you see 40 conversions in March with a 7-day window and 65 in April with a 30-day window, you can't tell how much of the increase came from performance and how much from the setting.
- **Automated bidding strategies are affected.** If you use conversion-based bidding, LinkedIn's algorithm optimizes according to which conversions it counts as "success." When the window changes, the signal the algorithm has learned changes too. Performance may fluctuate for 1–2 weeks after the change.
- **Conversion lag makes reports misleading.** If you've chosen a 90-day window, conversions from last week's campaign aren't complete yet. Shutting down a campaign 10 days after launch because it's "not driving conversions" is a common mistake with long windows.

Therefore:

1. Don't change windows often; reviewing them once a quarter is enough.
2. Note the date of every change in your reporting document.
3. When evaluating campaign performance, wait at least as long as the window, or compare only matured periods.

## How do you align the LinkedIn window with GA4 and your CRM?

Here's the problem B2B marketing teams run into most often: LinkedIn shows 50 conversions, GA4 shows 18, and the CRM has 9 LinkedIn-sourced opportunities. Most of this gap comes from differences in window and attribution logic.

- **LinkedIn** attributes conversions to its own ads, both clicks and views, within the window you've chosen.
- **GA4** works with data-driven or last-click logic by default and cannot see post-view LinkedIn interactions. GA4's own lookback window settings are also different.
- **CRMs** usually record based on a first-source or last-source field.

These three systems aren't expected to show the same number. But the gap should be reasonable and explainable. We recommend the following steps for alignment:

1. **Use UTM parameters consistently.** Use the same source and medium naming across all LinkedIn ads so LinkedIn traffic is clearly separated in GA4 and your CRM. You can base this on the naming structure in our guide to [measuring social media traffic with UTM parameters](/blog/utm-parameters-social-media-traffic).
2. **Compare LinkedIn post-click conversions with GA4.** Leave view-through conversions out of this comparison. If the gap between post-click conversions and LinkedIn-sourced conversions in GA4 is very large, check your tag setup and UTMs first.
3. **Validate in your CRM at the opportunity and revenue level.** Ultimately, what matters isn't the number of forms but the qualified opportunities entering your pipeline. Track monthly how many of the conversions LinkedIn reports under your chosen window turn into qualified opportunities in the CRM.
4. **Define a single "source of truth."** Agree as a team on which system's numbers you'll rely on for budget decisions. For most B2B companies, that's the CRM. LinkedIn reports are then used for in-campaign optimization.

## Example scenario: How does an enterprise software company decide on its window?

The following example is hypothetical and is intended to show how the process works.

A B2B software company selling to mid-sized businesses runs three campaigns on LinkedIn: a guide download campaign, a webinar registration campaign and a demo request retargeting campaign. All conversions use the default 30/7 setting and the "each campaign" model.

When the team examines its CRM data, it finds the following:

- The vast majority of guide downloads happen within 3 days of the first ad click.
- For demo requests, the time from first LinkedIn touch to request has a median of 22 days and a 75th percentile of about 50 days.
- More than half of the conversions in the retargeting campaign are view-through.

Based on this data, the team switches to the following settings:

- **Guide download:** 7 days post-click, 1 day view-through. This reduces unnecessary attribution and shows the campaign's true cost more clearly.
- **Webinar registration:** 7 days post-click, 1 day view-through. Since the webinar date is fixed, a long window makes no sense.
- **Demo request:** 90 days post-click, 7 days view-through. This captures the long decision cycle while limiting view-through attribution.
- **Attribution model:** Last campaign, for budget comparisons.

After the change, the number of conversions reported for the guide campaign drops, while the demo campaign's number rises. The team records the change and its date in the reporting document. It decides to wait at least 6–8 weeks before evaluating the demo campaign. Three months later, when compared against qualified opportunities in the CRM, the gap between the LinkedIn report and sales data has narrowed significantly compared to the old settings.

The key point in this example: the team didn't choose the numbers that "look better," but the numbers that are **more consistent with sales data**.

## What are the common mistakes?

- **Never questioning the default setting.** 30/7 isn't a bad setting, but if it's right for every conversion, that's a coincidence.
- **Giving every conversion the same window.** A newsletter sign-up and a quote request don't have the same decision time.
- **Keeping the view-through window longer than the click window.** This is the fastest route to attribution inflation.
- **Calculating total conversions by adding up campaign reports.** Under the "each campaign" model, the same conversion gets counted multiple times.
- **Making early decisions with long windows.** Evaluating a campaign measured with a 90-day window after 2 weeks is misleading.
- **Widening the window to hide problems.** If a campaign is underperforming, the problem usually lies not in the window but in targeting, creative or the offer. To review your targeting, see our [guide to B2B targeting on LinkedIn](/blog/linkedin-ads-b2b-targeting).
- **Evaluating LinkedIn in isolation.** In B2B, LinkedIn ads often work alongside outbound sales, content and events. For example, if you're running in parallel with an outbound operation such as [Sales Corner, which provides data-driven B2B sales and lead generation](https://salescorner.co), you're reaching the same accounts through both ads and your sales team. In that case, a wide view-through window may credit the sales team's work to your LinkedIn ads.

## How often should you review your window decision?

The window setting isn't a set-and-forget decision, but it isn't a parameter to change frequently either. Review it in the following situations:

- **At the start of every quarter**, as a routine check.
- **When you start targeting a new product or segment** (for example, moving from SMBs to enterprise customers lengthens the sales cycle).
- **When there's a structural change in your sales process** (for example, adding a self-serve trial shortens decision time).
- **When the gap between LinkedIn reports and CRM data** widens noticeably.

Repeat the same analysis at every review: What are the median and 75th percentile of the time from first touch to conversion for each conversion type? Is the current window consistent with these values?

## Frequently asked questions

### What is the default conversion window for LinkedIn ads?

In most LinkedIn accounts, the default is a 30-day post-click window and a 7-day view-through window. This setting is a reasonable starting point for mid-funnel conversions. However, it may be too wide for quick conversions and too narrow for demo and quote conversions with long sales cycles.

### Should I ignore view-through conversions entirely?

No, but you should evaluate them separately. B2B decision-makers may see an ad without clicking and come back later by searching for your brand; that's real impact. Still, keep the view-through window shorter than the click window and use post-click conversions as your primary metric for budget decisions.

### If I change the conversion window, will past reports be affected?

A window change alters how the period after the change is reported. That's why directly comparing periods before and after the change is misleading. Note the date of the change, and if you use automated bidding, expect 1–2 weeks of fluctuation as normal.

### Why do LinkedIn and GA4 show different conversion numbers?

The two systems use different window and attribution logic. LinkedIn also counts view-through conversions, which GA4 cannot see; GA4 uses its own lookback window and attribution model. When comparing, match only LinkedIn's post-click conversions with LinkedIn-sourced conversions in GA4, and do the final validation with opportunity data in your CRM.

## Conclusion

The right conversion window for LinkedIn ads isn't the one that shows the most conversions, but the one that **best reflects your sales reality**. To find it, separate conversions by type, measure the time from first touch to conversion in your CRM, and set the window based on the 75th percentile of that data. Keep the view-through window shorter than the click window, choose your attribution model based on your budget decisions, and document every change. This discipline ensures your LinkedIn budget goes to the campaigns that actually work.

If you'd like to review your LinkedIn ad measurement, conversion setup and reporting infrastructure together, [get in touch with the Social Media Corner team](/en/contact), and let's build a measurement framework that fits your B2B sales cycle.
