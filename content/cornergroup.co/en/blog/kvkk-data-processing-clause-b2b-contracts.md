---
title: "KVKK Data Processing Clause in B2B Contracts: SME Guide"
description: "How SMEs should handle the data controller vs. processor split, KVKK data processing clauses and CRM vendor addendums in B2B contracts."
date: "2026-12-13"
category: "Guide"
image: "https://images.pexels.com/photos/8111876/pexels-photo-8111876.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "KVKK Data Processing Clause in B2B Contracts: SME Guide"
alt: "b2b-sozlesmede-kvkk-veri-isleme-maddesi"
---

The KVKK data processing clause in a B2B contract applies when one party processes personal data on behalf of the other. It sets out in writing **who is the data controller and who is the data processor, the purpose of the processing and the security measures that apply, who does what in the event of a breach, and what happens to the data when the contract ends**. Under the Personal Data Protection Law No. 6698 (KVKK), the data controller is **jointly and severally liable** with the data processor for data security. If this clause is missing from your contract with your CRM provider, outbound agency or automation partner, a mistake by your supplier becomes your legal risk.

SMEs often postpone this topic with the thought that "the lawyer will handle it." Yet the data processing clause shapes the day-to-day decisions of sales, marketing and operations teams: which CRM you choose, where you source your lead lists, and which server your n8n workflows run on. This guide puts the legal terminology into plain language. It walks you step by step through how an SME should structure a data processing clause, what it needs to include, and the most common mistakes.

> **Note:** This article is for general information purposes only and does not constitute legal advice. Always have a lawyer specialising in KVKK review the final versions of your contracts.

## What exactly does a data processing clause do?

Article 12 of the KVKK requires the data controller to **take technical and administrative measures** to prevent unlawful processing of and access to personal data and to ensure the data is safeguarded. The same article states that if the data is processed on your behalf by another natural or legal person, you are jointly and severally liable with that person for taking these measures.

In practice, this means the following. Say you uploaded your customer list to an email marketing tool and the tool's provider suffered a data leak. In the eyes of the Personal Data Protection Board, the defence "we just bought the software, the problem is theirs" is not enough. You chose that supplier, you transferred data to it, and you were obliged to oversee its security measures.

A data processing clause manages this risk in three ways:

- **It clarifies responsibilities:** Who will process what, and under whose instructions?
- **It grants audit rights:** It puts in writing your right to check the supplier's measures.
- **It creates a right of recourse:** If the supplier's breach exposes you to an administrative fine or damages, it gives you a contractual basis to recover your losses from them.

## Are you the data controller or the data processor?

Before drafting the clause, you need to identify your role correctly. The same company can be the data controller under one contract and the data processor under another.

The **data controller** is the person who determines the purposes and means of processing personal data and is responsible for establishing and managing the data filing system. In other words, it is the party that answers the question "why and how are we processing this data?"

The **data processor** is the person who processes personal data on behalf of the data controller, based on the authority the controller grants. It does not work for its own purposes. It acts on its client's instructions.

### Identifying roles with concrete examples

1. **You use CRM software:** You enter your customer and lead data into HubSpot, Pipedrive or Zoho. You are the data controller, and the software provider is the data processor. When choosing a CRM, these providers' data processing addendums should be among your comparison criteria. We also touch on this aspect in our article on [the criteria to consider when choosing between HubSpot and Pipedrive](/blog/hubspot-vs-pipedrive-smb-decision-guide).
2. **You work with an outbound sales agency:** The agency reaches decision-makers based on your target audience definition and reports the results to you. As a rule, you are the data controller and the agency is the data processor. However, if the agency also uses the same database for other clients for its own purposes, it may become a separate data controller with respect to that data. This distinction should be stated explicitly in the contract.
3. **You are a SaaS company:** Your customers upload their own employee or customer data to your platform. In this case, **you are the data processor**, and you should be prepared for the data processing addendum your customers will ask you to sign.
4. **Accounting or payroll firm:** An external accounting firm that processes your employee data is a typical data processor.
5. **Influencer or agency collaborations:** An agency that collects participant data as part of a campaign takes on a role depending on who determines the purpose of collection. If you are curious about the legal side of influencer collaborations, our article on [advertising disclosure obligations in B2B influencer collaborations](/blog/b2b-influencer-ad-disclosure-guide) is a useful companion read.

Here is a simple test: **"Who made the decision to process this data, and could the other party use it for its own business once the contract ends?"** If the answer is "we did, and no, they couldn't," the other party is most likely a data processor.

## Which B2B contracts must include this clause?

Personal data is any information relating to an identified or identifiable natural person. In a B2B context, many people believe "we work with companies, so there's no personal data involved," but this is wrong. A procurement manager's name, corporate email address, mobile number and LinkedIn profile are all personal data.

The following contracts typically require a data processing clause:

- Subscriptions to CRM, email marketing, sales automation and analytics software
- Outbound sales, lead generation and telesales services
- Digital marketing and social media agency contracts (form data, ad audiences)
- Cloud hosting, server and backup services
- Automation and integration development work (n8n, Zapier, Make workflows)
- Accounting, payroll, human resources and recruitment consultancy
- Outsourced call centre and customer support services
- Event management (attendee registrations)

The automation side is especially easy to overlook. If an n8n workflow moves contact data from your CRM to Google Sheets and from there to an email tool, every link in that chain is a data processing relationship. We covered how your hosting choice affects KVKK compliance in detail in our article [comparing n8n Cloud and self-hosted setups in terms of KVKK and cost](/blog/n8n-cloud-vs-self-hosted-kvkk-cost).

## What elements should a data processing clause contain?

The KVKK does not provide an article-by-article template for a data processing agreement. However, Board decisions, the guidelines the Board has published and established practice indicate that a well-drafted clause should cover the following 12 elements.

### 1. Roles of the parties

The contract should state clearly which party is the data controller and which is the data processor. If there is joint controllership, this should also be specified.

### 2. Subject matter, purpose and duration of processing

Instead of generic wording such as "within the scope of performing the services," state a concrete purpose. For example: "for the purpose of arranging sales meetings with decision-makers in target sectors determined by the data controller."

### 3. Data categories and data subject groups

- **Data categories:** Identity (name and surname), contact details (corporate email, phone), professional information (job title, company), transaction security (IP, log records)
- **Data subject groups:** Employees of prospective customers, representatives of existing customers, supplier employees

If special categories of personal data (health, biometric, trade union membership, etc.) are processed, this should be stated separately and additional measures defined. A typical B2B sales contract should not require special category data. Stating in writing that none will be processed also protects you.

### 4. Obligation to process on instructions

This is the data processor's commitment to process the data only on the data controller's written instructions and only for the purposes set out in the contract. It is the backbone of the clause.

### 5. Confidentiality obligation

The data processor's personnel who access the data should be bound by confidentiality undertakings, and access should be restricted on a "need-to-know" basis.

### 6. Technical and administrative measures

Ask for a concrete list. For example:

- An authorisation matrix and role-based access control
- Multi-factor authentication
- Encryption in transit and at rest
- Keeping access logs and retaining them for a set period
- Regular backups and penetration tests
- Staff training

### 7. Sub-processors

What happens if the data processor delegates part of the work to another company (a sub-processor)? A good clause makes the use of sub-processors subject to **prior written approval**, or at least to notification and a right to object. Ask for an up-to-date list of sub-processors to be shared with you.

### 8. Cross-border transfers

The clause should state which countries the data is hosted in and which legal mechanism the transfer relies on. This topic has become particularly important since the 2024 amendment, and we cover it separately below.

### 9. Data breach notification

Under the Board's principle decision, the data controller must notify the Board within **72 hours** of becoming aware of a breach. For you to meet this deadline, the data processor needs to notify you of the breach **much sooner**. In practice, 24 hours is a commonly used limit. The content of the notification should also be defined: when the breach occurred, the data categories affected, the estimated number of people affected and the measures taken.

### 10. Support with data subject requests

When a person contacts you under Article 11 of the KVKK asking "what data do you process about me?" or "delete my data," you must respond within **30 days** at the latest. If some of the data is held by a supplier, the contract should oblige that supplier to support you within a reasonable time (for example, 5–7 business days).

### 11. Audit rights

This is the data controller's right to audit the data processor's measures or to request an independent audit report (such as an ISO 27001 certificate or a SOC 2 report). Large SaaS providers do not allow on-site audits but do share reports. For an SME, this is a reasonable middle ground.

### 12. Return or destruction of data at the end of the contract

When the contract ends, will the data processor return the data, delete it or destroy it? What will the timeframe be (for example, 30 days)? Will a destruction report be provided? These questions should be answered in writing.

## What has changed in cross-border data transfers since 2024?

This is the topic SMEs struggle with most, because most of the CRM, email and automation tools we use store data on servers abroad.

Law No. 7499 amended Article 9 of the KVKK, and the new rules took effect on **1 June 2024**. The new system sets up a tiered structure:

1. **Adequacy decision:** The Board issues an adequacy decision for the relevant country, sector or international organisation.
2. **Appropriate safeguards:** If there is no adequacy decision, mechanisms such as the **standard contracts** announced by the Board, binding corporate rules, or a written undertaking approved by the Board can be used.
3. **Incidental transfers:** If none of the above applies, the exceptions listed in the law can be used, but only in incidental cases, meaning transfers that are not regular or continuous.

The critical point for SMEs is this: if you regularly transfer data to a CRM or marketing tool abroad, that transfer does not count as "incidental." In that case, the most practical route is usually to use the **standard contract published by the Board**. Once the standard contract is signed, it must be **notified to the Authority within 5 business days**. Failure to notify carries a separate administrative fine.

Keep two practical points in mind:

- **The standard contract cannot be modified.** You must use the Board's text as is. Commercial terms can be set out separately in the main agreement.
- **Global providers' EU GDPR-compliant data processing addendums are not sufficient on their own.** The European Union's Standard Contractual Clauses (SCCs) do not automatically replace the standard contract required under the KVKK. Always ask whether the provider offers a Turkey-specific addendum.

## How do you prepare a data processing clause, step by step?

The seven-step process below is designed so that an SME of 20–50 people can implement it within a few weeks with a single specialist.

1. **Build a supplier inventory.** List every supplier that touches personal data in a single table: software, agencies, consultants, hosting providers. For each one, fill in the columns "which data, which purpose, which country." When the average SME compiles this list, it usually finds far more tools than expected, including tools that were trialled for free and then forgotten.
2. **Identify the roles.** For each supplier, determine the data controller–data processor relationship using the test above.
3. **Set risk priorities.** Start with the suppliers that process the most data, host it abroad and hold special category data. A typical order would be: CRM, email marketing tool, outbound agency, payroll/HR software.
4. **Review existing contracts.** Most large SaaS providers have a ready-made data processing addendum (DPA). Download it and compare it against the 12 elements above. Note any gaps.
5. **Prepare a template clause.** Have your lawyer draft your own standard data processing addendum once, for use with local suppliers and agencies. That way, you don't start from scratch with every new contract.
6. **Choose a mechanism for cross-border transfers.** Sign the standard contract where required and file the notification within 5 business days. Setting a calendar reminder is a simple step that can save you a lot of trouble.
7. **Set up an annual review schedule.** Supplier lists, sub-processors and legislation all change. Update the inventory once a year, and make onboarding new suppliers subject to the rule: "no data is transferred until a data processing addendum is signed."

In multi-brand structures, this process is more complex. The same customer data may flow into different brands' CRMs, and each brand may be a separate legal entity. In this case, data sharing between brands also needs to be governed by contract. Our article on [centralised CRM and data integrity strategies for multi-brand holding companies](https://cornergroup.co/blog/cok-markali-holdinglerde-merkezi-crm-stratejileri-veri-butunlugu-rehberi) can guide you as you set up this structure.

## What does a sample data processing clause look like?

The text below is a **starting draft** for an outbound sales services agreement. Have your lawyer adapt it to your situation before using it.

> **Clause X – Protection of Personal Data**
>
> **X.1.** The Parties acknowledge that, with respect to the personal data to be processed under this Agreement, the Client acts as the data controller and the Service Provider acts as the data processor.
>
> **X.2.** The Service Provider shall process personal data solely for the purposes specified in Annex 1 and in accordance with the Client's written instructions, and shall not use the data for its own purposes or those of third parties.
>
> **X.3.** The categories of data to be processed are limited to identity, contact and professional information, and no special categories of personal data shall be processed.
>
> **X.4.** The Service Provider undertakes to implement the technical and administrative measures listed in Annex 2 in accordance with Article 12 of Law No. 6698.
>
> **X.5.** The Service Provider shall not engage any sub-processor without the Client's prior written approval. The obligations set out in this clause shall be imposed in the same manner on any approved sub-processors.
>
> **X.6.** Should the Service Provider become aware that personal data has been unlawfully obtained or made accessible to third parties, it shall notify the Client in writing within 24 hours at the latest.
>
> **X.7.** The Service Provider shall provide the Client with the necessary support within 5 business days of a request for responding to data subject applications under Article 11 of the Law.
>
> **X.8.** Upon termination of the Agreement for any reason, the Service Provider shall return the personal data to the Client within 30 days, delete it from its own systems and confirm this in writing.
>
> **X.9.** Any administrative fines and damages incurred by the Client as a result of the Service Provider's breach of this clause may be recovered from the Service Provider.

You will notice that details such as purposes, technical measures and sub-processors have been left to the annexes. This structure makes it easier to update the annexes without amending the main agreement.

## What should you watch out for in outbound and lead generation work?

The scenario sales and marketing teams encounter most often is externally sourced lead data. There are two separate relationships here:

- **Your relationship with the data provider:** When you obtain lists from platforms that offer B2B contact data, ask on what legal basis the data was collected and how the data subjects were informed. For example, if you use a prospecting platform such as [Apollo.io](https://get.apollo.io/679irkzm35ya), review its terms of use and data processing addendum, and clarify which country the data is stored in and which cross-border transfer mechanism applies.
- **Your relationship with the service provider:** If you outsource outbound work to an agency, the contract should distinguish whether the agency uses its own database or collects data on your behalf. For example, when working with a team like [SAAS Corner, which provides outbound sales and lead generation services to B2B SaaS companies](https://saascorner.co), agreeing upfront on roles, data flows and what happens to the data at the end of the contract protects both parties.

In addition, sending commercial electronic messages to corporate email addresses is governed not only by the KVKK but also by Law No. 6563 on the Regulation of Electronic Commerce and the İYS (Message Management System) rules. The consent regime differs for messages sent to tradespeople and merchants, so clarify this distinction with your legal advisor as well.

## What are the most common mistakes SMEs make?

1. **Assuming "we're B2B, so we don't process personal data."** Corporate contact details are personal data too.
2. **Treating a global provider's DPA as sufficient.** GDPR compliance does not automatically satisfy the cross-border transfer obligations under the KVKK.
3. **Signing the standard contract and forgetting the notification.** Missing the 5-business-day deadline creates a separate risk of sanctions.
4. **Leaving the breach notification deadline vague.** Wording such as "within a reasonable time" jeopardises the 72-hour deadline for notifying the Board.
5. **Not asking about sub-processors.** The email tool, CRM or freelancers your agency uses are also part of the chain.
6. **Not addressing the end of the contract.** When a partnership ends, your customer list may stay with your former agency for years.
7. **Forgetting automation workflows.** If you don't document which services an n8n workflow moves data to, your inventory will be incomplete. When setting up [CRM data synchronisation and reporting automation with n8n](https://cornergroup.co/blog/n8n-ile-crm-veri-senkronizasyonu-ve-raporlama-otomasyonu-rehberi), documenting which data each node sends where improves both KVKK compliance and ease of maintenance.
8. **Treating it as a one-off task.** Suppliers, tools and legislation change. Without an annual review, the documentation quickly goes out of date.

## How much does it cost? How much effort does it take?

The cost of preparing a data processing clause depends on the size of the company, the number of suppliers and how much data is transferred abroad. Rather than giving figures, it is more accurate to show where the effort is concentrated:

- **Building the inventory:** This can be done by your internal team. For an SME with 10–20 suppliers, setting aside a few business days is usually enough.
- **Template clause and annexes:** These are prepared once with a lawyer's support and then reused again and again. This is the most efficient investment.
- **Cross-border transfers:** The standard contract text is prepared by the Board, so you don't need to draft anything. However, managing the signing process with each supplier and filing the notifications requires follow-up.
- **Annual maintenance:** If the inventory is kept up to date, a review of a few hours a year is enough.

Weigh this cost against the risk of sanctions. The administrative fines for breaching data security obligations under the KVKK are increased each year by the revaluation rate and can reach significant amounts for an SME. Add the reputational damage and the risk of being eliminated in corporate clients' supplier audits, and building a proper data processing framework is clearly the more economical choice. What's more, for SMEs selling to large corporate clients, a solid data processing addendum also acts as a **trust signal** that speeds up the procurement process.

## Frequently asked questions

### Should the data processing clause be in the main agreement or in a separate annex?

Both approaches are valid. In practice, a short reference clause is placed in the main agreement and the details are set out in a separate "Data Processing Addendum." This structure makes it easier to update the addendum when technical measures or the sub-processor list change, without re-signing the main agreement.

### Is using a CRM with servers abroad a breach of the KVKK?

No, not in itself. However, the transfer must rely on one of the mechanisms in Article 9 of the KVKK. If there is no adequacy decision, the most practical route is usually to sign the Board's standard contract and notify the Authority within 5 business days. Asking the provider before you buy whether it offers a Turkey-specific solution will make things easier.

### What should we do if the other party refuses to sign our data processing addendum?

Large global providers usually impose their own standard addendums and are not open to negotiation. In that case, compare their addendum against the 12 core elements, document the remaining risks and, if necessary, consider alternative providers. With local agencies and consultants, the safest approach is not to transfer personal data to any supplier that refuses to sign a data processing addendum.

### Do we need to do anything as a data processor?

Yes. If you are a SaaS or service company that processes your customers' data, have your own standard data processing addendum, sub-processor list and technical measures documentation ready. Corporate clients request these documents during supplier assessments, and having them ready noticeably shortens the sales cycle.

## Conclusion

The KVKK data processing clause in B2B contracts is not just a matter for the legal department. Sales, marketing and operations teams need to take ownership of it too. A solid starting point for SMEs to bring this risk under control includes four steps: identifying roles correctly, creating a template that covers the 12 core elements, structuring cross-border transfers according to the post-2024 rules, and updating the supplier inventory once a year.

Whether you are building your CRM infrastructure, designing your outbound processes or rolling out your n8n automations, getting the data flow right from the start prevents most problems down the line. If you'd like to approach your sales and marketing operations from both a growth and a data compliance perspective, [get in touch with the Corner Group team](/en/contact), and let's map out the right roadmap for your needs together.
