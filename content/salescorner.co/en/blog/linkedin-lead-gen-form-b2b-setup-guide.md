---
title: "LinkedIn Lead Gen Forms: A B2B Setup Guide"
description: "How to set up LinkedIn Lead Gen Forms, which fields to include and how to route leads to your CRM. A step-by-step guide for B2B teams in Turkey."
date: "2026-12-20"
category: "Lead Generation"
image: "https://images.pexels.com/photos/36765717/pexels-photo-36765717.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "LinkedIn Lead Gen Forms: A B2B Setup Guide"
alt: "linkedin-lead-gen-formu-b2b-kurulum-rehberi"
---

A LinkedIn Lead Gen Form is a sign-up form attached to LinkedIn ads that is automatically pre-filled with the user's profile information. Users leave their contact details in two clicks, without ever going to your website. A solid B2B setup needs four things: a clear offer, a form with no more than 4-5 fields, a narrow but sufficiently large target audience, and automation that moves leads into your CRM and to your sales team within minutes. Turning on the form takes 15 minutes. The real work is what happens before and after the form.

In this guide, we walk through the step-by-step setup in Campaign Manager, which fields you should ask for, what to watch out for under KVKK, and how to get leads from the form to your sales team before they go cold. The goal isn't to get a "form submitted" notification. It's to increase the number of qualified opportunities entering your pipeline.

## What is a LinkedIn Lead Gen Form and why does it work for B2B?

In a traditional ad flow, the user clicks the ad, lands on a landing page, waits for it to load and fills out the form by hand. On mobile, every one of these steps means drop-off. With a Lead Gen Form, when the user taps the button in the ad (e.g. "Download", "Register", "Get Quote"), a form opens inside LinkedIn. Fields such as first name, last name, email, company and job title are pulled in automatically from their profile. The user reviews the details and submits.

For B2B, there are three advantages:

- **Low friction.** Because the form arrives pre-filled, mobile users convert easily too.
- **Data is usually cleaner.** Job title, company and seniority come from the user's LinkedIn profile. Junk entries like "asdf" typed in by hand become less common.
- **Targeting suits B2B.** You can target by industry, company size, job title, seniority and job function. This depth is rarely available on other ad platforms.

The downside stems from the same place. Because the form is so easy to fill out, you also get low-intent leads. Assuming that someone who filled out an e-book form is ready for a demo with you tomorrow is the most common mistake. That's why half of the setup is the system for filtering and nurturing incoming leads.

## What should be ready before you start the setup?

Complete this checklist before you open Campaign Manager. If any of these are missing, your campaign either won't go live or, even if it does, will underperform.

1. **LinkedIn Company Page:** Ads run on behalf of a company page. The page should have a logo, a description and recent posts. An empty page undermines the ad's credibility.
2. **Campaign Manager account and payment method:** Link the ad account to your company page. Give the marketing and sales ops people on your team the appropriate roles.
3. **Privacy policy URL:** LinkedIn requires a privacy policy link for every lead form. If you operate in Turkey, this page should also include, or link to, your KVKK privacy notice.
4. **Offer:** You should be able to say in one sentence why someone would fill out the form. "Get in touch with us" is not an offer.
5. **Where leads will go:** A CRM, an email marketing tool or, at the very least, a Google Sheet. Leads are stored in Campaign Manager for a limited time only, so relying on manual downloads is risky.
6. **Follow-up owner:** Who will call or email leads from the form, and within what timeframe? Don't launch the campaign until this rule is written down.

## Step-by-step setup: How do you create a Lead Gen Form in Campaign Manager?

### 1. Choose the campaign group and objective

Create a new campaign group in Campaign Manager and select **Lead generation** as the campaign objective. Unless this objective is selected, forms won't appear among the ad formats. Splitting campaign groups by product, market or offer makes reporting easier. Example: "TR - Manufacturing - Guide Download".

### 2. Define your target audience

Select "Turkey" or the specific cities you're targeting as the location. Then add these layers:

- **Company industry:** For example, manufacturing, logistics, software.
- **Company size:** For example, 51-200 and 201-500 employees.
- **Job function + seniority** or **job title:** For example, manager-level and above in the sales function.

Keep in mind that LinkedIn restricts delivery for very narrow audiences. If your audience is too narrow, your ad either won't serve at all or will serve at a very high cost. Because niche B2B audiences in the Turkish market shrink quickly, it usually makes sense to target an audience of a few tens of thousands. We recommend keeping the "Audience expansion" option turned off in your initial tests. Otherwise, LinkedIn may broaden your audience outside your control.

If you have a target account list (an ABM approach), you can upload your company list as a CSV and use **Matched Audiences** to show ads only to employees of those companies. When building this list, using the techniques in [finding B2B leads with Boolean search on LinkedIn](/blog/linkedin-boolean-search-b2b-leads) will help you pick the right companies faster.

### 3. Choose an ad format

Lead Gen Forms work with many formats. The ones most commonly used in B2B are:

- **Single image ad:** The simplest starting point for testing.
- **Document ad:** You show the first few pages of a guide in the feed and ask for the form to unlock the rest. A strong option for content-led offers.
- **Video ad:** Suitable for product demos or walking through a customer scenario.
- **Event ad:** Used for webinar registrations.
- **Message/Conversation ads:** Land directly in the inbox. They work if the tone is personal and backfire if they read like a mass campaign.

For your first campaign, testing a single image ad and a document ad side by side is a good start.

### 4. Build the form

While creating the ad, check the "Lead gen form" option and create a new form. The form consists of the following sections:

- **Form name:** For internal use only; users don't see it. Give it a versioned name such as "TR_Guide_SalesAutomation_v1".
- **Offer headline and details:** The promise users see when they open the form. Keep it short and concrete: "Calculate how many hours a week your sales team spends on manual data entry: a 12-page checklist."
- **Privacy policy URL and optional consent text.**
- **Fields:** We cover these in detail in the next section.
- **Custom questions and checkboxes:** LinkedIn lets you add a limited number of custom questions. Use them for qualification.
- **Hidden fields:** Add information such as campaign name, ad variation and UTM source to the lead record without showing it to the user. Essential for source reporting in your CRM.
- **Thank-you screen:** The screen users see after submitting the form. Provide the content download link, a calendar link or a relevant page here.

### 5. Budget, bidding strategy and launch

LinkedIn campaigns have a minimum daily budget, but getting meaningful results from a test requires a budget well above that minimum. A common approach is to start with automated bidding (maximum delivery) for the first 2-3 weeks, then switch to cost-cap bidding once you have cost data. Launch the campaign with 2-3 ad variations, each testing a single variable.

### 6. Test the integration

Before going live, submit a test lead and check the following: Did the lead land in the CRM? Did the hidden fields come through correctly? Was the relevant sales rep notified? Was the automated email triggered? Teams that skip this test often notice their first week's leads only days later.

## Which fields should you ask for in the form?

Every additional field lowers your form completion rate. Too few fields, on the other hand, leave your sales team with incomplete data. The way to strike the balance is: **Use auto-filled profile fields freely, and keep manually typed fields to a minimum.**

Recommended core set:

- First name, last name (auto-filled)
- Work email (auto-filled, but the user can change it)
- Company name (auto-filled)
- Job title (auto-filled)
- Company size (auto-filled)

Add at most **1-2 custom qualification questions** to this. Good examples:

- "How many people are on your sales team?" (1-5 / 6-20 / 21-50 / 50+)
- "Are you currently using a CRM?" (Yes / No / Evaluating)
- "When do you plan to solve this?" (This quarter / Within 6 months / Just researching)

These questions let you prioritize leads the moment they come in. If you want to tie them to a framework like BANT or MEDDIC, ask only the timing and need questions in the form. Leave budget and decision-maker questions for the first call.

**Phone number** deserves separate consideration. Adding a phone field usually lowers the completion rate noticeably. If your offer is a content download, don't ask for a phone number. If your offer is high-intent, such as a "free assessment call" or "get a quote", asking for a phone number makes sense.

**The email trap:** Many users' LinkedIn accounts are tied to a personal Gmail address. The form pulls in that address automatically. As a result, a significant share of the emails from the form may not be corporate. We'll solve this with enrichment during qualification.

## How should you structure KVKK and consent text?

LinkedIn's own privacy consent does not automatically fulfill your obligations in Turkey. Pay attention to the following during setup:

- Your privacy policy link must give access to your privacy notice as required under KVKK.
- If you plan to send marketing emails to leads, use a separate, **unchecked by default** consent checkbox in the form. Example text: "I'd like to receive content and event announcements about sales automation from Sales Corner by email."
- Keep the data processing required for the guide download separate from consent for commercial communications.
- Carry this consent information into your CRM as a hidden or custom field. Your marketing automation should not send newsletters to people who haven't consented.

This section is not a substitute for legal advice. Finalize the wording together with your legal team or advisor.

## What should your offer be? Why do people fill out the form?

The biggest variable determining Lead Gen Form performance isn't targeting or visuals, it's the offer. Offer types that work in B2B fall roughly into three tiers:

1. **Low intent, high volume:** Guides, checklists, industry reports, templates. You get more leads, but converting them into sales requires nurturing.
2. **Medium intent:** Webinars, mini-trainings, calculators. Because they require participation, the level of interest is higher.
3. **High intent, low volume:** Free assessments, demos, quote requests. You get fewer leads, but they're closer to buying.

For a B2B team just getting started, the healthiest setup is usually to begin with a first-tier content offer, then use retargeting to show second- and third-tier offers to that audience. If you're not sure how to create your content offer, our [guide to creating a B2B lead magnet](/blog/how-to-create-b2b-lead-magnet) offers direction on topic selection and format.

A concrete example: Picture a company selling fleet tracking software to logistics firms. Instead of "Check out our product", an offer like "A 15-point checklist for cutting fleet fuel costs" will drive far more form fills from the same audience. And the form question "How many vehicles are in your fleet?" tells the sales team whom to call first.

The ad itself should also carry the offer. Showing the guide's cover and a page from inside it, rather than a product screenshot, makes it clear to users what they'll get. If you want to plan organic content and ad creatives on LinkedIn together, [Social Media Corner, our group company specializing in B2B LinkedIn management](https://socialmediacorner.co), can support you on that side.

## Where should leads go after the form?

The value of a form lead drops within hours. If you call a day after someone fills out the form, they often won't remember you. So set up the flow like this:

1. **Instant transfer:** Campaign Manager has native integrations with CRMs such as HubSpot and Salesforce. If there's no native integration, use tools like Zapier or Make to send leads to your CRM or a spreadsheet. Don't rely on manual CSV downloads as your main method.
2. **Duplicate check:** The same person may already be in your CRM via a web form or an outbound list. Match records on email and LinkedIn profile URL.
3. **Automated first touch:** As soon as the user submits the form, send a personalized email containing the promised content. If possible, the sender name should be a person, not the company. The setup logic is the same as for web forms. For details, see our post on [setting up auto-replies for web form leads](/blog/web-form-lead-auto-reply).
4. **Sales rep notification:** When high-intent answers come in (e.g. "We want to solve this quarter"), notify the relevant sales rep via Slack or email. Low-intent leads should enter a nurture flow.
5. **Assignment rule:** Which rep gets the lead, based on region, industry or company size, should be defined in advance.

A practical goal: **first human contact on the same business day** for high-intent leads. That's hard to sustain without automation.

## How do you qualify incoming leads?

The LinkedIn form gives you a name, a job title and an email address (sometimes personal). But your sales team needs more: a corporate email, a direct phone number, the company's headcount and growth signals, and the technologies it uses.

Close this gap in three steps:

### Enrichment

The moment a lead lands in your CRM, run an enrichment step that uses the company name and contact details to fill in fields such as corporate email, company website, industry and headcount. You can use B2B data tools like [Apollo.io](https://get.apollo.io/679irkzm35ya) or automations combined with local sources for this. Our [B2B data enrichment guide](/blog/b2b-data-enrichment-turkey-guide) covers data coverage in Turkey and the verification steps.

### Scoring

Score each lead on two axes:

- **Fit:** How well do company size, industry, job title and seniority match your ideal customer profile?
- **Intent:** Which offer did they fill out? How did they answer the custom questions? Did they click through to your site from the thank-you page?

For example, "sales director + 50-200 employees + wants to solve this quarter" gets high priority. "Intern + 1-10 employees + just researching" goes to nurture. We explained how to build a scoring model step by step in our post on the [B2B lead scoring model](/blog/b2b-lead-scoring-model).

### Nurturing

Don't lose leads that aren't ready to buy right away. A 4-6 step email sequence tied to the content you offered can turn part of this audience into warm leads within a few weeks. Retargeting the same people on LinkedIn with higher-intent offers is also part of the nurturing process.

## How much does it cost?

Among B2B ad platforms, LinkedIn is one of the most expensive in terms of cost per click and cost per lead. Costs vary widely depending on the size and competitiveness of your target audience, the appeal of your offer, the quality of your creative and your bidding strategy. So rather than saying "a lead costs this much", you need to calculate your own cost.

Don't look only at cost per form fill. Let's work through a hypothetical example:

- Monthly ad spend: TRY 60,000
- Form submissions: 120 → cost per form fill TRY 500
- Leads passing qualification (fit + intent): 30 → cost per qualified lead TRY 2,000
- Meetings held: 12 → cost per meeting TRY 5,000
- Opportunities opened: 5 → cost per opportunity TRY 12,000

When you put this table next to your average contract value and close rate, you can see whether the campaign is actually profitable. A campaign with a low cost per form fill but a very low qualified lead rate can look good on paper while adding nothing to your pipeline. For channel-by-channel comparison, you can use the formulas in our post on [calculating B2B lead cost](/blog/how-to-calculate-b2b-lead-cost).

Don't forget additional cost items either: creative and content production, integration/automation tools, data enrichment credits and your sales team's follow-up time.

## What are the most common mistakes?

- **Setting up the form like a "contact form".** Forms without an offer convert very poorly.
- **Asking for too many fields.** Every additional manual-entry field lowers the completion rate. Leave qualification to enrichment and scoring.
- **Downloading leads once a week.** You lose speed and risk missing leads whose retention period has expired.
- **Sending every lead to sales.** Calling everyone who downloaded a guide wears out your sales team and creates the perception that "LinkedIn leads don't work".
- **Not using hidden fields.** You won't be able to see in your CRM which ad or audience generated opportunities.
- **Narrowing or broadening the audience too much.** The former drives costs through the roof; the latter lowers quality.
- **Not refreshing creative.** When the same audience sees the same visual for weeks, performance drops. Monitor frequency and refresh your creative every 3-4 weeks.
- **Leaving the thank-you screen empty.** This is the moment the user is most engaged. Provide a calendar link or a relevant case study page.

## Which metrics should you track?

Campaign Manager's default reports focus on clicks and form submissions. For B2B, the more meaningful metrics sit further down the chain:

- **Form open → submit rate:** Shows whether there's a problem with the form or the offer copy. If the form is being opened but not filled out, review the number of fields and the offer headline.
- **Qualified lead rate:** What share of form submissions match your ideal customer profile?
- **Time to first contact:** The time from form submission to first human contact.
- **Meeting conversion rate** and **cost per opportunity.**
- **Pipeline value by source:** Thanks to hidden fields, report in your CRM how much pipeline each campaign generates.

Tracking these metrics weekly and optimizing monthly is a sufficient cadence for most teams. Daily tweaks disrupt LinkedIn's learning process.

## Frequently asked questions

### Is the LinkedIn Lead Gen Form paid?

The form itself is free, but it can only be used with paid LinkedIn ad campaigns. Your cost is your ad spend, which you pay per click, per impression or per optimization goal depending on your bidding strategy.

### How many fields should the form have?

For B2B, the healthiest range is 4-5 auto-filled profile fields plus 1-2 short qualification questions. Every additional field that has to be typed manually lowers the completion rate. It's more efficient to fill in missing information through enrichment after the lead comes in.

### How do I automatically send LinkedIn leads to my CRM?

Campaign Manager offers native integrations with popular CRMs such as HubSpot and Salesforce. If your CRM isn't on that list, you can transfer leads in real time with automation tools like Zapier or Make. Treat manual CSV downloads as a backup method only.

### Why do emails from the form turn out to be personal addresses?

The form automatically pulls in the email address registered to the user's LinkedIn account. Since many people sign up for LinkedIn with their personal email, these addresses may not be corporate. The solution is to run an enrichment step that finds the corporate email and company details when the lead lands in your CRM.

## Conclusion

LinkedIn Lead Gen Forms are one of the most effective ways to reach your target audience in B2B with minimal friction. But turning on the form is the small part of the job. What determines results is a clear offer, a short and qualifying form, a KVKK-compliant consent setup, and automation that moves each lead into your CRM, through enrichment and scoring, and to the right sales rep within minutes. Once this chain is in place, your LinkedIn ad budget starts generating pipeline instead of just form submissions.

If you want to build the entire flow, from form to CRM and from enrichment to sales rep notifications, with AI-powered automations, [schedule a call with the Sales Corner team](/en/contact). Let's review your current campaign together and speed up how quickly your leads turn into sales.
