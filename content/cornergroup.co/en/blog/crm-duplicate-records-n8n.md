---
title: "Duplicate CRM Records: Detecting and Merging with n8n"
description: "Is the same customer recorded more than once in your CRM? Here's how SMBs can detect and safely merge duplicate records with n8n, step by step."
date: "2026-12-21"
category: "Automation"
image: "https://images.pexels.com/photos/39205100/pexels-photo-39205100.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Duplicate CRM records: detecting and merging them with n8n"
alt: "crm-mukerrer-kayit-n8n-rehberi"
---

You can resolve duplicate CRM records with n8n in three steps. First, pull your records on a regular schedule and normalize fields such as email, phone and company domain. Next, calculate a similarity score based on those fields. Finally, automatically merge high-scoring pairs through the CRM API. Medium-scoring matches go to a human for approval. This setup cleans up the duplicates that have built up over time and stops new duplicates from being created at the point of entry.

In this guide, we explain step by step why duplicate records occur and what they cost your sales team. We then show how a B2B team using HubSpot, Pipedrive or Zoho can build a sustainable detection and merging system with n8n. The examples are adapted from real workflows. The code snippets are simple enough to paste straight into an n8n Code node.

## Why do duplicate records occur in a CRM?

Duplicates rarely come from a single mistake. They usually arise from many interconnected data entry points. In a typical B2B company, the same person can enter the CRM through at least four different doors:

- **Web forms:** The same person fills in a newsletter form first and a demo request form two months later. One form saves the email in uppercase, the other in lowercase.
- **Bulk imports:** Trade show lists and lead lists that are purchased or pulled from prospecting tools are uploaded as CSV files. For example, a list exported from a tool like [Apollo.io](https://get.apollo.io/679irkzm35ya) may include people who are already in your CRM.
- **Integrations:** Email, calendar, ad form and chatbot integrations create contacts automatically, and each one uses different matching logic.
- **Manual entry:** A sales rep adds a contact by hand after a meeting without searching first, and types "A. Yılmaz" instead of "Ahmet Yılmaz".

Some situations specific to Turkey make the problem worse. Turkish characters are saved as "Şükrü Öztürk" in one system and "Sukru Ozturk" in another. Phone numbers are entered as "0532 123 45 67", "+90 532 1234567" and "5321234567". Company names are scattered across variants like "ABC Teknoloji A.Ş.", "ABC Teknoloji Anonim Şirketi" and "Abc Tekno.". The CRM's built-in checks fail to recognize most of these as the same record.

The risk is even higher if you use workflows that automatically create CRM records from incoming emails or Google Sheets. The "search first, then create" principle we describe in our guide on [automatically logging incoming emails to your CRM with n8n](/blog/n8n-incoming-email-to-crm) is the foundation of duplicate prevention.

## What do duplicate records cost your sales team?

At first glance, duplicates look like a purely cosmetic problem. In practice, they lead directly to lost revenue and reputational risk:

1. **Conflicting outreach:** The same person is assigned to two different reps. Both send a cold email in the same week. The recipient concludes that your company is not coordinated internally.
2. **Fragmented history:** The contact's demo notes sit in one record and the proposal emails in another. The rep goes into the conversation with incomplete context.
3. **Broken reporting:** Lead counts are inflated and conversion rates look lower than they really are. Marketing channel performance is misjudged.
4. **License and contact limit costs:** On platforms like HubSpot, the number of marketing contacts affects pricing. You are effectively paying for duplicates.
5. **Automation errors:** Lead assignment, scoring and follow-up workflows process the same person twice. For example, a round-robin workflow may distribute the same company to two different reps.
6. **KVKK risk:** If a person withdraws their explicit consent and only one record is updated, communication continues through the other record. Under KVKK (Turkey's Personal Data Protection Law), this is a serious compliance issue.

Consider a concrete scenario. In a CRM with 15,000 contacts, even if only 8 percent of records are duplicates, that means 1,200 unnecessary records. Each of these records carries the risk of a double email, a wrong assignment or missing context.

## Why aren't the CRMs' built-in merge features enough?

All three popular CRMs have their own duplicate management tools. However, each has clear limitations.

### HubSpot

HubSpot automatically deduplicates contacts by email address and companies by domain. On certain plans, it also offers a tool that suggests possible duplicates. The problem is that it doesn't recognize the same person when the email addresses differ (e.g., a personal Gmail and a corporate address). Suggestions must also be approved manually, one by one, which isn't practical across thousands of records.

### Pipedrive

In Pipedrive, people and organizations can be merged manually. The app also has a feature that lists possible duplicates. However, the ability to customize matching rules is limited. Differences in phone formats or Turkish characters are often missed.

### Zoho CRM

Zoho offers uniqueness checks at the point of entry along with duplicate-finding tools. Its rule definition is relatively flexible. Still, the rules rely on exact field-by-field matching. They don't work on a "similarity score" basis.

In short, built-in tools are good at **exact matching** and weak at **fuzzy matching**. n8n fills in the missing layer. You write your own normalization and scoring rules and apply the results through the CRM API.

## Which fields indicate that two records are "the same"?

A good deduplication system doesn't rely on a single field. It assigns a weight to each field and calculates a total score. Here is the sample weighting we use for B2B contact records:

| Signal | Weight | Notes |
|---|---|---|
| Normalized email is an exact match | 100 | Sufficient evidence on its own |
| Normalized phone is an exact match | 60 | Switchboard numbers can be misleading |
| First + last name similarity ≥ 0.90 | 30 | Using Jaro-Winkler or Levenshtein |
| Same company domain | 25 | Extracted from email or website |
| Same LinkedIn profile URL | 80 | Based on the normalized slug |
| Job title similarity | 5 | Supporting signal only |

The score is capped at 100. The thresholds are set as follows:

- **90 and above:** Automatic merge
- **65–89:** Sent for human approval
- **Below 65:** Treated as separate records

These thresholds are a starting point. The safest way to find the right threshold for your own data is to keep automatic merging switched off for the first two weeks and review all matches.

### Normalization rules

Before scoring, the data needs to be brought to a single standard. Otherwise, even the best algorithm will see "Şirket" and "Sirket" as different words.

- **Email:** Convert to lowercase and strip leading and trailing spaces. For Gmail addresses, remove dots and anything after a "+" (ahmet.yilmaz+fuar@gmail.com → ahmetyilmaz@gmail.com).
- **Phone:** Strip all non-numeric characters. Drop the leading 0 or 90 and convert to E.164 format (+905321234567).
- **Name:** Convert Turkish characters to their ASCII equivalents (ş→s, ğ→g, ı→i, ö→o, ü→u, ç→c). Convert to lowercase and remove title prefixes (Dr., Av., Müh.).
- **Company name:** Remove suffixes such as "a.ş.", "anonim şirketi", "ltd. şti.", "limited şirketi" and "san. ve tic.".
- **Domain:** Remove "https://", "www." and any trailing "/". Exclude free providers such as gmail.com, hotmail.com, outlook.com and yandex.com from company matching.

If you want more reliable matching on the company side, verifying against official identifiers such as the tax number or MERSİS number makes things easier. We cover this topic in detail in our article on [automating lead company verification in Turkey with n8n](/blog/lead-company-verification-turkey-n8n).

## How do you set up duplicate detection with n8n?

The workflow below is a batch workflow designed to clean up duplicates that have accumulated over time. The example uses HubSpot, but the logic is the same for Pipedrive and Zoho.

### 1. Trigger: Schedule Trigger

Set the workflow to run once a week, for example on Sunday night at 02:00. For the initial setup, start with a manual trigger and observe the results.

### 2. Fetching records

In the HubSpot node, select the "Contact → Get Many" operation and enable the "Return All" option. Fetch only the fields you need: email, firstname, lastname, phone, company, website, hs_linkedin_url, createdate, lastmodifieddate, hubspot_owner_id. Fetching every field from a 20,000-record database wastes memory and can cause out-of-memory errors on self-hosted installations.

For very large databases (50,000+ records), paginate using the "Loop Over Items" node. Write the normalized data from each page to a Postgres table. Running the comparison on the database side is both faster and more reliable.

### 3. Normalization: Code node

The following code adds normalized fields to each record:

```javascript
const trMap = { 'ş':'s','ğ':'g','ı':'i','ö':'o','ü':'u','ç':'c','İ':'i','Ş':'s','Ğ':'g','Ö':'o','Ü':'u','Ç':'c' };
const ascii = s => (s || '').replace(/[şğıöüçİŞĞÖÜÇ]/g, c => trMap[c]).toLowerCase().trim();
const freeDomains = ['gmail.com','hotmail.com','outlook.com','yahoo.com','yandex.com','icloud.com'];

return $input.all().map(item => {
  const p = item.json.properties || item.json;
  let email = (p.email || '').toLowerCase().trim();
  let [local, domain] = email.split('@');
  if (domain === 'gmail.com' && local) {
    local = local.split('+')[0].replace(/\./g, '');
    email = `${local}@${domain}`;
  }
  let phone = (p.phone || '').replace(/\D/g, '');
  if (phone.startsWith('90')) phone = phone.slice(2);
  if (phone.startsWith('0')) phone = phone.slice(1);
  phone = phone.length === 10 ? '+90' + phone : '';

  const name = ascii(`${p.firstname || ''} ${p.lastname || ''}`).replace(/\b(dr|av|muh)\.?\s/g, '');
  const companyDomain = domain && !freeDomains.includes(domain) ? domain : '';

  return { json: { ...item.json, n_email: email, n_phone: phone, n_name: name, n_domain: companyDomain } };
});
```

### 4. Generating candidate pairs (blocking)

Comparing 20,000 records against each other one by one means roughly 200 million comparisons, which is an unnecessary load for n8n. Instead, a technique called "blocking" is used: only records that share a common key are compared. You can use the following as keys:

- Same normalized email
- Same normalized phone
- Same company domain + first three letters of the last name

This method typically reduces the number of comparisons to a few thousand, and the workflow completes within minutes.

### 5. Scoring

In a second Code node, apply the weighting table above to each candidate pair. For name similarity, you can write a simple Jaro-Winkler function. If you have allowed external libraries on a self-hosted installation, you can also use a ready-made string similarity package. For each pair, produce the following output: record A ID, record B ID, score and the reason for the match (e.g., "phone + name").

### 6. Routing: Switch node

Create three branches based on the score:

- **Auto-merge branch (≥90):** Goes directly to the merge step.
- **Review branch (65–89):** Sends a message to Slack or Microsoft Teams with a summary of both records and "Merge / Keep Separate" buttons. The buttons trigger an n8n Webhook.
- **Ignore branch (<65):** The workflow ends.

Rather than sending review messages one at a time, group them into a daily digest of, say, no more than 20 pairs. This protects your sales operations team from notification fatigue.

### 7. Merging: CRM API call

n8n's built-in nodes may not cover every merge operation. In that case, use the HTTP Request node:

- **HubSpot:** Send the `primaryObjectId` and `objectIdToMerge` parameters to the `POST /crm/v3/objects/contacts/merge` endpoint.
- **Pipedrive:** Send the `merge_with_id` parameter to the `PUT /v1/persons/{id}/merge` endpoint. A similar endpoint exists for organizations.
- **Zoho CRM:** Merge support varies by API version, so check the documentation for the version you use. If it isn't supported, you can move the secondary record's related data to the primary record, then tag and archive the secondary record.

Merging is irreversible. So, immediately before the HTTP Request node, write the full JSON of both records to a backup table (Postgres, Google Sheets or Airtable).

### 8. Logging and reporting

At the end of each run, send the following summary to a channel: how many records were scanned, how many candidate pairs were found, how many were auto-merged, how many were sent for review and how many operations failed. Within a few weeks, this report gives you a clear picture of how your data quality is trending.

## Which record should be the "primary record" in a merge?

Known technically as "survivorship" rules, these determine which value survives after the merge. If they are left undefined, the CRM applies its default behavior, which sometimes leads to a current phone number being overwritten by an old one. Our recommended rules:

1. **Primary record:** The record with an open deal. If both have one, choose the record with more activity.
2. **Ownership:** The primary record's owner is retained. The other rep receives an automatic notification.
3. **Contact fields:** The most recently updated non-empty value wins.
4. **Creation date and source:** The oldest record's information is retained, so the original first-touch channel isn't lost from reports.
5. **Marketing permissions:** The most restrictive value wins. If either record has an unsubscribe, the unsubscribe applies to the merged record too. This rule is essential under KVKK and Turkey's commercial electronic messaging regulations.

Apply these rules in a Code node before merging. Update the primary record via the API, and only then make the merge call.

## How do you prevent new duplicates from being created?

A batch cleanup fixes the past. The lasting solution is to stop duplicates from ever being created. To do that, route all entry points through a single n8n "gateway" workflow:

1. Form, ad, chatbot and import sources send records to an n8n Webhook rather than directly to the CRM.
2. The workflow runs the incoming data through the same normalization code.
3. It searches the CRM by normalized email, phone and domain.
4. If there's a match, the existing record is updated and a new activity note is added. If not, a new record is created.
5. For uncertain matches, the record is created but tagged as a "possible duplicate". The weekly workflow prioritizes these records.

If you do bulk uploads via Google Sheets or CSV, you need to apply the same logic row by row. The upsert approach in our guide on [importing a Sheets lead list into HubSpot with n8n](/blog/n8n-google-sheets-to-hubspot-lead-import) can be a natural part of this gateway. If you want to use AI to improve the overall accuracy of your data entry, our article on [AI-powered B2B CRM record management automation](https://cornergroup.co/blog/ai-ile-b2b-crm-kayit-yonetimi-otomasyonu-veri-girisini-ve-dogrulugu-artirma) offers a complementary perspective.

Duplicates are especially frustrating in outbound campaigns. Emailing the same decision-maker from two different sequences also damages your domain reputation. For teams working with high volumes of externally sourced lead lists, [SAAS Corner's B2B SaaS-focused outbound sales and lead generation service](https://saascorner.co) handles list cleanup and deduplication at the very start of the process.

## Where does AI help in this process?

Rule-based scoring resolves most cases, but there are some gray areas. For example, are "Mehmet Kaya, Sales Director, XYZ Logistics" and "M. Kaya, Commercial Operations Lead, XYZ Group" the same person? In cases like these, it helps to send the pairs that land in the review branch to an LLM node. You can provide a summary of both records and ask it to "assess the likelihood that these are the same person, with reasoning."

Keep two rules in mind here. First, never use the LLM output directly as a merge decision. Only present it to the human reviewer as a reasoned recommendation. Second, before sending personal data to an external AI service, check your data processing agreements and cross-border transfer requirements under KVKK. Hosting n8n on your own server and, where possible, using a local model is an advantage here. We compared [the KVKK and cost differences between n8n Cloud and self-hosted](/blog/n8n-cloud-vs-self-hosted-kvkk-cost) in a separate article.

## How long does setup take, and what does it cost?

Cost depends largely on data volume and the number of CRMs. Here is a general framework:

- **Infrastructure:** Self-hosted n8n runs comfortably on a small-to-medium VPS. No additional license is needed for the weekly batch workflow or the real-time gateway. If you choose n8n Cloud, you pick a plan based on the number of executions. The batch workflow counts as a single execution per week, while the gateway uses one execution for every new record.
- **Setup time:** For a single CRM and a database of under 20,000 records, setup including normalization, scoring, the review branch and backups usually takes a few business days. It takes longer in environments with multiple CRMs or custom objects.
- **Calibration:** The first 2–4 weeks should be set aside for tuning the thresholds. During this period, automatic merging is kept off or set to a very high threshold.
- **Human time:** Once the review branch is set up properly, a single person from sales operations only needs to spend a short amount of time on it each week.

## The most common mistakes

- **Merging without a backup:** Merges can't be undone. Keep a full copy of both records before every operation.
- **Relying on a single field:** Merging on name alone combines people with the same name at different companies. Given how common certain first-name and last-name combinations are in Turkey, this risk should not be underestimated.
- **Treating switchboard numbers as personal numbers:** A switchboard number shared by 10 people at the same company skews the phone signal. If more than 3 records share the same number, set the phone weight to zero.
- **Mixing up company and contact deduplication:** Merge companies first, then contacts. Otherwise, contacts may end up linked to the wrong company.
- **Ignoring rate limits:** The HubSpot and Pipedrive APIs have request limits. For bulk merges, add a short pause between requests with a Wait node and enable retry logic for errors.
- **Not notifying owners:** If a rep sees a record they were working on suddenly "disappear," they lose trust in the system. Send a short notification to the affected owners with every merge.

## Frequently asked questions

### Is it safe to automatically merge CRM duplicates with n8n?

Yes, when it's set up correctly. The key is to auto-merge only high-confidence matches, send medium-scoring ones for human approval, and take a full backup of both records before every merge. Keeping automatic merging switched off for the first few weeks and observing the results reduces the risk even further.

### Why would you need n8n when HubSpot has its own duplicate management?

HubSpot is good at catching exact matches based on email and domain. However, it generally doesn't recognize the same person with different email addresses, Turkish character variations or different phone formats. n8n lets you apply your own normalization and scoring rules and carry out merges in bulk and in an auditable way.

### Can the same workflow be used for Pipedrive and Zoho?

Yes. The normalization, blocking and scoring steps are CRM-agnostic. Only the API calls in the record-fetching and merging steps change. Pipedrive has merge endpoints for people and organizations. With Zoho, you need to check whether the API version you use supports merging.

### How often should the deduplication workflow run?

If a real-time gateway is in place, a batch workflow that runs once a week is usually enough. If there's no gateway and you do frequent imports, we recommend manually triggering the workflow after every large import while also keeping the weekly run.

## Conclusion

Duplicate records inevitably build up in every growing B2B company, but they don't have to be a permanent problem. A two-layer setup built with n8n both cleans up accumulated duplicates and prevents new ones from forming. One layer is a weekly batch detection and merge process. The other is a real-time gateway that screens every incoming record. Sound normalization rules, weighted scoring, clear survivorship rules and a backup before every merge are the four cornerstones of this system. As a result, your sales team works from a single, reliable view of each customer, your reports reflect reality, and the risk of reaching the same buyer twice disappears.

If you'd like to measure the data quality in your CRM and build an n8n deduplication workflow tailored to you, [get in touch with the Corner Group team](/en/contact). Let's review your current setup together.
