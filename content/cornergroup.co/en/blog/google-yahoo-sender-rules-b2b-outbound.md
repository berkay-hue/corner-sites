---
title: "Google & Yahoo Sender Rules: A B2B Outbound Guide"
description: "Google and Yahoo's 2024 bulk sender rules require SPF, DKIM, DMARC and one-click unsubscribe. Here's what B2B outbound teams need to do now."
date: "2026-12-05"
category: "Trends"
image: "https://images.pexels.com/photos/7710156/pexels-photo-7710156.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Google & Yahoo Sender Rules: A B2B Outbound Guide"
alt: "google-yahoo-gonderen-kurallari-b2b-outbound"
---

Since February 2024, Google and Yahoo have enforced binding rules on authentication, spam complaint rates and unsubscribing for everyone who sends email. "Bulk senders," meaning those who send more than 5,000 emails a day to personal Gmail addresses, must have SPF, DKIM and DMARC records and must offer one-click unsubscribe. All senders must keep their spam complaint rate below 0.3%. B2B outbound campaigns that don't comply end up in the spam folder, get temporarily throttled or are rejected outright.

This change doesn't mean cold email is dead. It does mean the era of "buy a list, upload a template, send to thousands" is over. In this guide, we explain exactly what the rules require. We then walk you step by step through bringing your B2B outbound infrastructure into compliance, with sample technical records and concrete volume calculations. The goal isn't just to avoid getting blocked. It's to build a system that consistently reaches the inbox and generates sales meetings.

## What exactly did the Google and Yahoo rules change?

Many technical settings that were recommended as "best practice" for years are now mandatory. In the past, a domain without an SPF record could still send email. Its chances of reaching the inbox were low, but the message was delivered. Under the new regime, Gmail and Yahoo filter messages from senders who can't be authenticated or who have high complaint rates more and more aggressively.

Google rolled out enforcement gradually. First, temporary error codes were returned for a portion of non-compliant traffic, then the rejection rate was increased. Bulk senders were given a transition period until summer 2024 to meet the one-click unsubscribe requirement. Yahoo introduced similar requirements around the same time. The shared stance of the two providers turned the rules into a standard. Microsoft has also announced similar authentication expectations for high-volume senders on Outlook. In other words, this is no longer a "Gmail-only" issue; it's an industry standard.

The critical point for B2B: a large share of your recipients use corporate addresses on Google Workspace or Microsoft 365. Although the 5,000 threshold is defined in terms of personal Gmail accounts, Google's spam filtering logic works with similar signals on Workspace accounts. A non-compliant infrastructure creates deliverability problems with corporate recipients as well.

## Who counts as a "bulk sender"?

According to Google's definition, a sender that sends 5,000 or more messages to personal Gmail addresses within 24 hours is considered a "bulk sender." Three details are often overlooked here:

- **Volume is counted at the primary domain level.** For example, messages sent from the subdomains `sales.example.com` and `marketing.example.com` may be aggregated under `example.com`. If your marketing newsletter and your outbound team use the same primary domain, their volumes are combined.
- **The status is permanent.** Once you've crossed the threshold, you may continue to be treated as a bulk sender even if your volume drops in the days that follow.
- **All sources count.** Automated emails from your CRM, your newsletter tool, your outbound platform and transactional emails all count toward total volume if they go out from the same domain.

A team sending 200 cold emails a day might think, "We're not a bulk sender." But if a weekly newsletter also goes out from the same domain and the list includes thousands of Gmail addresses, the threshold can be crossed in a single day. That's why the safest approach is to meet the bulk sender requirements from the start, whatever your volume.

## Mandatory baseline requirements for all senders

Regardless of volume, every sender must meet the following requirements:

1. **Authentication with SPF or DKIM:** Your domain must be authenticated with at least one method. In practice, you should set up both.
2. **Valid forward and reverse DNS records (PTR):** The sending IP address must resolve to a domain name, and that domain name must point back to the same IP. Major providers like Google Workspace or Microsoft 365 handle this for you. If you send from your own server, you need to check it.
3. **TLS connection:** Email is expected to be transmitted over an encrypted connection.
4. **Spam complaint rate below 0.3%:** Google recommends staying below 0.1% as the ideal target.
5. **Standards-compliant message formatting:** Header fields (From, Date, Message-ID, etc.) must comply with technical standards.
6. **No impersonating Gmail addresses:** Using a gmail.com address in the "From" field while sending from a different server will be rejected because of the DMARC policy.

## Additional requirements for bulk senders

If you have bulk sender status, in addition to the above:

- **Both SPF and DKIM must be set up.** Setting up just one isn't enough.
- **A DMARC record must be published.** A `p=none` policy is the minimum and is sufficient, meaning that initially you're asked to report on messages, not reject them.
- **DMARC alignment must be achieved.** The domain in the "From" field must match the domain authenticated by SPF or DKIM. For example, if the From field shows `example.com` but the DKIM signature is applied on behalf of `sendingtool.com`, alignment breaks.
- **One-click unsubscribe must be supported.** Marketing and promotional messages must include the `List-Unsubscribe` and `List-Unsubscribe-Post` headers, as well as a visible unsubscribe link in the message body.
- **Unsubscribe requests must be processed within 2 days.**

## How do you set up SPF, DKIM and DMARC?

Even if you don't have a technical team, you can add these records in a few steps from your domain management panel (DNS). The examples below are for the domain `example.com` using Google Workspace.

### 1. SPF record

SPF specifies which servers are allowed to send email on behalf of your domain. It's added to DNS as a TXT record:

`v=spf1 include:_spf.google.com ~all`

If you use multiple tools (for example, Google Workspace and a newsletter tool), you must combine them all into **a single SPF record**. Publishing two separate SPF records breaks authentication. SPF also has a **10 DNS lookup limit**. If you add too many `include` mechanisms, the record is treated as invalid. Remove old tools you no longer use from the record.

### 2. DKIM record

DKIM adds a digital signature to every email you send. You generate a DKIM key from the Gmail settings in the Google Workspace admin console. The console gives you a TXT record named `google._domainkey`; you add it to DNS and start authentication. Choose a **2048-bit** key if possible.

If you send through an outbound platform or CRM, that tool also needs to set up its own DKIM record on behalf of your domain. Otherwise, you'll run into alignment issues.

### 3. DMARC record

DMARC is the policy that determines what happens based on SPF and DKIM results. It's added as a TXT record at `_dmarc.example.com`:

`v=DMARC1; p=none; rua=mailto:dmarc-reports@example.com`

Start with `p=none` and monitor the reports. Once you're confident over several weeks that all your legitimate sending sources pass authentication, you can move to `p=quarantine` and then to `p=reject`. This gradual transition also prevents your domain from being spoofed.

### 4. Verification test

After adding the records, send a test email to your own Gmail account, open the message and click "Show original." You should see **PASS** on the SPF, DKIM and DMARC lines. If any of them shows FAIL or NONE, fix it before launching a campaign.

## How do you keep your spam complaint rate below 0.3%?

This is the most demanding requirement for B2B outbound. Technical settings are configured once, but your complaint rate has to be earned again every day.

The math is simple: if you send 1,000 emails and 3 people click "Report spam," your rate is 0.3%, which means you're at the limit. To hit Google's recommended 0.1% target, you can afford at most 1 complaint per 1,000 sends. In cold email, that's a high bar, and you can only clear it with precise targeting.

Concrete ways to lower your complaint rate:

- **Narrow your target audience.** Instead of "all SMEs in Türkiye," work with a clear ideal customer profile such as "sales directors at B2B software companies with 50–200 employees that have grown their sales team in the last 12 months." An irrelevant recipient is a recipient who complains.
- **Make the exit visible.** Add a sentence at the end of your cold email such as "If this isn't relevant to you, just reply and I won't write again." People who find an easy way out don't hit the spam button.
- **Limit the number of follow-ups.** Instead of an aggressive 6–7 step sequence, build a spaced-out 3–4 step flow that offers new value at every step.
- **Give non-responders a rest.** Once a sequence is complete, don't write to the same person again for at least several months.
- **Process negative replies immediately.** Flag anyone who says "Not interested" in your CRM and remove them from all sequences.

The legal framework points in the same direction. We covered in detail the conditions under which cold email is permitted in Türkiye in our [guide to KVKK-compliant cold outbound and legal limits](/blog/kvkk-compliant-cold-outbound-turkey). Deliverability and legal compliance are two sides of the same discipline.

## Is one-click unsubscribe also required for cold outbound?

Google explicitly defines the one-click unsubscribe requirement for marketing and subscription-based messages. One-to-one, personalized, low-volume cold emails may technically fall outside this definition. In practice, however, we recommend adopting it for three reasons:

1. As your volume grows, the likelihood of your messages being classified as "bulk" increases.
2. When a message offers no way to unsubscribe, the recipient's only option is the spam button. That directly increases your complaint rate.
3. Many outbound platforms now offer the option to add the `List-Unsubscribe` header automatically. The setup cost is close to zero.

In cold email, rather than a large, marketing-style "Unsubscribe" button, a simple line of text combined with header-level technical support is usually the most balanced solution.

## How should B2B outbound infrastructure be designed?

Under the new rules, a healthy outbound infrastructure has four core components.

### Separate sending domains

Using your primary domain (`example.com`) for cold outbound is risky. If a campaign goes wrong, your corporate emails, invoices and customer correspondence can also be affected. The common approach is to use secondary domains that resemble your main brand, such as `examplegroup.com`, `getexample.com` or `examplehq.com`. Each of these domains should redirect to your main website and have its own SPF, DKIM and DMARC records set up.

### Reasonable volume per mailbox

A widely accepted industry practice is to send around **30–50 cold emails** per day from a warmed-up mailbox. Work the calculation backwards:

- Goal: reach 1,000 new people per week (5 business days, 200 per day).
- 40 emails per mailbox per day → you need 5 mailboxes.
- Distributed at 2–3 mailboxes per domain → 2 secondary domains are enough.

This setup doesn't overload any single domain, and if one mailbox runs into trouble, the whole operation doesn't grind to a halt.

### Warmup process

Sending 200 emails on day one from a new domain is the clearest red flag for spam filters. Apply a gradual 2–4 week warmup plan for new mailboxes. Start with 5–10 emails per day in the first week and increase gradually each week. During this period, real conversations and messages that get replies build the domain's reputation.

### The right tool stack

Your sending platform, CRM and data source should be integrated with each other. When someone unsubscribes or replies negatively, that information should be reflected in the CRM immediately and they should be removed from all sequences automatically. If you're in the process of choosing a CRM, our [HubSpot vs. Pipedrive comparison](/blog/hubspot-vs-pipedrive-smb-decision-guide) will also give you a sense of how well each fits outbound processes.

## Why is list quality the invisible foundation of deliverability?

Your authentication may be flawless. Even so, if a significant share of the addresses on your list are invalid, bounced emails (hard bounces) will quickly erode your domain reputation. Keeping your bounce rate below 2% is a generally accepted target. Anything above that tells providers "this sender doesn't manage its list."

Actionable steps for list quality:

1. **Source data from up-to-date, verified sources.** B2B contact data platforms like [Apollo.io](https://get.apollo.io/679irkzm35ya) show the verification status of email addresses. Working with records labeled "Verified" significantly reduces bounce risk.
2. **Run a second verification before sending.** Lists that have been sitting for a few months in particular go stale quickly as employees leave.
3. **Be careful with "catch-all" addresses.** On domains that accept every address, it's unclear whether the email actually reaches anyone. Test these records in small batches.
4. **Verify at the company level.** Checking that the company is still operating and matches your target profile reduces irrelevant sends. We explained step by step how to automate this process in our [guide to lead company verification in Türkiye with n8n](/blog/lead-company-verification-turkey-n8n).

A clean list is also an economic decision. Every email sent to an invalid address is a resource wasted from your domain reputation and your team's time.

## How do content and personalization affect filters?

Spam filters look not only at technical records but also at recipient behavior. Messages being opened, replied to and marked "Not spam" strengthen your reputation. Being ignored and deleted weakens it. That makes content quality a direct deliverability issue.

Actionable content rules:

- **Keep it short.** Messages of 80–120 words that end with a single clear question generally perform better in cold outbound.
- **Don't use links or images in the first email.** Tracking pixels and multiple links can raise your spam score. Consider turning off open tracking and use reply rate as your primary metric.
- **Personalize for real.** The `{FirstName}` and `{Company}` variables alone aren't enough. Add an observation specific to the recipient's industry, a recent development or their role.
- **Avoid template repetition.** Sending the exact same text to hundreds of recipients is a pattern filters easily recognize. Using AI to vary your opening lines reduces this risk.

We examined the impact of AI-powered personalization on outbound efficiency, with concrete processes, in our [case study on AI-driven outbound sales efficiency in B2B SaaS](https://cornergroup.co/blog/b2b-saas-ta-ai-ile-outbound-satis-verimliligi-basarili-bir-vaka-calismasi). It's also important not to treat email as your only channel. Multichannel flows designed together with LinkedIn reduce email volume while improving the quality of each touchpoint. If you're looking for professional support on the LinkedIn side, [Social Media Corner, which provides B2B LinkedIn management](https://socialmediacorner.co), can take on the social leg of this setup.

## How do you monitor your sender reputation?

You can't manage what you don't measure. Compliance isn't a one-time setup; it requires ongoing monitoring.

- **Google Postmaster Tools:** Once you've verified your domain, you can see the spam rate, authentication success and domain reputation for your traffic to Gmail. Google also offers a section in this dashboard showing your compliance status with the bulk sender requirements. Note: data only appears above a certain volume. Very low-volume senders may see an empty dashboard.
- **Yahoo Sender Hub:** Yahoo's resource and feedback center for senders. By signing up for the complaint feedback loop, you can see which recipients have complained.
- **DMARC reports:** The XML reports sent to your `rua` address show who is sending email on behalf of your domain. Using tools that make these reports readable makes the job easier.
- **Your own metrics:** Track bounce rate, reply rate and negative reply rate weekly, by campaign and by mailbox.

When you combine these metrics with sales data in your CRM, you can see the link between deliverability and revenue. For example, a drop in inbox placement rate shows up a few weeks later in the number of meetings and, consequently, in your [cost per lead](/blog/how-to-calculate-b2b-cost-per-lead-cpl).

## 30-day compliance plan

A practical schedule for bringing your current outbound operation in line with the new rules:

**Week 1: Audit**
1. List every tool that sends email (Workspace, CRM, newsletter tool, outbound platform, invoicing system).
2. Check SPF, DKIM and DMARC status for each domain.
3. Calculate the last 30 days of sending volume by primary domain.

**Week 2: Technical fixes**
1. Merge your SPF records into a single record and remove unused tools.
2. Set up DKIM on behalf of your domain for all sending tools.
3. Publish a `p=none` DMARC record and define a reporting address.
4. Add your domains to Google Postmaster Tools.

**Week 3: Infrastructure separation**
1. Purchase and configure secondary domains for outbound.
2. Create new mailboxes and start the warmup process.
3. Separate marketing newsletter traffic and cold outbound traffic onto different domains.

**Week 4: Process and content**
1. Re-verify your existing lists and weed out invalid and risky records.
2. Cut sequences down to 3–4 steps and add a clear opt-out sentence to every message.
3. Make sure negative replies and unsubscribe requests are processed in your CRM automatically.
4. Assign an owner for a weekly deliverability report.

If you don't have the time or technical capacity to run this plan with your own team, working with a team that manages outbound infrastructure end to end can deliver faster results. [SAAS Corner, which provides outbound sales and lead generation services to B2B SaaS companies](https://saascorner.co), runs this process from domain setup to list preparation and sequence management.

## Frequently asked questions

### Do these rules affect me if I send fewer than 5,000 emails a day?

Yes, partially. Authentication with SPF or DKIM, valid DNS records and a spam complaint rate below 0.3% apply to all senders. DMARC and one-click unsubscribe are mandatory for bulk senders. Even so, setting them up from the start is both safe and low-cost.

### Have the Google and Yahoo rules banned cold email?

No, the rules don't ban cold email. They encourage sending that is authenticated, targeted and doesn't trigger recipient complaints. High-volume campaigns built on low-quality lists, however, are now systematically filtered.

### What happens if my spam complaint rate exceeds 0.3%?

Gmail may start routing your messages to the spam folder or temporarily rejecting them. The longer the rate stays high, the heavier the restrictions become. If this happens, slow down sending immediately, narrow your targeting and increase volume gradually only once the rate has dropped to around 0.1%.

### Why should I use a separate domain for outbound?

Cold outbound inherently carries more risk than corporate correspondence. Using a separate domain prevents any potential reputation damage from affecting customer communication, invoices and business email on your primary domain. Secondary domains also need to be configured with full authentication records.

## Conclusion

Google and Yahoo's sender rules haven't made B2B outbound harder; they've made it more disciplined. Teams that set up SPF, DKIM and DMARC correctly, closely monitor their spam complaint rate, work with clean lists and give recipients an easy way out continue to reach the inbox. And as their competitors get caught in filters, these teams gain visibility too. In short, technical compliance is only the starting point. The real difference comes from building a system that sends the right message to the right person at a reasonable volume.

If you'd like to assess whether your outbound infrastructure complies with the new rules, or build a lead generation process with high deliverability, [get in touch with the Corner Group team](/en/contact). Let's review your current setup together and put together a roadmap tailored to you.
