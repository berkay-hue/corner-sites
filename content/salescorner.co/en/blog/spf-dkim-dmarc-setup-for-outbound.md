---
title: "SPF, DKIM and DMARC Setup for Outbound: Step by Step"
description: "Learn how to set up SPF, DKIM and DMARC DNS records with real examples so your outbound emails reach the inbox instead of the spam folder."
date: "2026-12-25"
category: "Outbound"
image: "https://images.pexels.com/photos/8485854/pexels-photo-8485854.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "SPF, DKIM and DMARC Setup for Outbound: Step by Step"
alt: "outbound-icin-spf-dkim-dmarc-kurulumu"
---

For outbound emails to reach the inbox, you need to publish three DNS records on every domain you send from: **SPF** defines which servers are allowed to send email on your behalf, **DKIM** digitally signs your emails, and **DMARC** tells receiving servers what to do with emails that fail these two checks and sends you reports. The right order is: create your SPF record first, then enable DKIM in your email provider, and finally publish DMARC with a `p=none` policy, monitor the reports, and gradually tighten the policy. The setup itself takes less than an hour. The real work is testing that the records are written correctly and keeping an eye on the reports during the first few weeks.

In this guide, we walk through each step with real record examples for Google Workspace and Microsoft 365. We also cover the traps outbound teams fall into most often, how to manage multiple sending domains, and how to test your setup afterwards. Although this is a technical infrastructure guide, our goal is for even a sales operations lead opening a DNS panel for the first time to be able to set up these records without mistakes.

## What exactly do SPF, DKIM and DMARC do?

You can think of these three protocols as the access control at a building's entrance. The receiving server (Gmail, Outlook, etc.) is the security guard at the door, and it asks every incoming email three questions.

- **SPF (Sender Policy Framework):** "Is the server sending this email authorized to send on behalf of this domain?" You list the authorized servers in a TXT record added to your domain's DNS. The receiving server compares the IP address the email came from against this list.
- **DKIM (DomainKeys Identified Mail):** "Was this email altered in transit, and does it really come from this domain?" The sending server signs every email with a private key, and the receiving server verifies that signature using the public key you publish in DNS.
- **DMARC (Domain-based Message Authentication, Reporting and Conformance):** "If the SPF or DKIM check fails, what should I do, and who should I report the result to?" DMARC also requires the domain shown in the "From" line to be **aligned** with the domain authenticated by SPF or DKIM. This is the layer that actually stops phishers from impersonating your domain.

It's important that all three work together. SPF on its own can break when an email is forwarded. DKIM on its own doesn't say what to do with failing emails. And DMARC is meaningless without the other two.

## Why is this so critical for outbound?

Marketing emails are usually sent through platforms like Mailchimp or HubSpot, using those platforms' reputable infrastructure. Outbound is different: cold emails typically go out from a sales rep's Google Workspace or Microsoft 365 mailbox, via a sequencing tool, as personalized one-to-one messages. The recipient doesn't know you and has never corresponded with you before. In this situation, the only signal the receiving server can trust is your technical authentication.

Since February 2024, Google and Yahoo have required SPF, DKIM and DMARC for "bulk senders" that send roughly more than 5,000 emails a day to their personal accounts, and Microsoft has announced similar requirements for Outlook.com. For lower-volume senders, at least one of SPF or DKIM is a baseline requirement. In practice, cold emails sent from a domain with incomplete authentication either land straight in spam or aren't delivered at all. Many teams blame low reply rates on copy quality and only realize late that the real problem is deliverability. We covered this in a broader context in [our article on why outbound reply rates stay low](/blog/why-outbound-reply-rate-is-low).

## What do you need before you start?

Before you begin the setup, clarify these four things:

1. **Access to your DNS management panel.** You need admin access wherever you bought your domain (Cloudflare, GoDaddy, Natro, Turhost, etc.) or wherever your DNS is hosted. If an agency or IT team manages it, request access in advance.
2. **Admin rights in your email provider.** The DKIM key is generated in the Google Admin Console or the Microsoft Defender portal, which requires super admin or the relevant role.
3. **A sending domain strategy.** For outbound, it's recommended to use secondary domains that resemble your main domain (for example `ornekyazilim.co`, `tryornekyazilim.com`) rather than your main domain itself (for example `ornekyazilim.com`). That way, any reputation issue won't affect invoicing, support and customer correspondence on your main domain.
4. **A list of sending sources.** We'll go through this in detail in the next step.

## Step 1: List every source that sends email from your domain

Getting your SPF record right depends on the person writing it knowing who sends email from your domain. Open a spreadsheet and answer these questions:

- Which provider hosts your user mailboxes? (Google Workspace, Microsoft 365, Yandex, Zoho…)
- Does your sequencing tool send emails from its own servers, or does it connect to your mailbox and send through it? (Most tools such as Apollo, lemlist and Instantly connect to your Google or Microsoft account via OAuth/SMTP and send email through that provider; in this case, no additional SPF entry is needed.)
- Do your CRM, support tool, billing system or website forms send email on behalf of this domain?

On secondary domains reserved for outbound, the list is usually short: just the email provider. On the main domain, however, you'll often find five or six sources, and that's where the problems start.

## Step 2: How do you create an SPF record?

SPF is a **TXT** record published at the root of your domain (`@` or an empty host). The basic syntax is:

```
v=spf1 [authorized sources] [default rule]
```

### Example for Google Workspace

```
v=spf1 include:_spf.google.com ~all
```

### Example for Microsoft 365

```
v=spf1 include:spf.protection.outlook.com ~all
```

### If you have multiple sources

If Google Workspace and a support tool both send from your main domain, you add the `include` value provided in that tool's documentation to the same record:

```
v=spf1 include:_spf.google.com include:[value-provided-by-the-tool] ~all
```

### Rules to follow when writing SPF

- **There can be only one SPF record per domain.** If you publish two separate `v=spf1` records, SPF is treated as completely invalid (permerror). When adding a new source, don't create a new record; edit the existing one.
- **There is a 10 DNS lookup limit.** Every `include`, `a`, `mx`, `exists` and `redirect` counts as one lookup, and nested includes count toward the total. If the limit is exceeded, SPF fails. If too many tools have piled up on your main domain, moving some of them to subdomains is the cleanest solution.
- **`~all` or `-all`?** `~all` (softfail) means "sources not on the list are suspicious," while `-all` (hardfail) means "reject anything not on the list." Since the DMARC policy makes the final decision once you use DMARC, `~all` is sufficient for most outbound setups. If you're confident in your inventory, you can also use `-all`.
- **Never use `+all`.** This means giving every server in the world permission to send on your behalf.

When adding the record in your DNS panel, most providers expect `@` in the host field; in some panels, this field is left blank. Keeping the TTL short during setup, such as 3600 seconds (1 hour), ensures that any corrections propagate quickly.

## Step 3: How do you enable DKIM?

Unlike SPF, DKIM isn't written by hand: your email provider generates the key, and you simply paste it into DNS.

### DKIM in Google Workspace

1. Sign in to the Google Admin Console.
2. Go to **Apps → Google Workspace → Gmail → Authenticate email**.
3. Select the domain and click **Generate new record**. Choose a key length of **2048 bits** (1024 if your DNS provider doesn't support it), and leave the selector prefix at the default `google`.
4. Google gives you a host name (`google._domainkey`) and a long TXT value (`v=DKIM1; k=rsa; p=MIIBIjANBgkq...`).
5. Add this value to your DNS panel as a TXT record.
6. Once the record has propagated (usually anywhere from a few minutes to a few hours), go back to the Admin Console and click **Start authentication**. If you skip this step, emails won't be signed even though the DKIM record is in DNS.

### DKIM in Microsoft 365

1. In the Microsoft Defender portal, go to **Email & collaboration → Policies & rules → Threat policies → Email authentication settings → DKIM**.
2. When you select the domain, Microsoft shows you two **CNAME** records: `selector1._domainkey` and `selector2._domainkey`. Their target values are specific to your tenant, so copy the values shown in the portal exactly.
3. Add both CNAMEs to DNS and wait for them to propagate.
4. Return to the portal and **enable** DKIM signing.

The reason Microsoft uses two selectors is key rotation: while one is active, the other is renewed, and you don't have to touch DNS again.

### A common DKIM issue

A 2048-bit key is longer than 255 characters. Some older DNS panels won't accept a value of this length or silently truncate it. If your panel won't accept the long value, you may need to split it into multiple quoted strings (`"v=DKIM1; k=rsa; p=MIIB..." "...continued"`). Always check the record with a validation tool after adding it.

## Step 4: How do you write a DMARC record?

DMARC is a TXT record published on the `_dmarc` subdomain. If your domain is `ornekyazilim.co`, the host is `_dmarc` (full name `_dmarc.ornekyazilim.co`).

### Recommended record for initial setup

```
v=DMARC1; p=none; rua=mailto:dmarc@ornekyazilim.com; adkim=r; aspf=r; pct=100
```

What the tags mean:

- **`v=DMARC1`**: Version. Mandatory, and it must come first.
- **`p=`**: Policy. `none` only monitors, `quarantine` sends failing emails to the spam folder, and `reject` rejects them entirely.
- **`rua=`**: The address where aggregate reports are sent. Receiving servers send you daily XML reports, which show you who is sending on behalf of your domain.
- **`adkim` / `aspf`**: Alignment mode. `r` (relaxed) allows subdomains to match, while `s` (strict) requires an exact match. `r` is a safe starting point for outbound.
- **`pct`**: The percentage of emails the policy applies to. Useful for a gradual rollout.
- **`sp=`** (optional): A separate policy for subdomains.

### Where should you send reports?

If you manage multiple sending domains, it's practical to collect all reports in a single inbox, for example by using `rua=mailto:dmarc@ornekyazilim.com` in the DMARC record of each secondary domain. If reports go to an address on a different domain, the receiving domain needs to publish an authorization record stating that it accepts these reports; if you forget this, some providers won't send reports. Since raw XML reports are tedious to read, we recommend using a free or paid DMARC analysis tool that summarizes them.

## Step 5: How do you test your setup?

Adding a record to DNS doesn't mean the record works. Make sure to run these three checks:

1. **Query from the command line.** In a terminal, run `dig TXT ornekyazilim.co`, `dig TXT _dmarc.ornekyazilim.co` and `dig TXT google._domainkey.ornekyazilim.co` (on Windows, `nslookup -type=txt ...`). Confirm that the records are returned and that there is only one SPF record.
2. **Send a real test email.** Send an email from your sending domain to a personal Gmail address. Open the email in Gmail, click the three dots, and select **Show original**. In the summary table at the top, you should see **SPF: PASS, DKIM: PASS, DMARC: PASS**. Run the same test for Outlook and check the `Authentication-Results` line in the headers.
3. **Use a deliverability testing tool.** Tools like MXToolbox check your records' syntax and SPF lookup count, while tools like mail-tester score a sample email you send.

Also send a test through your sequencing tool. If the tool sends email from its own infrastructure, SPF alignment can break; in that case, you'll need to complete the custom DKIM or SPF settings the tool provides.

## Step 6: When should you tighten your DMARC policy?

`p=none` is the right choice to start with, but it shouldn't be a permanent stop. Here's the timeline we recommend:

- **Weeks 1-2:** `p=none`. Review the reports. If you see a sending source you don't recognize, it's either a legitimate tool (add it to SPF/DKIM) or a spoofing attempt.
- **Weeks 3-4:** If all legitimate sources are passing, start with `p=quarantine; pct=25`, and if there are no issues, increase the percentage to 50 and then 100.
- **Week 5 and beyond:** `p=reject`. At this point, your domain can no longer be spoofed by others.

On secondary domains used only for outbound with a single sending source, this process can be much shorter; since the source list is already known, moving to `quarantine` after a few days of clean reports is reasonable. On your main domain, though, don't rush: a forgotten billing system could end up unable to send invoices to customers because of a `reject` policy.

## How do you manage multiple sending domains?

Teams running outbound at scale spread their volume across multiple domains and mailboxes. A simple example: a team that wants to reach 2,000 new contacts per week and adopts a conservative limit of 30-40 cold emails per mailbox per day might use, say, 4 domains with 3 mailboxes each to handle the total volume including follow-ups. We went into the details of this calculation in [our article on how to calculate your outbound target list size](/blog/outbound-target-list-size-calculation).

In this setup, keep the rule simple: **every sending domain must have its own SPF, DKIM and DMARC records.** Records are not inherited across domains. A practical checklist:

- Track the status of SPF, DKIM, DMARC and MX records for every domain in a single spreadsheet.
- Point your secondary domains to your main website with a 301 redirect, so recipients don't see a blank page when they visit the domain.
- Make sure every domain has an MX record; a domain that can't receive replies loses a trust signal, and you'll miss incoming responses.
- Don't send at full volume right after setting up a new domain. Authentication is only the first step; to build reputation for the domain, be sure to follow [the email domain warm-up process](/blog/email-domain-warm-up-outbound).

For B2B SaaS companies that prefer a turnkey outbound operation instead of building this infrastructure in-house, [SAAS Corner's outbound sales and lead generation service](https://saascorner.co), part of our group, handles the process end to end, from domain setup to sequence management.

## Do you need a custom tracking domain?

Sequencing tools add a tracking pixel to your emails for open and click tracking, and route links through their own domains. By default, this tracking domain is shared with thousands of companies using the tool; if one of them sends spam, your emails can be affected too. The solution is to create a subdomain like `link.ornekyazilim.co` and point it to the target provided by the tool with a **CNAME**. That way, your links carry your own domain's reputation.

Going a step further, you can also consider turning off open tracking entirely and not using any links in the first email. A plain-text, link-free first-touch email is less likely to trip filters. It's safer to add links in later steps of the sequence; you can find guidance on sequence design in [our guide on how many steps an outbound email sequence should have](/blog/outbound-email-sequence-steps-timing).

## What are the most common mistakes?

These are the mistakes we encounter most often in the field:

1. **Two separate SPF records.** When a new tool is added, a second record is created alongside the old one, and SPF becomes completely invalid.
2. **Adding DKIM to DNS but not enabling it in the provider.** The "Start authentication" step in Google Workspace is especially easy to skip.
3. **Exceeding the 10-lookup limit in SPF.** Tools added to the main domain over the years push it past the limit without anyone noticing.
4. **Launching DMARC directly with `p=reject`.** If a source was missed in the inventory, legitimate emails get lost.
5. **Publishing DMARC and never looking at the reports.** `p=none` stays in place forever and provides no protection.
6. **Ignoring alignment.** If the sequencing tool signs with its own domain, DKIM shows "pass," but DMARC alignment fails. Always check the DMARC line on the "Show original" screen.
7. **The wrong host field.** Adding the DMARC record to the root domain instead of `_dmarc`, or retyping the domain name that the panel appends automatically (`_dmarc.ornekyazilim.co.ornekyazilim.co`).

Even once authentication is complete, deliverability should be evaluated alongside list quality, volume and content. For example, emails sent to invalid addresses bounce and quickly damage domain reputation. That's why sourcing email addresses from a verified data source is an integral part of the infrastructure; B2B data platforms like [Apollo.io](https://get.apollo.io/679irkzm35ya) also show address verification status, helping you filter out risky records before sending.

## How long does setup take and how much does it cost?

The SPF, DKIM and DMARC protocols themselves are free and don't require any license. The cost items are:

- **Domains:** An annual registration fee per secondary domain.
- **Mailboxes:** A monthly per-user license in Google Workspace or Microsoft 365.
- **DMARC report analysis:** Free plans are usually sufficient at low volume; paid tools may be preferable for a large number of domains.
- **Time:** Adding the records for a single domain takes an experienced person 20-30 minutes. DNS propagation can range from a few minutes to a few hours. Moving your DMARC policy up to `reject` takes a few weeks, depending on report monitoring.

## Frequently asked questions

### Is it enough to set up just one of SPF, DKIM and DMARC?

No. Today, major providers like Gmail and Outlook expect all three together, especially from high-volume senders. Cold emails sent from a domain with only SPF or only DKIM risk landing in spam; setting up all three together should be considered the standard.

### Should I use my main domain for outbound, or buy a new domain?

We don't recommend using your main domain for outbound. Cold emails carry a risk of spam complaints, and if your main domain's reputation suffers, your customer, billing and support correspondence will be affected too. Buying secondary domains that resemble your main brand and setting up SPF, DKIM and DMARC separately on each one is a safer approach.

### How long should I wait after adding the DNS records?

With most DNS providers, records propagate within a few minutes to a few hours; in rare cases, it can take up to 24-48 hours. Once you've confirmed the records have propagated, send a test email, then move on to the warm-up process before you start sending from new domains.

### Is it a problem if I leave DMARC at p=none?

`p=none` meets the minimum requirement of major providers and enables reporting, but it doesn't protect your domain against spoofing attempts. Once the reports show that all legitimate sources are authenticated, it's recommended to move first to `quarantine`, then to `reject`.

## Conclusion

SPF, DKIM and DMARC are the invisible foundation of outbound success. Even the best-written cold email won't reach the recipient's inbox if it's sent from a domain with incomplete authentication. In short, the path to follow is: list your sending sources, write a single, clean SPF record, generate and enable DKIM in your provider, launch DMARC with `p=none` and tighten it based on the reports, and verify each step with real test emails. If you use multiple sending domains, repeat this process for each domain, and don't skip the warm-up process after authentication.

Once your infrastructure is set up correctly, what really makes the difference is the automations, data quality and sequence design you build on top of it. If you'd like to plan your sending domain setup, deliverability checks and AI-powered outbound workflows together, [book a call with us](/en/contact) and let's review your team's current infrastructure together.
