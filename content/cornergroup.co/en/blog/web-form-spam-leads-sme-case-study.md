---
title: "Web Form Spam Leads: An SME Case Study"
description: "How a B2B SME used n8n and AI to automatically filter fake and spam web form leads: setup steps, results and the clean data left in the CRM."
date: "2026-12-06"
category: "Case Study"
image: "https://images.pexels.com/photos/39190576/pexels-photo-39190576.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Web Form Spam Leads: An SME Case Study"
alt: "web-formu-spam-lead-kobi-vaka-calismasi"
---

Web form spam leads quietly drain SME sales teams' time and pollute CRM data. Adding a single CAPTCHA doesn't solve the problem. **You need a four-layer filter covering the form, validation, content classification and CRM routing.** In this case study, we walk step by step through how a B2B services SME cleaned up its form submissions, built an automated filtering pipeline with n8n and AI, and got its sales team focused on real customers again.

We are not naming the company to protect client confidentiality. All figures in this article are rounded and are provided to show the scale of the process. Our goal is to offer a concrete roadmap that teams facing a similar problem can adapt to their own setup.

## What was the company and its starting point?

The company was a B2B SME of around 40 people providing software-based operations services to manufacturing and logistics firms in Turkey. The sales team consisted of two SDRs, three account executives and a sales manager. A significant share of leads came from the "Request a demo" and "Get a quote" forms on the website. These forms fed directly into the CRM (HubSpot) and were automatically assigned to the SDRs.

The problem grew gradually. As the company increased its SEO and Google Ads investment, form submissions rose too. At first, the sales team took this as good news. A few months later, the picture became clear:

- The company received an average of 250–300 form submissions per week. Of these, only around 40–50 per week could be considered "genuine inquiries" from the SDRs' point of view.
- Some submissions were obviously bots: nonsensical names, company names made up of random characters, piles of links in the message field.
- A trickier group was filled in by humans but irrelevant: agencies trying to sell SEO services, job applicants, students asking for information for assignments, and competitors fishing for pricing.
- Some came with disposable email addresses and fake phone numbers.

SDRs spent an average of 1.5–2 hours a day opening these submissions, calling, emailing and closing them out as "low quality." Worse still, genuine demo requests got lost in the pile and sometimes waited more than 24 hours. In B2B sales, that means opening the door to your competitors.

## What were spam leads really costing?

The cost of spam leads is higher than it looks, because it isn't limited to wasted time. At this company, we grouped the cost under four headings.

**1. Sales time:** Roughly 2 hours a day for each of the two SDRs added up to around 80 hours a month. That was capacity that could have gone into outbound prospecting or following up on warm leads.

**2. Misleading reporting:** The marketing team was reporting that "our form conversion rate has increased." The sales team, meanwhile, was complaining that "lead quality is terrible." The two teams were looking at the same data and drawing different conclusions, which distorted budget decisions.

**3. Broken ad optimization:** Google Ads was using form submissions as its conversion goal. The algorithm had started treating spam-generating traffic as "successful" and bringing in more of the same. This was a loop that directly inflated acquisition costs. We covered the budget side of this issue in detail in [our case study on reducing CAC in B2B SMEs](/blog/how-to-reduce-cac-b2b-sme-case-study).

**4. CRM data pollution:** Thousands of fake contacts had piled up in the CRM. HubSpot marketing contact limits, email sender reputation and segmentation quality were all suffering as a result. Newsletter emails sent to fake addresses were bouncing and eroding sender reputation.

## Where do spam leads come from?

Before designing the solution, we sorted incoming submissions by type. Each type needed a different filter.

- **Simple bots:** Scripts that automatically fill in every field on a form. They typically submit within seconds and also fill in hidden fields.
- **Advanced bots:** Tools that mimic real browser behavior and can get past some CAPTCHAs. They usually leave links or English template text in the message field.
- **Human sales spam:** Messages from agencies, freelancers and software vendors along the lines of "We'd like to offer you our SEO services." CAPTCHA can't stop these, because the sender is a real person.
- **Irrelevant but well-intentioned inquiries:** Job applications, student questions, support requests from existing customers. These aren't spam, but they shouldn't enter the sales pipeline.
- **Low-quality genuine inquiries:** Companies outside the target audience. For example, individual entrepreneurs applying to a firm that only serves enterprise manufacturers.

This distinction was critical. What had been thrown into a single "spam" bucket was actually five different problems, each requiring a different action.

## What did we do in the first two weeks of diagnosis?

Before changing any tools, we took a snapshot of the existing data.

1. **We exported the last 90 days of form data.** We pulled form submissions from HubSpot along with IP, submission time, source page, UTM parameters, email domain and message content.
2. **We labeled records manually.** Together with the SDRs, we labeled around 500 records one by one as "genuine," "bot," "sales spam," "irrelevant" or "out of target." This labeled data later became the reference set for testing the rules and the AI model.
3. **We identified patterns.** Most bots submitted the form in under 3 seconds. Almost all sales spam contained links or phrases such as "services," "offer" or "partnership" in the message field. The vast majority of genuine leads used corporate email domains, and their messages were in Turkish and problem-focused.
4. **We mapped traffic sources.** We found that one particular ad campaign and the forms on two blog pages were generating a disproportionate share of the spam.

These two weeks of work laid the foundation for every decision that followed. Without a labeled reference set, you can't answer the question "Is the filter working?"

## Solution architecture: how was the four-layer defense built?

Instead of a single powerful filter, we built four complementary layers. The logic was simple: let each layer screen out the cheap and fast cases first, and apply the expensive, intelligent checks only to what remains.

### Layer 1: Invisible measures on the form

The goal of this layer was to stop most bots at the door without hurting the user experience.

- **Honeypot field:** A field hidden with CSS, invisible to humans, was added to the form. Any submission that filled in this field was rejected outright. A very large share of simple bots got caught here.
- **Time trap:** The time between page load and form submission was measured. Submissions under 4 seconds were flagged as suspicious.
- **Invisible CAPTCHA:** Instead of the classic "select the traffic lights," a solution that generates a risk score in the background (such as reCAPTCHA v3 or Cloudflare Turnstile) was used. Low-scoring submissions were not rejected but passed to the second layer with a "suspicious" tag.
- **Field validation:** A Turkish-format mask was added to the phone field. Basic syntax checks were applied to the email field. The number of links allowed in the message field was limited.

We made an important design decision here: **We did not block free email addresses (Gmail, Hotmail, etc.) on the form.** In Turkish SMEs, especially in manufacturing, it's still common for decision-makers to use personal email. Blocking them could have cost us real customers. Instead, we factored personal emails into the scoring.

### Layer 2: Technical validation with n8n

Every submission that passed the form was sent to an n8n webhook before reaching the CRM. The n8n workflow ran the following checks in sequence:

1. **Email domain check:** Does the domain have an MX record? Domains without one can't receive email, so they are very likely fake.
2. **Disposable email list:** Domains were checked against open-source lists of disposable email domains.
3. **Domain and company name consistency:** If a corporate email was used, a simple similarity check was run between the domain and the company name entered in the form.
4. **Duplicate check:** Has there been more than one submission from the same email, phone number or IP in the last 24 hours?
5. **Country and language check:** Do the IP location and the language of the message match the market the company serves?

Each check produced a score. These scores were added together to create a "technical confidence score" from 0 to 100. To enrich company information for genuine leads, firmographic data such as industry, employee count and location was pulled for records with corporate domains from a B2B data source like [Apollo.io](https://get.apollo.io/679irkzm35ya). This meant SDRs could see the key details when opening a record, without having to research the company themselves.

### Layer 3: AI-powered content classification

Technical validation caught bots well, but it couldn't distinguish human sales spam and irrelevant inquiries. This is where a large language model (LLM) came in.

The n8n workflow sent the company name, job title, message and enriched firmographic data from the form to an AI model. In summary, the model was instructed to:

- Assign the inquiry to one of the following categories: **"purchase intent," "sales pitch / vendor," "job application," "support request," "irrelevant," "unclear."**
- Score its fit with the company's ideal customer profile (manufacturing and logistics, a specific employee range, Turkey) on a scale of 1–5.
- Explain its decision in a single sentence.
- Return the response only in a specified JSON format.

In the first week, we compared the model's output against the 500-record labeled set prepared during the diagnosis phase. We revised the instructions three times. The biggest improvement came when we explicitly told the model what the company **does not sell**. For example: "someone selling web design or SEO services is not a customer; they are a vendor." We also asked the model to answer "unclear" rather than "purchase intent" in ambiguous cases. This reduced false positives.

A word of caution: In this system, AI was **a classifier, not a decision-maker.** No record was ever deleted based solely on the AI's verdict. This principle formed the basis of the quarantine structure described below.

### Layer 4: Scoring, quarantine and routing in the CRM

In the final layer, the technical confidence score and the AI classification were combined, and the record was written to HubSpot with the appropriate properties. The routing rules were as follows:

- **High confidence + purchase intent + ICP fit of 4–5:** Assigned directly to an SDR, with an instant Slack notification. The target first-response time was 1 hour.
- **Medium confidence or ICP fit of 2–3:** Moved to a "Pending review" stage. SDRs reviewed these in a batch once a day.
- **Sales pitch / vendor:** Forwarded to a separate inbox routed to the procurement team and not added to the CRM as a contact.
- **Job application:** Forwarded to the HR address, and an automated reply pointing the applicant to the careers page was sent.
- **Support request:** Opened as a ticket in the support system.
- **Low confidence + irrelevant:** Written not to the CRM but to a separate "quarantine" table (Google Sheets). It was skimmed once a week in a 10-minute check, and entries were automatically deleted after 30 days.

Thanks to the quarantine structure, a genuine lead filtered out by mistake was never lost entirely. In the first month, we found a few genuine inquiries in quarantine and used them to improve the rules.

Keeping the data entering the CRM clean was also critical for the sales team's trust in the system. We explained in detail why this trust matters so much in [an SME case where the sales team wasn't using the CRM](/blog/sales-team-not-using-crm-sme-case-study).

## What did we change on the advertising side?

Once the filtering pipeline was in place, we fixed ad optimization as well. Instead of every form submission, only **records that moved to the "qualified lead" stage** were sent to Google Ads as conversions. Stage changes in HubSpot were passed to the ad platform as offline conversions via n8n.

During the first two weeks, the number of conversions shown in the ad platform dropped sharply. This was expected, and we had informed management in advance. Within a few weeks, the algorithm shifted toward audiences generating genuine inquiries, and the campaign producing spam was shut down. The same logic applies to lead forms from social media ads. Our article on [how to transfer Meta lead form data to your CRM](/blog/meta-lead-form-data-to-crm) may be a useful complementary resource.

## What had changed after 90 days?

We evaluated the results 90 days after the system went fully live. Figures are rounded.

- **The number of records entering the CRM** fell from 250–300 per week to around 60–70. The vast majority of these were accepted by the sales team as genuine inquiries.
- **The time SDRs spent sorting spam** dropped from about 2 hours a day to 15–20 minutes. That time was mostly spent on the "Pending review" queue.
- **First response time for genuine demo requests** went from waits that sometimes stretched to a full day to, in most cases, contact within the same hour.
- **Marketing and sales reports** began using the same definition. "Lead" now meant "qualified lead."
- **The email bounce rate** dropped significantly thanks to the CRM cleanup and fake contacts no longer entering the system.
- **Cost per qualified lead** started to fall while the ad budget stayed the same, because the algorithm was now optimizing for the right signal.

The least measurable but perhaps most important outcome was team morale. SDRs no longer felt like "trash sorters" but like a team talking to real prospects.

## How much does it cost?

This is the question SMEs ask most, and the answer is lower than expected. The cost items for this project were roughly as follows:

- **n8n:** Run on the company's own server (self-hosted). The monthly cost was just the price of a small cloud server. If you opt for the cloud version, there is a subscription fee that varies with the number of workflows.
- **AI API:** A few hundred short text classifications per week came to a very low monthly cost at current model prices. It was less than the cost of one hour of an SDR's time.
- **CAPTCHA solution:** Free tiers were sufficient at the volume used.
- **Data enrichment:** Since only records with corporate domains that passed technical validation were enriched, credit consumption stayed limited.
- **Setup effort:** Diagnosis, setup, testing and refinement took about 4–5 weeks in total. The most time-consuming part wasn't the technology but the labeling and rule design.

In other words, the real investment isn't software; it's designing the process correctly.

## What are the most common mistakes in this process?

Here are the mistakes we frequently encounter in similar projects:

1. **Trying to solve everything with CAPTCHA:** CAPTCHA reduces bots but does nothing to stop human spam. On top of that, visible CAPTCHAs can cause real users to abandon the form.
2. **Blindly blocking free email addresses:** In the Turkish SME market, this means losing real customers. Scoring them is better than blocking them.
3. **Giving AI the authority to delete:** No matter how good the classification is, there is a margin of error. A system built without a quarantine mechanism can lose genuine leads without anyone noticing.
4. **Not updating the ad conversion definition:** Even if you build a filter, the spam flow will continue if the ad platform keeps optimizing for raw form submissions.
5. **Writing the rules once and forgetting them:** Spam tactics change. At this company, the rules were reviewed every two weeks for the first three months, then moved to a monthly cycle.
6. **Not involving the sales team:** The team that talks to leads knows best what a "genuine lead" is. The SDRs' input was decisive in labeling and rule design.

These problems become even more complex in setups where CRM data quality is fed by multiple sources. [Our case study on CRM data quality in a multi-brand holding company](https://cornergroup.co/blog/cok-markali-holdingde-crm-veri-kalitesi-basarili-bir-vaka-calismasi) offers an additional perspective on this.

## How can you apply this in your own company?

Here is the seven-step roadmap we recommend for an SME looking to build a similar setup:

1. **Measure where you stand.** Export the last 60–90 days of form data and manually label at least 200–300 records together with your sales team.
2. **Put your "qualified lead" definition in writing.** Don't move forward until marketing and sales are using the same sentence.
3. **Roll out low-cost measures on the form.** Start with a honeypot, a time trap and an invisible CAPTCHA.
4. **Place an automation layer between the form and the CRM.** Run technical validation with n8n or a similar tool.
5. **Add AI classification for human spam.** Test your instructions against your labeled data and revise them at least twice.
6. **Set up routing and quarantine in the CRM.** Never delete records directly; quarantine them first.
7. **Tie ad conversions to qualified leads and review the rules regularly.**

After fixing form quality, many companies want to balance their inbound flow with a proactive outbound strategy. At this point, [Sales Corner's data-driven B2B sales and lead generation approach](https://salescorner.co) can be a good complement. That way, your pipeline doesn't depend solely on form submissions.

## Frequently asked questions

### Is CAPTCHA enough to stop web form spam?

No. CAPTCHA reduces simple and mid-level bots, but it can't stop sales pitches, job applications or irrelevant inquiries from people filling in the form by hand. For a lasting solution, you need to use CAPTCHA together with technical validation, content classification and CRM routing.

### Should I block form submissions from Gmail or Hotmail addresses?

In the Turkish SME market, we generally recommend not blocking them, because many decision-makers still use personal email. Rather than blocking these addresses, it's safer to give them a lower lead score and evaluate them with additional checks.

### What happens if the AI mistakenly flags a genuine lead as spam?

This is exactly why AI should not be given the authority to delete. Suspicious records should be moved to a quarantine area and regularly put through a brief human review. Genuine leads found in quarantine are a valuable source of feedback for improving the classification instructions.

### How long does it take to set up a system like this?

Depending on form volume and existing infrastructure, it can usually be up and running within 4–6 weeks, including diagnosis. The rules need frequent review during the first two months; after that, monthly maintenance is enough for most SMEs.

## Conclusion

Web form spam leads aren't just an annoying technical issue. They drain sales capacity, distort reports, push ad budgets in the wrong direction and undermine trust in the CRM. As this case study shows, the solution isn't expensive software. A well-designed, layered filtering pipeline and a shared language between sales and marketing on what counts as a "qualified lead" are enough. When invisible measures on the form, technical validation with n8n, AI-powered content classification and smart routing in the CRM come together, the sales team can get back to its real job: talking to genuine customers.

If form submissions are eating up your sales team's time or you can't trust the data in your CRM, let's review your current setup together. To discuss a filtering and automation setup that fits your needs, [get in touch with Corner Group](/en/contact).
