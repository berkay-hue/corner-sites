---
title: "n8n Cloud vs Self-Hosted: KVKK and Cost Guide"
description: "Should SMEs run n8n in the cloud or on their own servers? We compare data residency, KVKK risk, monthly cost and setup steps."
date: "2026-12-12"
category: "Automation"
image: "https://images.pexels.com/photos/8171217/pexels-photo-8171217.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "n8n Cloud vs Self-Hosted: KVKK and Cost Guide"
alt: "n8n-cloud-mu-self-hosted-mi-kvkk-maliyet"
---

If you need to keep personal data in Turkey and you have a technical team, **self-hosted n8n** gives you more control. If you want to get started quickly without dealing with infrastructure, **n8n Cloud** usually comes with a lower total cost. The right choice depends less on where the server sits and more on where your workflows send personal data, who can access it and how long it is stored. Under KVKK (Turkey's Personal Data Protection Law), self-hosted is not automatically "safe," and Cloud is not automatically "risky." With either option, a decision made without mapping your data flows is incomplete.

In this guide, we compare the two options in terms of KVKK compliance, real cost (including hidden items), technical requirements and scalability. The goal is to help a B2B company automating its sales, marketing and CRM processes with n8n make a decision it won't regret three months later. Note: This article is for general information only and does not constitute legal advice. For critical data processing decisions, consult a lawyer who specializes in KVKK.

## What is the core difference between n8n Cloud and self-hosted?

Both options use the same workflow engine. Nodes, triggers, expressions and the interface are largely identical. The difference is **whose infrastructure the engine runs on, and who is responsible for it**.

**n8n Cloud** is the hosted service managed by n8n itself. Servers, updates, backups, SSL and scaling are n8n's responsibility. All you do is build your workflows. Pricing is tiered by the number of monthly workflow executions and active workflow limits. n8n counts how many times a workflow runs, not how many steps it contains. A 30-node workflow still counts as a single execution.

**Self-hosted n8n** means running the software on your own server (an on-premises data center, a cloud provider in Turkey or a VPS abroad). The Community Edition requires no license fee. Enterprise features (such as SSO, advanced permissions, environment management and Git-based version control) come with paid self-hosted licenses. Here, the server, database, backups, security patches and outage management are entirely on you.

In short:

- **Cloud:** Less control, less workload, predictable subscription.
- **Self-hosted:** Full control, freedom to choose where your data lives, but operational responsibility and hidden costs.

## Which is better from a KVKK perspective?

The answer is more nuanced than most companies assume. Let's first look at the three KVKK topics that matter for this decision.

### Cross-border data transfers

n8n Cloud is hosted in data centers in the European Union. This means the personal data processed by your workflows leaves Turkey, which counts as a **cross-border transfer** under KVKK.

With amendments that came into force in 2024, Article 9 of KVKK was redrafted. Cross-border transfers now essentially rely on the following mechanisms:

1. **Adequacy decision:** A decision issued by the Board for the country in question. You need to check the Authority's announcements for the current status.
2. **Appropriate safeguards:** The most practical of these are the **standard contracts** published by the Board. Once a standard contract is signed, the Authority must be notified within a set period (the regulation sets this at 5 business days).
3. **Incidental transfers:** Exceptional cases such as explicit consent. These are not a suitable legal basis for regular, recurring business processes.

In practice, this means: if n8n Cloud processes personal data such as a prospect's name, email address or phone number, you need to establish the legal basis for that transfer, complete the contract process and keep records of it. This doesn't make Cloud unusable. But it isn't as simple as "sign up and get started" either.

### The data processor relationship

In both models, you are the **data controller**. In Cloud, n8n acts as a data processor on your behalf. That's why you should review whether a data processing agreement (DPA) is in place, along with security commitments and the list of sub-processors.

In a self-hosted setup, the cloud or hosting company providing the infrastructure may be the data processor. Choosing a provider in Turkey solves the cross-border transfer issue at this layer. Contractual and security obligations, however, still apply.

### The "I self-hosted, so I have no KVKK issues" misconception

This is the mistake we encounter most often in the field. Installing n8n on a server in Istanbul doesn't change where **the services your workflows call** are located. Consider a typical B2B workflow:

1. A lead from a web form arrives in n8n via webhook (server in Turkey).
2. n8n sends the lead to a data provider's API abroad for enrichment.
3. An LLM API generates a personalized first-message draft for the lead.
4. The record is written to HubSpot or Pipedrive.
5. A Slack notification goes to the sales team.

Even with n8n in Turkey, personal data in this workflow travels to at least four different services abroad. From a KVKK perspective, the real question isn't "Where is n8n?" but **"Which stops does the data pass through?"** This becomes especially critical with LLM integrations. We covered the details separately in our article on [the KVKK risks of entering customer data into AI tools](/blog/ai-tools-customer-data-kvkk-risk).

The right approach is to create a **data flow map** before making a decision. For each workflow, record the answers to these questions in a table:

- Which categories of personal data are processed? (name, email, phone, job title, IP, etc.)
- Which services is the data sent to, and in which countries are those services located?
- What is the legal basis for each transfer?
- How long is the data retained within n8n?
- Who can access this data?

### Retention period: the overlooked risk

By default, n8n stores execution history (execution data). This history contains the input and output data of every node. In other words, a lead's email, phone number and even notes sent to an LLM can sit in the n8n database for months.

- **In self-hosted setups**, you can manage this with environment variables. You can enable automatic pruning with `EXECUTIONS_DATA_PRUNE` and set the retention period in hours with `EXECUTIONS_DATA_MAX_AGE`. You can also choose not to save data from successful executions at all.
- **In Cloud**, retention is limited according to your plan. You can still control which executions are saved through the workflow settings.

Given KVKK's principle of "retaining data only for the period stipulated in the relevant legislation or necessary for the purpose for which it is processed," a 7-14 day retention period for debugging is a reasonable starting point for most B2B workflows. Don't forget to document this period in your personal data retention and destruction policy.

## How much does it cost?

Most price comparisons are misleading because they only compare the subscription fee or the server bill. The right comparison is based on **total cost of ownership**. Since n8n's Cloud pricing and plan limits are updated from time to time, check the official pricing page for exact figures. Below, we explain the logic behind the cost items and provide a sample calculation method.

### n8n Cloud cost items

- **Monthly/annual subscription:** Tiered plans based on execution count and feature set. Annual billing usually comes with a discount.
- **Upgrade costs:** When you exceed your execution limit, you have to move to a higher plan. This is where the real cost jump happens.
- **Legal compliance costs:** The standard contract process for cross-border transfers, notification and privacy notice updates. Although this is a one-time workload, it shouldn't be overlooked.

### Self-hosted cost items

- **Server:** For a small-to-medium setup, a server with 2-4 vCPUs and 4-8 GB of RAM is usually sufficient. The monthly cost varies by provider and is generally a minor item.
- **Database:** PostgreSQL is recommended over SQLite in production. If you use a managed database service, that becomes a separate line item.
- **Backup and storage:** Database backups and secure storage of the encryption key file.
- **Human resources:** This is the real cost. Regular time must be set aside for updates, security patches, monitoring, outage response and capacity planning.
- **Enterprise license (optional):** A paid self-hosted license if you need features such as SSO, role-based access or promotion between environments.

### Sample calculation: a 15-person B2B sales team

Assumptions: Approximately 20,000 executions per month, 25 active workflows (lead routing, CRM sync, proposal follow-up, weekly reports).

**Self-hosted scenario:**

- Server + managed PostgreSQL + backup storage: a fixed monthly infrastructure fee (low in most cases)
- Maintenance: An average of **4-8 hours** of DevOps/technical team time per month
- Initial setup: **15-25 hours** (server hardening, reverse proxy, SSL, database, backups, monitoring)

The critical question here is: what does one hour of your technical team's time cost the company? Let's say the hourly cost is 1,000 TRY. In that case, monthly maintenance alone comes to **4,000-8,000 TRY**, and the initial setup to **15,000-25,000 TRY**. Even if the infrastructure bill is small, once you add the human cost, it becomes clear that self-hosted is not "free."

**Cloud scenario:**

- The monthly fee for a plan covering 20,000 executions
- Maintenance: Practically **zero hours**
- Initial setup: Opening an account takes minutes. The legal process, however, may take a few days.

**Break-even point:** As your execution volume grows, Cloud costs rise in tiers. Self-hosted costs, on the other hand, stay largely fixed, since the same server can handle far more executions. As a general rule, self-hosted becomes more economical for companies that reach hundreds of thousands of executions per month and already have a technical team. For companies without a technical team, outsourced maintenance costs largely wipe out this advantage.

### The hidden cost: downtime

Let's say a lead routing workflow crashed on Friday evening and nobody noticed until Monday. The 40 demo requests that came in over the weekend never reached the CRM. If some of those leads went to a competitor, a single outage could cost more than months of server bills. If you choose self-hosted, plan **monitoring and alerting** as an integral part of the setup.

## What does a self-hosted setup require?

If you've decided on self-hosted, don't stop at "I got it running with Docker." Here is the minimum checklist for a production environment:

1. **Use PostgreSQL.** SQLite is fine for testing. In production, it's risky in terms of concurrent load and backups.
2. **Secure the encryption key.** n8n encrypts stored credentials (API keys, OAuth tokens) with `N8N_ENCRYPTION_KEY`. If you lose this key, you'll have to re-enter all credentials. If it leaks, all your integrations are at risk. Store the key in a password manager or a secrets vault.
3. **Set up a reverse proxy and SSL.** Don't expose n8n directly to the internet. Run it behind Nginx, Caddy or Traefik with a valid certificate.
4. **Restrict access.** If possible, place the editor interface behind a VPN or IP restriction. Keep webhook endpoints separate.
5. **Automate backups.** Take daily database backups, store them in a different location and **test restores at least once a month**. An untested backup is not a backup.
6. **Prune execution data.** Configure the retention settings mentioned above on day one of the setup.
7. **Set up monitoring.** Create alerting for server resources, n8n service status and failed executions. With n8n's "Error Workflow" feature, you can automatically notify the team whenever a workflow fails.
8. **Establish an update routine.** n8n releases new versions frequently. Rather than pushing every release straight to production, a balanced approach is to validate and update in a test environment once or twice a month. Don't delay security patches, though.
9. **Plan for queue mode at scale.** As volume grows, you can distribute the load by running n8n in Redis-backed queue mode with separate worker processes. You may not need it at the start, but build your architecture with it in mind.

## Which should you choose in which scenario?

Let's go through some concrete scenarios.

### When n8n Cloud makes sense

- **You have no technical team, or a very small one.** If the sales and marketing team will build the automations themselves, the infrastructure burden can stall the project.
- **You want to run a quick pilot.** Cloud is an ideal testing ground for proving value with a few workflows before deciding.
- **The personal data you process is limited.** For example, if your workflows mostly work with company-level data (company name, industry, website), the risk profile is lower. Workflows heavy on corporate data, such as [lead company verification automation in Turkey](/blog/lead-company-verification-turkey-n8n), are a good example of this group.
- **You already use EU-based SaaS tools.** If your CRM, email infrastructure and communication tools are already abroad, you're already managing cross-border transfer processes. n8n Cloud simply becomes another item in that setup.

### When self-hosted makes sense

- **Your industry is sensitive.** In fields such as healthcare, finance and insurance, or where special categories of personal data are processed, controlling where data resides is a significant advantage.
- **Your customer contracts require local hosting.** Requirements to keep data in Turkey are appearing more and more often in contracts with enterprise customers.
- **Your volume is high.** For organizations serving many brands and teams and reaching hundreds of thousands of executions per month, the cost advantage becomes clear.
- **You need access to internal systems.** If you need to integrate with an on-premises ERP, local databases or services not exposed to the internet, running n8n on the same network makes things much easier.

### The hybrid approach

For many companies, the most sensible answer is to use both together. For example:

- **Cloud:** Social media content planning, weekly reports, marketing workflows that don't contain personal data
- **Self-hosted:** CRM sync, lead routing, workflows that process customer contact data

This approach works especially well for organizations managing multiple brands under one roof. Each brand may have a different risk profile and volume. We detailed the automation architecture for such structures in our article on [marketing automation with n8n in multi-brand holding companies](https://cornergroup.co/blog/coklu-markali-holdinglerde-n8n-ile-pazarlama-otomasyonu-rehberi).

## A 6-step decision process

Instead of making the decision in a single meeting based on gut feeling, follow these steps:

1. **Build a workflow inventory.** List the first 10-20 workflows you plan to build. For each one, note the trigger, the services used and the estimated monthly execution count.
2. **Classify your data.** Sort each workflow into three groups: no personal data, standard personal data (business email, full name, job title), sensitive data.
3. **Draw a data flow map.** For every workflow containing personal data, note all the services the data passes through and their locations. At this step, most companies realize that n8n's location is only a small part of the overall risk.
4. **Assess your technical capacity honestly.** If you can't name a specific person in answer to "Who will respond if the server crashes at 2 a.m.?", you're not ready for self-hosted. Or you need to budget for external support.
5. **Build a 12-month cost projection.** Base it on your estimated volume 12 months from now, not today's. Calculate which plan you'd move up to in Cloud, and how many hours of maintenance self-hosted would require.
6. **Validate with a pilot.** Run 3-5 critical workflows in your chosen model for 30 days. Measure downtime, performance and team satisfaction, then scale.

## What to watch out for when migrating

Your first choice doesn't have to be your final one. Many companies start with Cloud and move to self-hosted as volume or compliance requirements grow. To make that transition easier, keep the following in mind from the start:

- **Export your workflows as JSON regularly.** n8n workflows are portable in JSON format. Versioning them in a Git repository provides both a backup and an easier migration path.
- **Credentials aren't migrated; they're re-entered.** API keys and OAuth connections don't transfer automatically between environments. Allow time in your migration plan to re-authorize each integration.
- **Webhook URLs change.** Forms, CRMs and third-party services will keep sending data to the old webhook address. Keep these addresses in an inventory and update them one by one on migration day.
- **Plan a parallel run period.** Monitor critical workflows in both environments for a few days, then shut down the old one.

Workflows where data flows continuously between two systems, such as CRM sync, require extra care during migration. To reduce the risk of duplicate records and data loss, you can draw on the deduplication and error-handling recommendations in our article on [CRM data sync and reporting automation with n8n](https://cornergroup.co/blog/n8n-ile-crm-veri-senkronizasyonu-ve-raporlama-otomasyonu-rehberi).

## Whichever model you choose: KVKK compliance checklist

Regardless of your hosting choice, every n8n setup that processes personal data should take the following steps:

- **Data minimization:** Only bring the fields you truly need into the workflow. If a lead scoring workflow doesn't need a phone number, strip that field out at the start of the workflow.
- **Masking and pseudonymization:** In text sent to an LLM, remove or mask identifiers such as names, emails and phone numbers wherever possible.
- **Access control:** Anyone with access to the n8n interface can see stored execution data. Review user roles and access lists regularly.
- **Privacy notice:** Automation tools and cross-border transfers should be reflected in your privacy notice.
- **VERBİS registration:** If you have a registration obligation, keep new processing activities and transfer information up to date.
- **Incident response plan:** There should be a written plan for what to do in the first 72 hours if an API key leaks or unauthorized access is detected.

These controls become even more important in outbound and lead generation processes, since a significant portion of the data processed belongs to people who aren't yet your customers. To design these processes in a KVKK-compliant way, [SAAS Corner's outbound sales and lead generation service for B2B SaaS companies](https://saascorner.co) takes an approach that designs the data flow from the ground up.

## Frequently asked questions

### Is n8n Cloud KVKK-compliant?

It is possible to use n8n Cloud in a KVKK-compliant way, but compliance isn't automatic. Because data is processed on servers in the EU, it counts as a cross-border transfer. A transfer mechanism such as the Board's standard contract must be put in place, the Authority must be notified and the privacy notice must be updated. We recommend validating the process for your specific situation with a lawyer.

### Is self-hosted n8n really free?

The Community Edition has no license fee. However, the server, database, backups and, most importantly, the technical team's time spent on maintenance are real costs. Once even a few hours of monthly maintenance are factored in, self-hosted can end up more expensive than Cloud at low volumes.

### Does installing n8n on a server in Turkey solve the cross-border transfer issue?

It only solves the transfer at the n8n layer. If your workflows send personal data to CRM, LLM, email or data enrichment services abroad, you need to establish a separate legal basis for those transfers. That's why mapping the data flow for each workflow before making a decision is essential.

### Is it difficult to switch from Cloud to self-hosted later?

Since workflows can be exported as JSON and imported into the new environment, migration is a technically manageable process. The time-consuming parts are re-entering credentials and updating webhook addresses across all source systems. If you version your workflows in Git from the start and maintain an integration inventory, migration will go much faster.

## Conclusion

The choice between n8n Cloud and self-hosted is less an infrastructure preference and more a decision about **risk and capacity**. For companies with limited technical teams that want quick results and have a manageable personal data load, Cloud is often the most efficient starting point. For companies that process sensitive data, have local hosting obligations, operate at high volume and have a team that can own the infrastructure, self-hosted offers more control and cost advantages in the long run. For many B2B organizations, the healthiest answer is a hybrid model that separates workflows by risk profile.

Whichever path you choose, base the decision not on the server's location but on every stop the data passes through. Set retention periods from the outset, and calculate cost based not just on the bill but on people's time.

If you'd like to design an n8n architecture for your sales, CRM and marketing processes with KVKK compliance in mind, we can review your existing workflows together. [Get in touch with the Corner Group team](/en/contact), and let's map out the hosting model and roadmap that suit you best.
