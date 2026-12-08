---
title: "Automatically Log Incoming Emails to Your CRM with n8n"
description: "Automatically log incoming emails to your CRM with n8n: step-by-step setup, field mapping, duplicate prevention and KVKK compliance notes."
date: "2026-12-09"
category: "Automation"
image: "https://images.pexels.com/photos/7691721/pexels-photo-7691721.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Automatically logging incoming emails to a CRM with n8n"
alt: "n8n-ile-gelen-eposta-crm-otomatik-kayit"
---

To automatically log incoming emails to your CRM with n8n, you connect your mailbox to an **email trigger** (IMAP, Gmail or Outlook). Next, you filter out irrelevant messages and parse the sender and their company. In the final step, you find or create the contact in your CRM (HubSpot, Pipedrive or Zoho) and add the email to that record as an activity. Once it's set up correctly, your sales team never has to copy an email by hand again. Every customer conversation appears on the right contact, company and deal record within seconds.

In this post, we build an n8n workflow step by step that eliminates one of the biggest time sinks for B2B teams: the question of "who's going to enter this email into the CRM?" We also cover the details that make a difference in practice, from filtering logic and AI-powered classification to preventing duplicate records and handling KVKK requirements.

## Why should you log incoming emails to your CRM automatically?

In most B2B companies, there's a silent disconnect between the CRM and the inbox. A sales rep discusses pricing with a customer over email, requests a revised proposal, sets a meeting date. Yet most of this information stays only in that person's inbox. When the rep goes on leave, leaves the company or hands the account over to someone else, that information is effectively lost.

Manual logging isn't a sustainable solution either. Let's do some quick math: a rep receives 30 business emails a day, and adding each one to the CRM as a note takes an average of 2 minutes. That's 60 minutes per person per day, or roughly 20 hours a month. On a five-person team, that's 100 hours a month (nearly one person's part-time workload) spent on data entry. On top of that, it's the first task to be neglected during busy weeks.

Here are the concrete benefits automation delivers:

- **Complete customer history:** Anyone looking at an account sees the latest correspondence on a single screen.
- **No more missed leads:** A new prospect who writes to the contact address on your website is instantly created as a record in the CRM.
- **Faster response:** When a new inquiry arrives, the right person gets notified. Speed directly affects your chances of winning in B2B sales; we covered this in detail in our post on [the speed-to-lead concept and auto-responding to incoming leads with n8n](/blog/speed-to-lead-n8n-automated-lead-response).
- **Measurable pipeline:** You can report on how many inquiries came in through which channel and how many hours it took to respond to each.

## What exactly does this automation do?

Clarifying the overall logic of the workflow before setup prevents confusion later on. The structure we recommend consists of eight stages:

1. **Trigger:** The workflow starts when a new email arrives.
2. **Filtering:** Newsletters, auto-replies, invoice notifications and internal emails are filtered out.
3. **Parsing:** The sender's name, email address and domain are extracted.
4. **Classification:** AI determines the intent of the email (new inquiry, existing customer question, support, job application, etc.).
5. **Contact matching:** The CRM is searched for a contact with this email address; if none exists, one is created.
6. **Company matching:** The company record is found or created based on the domain.
7. **Logging:** The email's subject, summary and body are added to the contact's timeline as an activity or note.
8. **Action:** If needed, a task is assigned to the owner and a notification is sent via Slack or Teams.

This structure is modular. It's entirely possible to start in the first week with only steps 1, 2, 3, 5 and 7, and add AI classification and notifications later.

## What tools do you need?

For a minimum setup, you'll need:

- **n8n:** An instance running on your own server (self-hosted) or on n8n Cloud. If you're unsure which tool to choose, [our post comparing n8n, Make and Zapier for SMBs](/blog/n8n-vs-make-vs-zapier-smb-comparison) will make the decision easier.
- **Mailbox access:** Gmail Trigger for Gmail / Google Workspace, Outlook Trigger for Microsoft 365, and IMAP Email Trigger for all other providers.
- **CRM API access:** A Private App token for HubSpot, an API token for Pipedrive, and an OAuth connection for Zoho CRM.
- **Optional:** An LLM provider (OpenAI, Anthropic, Google Gemini, etc.) for classification and summaries, and Slack or Microsoft Teams for notifications.

The approach we generally recommend is to run the automation on **shared inboxes** (sales@, info@, contact@) first rather than personal ones. These inboxes carry the most new leads and are also less sensitive from a privacy standpoint.

## How do you set it up step by step?

### 1. Set up the trigger

Create a new workflow in n8n and add the trigger that matches your email infrastructure:

- **Gmail Trigger:** Set up an OAuth connection with your Google account and define the polling interval. For most teams, 1–5 minutes is sufficient. If you turn off the "Simplify" option, you get all the data, including headers; you'll need this information for filtering.
- **Outlook Trigger:** Connects with a Microsoft 365 account and can watch a specific folder.
- **Email Trigger (IMAP):** Enter the server address, port (usually 993), username and app password. Pay attention to the "Mark as read" option: if your team tracks unread messages in a shared inbox, keep this option turned off.

A practical tip: instead of watching the entire inbox, define a rule in your email client that routes business emails to a label or folder called "CRM." Have n8n watch only that folder. This way, you keep a degree of control in human hands.

### 2. Filter out irrelevant emails

If you skip this step, your CRM will fill up within a few weeks with newsletter senders, "noreply" accounts and auto-replies. Use an **IF** or **Filter** node to exclude the following:

- Sender addresses containing `noreply`, `no-reply`, `mailer-daemon` or `notifications`
- Emails with a `List-Unsubscribe` header (most likely newsletters)
- Emails with an `Auto-Submitted: auto-replied` header, or with "Out of Office" or the Turkish equivalents "Otomatik yanıt" or "İzindeyim" in the subject
- Emails where the sender's domain is your own company's domain (internal correspondence)
- Transactional emails such as invoices, shipping and bank notifications (using a list of known senders)

Keeping this blocklist in Google Sheets and reading it from n8n is far more practical than editing the workflow for every new exception. In what we've seen in the field, a significant share of the messages in a shared info@ inbox get filtered out by this step. The messages that remain are the conversations that genuinely belong in the CRM.

### 3. Parse the sender information

Use a **Code** node to extract the sender's name, email address and domain. Also flag free email providers, because you don't want to link someone with a gmail.com address to a company called "Gmail":

```javascript
const freeDomains = ['gmail.com','hotmail.com','outlook.com','yahoo.com','icloud.com','yandex.com','windowslive.com'];

return $input.all().map(item => {
  const from = item.json.from?.value?.[0] || {};
  const email = (from.address || '').toLowerCase().trim();
  const domain = email.split('@')[1] || '';
  const nameParts = (from.name || '').trim().split(' ');
  return {
    json: {
      ...item.json,
      senderEmail: email,
      senderDomain: domain,
      firstName: nameParts.slice(0, -1).join(' ') || nameParts[0] || '',
      lastName: nameParts.length > 1 ? nameParts[nameParts.length - 1] : '',
      isFreeDomain: freeDomains.includes(domain)
    }
  };
});
```

The structure of the `from` field may differ slightly depending on the trigger. Inspect the incoming data on the first run and adjust the field names accordingly.

### 4. Classify and summarize with AI

This is the step that turns the automation from a "record-keeping" tool into a "sales-assisting" tool. Send the email's subject and the first 2,000–3,000 characters of its body to an LLM node (OpenAI, Anthropic or n8n's AI Agent node). Ask the model for structured JSON output:

```
Analyze the following B2B email and return only JSON:
{
  "category": "new_inquiry | existing_customer | support | supplier | job_application | spam | other",
  "summary": "summary of at most 2 sentences",
  "urgency": "high | medium | low",
  "job_title": "the person's job title if it appears in the signature, otherwise empty",
  "phone": "phone number if it appears in the signature, otherwise empty",
  "company_name": "company name if it appears in the signature, otherwise empty"
}
```

Extracting the job title, phone number and company name from the signature significantly improves the quality of your CRM records. Then use a **Switch** node to branch the workflow by category:

- `new_inquiry` → create as a lead, notify the sales team
- `existing_customer` → add an activity to the existing contact, notify the account owner
- `support` → route to the support system or the relevant channel
- `job_application`, `supplier`, `spam` → don't write to the CRM; save elsewhere if needed

Always validate the model output with a **Code** node. If the JSON comes back malformed or the category is empty, mark the email as "other" and send it to manual review. Blindly trusting AI is the most common breaking point in this kind of automation.

### 5. Find or create the contact in your CRM

The core rule for preventing duplicate records is: **Search first, then create.**

- **HubSpot:** The "Create or Update" operation on the Contact resource in the HubSpot node uses the email address as the key. If the contact exists, it updates it; if not, it creates it. It's the cleanest way to perform an upsert with a single node.
- **Pipedrive:** First search for the email address with Person → Search. If the result is empty, create the contact with Person → Create. Combine the two branches with a **Merge** node to carry a single `person_id` into the following steps.
- **Zoho CRM:** You can use the upsert operation in the Lead or Contact module. At this point, you'll need to make an organization-specific decision: should a new sender be created as a "Lead" or directly as a "Contact"?

When creating a contact, always set the lead source field to a value like "Inbound Email." A few months from now, the answer to "how much pipeline did email inquiries generate?" will depend entirely on this one field.

### 6. Match the company record

If `isFreeDomain` is `false`, search for the company by domain. HubSpot can automatically associate companies by domain; in Pipedrive and Zoho, you'll need to search for the Organization / Account and link the result to the contact.

If you want to enrich company data, you can add an **HTTP Request** node at this point. For example, you can pull fields such as industry, employee count and LinkedIn profile via the [Apollo.io](https://get.apollo.io/679irkzm35ya) API and write them to your CRM. To verify that companies in Türkiye actually exist and are recorded under their correct legal name, you can also check out our guide on [lead company verification automation in Türkiye](/blog/lead-company-verification-turkey-n8n).

### 7. Log the email as an activity

Now for the main task: adding the email to the contact's timeline.

- **HubSpot:** Create an "Email" or "Note" record using the Engagement resource and associate it with the contact and company IDs.
- **Pipedrive:** Use Note → Create to add a note linked to the `person_id`, `org_id` and, if available, `deal_id` fields.
- **Zoho CRM:** Add a Note to the relevant record or use the Activities module.

This template works well for the note content:

```
📩 Incoming email — {{date}}
Subject: {{subject}}
Category: {{category}} | Urgency: {{urgency}}
Summary: {{ai_summary}}
---
{{first 1500 characters of the email body}}
```

Writing a truncated version rather than the full body keeps the CRM readable and reduces unnecessary storage of personal data. In long email threads, it's also good practice to cut off quoted older messages (lines starting with ">" or everything after an "On ... , ... wrote:" line).

### 8. Send notifications and assign tasks

If the category is `new_inquiry` and the urgency is `high`:

- Send a message to the sales channel in Slack or Teams containing the contact's name, company, summary and a link to the CRM record.
- Create a task in the CRM for the responsible rep with a "respond within 2 hours" due date.

If you want to distribute incoming inquiries fairly among reps, you can integrate the logic of [round-robin lead assignment with n8n](/blog/n8n-round-robin-lead-assignment) into this step. For emails from existing customers, routing the notification directly to the account owner is sufficient.

## What are the differences between HubSpot, Pipedrive and Zoho?

This workflow can be built in all three CRMs, but there are some practical differences:

- **HubSpot:** Thanks to upsert support and domain-based company association, it's the option that requires the fewest nodes. However, HubSpot's own email integration (the Gmail/Outlook extension) can also log emails. To avoid duplicate records, be clear about which inbox is logged with which method.
- **Pipedrive:** Pipedrive also has built-in email sync, but it's user-based and doesn't always provide the flexibility you need for shared inboxes. With n8n, you build the search, create and add-note steps yourself; in return, you get full control over the deal-linking logic.
- **Zoho CRM:** The Lead / Contact distinction and module structure are more rigid. You may need to design a process where a new email sender is first created as a Lead and then converted after qualification. During OAuth setup, make sure to select the correct data center (EU, COM, etc.).

Whichever CRM you use, having clean existing data before setting up the automation makes your job easier. If older records contain duplicates, an email search may find the wrong contact. That's why we recommend going through the process of [cleaning and enriching CRM data with AI](https://cornergroup.co/blog/yapay-zeka-ile-crm-verilerini-otomatik-temizleme-ve-zenginlestirme-rehberi) before you start.

## What should you watch out for regarding KVKK and data security?

Emails contain personal data, and automatically transferring them to a CRM is a data processing activity. Be sure to conduct the legal assessment with your own advisor. On the technical side, we recommend the following measures:

- **Limit the scope:** Start with shared sales inboxes rather than personal ones; if personal inboxes are added, inform the employees involved.
- **Minimize data:** Store a summary and truncated text instead of the full body. Don't automatically upload attachments (CVs, ID copies, etc.) to the CRM.
- **Exclude sensitive categories:** Don't write job applications to the CRM; route them to the HR process.
- **Choose your LLM provider deliberately:** Know which data is sent to an API abroad. If necessary, mask email addresses and phone numbers before sending them to the model.
- **If you use self-hosted n8n:** Store credentials encrypted, define how long execution logs are retained and restrict server access.

## What are the most common mistakes?

These are the issues we encounter most often in setups like this:

1. **Going live without filters:** On day one, the CRM fills up with hundreds of newsletter sender records, and the team's trust in the automation is shaken.
2. **Skipping the search-first, create-second rule:** Dozens of duplicate records are created for the same person.
3. **Treating free email domains as companies:** Hundreds of contacts end up linked to a company called "gmail.com."
4. **Processing your own sent replies:** If the sent folder is being watched, loops and duplicate records occur. Log sent emails deliberately, with a separate workflow.
5. **Not setting up error handling:** When the CRM API is unresponsive for a minute, the email silently gets lost. Define an **Error Workflow** in n8n and route failed executions to Slack or a spreadsheet.
6. **Ignoring rate limits:** If you're bulk-importing historical emails during the initial setup, throttle requests with **Loop Over Items** and **Wait** nodes.

## How much does it cost?

The cost consists of three components:

- **n8n:** The self-hosted Community edition requires no license fee; there's only the server cost (a small VPS is sufficient for most SMBs). n8n Cloud offers monthly plans priced by number of executions. Check n8n's website for current pricing.
- **LLM usage:** Small, fast models are sufficient for classification and summaries. When a few thousand tokens are processed per email, the cost generally stays low even for several thousand emails a month. The exact figure depends on the model you choose and the length of your emails.
- **Setup and maintenance effort:** An experienced person can build the core workflow in a day or two. Fine-tuning the filters, refining the category logic and changing team habits, however, usually takes a few weeks.

For comparison, let's return to the calculation from the beginning: if a five-person team spends roughly 100 hours a month on manual data entry, it takes very little time for the automation to pay for itself.

## How do you measure success?

Once the automation is live, track these metrics:

- **Logging coverage:** What percentage of business emails arriving in the shared inbox appear in the CRM?
- **Misclassification rate:** Once a week, manually review 20 random records and count those in the wrong category.
- **Number of duplicate records:** Are new duplicates appearing in the CRM's duplicate report?
- **First response time:** The time from when a new inquiry arrives until the rep's first reply.
- **Pipeline from inbound email:** The total value and win rate of deals created with the "Inbound Email" source.

Once the inbound workflow is running smoothly, many teams want to extend the same infrastructure to outbound. Replies to cold email campaigns can also be logged to the CRM through this workflow. For B2B SaaS companies looking to outsource their outbound processes end to end, [SAAS Corner's outbound sales and lead generation service](https://saascorner.co) also treats the orderly flow of incoming replies into the CRM as part of the process.

## Frequently asked questions

### Do I need to know how to code to log incoming emails to my CRM with n8n?

The core workflow can largely be built with drag-and-drop nodes. Short JavaScript snippets make it easier to parse the sender's name or validate AI output, but they're only a few lines long. The examples in this post can be adapted directly for most scenarios.

### Why should I use n8n when my CRM has its own email integration?

Built-in integrations are generally user-based and offer limited support for business rules such as filtering, classification and task assignment. With n8n, you can process shared inboxes, detect intent with AI and route an email to systems outside the CRM (Slack, a support tool, Google Sheets) at the same time. To avoid duplicate records, be careful not to run both methods on the same inbox.

### Can attachments be transferred to the CRM too?

Yes. You can download attachments as binary data in the trigger and send them to the file upload endpoints of HubSpot, Pipedrive or Zoho. That said, due to KVKK and storage costs, we recommend transferring attachments only for specific categories (e.g., quote requests, order forms) and specific file types.

### Can I bulk-import historical emails as well?

Yes. You can use the Gmail or IMAP node to pull emails from a specific date range and run them through the same workflow. Do this in small batches with wait times so you don't exceed CRM API limits. First, run a test with a few hundred emails to make sure the filters are working correctly.

## Conclusion

Automatically logging incoming emails to your CRM with n8n may look like a small efficiency improvement at first glance. In practice, it moves your sales team's memory out of individual inboxes and turns it into a company asset. A workflow built with the right filters, a "search first, then create" discipline, AI-powered classification and robust error handling significantly reduces both missed leads and the hours spent on data entry.

Our recommendation is simple: start with a single shared inbox, manually review the results for two weeks, then expand the scope. If you'd like to design an email automation tailored to your CRM and processes together, [get in touch with the Corner Group team](/en/contact); we'll review your current setup and build the workflow that fits you best.
