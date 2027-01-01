---
title: "Google Ads Conversion Tracking: B2B Form Tracking Guide"
description: "How to accurately measure B2B form submissions and phone calls in Google Ads: conversion tag setup, false conversions and CRM matching steps."
date: "2027-01-01"
category: "Guide"
image: "https://images.pexels.com/photos/7691772/pexels-photo-7691772.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Google Ads Conversion Tracking: B2B Form Tracking Guide"
alt: "google-ads-donusum-izleme-b2b-rehber"
---

Google Ads conversion tracking measures the valuable actions a user takes on your website after clicking an ad, such as a form submission, a demo request or a phone call, and reports them back to your Google Ads account. For B2B companies, counting form submissions is only the start. You also need to send data from your CRM back to Google Ads showing whether the person who filled in the form was a qualified lead and whether that lead became a sales opportunity and a closed deal. With this setup in place, Google's bidding algorithm stops spending your budget on the audience that "submits the most forms" and starts spending it on the audience that "brings in the most sales."

In many SMBs' Google Ads accounts, the conversions column looks healthy while the sales team complains about lead quality. The problem usually lies in the measurement infrastructure, not in the ad copy or the keywords. Users who load the thank-you page twice, spam bot submissions, and "newsletter sign-up" and "demo request" being counted as the same conversion all push the algorithm in the wrong direction. This guide covers B2B form tracking step by step, from a clean start through CRM integration.

## Why is Google Ads conversion tracking different in B2B?

In e-commerce, the conversion and the revenue happen at the same moment. The user pays, the value is known, and Google Ads sees it immediately. B2B works differently:

- **The sales cycle is long.** Weeks or even months can pass between a form submission and a signed contract.
- **Lead quality varies widely.** The same form might be filled in by a student, a competitor, a job seeker or a genuine purchasing decision-maker.
- **Decisions involve several people.** The person who fills in the first form is often not the one who makes the purchasing decision.
- **Volume is low.** An e-commerce site might receive 2,000 orders a month, while a B2B software company might get 40–80 demo requests. As a result, each conversion is a "heavier" signal for the algorithm.

For this reason, B2B conversion tracking should be designed in three layers: **the on-site action** (form submission), **qualification** (marketing qualified lead, sales qualified lead) and **revenue** (closed-won opportunity). The Google tag measures the first layer. The other two are measured by importing offline conversions from your CRM.

## Which form conversions should you track?

Before setup, build a conversion inventory. List every form on your site and classify each one by its business value. Here is a sample breakdown for a typical B2B site:

1. **Demo / quote request form:** The highest-intent action. Primary conversion.
2. **Contact form:** Intent is mixed, since support requests also come through here. Primary or secondary, depending on the content.
3. **Content download (e-book, report):** Medium intent. Usually secondary.
4. **Newsletter sign-up:** Low intent. Secondary, for observation only.
5. **Webinar registration:** Medium intent. Secondary.
6. **Phone click / WhatsApp click:** Should be tracked as a separate conversion. How you weight it depends on the channel.

In Google Ads, each conversion action is marked as either **primary** or **secondary**. Primary conversions appear in the "Conversions" column, and Smart Bidding strategies optimize only for them. Secondary conversions appear in the "All conversions" column but do not affect bidding.

**Golden rule:** Only give the algorithm actions that actually make you money as primary conversions. If you make newsletter sign-ups primary, Google will bring you plenty of cheap newsletter subscribers, not demo requests.

## Which form tracking method should you choose?

There are several ways to capture a form submission. The right one depends on how your form is built.

### Thank-you page (URL-based) tracking

If users are redirected to a separate page such as `/thank-you-demo` after submitting the form, this is the simplest method. You create a "page view" conversion in Google Ads and define the URL.

- **Pros:** Easy to set up, no coding knowledge required.
- **Cons:** False conversions occur when the page is refreshed, bookmarked or indexed by search engines. Always add a `noindex` tag to the thank-you page and set conversion counting to "One."

### Google Tag Manager form submission trigger

With forms that submit without reloading the page (AJAX), the URL does not change. In this case, you can use Google Tag Manager's (GTM) "Form Submission" trigger. However, this trigger does not always work reliably with modern JavaScript forms. It may register a submission even when there is a validation error.

### Element visibility trigger

If a message such as "Thank you, we've received your request" appears on screen after the form is submitted, you can use GTM's "Element Visibility" trigger to count the appearance of that message as a conversion. It is a practical interim solution, but it can break when the design changes.

### dataLayer event (recommended method)

The most robust method is to have your developer add code like this to the page when the form is submitted successfully:

```javascript
window.dataLayer = window.dataLayer || [];
window.dataLayer.push({
  event: 'form_submit_success',
  form_name: 'demo_request',
  lead_email: 'user@company.com'
});
```

Because this event fires only when the server successfully accepts the form, failed submissions are not counted. Parameters such as the form name also let you distinguish between multiple forms with a single GTM tag.

### Embedded CRM forms (HubSpot, Zoho, Pipedrive)

If you have embedded HubSpot, Zoho or Pipedrive forms on your site, the form usually runs inside a separate script or iframe. GTM's standard triggers may not be able to detect these submissions. Most of these tools provide a JavaScript event or callback that you can listen for when the form is submitted. The cleanest solution is to listen for that event and convert it into a dataLayer push like the one above. If you use HubSpot, its native Google Ads integration also makes conversion imports easier. We cover this below.

## Step-by-step setup: form conversions with GTM

The following steps are written for a demo request form that uses the dataLayer method.

1. **Create a conversion action in Google Ads.** Goals → Conversions → New conversion action → Website. Choose "Submit lead form" as the category. Give it a clear name, for example "Demo Request – Form."
2. **Configure the settings.** Enter the value, count and conversion window settings according to the recommendations in the next section.
3. **Copy the conversion ID and label.** Under the "Use Google Tag Manager" option, you will be given a Conversion ID (e.g. AW-123456789) and a Conversion Label.
4. **Set up the Conversion Linker tag in GTM.** It must fire on all pages. This tag stores ad click information (GCLID) in a first-party cookie. If you skip it, you may lose a significant share of your conversions.
5. **Create a custom event trigger.** Trigger type: Custom Event, event name: `form_submit_success`. Set it to fire when the `form_name` variable equals "demo_request."
6. **Add the Google Ads Conversion Tracking tag.** Enter the ID and label, and link the tag to the trigger from step 5.
7. **Test in Preview mode.** Fill in the form using Tag Assistant and confirm that the tag fires exactly once.
8. **Publish and wait 24–48 hours.** Check that the conversion status in Google Ads changes from "Unverified" to "Recording conversions."

## How should conversion settings be configured for B2B?

A working tag is not enough. If the settings are wrong, the data will still be misleading.

### Count: "Every" or "One"?

For B2B lead forms, **always choose "One."** If the same person fills in both the demo form and the contact form after a single ad click, that is one prospect. The "Every" setting is meant for e-commerce purchases.

### Conversion window

The default is 30 days, and it can be extended to a maximum of 90 days. Because the research process is long in B2B, 30–60 days for form conversions and 90 days for "closed-won opportunity" conversions imported from the CRM are sensible starting points.

### Conversion value

Instead of choosing "Don't use a value," assign an approximate value to each conversion. A sample calculation:

- Average first-year contract value: 120,000 TL
- Conversion rate from demo request to closed deal: 10%
- Expected value of a demo request: 120,000 × 0.10 = **12,000 TL**

By the same logic, if only 1% of e-book downloads turn into sales, that conversion is worth 1,200 TL. These values allow you to move to "Maximize conversion value" or target ROAS strategies later on. To pin down the rates you use in this calculation, you can apply the stage-by-stage measurement method in our [B2B sales funnel conversion rates](/blog/b2b-sales-funnel-conversion-rates-smb-guide) guide.

### Attribution model

The default model in Google Ads is **data-driven attribution**. If there is not enough data, Google handles this automatically. In most cases, keeping the default is the right choice for B2B. Users often arrive first through a generic search and convert a few days later through a branded search. A last-click model does not see that first touchpoint.

## What are Enhanced Conversions and why do they matter?

Because of cookie restrictions, browser privacy features and ad blockers, standard tags cannot capture every conversion. **Enhanced conversions for leads** hash the email address entered in the form (and, optionally, the phone number) with SHA-256 in the browser and send it to Google. Google matches this hashed data against signed-in user accounts to strengthen measurement.

In B2B, this has two major benefits:

1. **It closes measurement gaps.** Lost conversions are recovered, especially for users who switch devices or clear their cookies.
2. **It makes offline imports easier.** When uploading conversions from your CRM, you can use the email address as the matching key instead of the GCLID. Even when the GCLID is lost, sales data is still linked back to Google Ads.

To set it up, turn on "Enhanced conversions for leads" in the Google Ads conversion settings, then connect the email field from the dataLayer to the "User-provided data" variable in GTM. Make sure you are not sending raw email addresses to Google in plain text. The Google tag handles the hashing itself.

## How do you feed offline conversions back from your CRM?

This is where the real value of B2B conversion tracking emerges. A form submission is only the beginning. Until you tell the algorithm "this lead was qualified" and "this lead turned into a sale," Google treats everyone who fills in the form as equally valuable.

### Step 1: Capture and store the GCLID

Make sure **auto-tagging is enabled** in your Google Ads account. When an ad is clicked, a `gclid` parameter is added to the URL. You should:

1. Read this parameter from the URL when the page loads,
2. Store it in a first-party cookie valid for 90 days (so it is not lost when the user navigates to other pages),
3. Pass it to your CRM through a hidden field when the form is submitted.

In iOS traffic, you may also see `gbraid` and `wbraid` parameters. It is worth storing these using the same logic. If you also capture UTM parameters in the same form, the setup is very similar. For details, see our [lead source tracking with UTM parameters](/blog/utm-parameters-lead-source-tracking-sme-guide) guide.

### Step 2: Define conversion stages in your CRM

Create separate conversion actions in Google Ads that correspond to your CRM stages. For example:

- **Form Submission** (via the web tag, secondary)
- **MQL – Qualified Lead** (from the CRM, primary, value: 6,000 TL)
- **SQL – Sales Meeting Held** (from the CRM, primary, value: 15,000 TL)
- **Closed-Won Opportunity** (from the CRM, primary, with the actual contract value)

If your volume is low, rather than making every stage primary, choose the deepest stage that still gives the algorithm enough signal as your primary conversion. If you close only 3–4 deals a month, "Closed-Won Opportunity" on its own is too infrequent for bid optimization. In that case, MQL or SQL is a healthier target.

### Step 3: Choose an import method

- **HubSpot:** The native Google Ads integration can automatically send a conversion when the lifecycle stage changes. If your pipeline is not set up properly, we recommend first completing the steps in [setting up a sales pipeline in HubSpot](https://cornergroup.co/blog/hubspot-satis-pipeline-kurulumu-adim-adim-rehber). If your stages are messy, the data sent to Google will be messy too.
- **Zoho CRM:** It has a native integration with Google Ads. You can map the GCLID field and import conversions by stage.
- **Pipedrive and others:** If native support is limited, an automation tool such as n8n is ideal. Sample flow: a deal in Pipedrive moves to the "Won" stage → n8n is triggered via webhook → the contact's GCLID and email are read → the conversion is uploaded through the Google Ads API with its value and timestamp → the result is posted to a Slack channel.
- **Manual CSV upload:** A weekly CSV upload works as a starting point, but it is not sustainable. Delayed data slows down the algorithm's learning.

**Important:** Conversions uploaded with a GCLID must be imported within 90 days of the click. If your sales cycle is longer than that, using intermediate stages (MQL, SQL) as conversions becomes essential.

## What should you watch out for regarding Consent Mode and KVKK?

Form tracking deals directly with personal data. You need explicit consent from visitors for cookie use, and your privacy notice must clearly state that data such as the email addresses used in enhanced conversions will be processed.

- **Cookie consent management:** Advertising cookies should not load until the user gives consent. If you receive traffic from the European Economic Area, Google's **Consent Mode v2** requirements also apply. When consent is not given, Consent Mode sends cookieless signals, which make it possible to calculate modeled conversions.
- **Privacy notice:** Below the form, explain that the data may be processed for ad measurement purposes and may be transferred to service providers abroad.
- **Data processing agreements:** If you work with an agency or an automation provider, clarify the data processing clauses in your contracts. We cover the framework for this in detail in our article on the [KVKK data processing clause in B2B contracts](/blog/kvkk-data-processing-clause-b2b-contracts).

This guide is not a substitute for legal advice. We recommend having your notices reviewed by a lawyer before setup.

## How do you test your setup?

Run through this checklist before going live:

1. **Tag Assistant preview:** Fill in the form with real data. Check that the conversion tag fires exactly once and that the enhanced conversion data appears in the "user_data" field.
2. **Failed submission test:** Leave a required field empty and submit. The tag should not fire.
3. **Double-firing test:** Refresh the thank-you page. Even if counting is set to "One," the tag firing again indicates a problem with your setup.
4. **GCLID test:** Visit the site with the `?gclid=test123` parameter, browse a few pages, then submit the form. Confirm that the GCLID field is populated in the CRM record.
5. **Google Ads diagnostics:** The "Diagnostics" tab of the conversion action reports tag coverage and enhanced conversion match status. Check this tab regularly during the first week.
6. **CRM comparison:** After two weeks, compare the number of form conversions in Google Ads with the number of leads recorded in the CRM with "Google Ads" as the source. If the gap is large (e.g. Google says 60 and the CRM says 35), you have a double-counting or spam problem.

## What are the most common mistakes in B2B form tracking?

- **Lumping all forms into a single conversion:** If newsletter sign-ups and demo requests count the same, the algorithm will go for the cheaper one.
- **Not filtering spam submissions:** Bot submissions inflate your conversion count. Use reCAPTCHA or a honeypot field, and fire the conversion tag only after server-side validation.
- **Forgetting the Conversion Linker tag:** If the GCLID is not stored, both web conversions and offline imports suffer.
- **Making both Google Ads and GA4 conversions primary:** If the same form is counted as primary both by the Google Ads tag and by an event imported from GA4, conversions are doubled. Make one primary and the other secondary.
- **Masking poor traffic with conversion data:** Even when measurement is accurate, forms coming from irrelevant searches drag down lead quality. While building your measurement infrastructure, regularly clean up your search terms report as well. The lists in our [Google Ads negative keywords](/blog/google-ads-negative-keywords-b2b-guide) guide are a good starting point.
- **Changing bid strategy too early:** After switching to a new conversion action, Smart Bidding strategies enter a learning period. Expecting results within a few days and changing settings again resets the learning.

## Example scenario: how do the numbers change once measurement is fixed?

The following example illustrates a typical situation at a fictional B2B software company.

**Before:** The company spends 60,000 TL a month. Google Ads reports 150 conversions, so the cost per conversion appears to be 400 TL. However, 90 of these 150 conversions are newsletter sign-ups and e-book downloads, 20 are spam, and only 40 are demo requests. Of those 40 requests, the sales team considers 12 qualified.

**The real picture:** Cost per qualified lead is 60,000 / 12 = **5,000 TL**. That is 12 times the reported 400 TL.

**After:** The company moves newsletter and e-book conversions to secondary, adds a spam filter, passes the GCLID to the CRM and imports the "MQL" stage into Google Ads as the primary conversion. It switches its bid strategy to target CPA based on MQLs. The number of conversions in Google Ads drops noticeably in the first month. This is nothing to fear: it is the reality becoming visible. Within a few months, the algorithm starts shifting budget toward the search terms and audiences that bring in qualified leads.

When evaluating a change like this, look at the cost per qualified lead rather than the number of conversions as your single metric. We explain the calculation method step by step in our [how to calculate B2B cost per lead (CPL)](/blog/how-to-calculate-b2b-cost-per-lead-cpl) guide.

## Is paid advertising enough on its own?

Google Ads is strong at capturing demand from people actively searching for a solution. However, in niche B2B markets search volume is limited, and a significant share of target companies are not yet searching. An accurately measured Google Ads campaign shows which industries and job titles qualified demand comes from. That data is a valuable input for your outbound sales strategy. For teams that want to go beyond search demand and reach target accounts directly, [SAAS Corner's B2B SaaS-focused outbound sales and lead generation service](https://saascorner.co) helps bring inbound and outbound data together in the same pipeline.

## Frequently asked questions

### Is GA4 enough for Google Ads conversion tracking?

You can import GA4 events into Google Ads as conversions, but for B2B lead forms, the native Google Ads conversion tag generally provides more accurate and faster data. The most common approach is to keep the Google Ads tag as primary and the GA4 event as secondary for analysis. If the same form is counted as primary from both sources, conversions are reported twice.

### How do you track conversions on embedded HubSpot forms?

Because HubSpot forms submit without reloading the page, the standard GTM form trigger cannot always capture these submissions. The most reliable method is to use a short script that listens for the form's submission event, pushes a custom event to the dataLayer, and links the Google Ads tag to that event. You can also use HubSpot's Google Ads integration to send lifecycle stages as offline conversions.

### How much data do you need for offline conversion imports?

There is no fixed threshold, but Smart Bidding strategies perform more consistently with regular, sufficient conversion volume. If your monthly number of closed deals is very low, it is healthier to choose a more frequent stage, such as MQL or SQL, as your primary conversion. Still import your closed deals so that your reporting and value analysis are complete.

### Do enhanced conversions violate KVKK?

Enhanced conversions send data such as email addresses in hashed form. However, this does not mean the data stops being personal data. You need to inform users in your privacy notice, manage cookie consent correctly and assess your obligations regarding cross-border data transfers. Getting a legal opinion before implementation is the best approach.

## Conclusion

In B2B, Google Ads conversion tracking means moving from the question "How many forms did we get?" to "Which ad brought us sales?" To get there, you need to separate forms by value, set counting to "One," enable enhanced conversions, pass the GCLID to your CRM, and feed qualified lead and closed-won opportunity data back into Google Ads. Once this infrastructure is set up correctly, your ad budget is spent more efficiently and your sales and marketing teams start looking at the same numbers.

If you want to bring Google Ads, your CRM and n8n automations together in a single measurement system and track lead quality against real sales data, [get in touch](/en/contact) with the Corner Group team. Let's review your current setup together and map out the right roadmap for you.
