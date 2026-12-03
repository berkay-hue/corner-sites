---
title: "How to Write an AI Usage Policy for Your Sales Team"
description: "Learn how to write a policy that sets the data and boundaries for your sales team's use of AI tools, explained with practical sample clauses."
date: "2026-12-03"
category: "AI"
image: "https://images.pexels.com/photos/39204813/pexels-photo-39204813.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "How to Write an AI Usage Policy for Your Sales Team"
alt: "satis-ekibi-icin-yapay-zeka-kullanim-politikasi"
---

An AI usage policy for a sales team is a short, actionable document that defines **which tools are approved, what data can be entered into those tools, which outputs cannot go to a customer without human approval, and what happens when the rules are broken**. A good policy runs no longer than two to four pages, classifies concrete use cases as "allowed / requires approval / prohibited," and is written in language every sales rep can read and understand in five minutes. The goal is not to ban AI but to make sure the team can use it quickly and safely.

AI is already in use on most B2B sales teams today: SDRs have chat assistants rewrite their cold emails, AEs have call recordings summarized, and sales operations enriches lead lists through automations. The problem is that most of this happens on personal accounts, without anyone knowing, and without a shared set of rules. In this article, we walk through how to write a sales team AI policy from scratch, which sections it should include, and how to roll it out in 30 days, with examples along the way.

## Why does a sales team need its own AI policy?

Your company may already have a general information security policy, but AI use by the sales team carries risks of its own. Sales is the company's public face and the function that handles the heaviest flow of personal data.

The main sales-specific risks are:

- **Personal data leaks:** A rep might paste a 500-person lead list, complete with first and last names, phone numbers and email addresses, into a free AI tool. That creates a direct risk under KVKK, Turkey's personal data protection law. We cover the legal side in detail in our article on [KVKK risks when using AI in sales](/blog/kvkk-risks-ai-in-sales).
- **Exposure of trade secrets:** Price lists, discount margins, customer contracts and pipeline data end up somewhere you can't control once they're entered into the wrong tool.
- **Inaccurate promises:** A proposal written by AI might present a feature the product doesn't have as "available." The customer treats that as a written commitment.
- **Brand reputation:** Hundreds of emails sent at scale with personalization errors (the wrong company name, the wrong job title, a made-up "recent news" item) can quickly damage how your brand is perceived.
- **Inconsistent customer experience:** When every rep produces content with a different tool and in a different tone, the customer receives wildly different messages from the same company.

A general IT policy doesn't anticipate most of these scenarios. A policy written for the sales team, on the other hand, gives direct answers to everyday questions such as "Can I have AI summarize a prospect's LinkedIn profile?"

## How do you assess the current situation before you start writing?

If you write the policy at your desk without knowing what the team actually does, you'll either end up with a document nobody follows or miss the real risks. The first step is a short inventory exercise.

### 1. Run an anonymous usage survey

Send the team an anonymous survey with 5-7 questions. Anonymity matters; otherwise nobody will admit to processing customer data on a personal account. Sample questions:

- Which AI tools do you use for work? (Including personal and company accounts)
- What kinds of information do you enter into these tools? (Email drafts, customer names, call recordings, pricing information, etc.)
- Roughly how many hours a week do you spend on AI-assisted work?
- What are the three tasks where AI saves you the most time?
- Have you ever noticed that an AI output was wrong?

### 2. List your automations and integrations

Working with the sales operations team, map out every AI component connected to your CRM or email infrastructure: workflows running on Zapier, Make or n8n, AI features inside the CRM, call recording tools, and data enrichment services. For each one, answer three questions: "What data goes in, where does it go, and who owns it?"

### 3. Build a risk map

Put the information you've gathered into a simple table: use case, tool used, type of data processed, and risk level (low / medium / high). A ten-person sales team typically surfaces 15-25 different use cases. This list will form the backbone of your policy.

## What are the core sections of the policy?

A good sales AI policy consists of the following seven sections. Keep each one short; you can move the details to appendices or internal wiki pages.

1. **Purpose and scope:** Who the policy covers (SDRs, AEs, sales managers, sales operations, outsourced teams) and which types of tools it applies to.
2. **Approved tools list:** The tools that may be used, the license type they must be used under, and the person responsible.
3. **Data classification:** Which data can be entered into which tool.
4. **Use cases:** Allowed, approval-required and prohibited uses.
5. **Human approval and quality control:** Which outputs must be reviewed before being sent to a customer.
6. **Automations and AI agents:** Additional rules for systems that operate autonomously.
7. **Training, auditing and the violation process:** How the policy will be taught, how compliance will be checked, and what happens in the event of a violation.

Let's now unpack the most critical of these sections one by one.

## Which AI tools should be approved?

The approved tools list is the most frequently consulted part of the policy. When building it, sorting tools into three groups makes the job easier:

- **Enterprise-licensed general-purpose assistants:** The contract must guarantee that data entered under the enterprise plan is not used to train models. Free or personal plans generally don't provide this assurance.
- **Sales-specific tools:** Call recording and summarization tools, email sequencing platforms, data enrichment services, and AI features built into the CRM.
- **Automation platforms:** Tools that connect AI models to workflows.

For each tool, the list should include: the tool's name, license type, permitted data level, the person who "owns" the tool, and the date of the last review. Also define the request process a rep should follow to add a new tool; for example, filling out a form that sales operations and IT review within 5 business days.

To clarify which criteria to apply when evaluating tools, you can attach the framework from our article [6 criteria to consider when choosing an AI tool for sales](/blog/how-to-choose-ai-sales-tool) as an appendix to the policy.

## What data can be entered into AI?

Data classification is the heart of the policy. Rather than having to ask "Can I paste this?" every time, reps need a clear rule they can check. A four-level structure works well for sales teams:

- **Level 1 – Public information:** Information on the company website, press releases, publicly available industry reports, general product overviews. **May be entered into any approved tool.**
- **Level 2 – Internal information with no personal data:** Sales scripts, objection-handling documents, anonymized call notes, general ICP definitions. **May be entered into enterprise-licensed tools.**
- **Level 3 – Personal and customer-specific data:** Prospect and customer names, contact details, call recordings, CRM notes. **May only be entered into explicitly approved tools covered by a data processing agreement.**
- **Level 4 – Sensitive commercial data:** Custom pricing and discount margins, signed contracts, financial statements, M&A information, passwords and API keys. **May not be entered into any general-purpose AI tool.**

A concrete example: while preparing a competitive analysis, an AE can have AI summarize the pricing page on a competitor's website (Level 1). But they cannot analyze the special discounted offer their own company made to that customer using a general-purpose assistant (Level 4). For work that can be done with public data, our article on [B2B competitive analysis with AI](/blog/ai-competitor-analysis-b2b-guide) is a good starting point.

Also add an **anonymization rule**: the way to downgrade Level 3 data to Level 2 is to replace people's and companies' names with labels such as "Customer A" or "Decision-maker 1." That way, a rep can still work through something like a tough negotiation strategy with AI.

## How should use cases be classified?

Talking through real scenarios rather than abstract rules significantly increases adoption of the policy. The "traffic light" model is a practical way to do this.

### Green: allowed

Tasks that can be done with approved tools without any additional permission:

- Drafting general email templates and subject lines
- Researching accounts using publicly available company information
- Preparing cold call scripts and objection responses, and practicing through role-play
- Pulling action items from anonymized call notes
- Editing text for internal presentations and reports

### Yellow: subject to approval or review

Allowed, but requires a specific review step:

- Bulk generation of personalized cold emails: The first 20 emails must be spot-checked by a sales manager. We explain how to set up this process step by step in our guide to [writing cold emails with AI](/blog/how-to-write-cold-emails-with-ai).
- Drafts of proposals and technical documents: These cannot be sent until product, pricing and legal terms have been verified by a person.
- Automatic summarization of call recordings: The other party must be informed about the recording at the start of the call.
- Generating LinkedIn messages and content with AI: Content published from a personal profile must be edited to reflect the rep's own voice.

### Red: prohibited

- Entering Level 4 data into any general-purpose assistant
- Processing customer data on personal accounts
- Using AI-generated references, case studies or customer names without verification
- Imitating a real person's voice or likeness without permission
- Sending messages containing contract, pricing or discount commitments without human review
- Sending automated messages to people who have not given consent to receive commercial communications

Put these three lists on the first page of the policy. Even if ninety percent of the team never reads the rest, they will look at this page.

## Where should human approval be mandatory?

"Have a person check everything" sounds safe but is unworkable; it wipes out all the time AI saves. The right approach is to keep review proportional to risk. Here's a practical framework:

- **Individual review:** Proposals, contract addenda, emails that include pricing, and first messages to C-level executives. Every output is reviewed before it's sent.
- **Sample review:** Bulk outbound emails and automated follow-up messages. For each new sequence, the first 20 messages are checked, followed by 10 random messages every week.
- **Post-hoc audit:** Internal notes, automatic population of CRM fields, call summaries. Quality is monitored through monthly random checks.

The proposal process is one of the areas where human approval matters most. In our article on [preparing sales proposals with AI](/blog/ai-sales-proposal-step-by-step), we give examples of which proposal steps AI can speed up and where a human touch is essential.

Also add a **verification checklist** to the policy. For every AI-assisted piece of content going to a customer, the rep should ask these four questions:

1. Are all the facts in the content (company information, figures, job titles) correct?
2. Does it promise anything our product can't do?
3. Does the tone reflect our brand and my own voice?
4. Is the recipient legally eligible to receive this communication?

## What additional rules are needed for AI agents and automations?

There's a big difference between a rep having a chat assistant draft some copy and a CRM-connected system that classifies replies and sends follow-up emails on its own. In the second case, an error isn't limited to one person's carelessness; it spreads to hundreds of people at once. That's why you should write a separate section for automations and [sales AI agents](/blog/what-is-a-sales-ai-agent).

The rules this section should include:

- **Ownership:** Every automation must have a named owner. Not "Sales operations," but a specific person such as "Ayşe K."
- **Permission boundaries:** What the agent is allowed to do must be written down. For example: "May classify replies and update stages in the CRM; may not send emails containing pricing information."
- **Volume limits:** Set a daily sending cap. A gradual ramp-up, such as 50 emails per day in the first week of a new sequence, is a safe starting point for both reputation and quality control.
- **Emergency stop:** Every automation must have a mechanism for stopping it with a single click, and who is authorized to do so must be defined.
- **Logging:** Logging the decisions the agent makes and the messages it sends is mandatory.
- **Test environment:** A new workflow must be tested with internal team addresses before it goes live to real customers.

If you're looking for strategic support while building your automation architecture, [Corner Group's strategy and automation consulting](https://cornergroup.co), our group's parent company, can also help with governance setups like these.

## Should AI use be disclosed to the customer?

This is a question the policy must answer. Generally accepted practice points in the following direction:

- **No disclosure needed:** Emails and documents where the rep used AI as a writing assistant but personally reviewed and owns the content.
- **Disclosure needed:** Calls that are recorded and analyzed with AI, and situations where the customer is talking to a bot but might believe they're talking to a person (chatbots, automated voice calls).

Set a simple rule: **If the other party assumes they're talking to a person and they're actually talking to an AI, this must be stated clearly.** For call assistants that record conversations, a short disclosure sentence at the start of the call should also become standard. We also cover this topic in our guide on [automating sales call notes with AI](/blog/automate-sales-call-notes-with-ai).

## How do you write and roll out the policy step by step in 30 days?

The plan below is a realistic timeline for a B2B sales team of 5-30 people.

### Week 1: Inventory and stakeholders

- Send out the anonymous survey and collect responses within 3-4 days.
- Map out the list of automations and integrations with sales operations.
- Designate the policy owner (usually the sales operations or RevOps manager).
- Bring one person each from legal/data protection and IT onto the review team.

### Week 2: First draft

- Write a 2-4 page draft covering the seven sections above.
- Build the traffic light list from the real scenarios surfaced in the survey.
- Finalize the approved tools list and data levels.

### Week 3: Feedback and testing

- Share the draft with 2-3 reps (an SDR, an AE and a sales manager). Ask them: "Can you do your job under these rules?"
- Revise any clauses found to be unworkable. An unusable policy is worse than no policy at all, because it encourages hidden usage.
- Get sign-off from legal and IT.

### Week 4: Launch and training

- Hold a 45-minute team session: 15 minutes on the rules, 20 minutes of practice with real scenarios, and 10 minutes of Q&A.
- Publish the policy in a single, accessible location (internal wiki, shared drive).
- Ask every rep to confirm that they have read and understood it.
- Add the policy to new rep onboarding; if you're building a [90-day sales rep onboarding plan](/blog/new-sales-rep-onboarding-plan-90-days), the first week is the ideal place for it.

## Sample policy clauses

Sample clauses you can adapt directly into your draft:

- "The sales team uses only the AI tools listed in the approved tools list in Appendix 1 for business purposes. Personal accounts may not be used to process business data."
- "Level 3 (personal and customer-specific) data may only be entered into tools covered by a data processing agreement. In other tools, this data is used only in anonymized form."
- "No AI output containing pricing, discounts, delivery times or contract terms may be sent to a customer without being verified by the responsible rep."
- "A new automated email sequence may not run at full volume until its first 20 messages have been approved by a sales manager."
- "When call recording and analysis tools are used, the other party is informed at the start of the call."
- "Any employee who notices an error or inappropriate content in an AI output reports it to the policy owner within 24 hours. No sanctions are applied to the employee making the report."
- "This policy is reviewed every 6 months or whenever a new tool is added."

The last two clauses are especially important. Making error reporting penalty-free ensures problems surface early instead of being hidden. The six-month review keeps the policy from falling behind a rapidly changing tool ecosystem.

## How do you measure whether the policy is working?

A policy that is written once and forgotten loses its purpose. Simple indicators you can track:

- **Acknowledgment rate:** The percentage of employees who have read and acknowledged the policy. Target: 100 percent.
- **Shadow usage:** The number of people who report using unapproved tools in the anonymous survey repeated every six months. This number should go down.
- **Quality control findings:** The rate of flawed emails or documents identified in sample reviews.
- **Incident count:** The number of reported AI-related errors and violations, along with time to resolution.
- **Productivity impact:** Metrics such as activity per rep, reply rate and number of meetings, to make sure the policy isn't killing AI usage. To learn how to set up these metrics, check out our [sales team productivity KPI guide](/blog/how-to-measure-sales-team-productivity-kpis).

The last indicator is critical: if productivity drops after the policy is introduced, the rules are too strict, and the team will either slow down or start ignoring the policy.

## What are the most common mistakes?

- **Writing in legalese:** A text reps don't understand won't be followed. Keep sentences short and examples concrete.
- **Banning everything:** A blanket ban pushes the team onto personal accounts and makes the risk invisible.
- **Not updating the tools list:** New tools come out every month. Without a request process, the team will make its own decisions.
- **Leaving automations out of scope:** The greatest damage isn't caused by a single rep but by a workflow running unchecked.
- **Skipping training:** Simply emailing the policy isn't enough; a scenario-based session markedly improves understanding.
- **Leaving it without an owner:** If the policy doesn't have a named owner, nobody will answer when the first question comes in.

## Frequently asked questions

### How long should a sales team AI policy be?

The ideal length is 2-4 pages. The approved tools list, data levels and traffic light scenarios should be in the main text; technical details and longer examples should be moved to appendices. The aim should be for a rep to be able to read the policy in 10 minutes.

### Who should write the policy?

The policy owner is usually the sales operations or RevOps manager. However, the draft should be shaped with input from legal or the data protection officer, IT, and at least two reps from the field. Policies written without feedback from the field usually end up unworkable.

### Should free AI tools be banned entirely?

Rather than banning them entirely, it's more realistic to limit how they're used. Free tools may only be used with public (Level 1) information; enterprise-licensed tools should be mandatory for customer data, internal documents and commercial information.

### How often should the policy be updated?

A regular review should take place at least every six months. In addition, the policy should be revised with an interim update whenever a new tool is approved, a significant automation goes live, or a violation occurs.

## Conclusion

An AI usage policy for a sales team is written not to put the brakes on the team but to speed it up. Once it's clear which tools are approved, which data can go where, which outputs need to pass human review, and what boundaries automations operate within, reps use AI without hesitation and the company is protected from invisible risks. Start with an inventory, write a short, scenario-focused draft, get feedback from the field, and update the policy regularly.

If you want to build your AI-powered sales automations in a secure and scalable way, and bring your existing workflows in line with your policy, the Sales Corner team would be happy to help. [Schedule a call with us](/en/contact) to talk through your needs.
