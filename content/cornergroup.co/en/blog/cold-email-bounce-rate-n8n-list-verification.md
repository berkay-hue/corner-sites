---
title: "Cold Email Bounce Rate: List Verification with n8n"
description: "The way to lower your cold email bounce rate is to verify your list before sending. We build the verification workflow in n8n step by step."
date: "2026-11-29"
category: "Automation"
image: "https://images.pexels.com/photos/3183171/pexels-photo-3183171.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Cold Email Bounce Rate: List Verification with n8n"
alt: "soguk-eposta-bounce-orani-n8n-liste-dogrulama"
---

The most effective way to lower your cold email bounce rate is to verify your list **before** you send and to automate that process for every new lead. A verification workflow built in n8n checks each address at the syntax, domain (MX record), disposable address, role address and SMTP levels. It then tags addresses as "sendable," "risky" or "invalid" and pushes only the safe ones into your campaign. This keeps your hard bounce rate below the widely accepted industry **threshold of 2%** and protects your domain's sender reputation.

In this post, we explain why bounce rate matters so much, why lists decay over time and how to build an end-to-end verification workflow with n8n. We also walk step by step through automatically handling bounces after sending. This guide is for SaaS companies running outbound, sales teams and growth teams that want to scale their campaigns without losing their reputation.

## What is bounce rate and why does it matter so much?

A bounce occurs when the recipient's server fails to deliver your email and returns it to you. Bounce rate is the number of bounced emails as a share of total emails sent. In cold email, you need to distinguish between two types:

- **Hard bounce (permanent failure):** The address doesn't exist, the domain doesn't exist or the recipient's server permanently rejects the message. These addresses should be removed from your list immediately.
- **Soft bounce (temporary failure):** The mailbox is full, the server is temporarily unresponsive or the message exceeds size limits. If it still bounces after several attempts, treat it as a hard bounce.

Bounce rate isn't just a matter of "a few emails went to waste." Major mailbox providers like Gmail and Outlook, as well as spam filters, constantly monitor the behavior of sending domains. A domain that keeps emailing nonexistent addresses looks like a spammer working from a purchased or carelessly collected list. The consequences are:

1. Your emails to valid recipients start landing in spam as well.
2. Your sending tool (Instantly, Smartlead, Lemlist, etc.) warns you or suspends your account.
3. A domain you spent months warming up becomes unusable within a few weeks.

That last point is especially painful. Domain warm-up takes weeks, and as we described in our [cold email domain warm-up case study](/blog/cold-email-domain-warm-up-b2b-case-study), the reputation you've built can be lost quickly with a single bad list.

## What is an acceptable bounce rate?

There's no definitive, universal figure. However, most outbound teams and sending tools use the following framework:

- **0–1%:** Healthy. Your list is well verified.
- **1–2%:** Acceptable but worth watching. Review your source and verification step.
- **2–5%:** Risk zone. Slow the campaign down and re-verify the list.
- **Above 5%:** Serious problem. Stop sending. Your domain reputation has most likely started to suffer.

Our practical goal is to keep hard bounces **below 1%** in every campaign. We treat 2% as the "red line." Hitting that target through manual checks alone isn't realistic for a team processing several thousand leads a week. This is exactly where automation comes in.

## Why do lead lists decay over time?

Verifying a list once doesn't keep it clean forever. B2B contact data goes stale constantly:

- **Employee turnover:** People change companies, get promoted or leave. Their old corporate addresses are usually shut down within a few weeks.
- **Company changes:** Domains change during mergers, acquisitions and rebrands.
- **Guessed addresses:** Addresses guessed using the "firstname.lastname@company.com" format bounce outright when the company uses a different format.
- **Typos:** Errors like "gmial.com" or "company.con" that come from forms, event registrations or manual entry.
- **Catch-all domains:** Servers that return an "accepted" response for every address mislead verification. We'll cover this separately below.
- **Role addresses:** Addresses like info@, sales@ or support@ may be technically valid but carry a risk of complaints and low engagement in cold email.

That's why verification shouldn't be a one-off cleanup but **a process that runs for every record entering your list**. A list pulled months ago should also be rechecked before sending.

## How does email verification actually work?

Before building the n8n workflow, it's important to understand the layers of verification, because some can be done for free inside n8n while others require a verification service.

### Syntax check

Does the address contain an "@"? Are there invalid characters? Does the domain extension make sense? This step can be done entirely inside n8n's Code node with a few lines of JavaScript.

### Domain and MX record check

Does the domain actually exist, and does it have an MX record configured to receive email? Every email sent to a domain without an MX record bounces. This check can be done for free with the HTTP Request node via public DNS-over-HTTPS services.

### Disposable and role address detection

Domains of temporary email services and role prefixes like "info," "admin" and "noreply" can be filtered against a list. You can keep this list static within n8n or read it from a Google Sheets tab.

### SMTP-level mailbox check

This is the most critical layer: connecting to the recipient's server and asking whether the mailbox exists, without actually sending an email. Doing this from your own server is not recommended. Your IP may get blacklisted, major providers throttle these queries and the results are unreliable. Using a dedicated verification service's API for this step is both safer and more accurate. There are many options on the market, such as ZeroBounce, NeverBounce, MillionVerifier and Bouncer, and most offer a REST API.

### Catch-all detection

Some company servers respond "accepted" to every address, whether it exists or not. Addresses on these domains are neither definitely valid nor definitely invalid. A good verification service flags them separately as "catch-all" or "accept-all."

## Building a list verification workflow with n8n: step-by-step setup

The workflow below assumes your leads land in Google Sheets (or a CRM). The logic is the same regardless of your source. The goal is to automatically verify every new lead, write the result back to the record and push only sendable addresses to your sending tool.

### 1. Choose your trigger

There are three common options:

- **Google Sheets Trigger:** Runs when a new row is added to the sheet. This is the most practical option for small and mid-sized teams.
- **Schedule Trigger:** For example, batch-processes all records tagged "unverified" every night at 02:00. Ideal for large lists and controlling API costs.
- **Webhook:** Instantly receives leads coming from your prospecting tool, a form or another workflow.

If your volume is high, we recommend combining the Schedule Trigger with batch processing. Real-time verification is only truly necessary in speed-sensitive scenarios such as inbound forms.

### 2. Normalize the data

Clean up addresses with a Code node: strip leading/trailing whitespace, convert everything to lowercase and fix common typos. A simple example:

```javascript
const fixes = {
  'gmial.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'hotmial.com': 'hotmail.com',
  'outlook.con': 'outlook.com'
};

return items.map(item => {
  let email = (item.json.email || '').trim().toLowerCase();
  const [local, domain] = email.split('@');
  if (domain && fixes[domain]) {
    email = `${local}@${fixes[domain]}`;
  }
  const syntaxOk = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email);
  return { json: { ...item.json, email, domain: email.split('@')[1], syntaxOk } };
});
```

Separate records with invalid syntax using an **IF node** and mark them directly as "invalid." There's no need to call a paid API for these records.

### 3. Remove duplicates

Use the **Remove Duplicates** node to prevent the same address from appearing in the list more than once. Also, to avoid re-querying addresses that have already been verified, read your existing "verification results" tab and compare against it. This small step significantly reduces your API costs, especially for lists fed from multiple sources.

### 4. Filter role and disposable addresses

Define two lists inside a Code node:

- Role prefixes: info, admin, support, destek, satis, sales, noreply, muhasebe, ik, hr, contact, iletisim
- Disposable domains: A list your team knows and updates regularly

Tag matching records as "risky – role address" or "invalid – disposable." Rather than deleting role addresses outright, it makes sense to keep them in a separate queue. At some small companies, info@ may go straight to the founder, but don't mix these into your main campaign.

### 5. MX record check

For each unique domain, send an MX query to a DNS-over-HTTPS service using the HTTP Request node. If the response contains no MX record, every address on that domain is invalid. There's an important optimization here: **query by domain, not by address.** If 15 people from the same company are on your list, a single query is enough. To do this, first group the domains, run the query, then map the results back to the addresses with the **Merge** node.

### 6. SMTP check via a verification service API

Send the addresses that passed the previous filters to your chosen verification service's API using the HTTP Request node. Points to watch:

- **Batching:** Use the "Loop Over Items" (Split in Batches) node to split records into groups of, say, 50.
- **Rate limits:** Add a **Wait** node between batches so you don't hit the service's request limit.
- **Bulk API:** For thousands of addresses, use the bulk verification endpoint most services offer. Upload the file, poll the status at set intervals and pull the results once complete.
- **Error handling:** Enable the "Retry on Fail" option in the HTTP Request node and write failed requests to a separate "retry" queue.

### 7. Classify the results

Use a **Switch** node to split the API response into four branches:

- **Valid:** To the sending queue.
- **Catch-all / unknown:** To a separate "risky" queue.
- **Invalid:** To the suppression list.
- **Error / timeout:** To a holding list for retry after 24 hours.

### 8. Write the result to the record and push to your sending tool

Next to each record, write the verification status, verification date and source. The date field is critical, because verifications older than 60–90 days need to be refreshed. Add valid addresses to the relevant campaign via your sending tool's API. If your leads live in a CRM, you can extend the setup from our [guide to pushing a Sheets lead list to HubSpot with n8n](/blog/n8n-google-sheets-to-hubspot-lead-import) to carry the verification status as a custom property.

### 9. Reporting and alerts

Add a simple summary at the end of the workflow: How many records were processed, and what percentage were valid, invalid and catch-all? Send this summary to Slack or by email. If the invalid rate for a list from a particular source is unusually high (for example, above 15%), have it trigger an alert. The problem is usually not with verification but **with the data source.**

## What should you do with catch-all addresses?

Catch-all addresses are the grayest area of the verification process. In enterprise B2B lists in particular, their share can be substantial. Delete them all and you lose valuable decision-makers; send to them all and you increase your bounce risk. Here's the approach we recommend:

1. **Separate them from the main campaign.** Don't send to catch-all addresses from the same domain or at the same volume as your clean list.
2. **Use small test groups.** For example, try a group of 100 catch-all addresses from a secondary sending domain that doesn't put your main domain at risk. Measure the bounce rate.
3. **Learn at the domain level.** If a particular company domain produces no bounces in testing, you can flag it as a "safe catch-all" and include it in your main campaign in future lists. Keeping this knowledge in a Sheets tab in n8n is enough.
4. **Check format consistency.** If you have other verified addresses from the same company, check whether the catch-all address uses the same format (firstname.lastname, firstname, f.lastname). If the format doesn't match, the address is most likely a guess.

You can also use AI to prioritize catch-all and low-confidence records. The scoring logic we describe in our post on [AI-powered lead qualification automation for cold email](https://cornergroup.co/blog/ai-ile-b2b-soguk-e-postada-lead-kalifikasyonu-otomasyonu-daha-akilli-yaklasim) also helps answer the question, "Is this risky address worth sending to?"

## How do you automatically handle bounces after sending?

No matter how well you verify, some bounces will occur during sending. What matters is catching them quickly and processing them everywhere in your system. Build a second workflow in n8n:

1. **Capture bounce events with a webhook.** Most sending tools support webhooks for bounce, reply and unsubscribe events.
2. **Separate bounce types.** If it's a hard bounce, add the address to the suppression list immediately. If it's a soft bounce, keep a counter and treat the address as a hard bounce once it soft-bounces three times.
3. **Update every system.** Mark the address as "invalid email" in your CRM, remove it from other active campaigns and update its status in the main verification table. Having the same person bounce again in a different campaign is one of the most common mistakes.
4. **Run threshold checks per campaign.** Pull campaign statistics at regular intervals. If the bounce rate exceeds 2%, automatically pause the campaign via the API and notify the team. This "circuit breaker" alone can save a domain.
5. **Turn contact changes into opportunities.** A decision-maker whose corporate address bounces has probably changed companies. You can send this record to a research queue to find the person's new company and new address.

## List source: the step that comes before verification

Verification is a filter, not a miracle. No matter how much you clean a list from a bad source, you'll end up with a small number of low-quality records. That's why choosing your source matters at least as much as verification.

Check whether the data platform you use for prospecting has its own verification mechanism and how often its data is updated. For example, platforms like [Apollo.io](https://get.apollo.io/679irkzm35ya) provide verification status alongside addresses. This information is useful for an initial screen. However, we recommend rechecking even "verified" labels from these platforms in your own workflow right before sending, since you can't always know when the label was assigned.

If you want to manage your outbound processes end to end and work with lists that match the right ICP, [SAAS Corner, which provides outbound sales and lead generation services for B2B SaaS companies](https://saascorner.co), handles list building and verification as a single process.

Remember: whatever source you use, you need to acknowledge that you're processing personal data. We covered the legal framework to keep in mind when doing cold outbound in Turkey in detail in our [KVKK-compliant cold outbound guide](/blog/kvkk-compliant-cold-outbound-turkey). Keeping your suppression list permanent in your verification workflow is also an important part of that compliance.

## How much does it cost?

The total cost consists of three items:

- **n8n:** If you run it on your own server (self-hosted), you only pay for the server. If you use n8n Cloud, the monthly plan fee depends on the number of executions. Batch processing helps you keep the execution count low.
- **Verification service:** Most services are credit-based, and the per-address price drops as the purchased volume increases. Since exact figures vary by service and over time, you'll need to compare current pricing. In general, verifying a list of several thousand addresses costs far less than buying a new domain and warming it up for weeks.
- **Setup and maintenance time:** The initial setup takes an experienced person a few hours. After that, the workflow requires almost no maintenance. Occasionally updating the role and disposable address lists is enough.

The most effective ways to reduce costs are: running the free layers (syntax, MX, role filter) **before** the API, removing duplicates and not re-querying addresses verified within the last 60–90 days. These three steps noticeably reduce the number of records sent to the paid API.

If you're comparing n8n with other automation tools, the cost difference becomes clear in high-volume, loop-heavy workflows like this one. For details, see our [n8n vs. Make vs. Zapier comparison](/blog/n8n-vs-make-vs-zapier-smb-comparison).

## Common mistakes

These are the mistakes we see most often among teams building verification workflows:

- **Verifying only once:** A list verified three months ago is not the same quality today. Store the verification date on every record and reprocess older ones.
- **Treating catch-all addresses as "valid":** These addresses are the most common source of unexpected bounce spikes.
- **Running SMTP checks from your own server:** It looks free in the short term, but in the long term it costs you IP reputation and reliable results.
- **Updating bounces in only one system:** If an address blocked in your sending tool still shows as "active" in your CRM, it will get back on the list in the next campaign.
- **Not measuring source quality:** If you don't report which source produces more invalid addresses, you'll face the same problem every month.
- **Starting with high volume during warm-up:** Even with a verified list, you need to ramp up volume gradually on a new domain. Verification is no substitute for warm-up.

## Frequently asked questions

### What should the bounce rate be in cold email?

Keeping your hard bounce rate below 1% is a healthy target. 2% is the widely accepted upper limit. Campaigns that exceed this threshold trigger warnings from your sending tool and damage your domain reputation, causing emails to valid recipients to land in spam.

### Can n8n verify emails on its own?

n8n can handle syntax checks, typo correction, deduplication, role address filtering and MX record checks without any additional service. However, the SMTP-level check needed to confirm whether a mailbox actually exists is safer and more accurate when done through a verification service's API. n8n acts as the layer that orchestrates these services.

### How often should I re-verify a list?

Because B2B contact data constantly goes stale due to employee turnover, it's good practice to recheck addresses whose last verification is older than 60–90 days before sending. Lists that haven't been used for a long time should always be fully re-verified before entering a campaign.

### Should I send emails to catch-all addresses?

Rather than deleting them entirely, the most balanced approach is to keep them in a separate queue and send to them in small test groups, preferably from a secondary sending domain. Based on the test results, you can flag company domains that prove safe and include them in your main list in future campaigns.

## Conclusion

In cold email, bounce rate is one of your campaign's least visible yet most decisive metrics. A low bounce rate means good deliverability and a protected domain reputation. A high bounce rate sends even the best-written message to spam. A verification workflow built with n8n lets you manage this risk systematically by running cheap checks first, using paid verification wisely and automatically processing post-send bounces across all your systems.

If you want to tackle list verification, domain warm-up and automation layers together while building your outbound infrastructure, our team is ready to design the right workflow for you. [Get in touch with Corner Group](/en/contact) and let's plan together how to scale your lists safely.
