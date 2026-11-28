---
title: "Fake Lead Filtering: Cleaning Spam and Bots from B2B Forms"
description: "How to filter fake, bot and personal-email submissions from B2B lead forms, with practical steps using CRM and form-level rules."
date: "2026-11-29"
category: "Lead Generation"
image: "https://images.pexels.com/photos/8441821/pexels-photo-8441821.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Fake Lead Filtering: Cleaning Spam and Bots from B2B Forms"
alt: "sahte-lead-ayiklama-b2b-form-spam"
---

Fake lead filtering is the process of detecting and separating bot, spam and invalid submissions to your B2B forms before they reach your sales team. The most effective approach is a layered defense: invisible barriers on the form itself (honeypot, submission time check, invisible CAPTCHA), server-side email, domain and IP validation, and then quarantine and scoring in your CRM. No single tool solves the problem. Each layer catches what the previous one missed.

In B2B, the problem isn't just "dirty data." Every fake lead wastes an SDR's time, feeds the ad algorithm the wrong signal and erodes trust between marketing and sales. In this article, we cover the types of fake leads, the signals that give them away, a cleanup workflow you can set up step by step, and the metrics you'll use to measure it.

## What is a fake lead, and why does it cost more in B2B?

A fake lead is a record where the person filling out the form has no real purchase intent, or where the contact information provided is unusable. This definition isn't limited to bots. Names made of random letters, email addresses that don't exist, a rep from another company trying to sell you their product, and a student who types "test" and hits submit all fall into this category.

In B2C, thousands of forms come in every day and some junk is an acceptable loss. In B2B SaaS, the picture is different:

- **Lead volume is low and value per lead is high.** For a company receiving 150 demo requests a month, 40 fake records aren't statistical noise. They represent a significant share of sales capacity.
- **A human touches every lead.** An SDR can spend 10–15 minutes researching, calling and emailing a fake record. Twenty fake records a week eat up nearly half a working day of an SDR's time.
- **Ad platforms learn from conversion signals.** If you send "form submitted" data to Google Ads or LinkedIn and a significant portion of those forms is junk, the algorithm learns to bring you more junk.
- **Your metrics lie.** Cost per lead looks low, but cost per qualified lead is actually much higher. To calculate this correctly, check out our article on [how to calculate cost per lead (CPL) in B2B](/blog/b2b-cost-per-lead-cpl-calculation).

## What types of fake leads are hitting your forms?

Your cleanup strategy depends on the type of threat you're facing. These are the five most common types in B2B forms.

### Automated bots

These are simple scripts that roam the internet and fill out every form they find. They usually fill in every field, including hidden ones. They submit the form at a speed impossible for a human, in 1–2 seconds. The message field typically contains links, crypto, SEO services or text in a foreign language. These are relatively easy to catch.

### Advanced bots and browser automation

These bots mimic a real browser, execute JavaScript and can simulate mouse movement. They may not fall for a honeypot. Catching them requires invisible CAPTCHA solutions that perform behavioral analysis, along with server-side checks.

### Human-generated spam

These are networks that fill out forms manually using cheap labor. Their goal is usually to sell services (web design, software development, SEO) or to drain your ad budget. They solve CAPTCHAs and fill out forms in a reasonable amount of time. The telltale signals are in the content: generic messages, irrelevant industries, submissions constantly coming from the same IP blocks.

### Real but unqualified people

They aren't bots, but they aren't leads either: students, job seekers, competitors, vendors who want to sell to you, people leaving fake details to get free content. They pass technical filters. Filtering them out requires qualification and scoring.

### Low-quality traffic from ad networks

The display network, in-app placements and automated campaign types in particular can bring meaningless submissions to your forms. Sometimes these are forms filled out by accident; sometimes they're the product of click fraud networks. When you look at the data by source, you'll see the fake rate rise noticeably in certain campaigns.

## How do you recognize a fake lead?

Before setting up any tool, we recommend exporting the last 2–3 months of form data and reviewing it manually. Mark the following signals in a spreadsheet. Seeing which ones dominate your forms will determine which layer to prioritize.

**Technical signals:**

- Submission less than 3 seconds after the form page loads
- Multiple submissions from the same IP address in a short period
- Submissions from countries outside your target market that nonetheless fill out the Turkish form
- Known data center or VPN IP ranges
- Missing or inconsistent browser (user agent) information

**Content signals:**

- The same value in the first and last name fields, or random letter strings ("asdfgh", "xkqzpl")
- Values like "test", "none", "-" or "abc" in the company name field
- URLs, HTML tags or irrelevant keywords in the message field
- A phone number format that doesn't match the country, or repetitions like "1111111111"
- Domains belonging to disposable email services

**Contextual signals:**

- No relationship whatsoever between the email domain and the stated company name
- Terms like "student", "intern" or "freelancer" in the job title field (depending on your target audience)
- No company website, or a domain that's only a few days old

No single signal is enough to make a decision on its own. A CTO might fill out a form with a personal Gmail address. But if three or four signals appear together, the record is most likely fake.

## Step-by-step layered cleanup workflow

The workflow below is designed so that a small SaaS team can set it up within a few weeks. Rolling out the layers one at a time also makes it easier to measure the impact of each measure.

### 1. Form layer: invisible barriers

The first line of defense is the form itself. The goal is to weed out crude bots without bothering real users at all.

1. **Add a honeypot field.** Create a field hidden with CSS that humans can't see (for example, "website_url"). If this field is filled in, reject the submission or silently quarantine it. Positioning the field off-screen instead of using `display:none` makes it harder for some bots to skip the hidden field. Don't forget to add `aria-hidden` and `tabindex="-1"` for visitors using screen readers.
2. **Measure submission time.** Record a timestamp when the page loads and calculate the difference on submission. In practice, it's not possible for a human to complete a five-field B2B form in under 3 seconds. Start with a threshold of 3–4 seconds and adjust it based on your data. Don't set the threshold too high, so you don't filter out real users who use browser autofill.
3. **Use an invisible CAPTCHA.** Solutions like reCAPTCHA v3, Cloudflare Turnstile or hCaptcha generate a risk score without making the user solve a puzzle. Avoid visual puzzle CAPTCHAs on B2B forms. Forcing a decision-maker to pick out traffic lights hurts conversion.
4. **Review the number of fields.** Unnecessary fields deter real users but don't stop bots. We covered which fields are truly necessary in detail in our guide on [how many fields a B2B form should have](/blog/b2b-lead-form-field-count). In short: fewer but more meaningful fields make both conversion and validation easier.

### 2. Field validation: question the submitted data

When a form is submitted, the data should be checked before it's written to the CRM. This check must also be performed server-side. JavaScript validation in the browser alone is easily bypassed by bots.

- **Email syntax and MX record:** Is the address formatted correctly, and does the domain have an MX record that can receive email? A domain without an MX record means you'll never be able to reach that address.
- **Disposable email lists:** Regularly updated open-source lists containing the domains of temporary email services are available. You can reject or quarantine submissions from these domains outright.
- **Role-based addresses:** Addresses like "info@", "admin@" or "test@" may be real, but they don't point to a person. It's safer to flag them with a low score than to reject them.
- **Phone format:** Is the number consistent with the country code, of reasonable length and not made up of repeating digits? For Turkey, checking the 10-digit structure of mobile numbers starting with "5" is a simple but effective filter.
- **Text field checks:** Flag the message field if it contains URLs, HTML or non-Latin characters above a certain threshold.

### 3. Server and network layer

- **Rate limiting:** Block more than 3 submissions from the same IP address within, say, 10 minutes. Don't set the threshold too low, since multiple employees on corporate networks may share the same IP.
- **IP reputation:** Quarantine submissions from known data center ranges and IPs with poor reputations. Many CDN and WAF services offer this out of the box.
- **Geographic checks:** If you only sell in Turkey and certain regions, route submissions from non-target countries to a separate queue instead of blocking them entirely. Turkish executives working abroad may also be potential customers.

### 4. Enrichment and company verification

A record that passes the technical filters most likely belongs to a human. The question now is whether this person is in your target audience.

- Match the email domain to the company website. If someone writes "Örnek Yazılım" with the address "ahmet@ornekyazilim.com", that's a strong signal.
- Automatically fill in the company's industry, employee count and location using enrichment tools. This way you don't need to ask these questions on the form, and you can compare the user's self-reported information against an independent source.
- Verify the person's job title and presence at the company. At this step, platforms that provide B2B contact data, such as [Apollo.io](https://get.apollo.io/679irkzm35ya), can be used to quickly check email validity and person–company matches.

A record that doesn't match any company information after enrichment, uses a personal email and has an empty message field should always pass through a second filter before going to the sales team.

### 5. Quarantine and scoring in the CRM

No automated system is flawless. That's why you should keep suspicious records in a separate status in your CRM rather than deleting them:

- **Verified:** Passed all checks and goes straight to the sales queue.
- **Suspicious:** One or two signals present. Awaiting human review.
- **Spam:** Honeypot filled in, disposable email, known bot signature. Never goes to sales but is kept for reporting.

Tying these statuses to a points system makes things easier. For example: business email +20, company match +15, target country +10, personal email −10, empty message −5, role-based address −10. To combine this structure with firmographic and behavioral criteria, you can use our step-by-step article on [how to build a B2B lead scoring model](/blog/b2b-lead-scoring-model).

### 6. Human review and the feedback loop

The "suspicious" queue should be reviewed once a day, in 10–15 minutes, by an SDR or marketing operations owner. What's critical here is that every decision is written back into the system. When an SDR marks a record as "spam," that information should feed into updates to the rule set. When a "suspicious" record turns into a real opportunity, you should investigate which rule triggered a false alarm.

If it's unclear who owns this review and how quickly it should happen, the suspicious queue turns into a graveyard. To clarify responsibilities and timelines, see our guide on [how to write a lead handoff SLA between marketing and sales](/blog/lead-handoff-sla-marketing-sales-alignment).

## Should I block Gmail and personal email addresses?

This is one of the most common questions B2B marketers ask. The short answer: **in most cases, you shouldn't block them entirely.**

Banning personal email lowers your fake lead rate, but you'll also miss real leads. In Turkey, especially in the SMB segment, it's common for business owners and managers to run their business from personal addresses. For a SaaS targeting enterprises, however, the situation may be different.

A more balanced approach:

- When a personal email is entered on the demo request form, show a soft prompt below the field such as "We can get back to you faster at your company email," but don't block the submission.
- Route records that come in with a personal email to the "suspicious" queue and make the company name field required.
- Allow personal email on content download forms (e-books, reports). Be stricter on demo and quote forms.

## What should you do about spam from ads?

Fake leads from paid campaigns do double damage: budget is spent and the platform is trained on the wrong signal. Here are concrete steps you can take:

1. **Report the fake rate by campaign and placement.** Pass UTM parameters into your CRM and track the rate of "spam" and "suspicious" records for each source. If the fake rate in a particular campaign is several times that of the others, that's where the problem is.
2. **Turn off risky placements.** The display network, in-app placements and broad automated targeting campaigns are more vulnerable to fake traffic. Test these placements and exclude the low performers.
3. **Send qualified leads as conversions instead of raw form submissions.** This is the most effective measure. Instead of using form submissions as your primary conversion, upload records that move to the "verified" or "SQL" stage in your CRM back to the ad platform as offline conversions. This way, the algorithm learns to look for audiences that resemble real opportunities, not fake form fillers. For the technical details of this setup, see our article on [measuring B2B leads accurately with Google Ads conversion tracking](/blog/google-ads-conversion-tracking-b2b-leads).

## What happens if you tighten your filters too much?

The least discussed risk of fake lead cleanup is losing real leads (false positives). An aggressive rule set produces a "clean" CRM but quietly costs you customers. And you won't see this in any report, because a blocked lead never gets recorded.

To manage this risk:

- **Don't delete blocked submissions; log them.** Once a month, manually review a random sample of 30–50 rejected records. If there's a real company among them, loosen the rule.
- **Roll out rules one at a time.** If you turn on five new rules on the same day, you won't be able to tell which one is causing real lead loss.
- **Prefer quarantine over hard blocking.** Flag everything except definitive bot signatures (filled honeypot, 1-second submission) instead of blocking it.
- **Give blocked users a way out.** Showing a user who gets caught by the invisible CAPTCHA a message like "We couldn't complete your submission; you can reach us at this email address" significantly reduces losses.

## Which metrics should you track?

Setting up the cleanup system is half the job. The other half is proving that it works. Track these metrics monthly:

- **Spam rate:** The ratio of records marked as spam to total submissions. Report the breakdown by source as well.
- **Suspicious queue conversion rate:** The share of records rescued from the suspicious queue that turn into real opportunities. If this rate is high, your rules are too strict.
- **Sales-rejected lead rate:** Records sent to sales as verified but marked "invalid" by an SDR. If this rate is high, your filters are insufficient.
- **Cost per qualified lead:** Divide total spend by verified leads only. The difference from raw CPL shows the true cost of fake leads to you.
- **Time to first contact:** As fake leads decrease, SDRs' response time to real leads should get shorter. If it doesn't, the problem lies elsewhere.

## Example scenario: a SaaS company receiving 400 forms a month

To make this concrete, let's consider a hypothetical example. A SaaS company selling HR software receives about 400 submissions a month from the demo and content forms on its website. Two SDRs call every incoming record.

**Current situation:** A manual review shows that roughly a quarter of the records are obvious spam or bots, and some are unqualified submissions such as students and vendors. The SDRs spend dozens of hours a month on unusable records. Meanwhile, all form submissions are sent to Google Ads as conversions.

**Steps taken:**

1. In the first week, a honeypot and a 3-second time check are added. Most crude bot traffic starts getting filtered out before it even reaches the form.
2. In the second week, an invisible CAPTCHA, server-side email and MX checks, and a disposable email list are rolled out.
3. In the third week, "verified / suspicious / spam" statuses and a simple scoring system are defined in the CRM. The suspicious queue is reviewed every morning by an SDR in 15 minutes.
4. In the fourth week, instead of form submissions, records that move to "verified" status start being sent to Google Ads as offline conversions.

**Expected outcome:** The total lead count looks lower in reports. But every record that goes to sales belongs to a real company and a real person. SDRs spend their time on qualified leads, and within a few weeks the ad algorithm starts targeting more accurate audiences. At this point, you need to answer the leadership team's question of "why did lead volume drop?" with cost per qualified lead and opportunity count.

## How much does it cost?

Fake lead cleanup can be set up far more cheaply than most companies think:

- **Honeypot and time check:** Free. A few hours of a developer's time, or a built-in setting in most form tools.
- **Invisible CAPTCHA:** Most common solutions offer a free tier for the typical volume of B2B forms.
- **Email validation:** Syntax and MX checks can be done for free. Services that perform deeper validation usually charge small per-verification fees.
- **Enrichment:** This is the most expensive item. It varies depending on the licensing model of the data platform you use. It can often be covered by credits from a tool you already use for prospecting.
- **Human time:** A 10–15-minute daily review of the suspicious queue.

When you compare this to the monthly hours an SDR spends on fake records, the investment pays for itself very quickly. The real cost comes not from the tools but from regular maintenance of the rules and reporting. Teams that want to build these processes in a data-driven way can also tackle the sales operations side with [Sales Corner, which specializes in data-driven B2B sales and lead generation](https://salescorner.co).

## Frequently asked questions

### Is a honeypot enough on its own?

No. A honeypot is very effective at catching simple bots, but it doesn't stop advanced bots that mimic a real browser or spam networks that fill out forms by hand. It provides meaningful protection when used together with an invisible CAPTCHA, server-side validation and scoring in the CRM.

### Should I delete fake leads from my CRM?

Rather than deleting them outright, it's better to mark them with a "spam" status and hide them from sales views. These records provide valuable data for reporting on which sources are problematic and for identifying real leads that were blocked by mistake. After a certain retention period, you can purge them in bulk in line with your KVKK obligations.

### Will an invisible CAPTCHA lower my conversion rate?

When configured correctly, the vast majority of real users won't notice anything, so the impact on conversion is usually negligible. The real risk is setting the risk score threshold too strictly. Quarantining low-score submissions instead of blocking them eliminates this risk.

### At what fake lead rate should I raise the alarm?

There's no universal threshold. Rates vary widely by industry, channel and form type. What matters is measuring your own baseline and tracking it by source. If the fake rate in a campaign rises noticeably above your other channels, or you see a sudden spike, you should investigate that source immediately.

## Conclusion

Fake lead filtering isn't a one-time technical setting; it's an operation that requires ongoing maintenance. Start with invisible barriers on the form, validate data server-side, enrich records and separate them in the CRM with quarantine and scoring, then send only truly qualified leads back to ad platforms as signals. Along the way, regularly review blocked records to make sure your filters aren't quietly weeding out real customers.

Ultimately, the goal isn't fewer leads but more real opportunities. When your sales team spends its time talking to real companies, both conversion rates and trust between marketing and sales go up. If you want to solve the spam problem in your forms, measurably improve your lead quality and build an end-to-end lead generation process, [get in touch with the SAAS Corner team](/en/contact). Let's put together a roadmap tailored to you.
