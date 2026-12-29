---
title: "Zoho CRM and n8n Integration: Step-by-Step Setup"
description: "Connect Zoho CRM to n8n step by step: OAuth setup, record triggers via webhooks and fixes for common errors, explained for SMB sales teams."
date: "2026-12-29"
category: "Automation"
image: "https://images.pexels.com/photos/8101917/pexels-photo-8101917.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Zoho CRM and n8n Integration: Step-by-Step Setup"
alt: "zoho-crm-n8n-entegrasyonu-adim-adim"
---

Integrating Zoho CRM with n8n takes three steps. First, you create an OAuth client in the Zoho API Console. Next, you use that client's details to set up a Zoho credential in n8n. Finally, you build workflows with n8n's built-in Zoho CRM node or the HTTP Request node to automatically read and write lead, contact, account and deal records. Because n8n has no built-in "Zoho CRM Trigger," you need to connect the webhook action in Zoho Workflow Rules to n8n's Webhook node to pass Zoho events to n8n.

This guide is written for SMB sales operations teams and RevOps leads setting up the integration from scratch. For each step, we explain exactly what to click on which screen, where things tend to go wrong and what your first workflow should look like, with concrete examples. Our goal is to get you to a working, production-ready Zoho–n8n connection within a few hours.

## What does a Zoho CRM and n8n integration do?

Zoho CRM has its own automation tools, such as Workflow Rules, Blueprint and Zoho Flow. They work well for tasks that stay inside the CRM. The trouble starts when your sales process extends beyond the CRM. Once web forms, email inboxes, accounting software, Slack or Teams channels, lead enrichment services and AI models come into play, you need an orchestration layer that manages all of them from one place. n8n provides that layer.

Typical use cases include:

- **Lead capture:** Writing submissions from your website form, Typeform or event registration page into Zoho CRM as Leads.
- **Data quality:** Validating email addresses, checking company information and preventing duplicates before new records are written to the CRM.
- **Team notifications:** Sending an instant Slack or Teams message to the relevant sales rep when a high-scoring lead comes in.
- **Post-sale process:** Creating a customer account and draft invoice in your accounting system when a deal moves to the "Closed Won" stage.
- **AI layer:** Classifying the text of incoming inquiries with an LLM and automatically filling in fields such as "Lead Source" or "Industry" in Zoho.

If you haven't chosen a tool yet, our [comparison of n8n, Make and Zapier for SMBs](/blog/n8n-vs-make-vs-zapier-smb-comparison) will help you decide. n8n's biggest advantage is that it charges per execution rather than per workflow step (and per server when self-hosted). The difference becomes significant in branching, multi-step scenarios.

## What do you need before you start?

Complete the following checklist before you begin. If any one of these is missing, the setup usually stalls halfway through.

1. **A Zoho CRM account and admin rights:** To create an API client, your account needs to have at least a role with API access. API and webhook features are limited on the Free edition. We cover which plans meet these requirements in detail in our post on [Zoho CRM pricing and choosing a plan for SMBs](/blog/zoho-crm-pricing-turkiye-smb).
2. **A running n8n instance:** This can be n8n Cloud or an installation on your own server (using Docker). Since you'll be processing personal data, this choice also matters from a KVKK (Turkish personal data protection law) perspective. Our post on [the KVKK and cost differences between n8n Cloud and self-hosting](/blog/n8n-cloud-vs-self-hosted-kvkk-cost) will help clarify this decision.
3. **A publicly accessible n8n URL:** For Zoho's OAuth callback and webhooks, n8n needs an internet-accessible HTTPS address (e.g., `https://n8n.yourcompany.com`). On a self-hosted installation, don't forget to set the `WEBHOOK_URL` environment variable to this address.
4. **Know your Zoho data center:** Zoho accounts are hosted in different regions, such as `.com` (US), `.eu` (Europe), `.in` and `.com.au`. A large share of accounts in Turkey are on `.eu` or `.com`. You can tell which one you're on by checking the address bar when you log in to the CRM (e.g., `crm.zoho.eu`). This detail plays a critical role in the setup.
5. **A field map:** Prepare a simple table showing which data from which source will be written to which field in Zoho. Include the API names of any custom fields in this table.

## Step 1: How do you create an OAuth client in the Zoho API Console?

Zoho grants third-party applications access via OAuth 2.0. The first task is to register n8n as a "client."

1. Go to the API Console address for your data center (e.g., `api-console.zoho.eu` or `api-console.zoho.com`).
2. Click the **"Add Client"** button and select **"Server-based Applications"** as the client type.
3. Fill in the fields as follows:
   - **Client Name:** A clear name such as "n8n Integration."
   - **Homepage URL:** Your n8n address, e.g., `https://n8n.yourcompany.com`.
   - **Authorized Redirect URIs:** n8n's OAuth callback address. You'll copy this address from the credential screen in n8n in the next step. It usually looks like `https://n8n.yourcompany.com/rest/oauth2-credential/callback`.
4. After clicking **"Create,"** the **Client ID** and **Client Secret** values appear on screen. Store them somewhere secure.

**Important tip:** Enter the Redirect URI exactly as it appears in n8n, character for character. A trailing slash, an `http` vs. `https` mismatch or the wrong subdomain is the most common cause of the "invalid redirect uri" error.

## Step 2: How do you set up a Zoho credential in n8n?

1. In n8n, go to **Credentials** in the left menu and click **"Add Credential."**
2. Type "Zoho" in the search box and select **"Zoho OAuth2 API."**
3. Copy the **OAuth Redirect URL** value at the top of the screen and paste it into the "Authorized Redirect URIs" field from Step 1.
4. In the **Authorization URL** and **Access Token URL** fields, select your data center. For a European account, the addresses are `https://accounts.zoho.eu/oauth/v2/auth` and `https://accounts.zoho.eu/oauth/v2/token`. A region mismatch causes authentication to appear successful while API calls fail.
5. Paste in the Client ID and Client Secret values.
6. Click the **"Connect my account"** button. Approve the permissions in the Zoho window that opens.

Once the connection succeeds, n8n automatically renews the access token using the refresh token before it expires. You don't need to do anything else.

**Whose account should you connect with?** Don't connect using an individual sales rep's account; use a dedicated **integration user** created for this purpose. That way, all your automations won't stop when someone leaves the company or changes their password. It also makes actions performed by the automation separately traceable in the CRM's "Created By" and "Modified By" fields. This user consumes a license, but the cost is worth it for operational reliability.

## Step 3: As a first workflow, how do you send leads from a web form to Zoho?

The best way to test the connection is to build a small workflow that solves a real need. Our example scenario: when the demo request form on your website is submitted, the person is added to Zoho CRM as a Lead and a notification is posted to the sales channel.

### Workflow structure

1. **Webhook node (trigger):** Set the HTTP method to `POST`. n8n gives you a "Test URL" and a "Production URL." Enter the test URL in your form tool's webhook settings first.
2. **Set (Edit Fields) node:** Convert the fields coming from the form into the format Zoho expects. For example, split the form's `full_name` field into `First_Name` and `Last_Name`, and map the `company` field to the `Company` field. `Last_Name` is mandatory for the Leads module in Zoho. If the last name comes through empty, the record will be rejected, so set a default value (e.g., "-").
3. **Zoho CRM node:** Select **Lead** as the Resource and **Create** as the Operation. Select the credential you created in Step 2. Fill in the Company and Last Name fields with expressions, for example `{{ $json.Company }}`. Add fields such as email, phone and lead source under "Additional Fields."
4. **Slack or Microsoft Teams node:** Build a message using the record ID returned by Zoho: "New demo request: {{Company}}, record: https://crm.zoho.eu/crm/org.../tab/Leads/{{id}}". The rep can click the link to go straight to the record.

### Testing

- In n8n, click **"Listen for test event"** and submit the form with test data.
- Check in Zoho that the record was created and that the fields landed in the right places.
- If everything looks right, replace the URL in your form tool with the **Production URL** and set the workflow to **Active**. The test URL only works while in listening mode. This change is frequently forgotten when going live.

### How do you prevent duplicate records?

A simple "Create" operation creates two separate leads when the same person submits the form twice. There are two ways to prevent this:

- Before the Zoho CRM node, run a **"Search" / "Get Many"** step to look up the email address, then use an **IF** node to update the record if it exists or create it if it doesn't.
- As a cleaner approach, call the Zoho API's **upsert** endpoint with the HTTP Request node and pass `Email` to the `duplicate_check_fields` parameter. This performs both the check and the write in a single call.

Cleaning up existing messy data is a separate project. For that, you can follow our guide on [detecting and merging duplicate CRM records with n8n](/blog/crm-duplicate-records-n8n).

## Step 4: How does a change in Zoho trigger n8n?

So far, data has been flowing from n8n to Zoho. In the opposite direction, that is, the "run n8n when something happens in Zoho" scenario, you use Zoho's own automation engine.

### Real-time triggering with webhooks

1. In n8n, open a new workflow and add a **Webhook** node (POST). Copy the Production URL.
2. In Zoho CRM, go to **Setup → Automation → Actions → Webhooks** and create a new webhook.
   - **URL:** n8n's Production URL.
   - **Method:** POST.
   - **Module:** For example, Deals.
   - **Body / Parameters:** Select the fields you want to send: Deal ID, Deal Name, Amount, Stage, Account Name, Owner email. Always send the record ID. If needed, you can fetch the full record again by ID on the n8n side.
3. Under **Setup → Automation → Workflow Rules**, create a new rule:
   - Module: Deals.
   - Trigger: "On a record action → Edit," with the field condition: when Stage is "Closed Won."
   - Instant Action: The webhook you just created.
4. Move a test deal to the "Closed Won" stage in Zoho and confirm that the data arrives in n8n's execution history (Executions).

This setup is the foundation for automating post-sale processes. For example, to create a customer account and draft invoice in your accounting software from a won deal, you can connect the workflow from our [n8n guide on turning won deals into invoices](/blog/won-deal-to-invoice-n8n-guide) directly to this webhook.

### Webhook security

Although an n8n webhook URL is hard to guess, it isn't secret. Add a custom parameter to the Zoho webhook (e.g., `token=long-random-value`) and check this value with an **IF** node as the first step in n8n. If the value doesn't match, stop the workflow. The "Header Auth" option in n8n's Webhook node can also be used for the same purpose.

### Scheduled polling

For tasks that don't need to happen in real time, you can use a **Schedule Trigger** instead of a webhook. For example, every morning at 8:30 a.m., you could pull "deals updated in the last 24 hours with no activity for 14 days" and send reps a summary. This approach doesn't require setting up rules on the Zoho side, but it consumes API quota faster. So keep the polling frequency only as high as you genuinely need.

## What if the built-in Zoho node isn't enough?

n8n's Zoho CRM node supports basic operations (create, update, delete, get, list, upsert) on standard modules such as Lead, Contact, Account, Deal, Product, Quote, Invoice, Sales Order, Purchase Order and Vendor. Some needs, however, fall outside this scope:

- Writing to custom modules.
- Complex SQL-like queries with **COQL**. For example, "Stage = 'Proposal' and Amount > 100000 and Closing_Date this month."
- Working with related records such as Notes, Tasks and Calls, or creating relationships between records.
- File attachments and bulk API operations.

In these cases, use the **HTTP Request** node. If you select **"Predefined Credential Type"** in the Authentication field and choose your existing Zoho OAuth2 credential, you won't have to deal with token management. The request address varies by data center. For example, on a European account, COQL queries are sent as a POST request to `https://www.zohoapis.eu/crm/v{version}/coql` with a `select_query` in the body. Check Zoho's developer documentation to see which API version is current, and use the same version across all your workflows.

**Pay attention to field API names:** The field you see as "Industry" in the Zoho interface has the API name `Industry`, but a "Customer Segment" field you added yourself might be, for example, `Customer_Segment`. Get the API names from the **Setup → Developer Hub → APIs and SDKs → API Names** screen. When a wrong field name is sent, Zoho often doesn't return an error; it silently leaves the field empty. This makes it one of the hardest errors to spot.

## How do you set up error handling and monitoring?

The difference between a workflow that runs and a workflow you can rely on lies in error handling.

1. **Define an Error Workflow:** Create a separate workflow in n8n that starts with an **Error Trigger**. When an error occurs, have it send the workflow name, error message and execution link to a Slack channel or by email. Then select this workflow in the **Settings → Error Workflow** field of every Zoho workflow.
2. **Retry settings:** Enable the "Retry On Fail" option on Zoho CRM and HTTP Request nodes. For example, set 3 attempts with a 5-second wait. Temporary network errors and momentary quota overruns usually resolve themselves this way.
3. **Monitor API quotas:** Zoho CRM limits API usage through a credit system. The daily credit allowance varies by plan and number of licenses. You can see current usage on the **Setup → Developer Hub → APIs and SDKs → Dashboard** screen. Using the bulk update endpoint (up to 100 records per call) instead of updating records one by one in a loop saves a significant amount of credit.
4. **Protect your credential:** Zoho limits the number of refresh tokens it can issue per user and client. Instead of repeatedly deleting the credential and reconnecting from scratch, update the existing one.
5. **Log everything:** In critical workflows, such as those that generate invoices, write each execution as a row in a Google Sheets table or database. When a customer says "I never got my invoice," you can trace what happened within minutes.

## Which scenarios should you start with?

Trying to automate everything at once is the most common reason integration projects stall. Here is the sequence we recommend:

1. **Lead intake (week 1):** Forms and event registrations land in Zoho and notifications go out. The impact is immediate and the risk is low.
2. **Email capture (week 2):** Replies arriving in the sales inbox are added as notes to the relevant contact record. For this workflow, you can adapt the structure from our guide on [automatically logging incoming emails to your CRM with n8n](/blog/n8n-incoming-email-to-crm) using the Zoho node.
3. **Data enrichment and validation (week 3):** Checking company information and email validity for new leads.
4. **Post-sale (week 4):** Triggering accounting and onboarding processes for Closed Won deals.
5. **Reporting and reminders:** Weekly pipeline summaries, alerts for deals with no activity, contract renewal reminders.

Teams working on outbound also connect lead lists pulled from prospecting tools to this setup. For example, you can import contacts filtered in [Apollo.io](https://get.apollo.io/679irkzm35ya) into n8n via CSV or API, run them through email validation and then write them to Zoho tagged "Lead Source: Outbound." This way, your reports clearly show which channel actually generates deals. If you need support building target lists and setting up your outbound process, [SAAS Corner, which provides outbound sales and lead generation services to B2B SaaS companies](https://saascorner.co), can run this work end to end.

## How much does it cost?

The total cost consists of three components:

- **Zoho CRM license:** To make comfortable use of automation features such as API access and webhooks, you'll usually need one of the paid plans. You should also budget for an additional license for the integration user.
- **n8n:** The self-hosted Community Edition requires no license fee. Your costs are the server (a small VPS is usually enough for a mid-sized SMB), backups and maintenance effort. n8n Cloud is a maintenance-free option priced by the number of monthly executions.
- **Setup effort:** The first two scenarios above take an experienced person a few hours. A comprehensive setup that includes accounting integration, AI classification and error handling should be planned as a project lasting several weeks.

When comparing options, the real measure is the time automation saves your team. For example, a team that manually enters 20 leads a day into the CRM and spends 3 minutes on each one is freed from roughly 20 hours of manual work per month. That doesn't include the cost of missed leads and delayed follow-ups.

## What are the most common mistakes?

- **Wrong data center:** Trying to connect to an `.eu` account using `.com` addresses. The symptom is usually an "invalid_client" or "INVALID_TOKEN" error.
- **Going live with the test URL:** The webhook only works while the n8n editor is open, so records submitted overnight are lost.
- **Forgetting mandatory fields:** When fields such as `Last_Name` for Leads, or `Deal_Name` and `Stage` for Deals, are sent empty, the record isn't created.
- **Infinite loops:** When n8n updates a Deal, the "on edit" rule in Zoho fires again, which runs n8n again. Keep rule conditions narrow or check an `Automation_Processed` field written by n8n.
- **Picklist value mismatch:** If the drop-down list in Zoho says "Website," sending "website" to the API causes the value to be rejected or a wrong option to be added to the list.
- **Connecting with a personal account:** When the rep leaves, the entire integration stops.

## Frequently asked questions

### Does n8n have a built-in trigger for Zoho CRM?

No, n8n has no built-in trigger node specifically for Zoho CRM. To respond to Zoho events in real time, you define a webhook action in Zoho Workflow Rules and point it to n8n's Webhook node. For tasks that don't need to happen in real time, you can poll Zoho at set intervals using a Schedule Trigger.

### Can you integrate n8n with Zoho CRM's free plan?

Because API and automation features are limited on the free plan, a paid plan is usually required for a permanent, reliable integration. In particular, the webhook action in Workflow Rules and the need for higher API credits directly affect your choice of plan. Before setting up, confirm that the features you'll use are included in your plan.

### Can I write data to custom fields and custom modules with n8n?

Yes. Custom fields in standard modules can be populated in the Zoho CRM node using the field's API name. For custom modules or operations the node doesn't support, you call the Zoho REST API directly using the HTTP Request node together with your existing Zoho OAuth2 credential.

### What should you watch out for regarding KVKK compliance?

Since personal data passes through n8n, you should document where n8n is hosted, how long execution logs are retained and who has access to them. A self-hosted installation gives you more control over where the data resides. In either case, shortening the retention period for execution history and not pulling unnecessary fields into the workflow at all are good practices.

## Conclusion

Integrating Zoho CRM with n8n isn't a complex software project when done in the right order. You create an OAuth client in the correct data center, connect the credential in n8n using an integration user, and use the Zoho CRM node for workflows from n8n to Zoho and the combination of Workflow Rules and webhooks for workflows from Zoho to n8n. Where the built-in node falls short, the HTTP Request node steps in. Error handling and API quota monitoring keep the setup running over the long term.

The best starting point is to pick one task your team does manually every day and automate it end to end. If you'd like to connect your Zoho CRM to your sales, accounting and marketing processes with n8n and work out together which workflows will deliver the fastest return, reach out to us through the [Corner Group contact page](/en/contact). We'll review your current setup and build a custom automation roadmap for you.
