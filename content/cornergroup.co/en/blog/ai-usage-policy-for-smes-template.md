---
title: "AI Usage Policy for SMEs: A Template"
description: "How to write an SME AI usage policy that defines which data and limits apply when your team uses AI tools. Includes a KVKK-compliant template."
date: "2026-12-19"
category: "Guide"
image: "https://images.pexels.com/photos/3865639/pexels-photo-3865639.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "AI Usage Policy for SMEs: A Template"
alt: "kobi-icin-yapay-zeka-kullanim-politikasi"
---

An AI usage policy for SMEs is a short internal document that sets out in writing **for which tasks, with which data, with whose approval and within which limits** employees may use tools such as ChatGPT, Gemini and Copilot. A good policy runs no longer than 3-5 pages and gives clear answers to five questions: which tools are approved, which data must never be entered, which outputs must not leave the company without human review, when customers are informed, and what happens if the rules are broken. By filling in the template below, you can have a policy tailored to your company ready within a week.

In many SMEs, AI arrived through employees' own initiative rather than a management decision. A sales rep has ChatGPT draft a proposal email, a marketing specialist prepares a LinkedIn post with Gemini, and the operations team uploads a customer list to an AI tool to get a summary. Most of these are sound moves from a productivity standpoint. But without a shared framework, one person in the company pastes a customer contract into a free chatbot while another doesn't dare use AI at all. In this guide, you'll find why a policy is necessary, a section-by-section fillable template, sample rules by department and a 30-day rollout plan.

## What is an AI usage policy, and does an SME really need one?

An AI usage policy is not a list of prohibitions; it's a roadmap that tells the team, "You can do these things freely, be careful with these, and never do these." In large corporations, such documents can grow into compliance manuals dozens of pages long. In an SME, the goal is not bureaucracy but **fast and safe use**.

To find out whether you need one, ask these three questions:

- Does at least one person on your team use any AI tool in their work?
- Does your company process personal or commercially sensitive data such as customer names, emails, phone numbers, quote amounts or contracts?
- Is any text, image or analysis that goes to your customers, prospects or the public produced with AI assistance?

If you answer "yes" to any of these questions, you need a policy. In reality, almost every B2B SME answers "yes" to all three.

## What can go wrong without a policy?

Instead of abstract risks, let's look at concrete scenarios SMEs frequently run into:

- **Data leakage:** A sales rep uploads a list of 400 trade show visitors, complete with first names, last names, phone numbers and company details, to a free AI tool and asks it to "group these by industry." No one knows whether the tool uses the data for model training or in which country the data is processed. This is a direct risk under KVKK. Our article on [the KVKK risks of entering customer data into AI tools](/blog/ai-tools-customer-data-kvkk-risk), which covers the topic in detail, explains the legal dimension of this scenario.
- **Sending incorrect information to customers:** An AI-generated proposal lists an integration your product doesn't have as "available," and it goes out without anyone checking it.
- **A fragmented brand voice:** Five different employees produce LinkedIn content with five different tools; the company's voice is formal one day, overly casual the next and a generic "AI tone" the day after.
- **Shadow automations:** An employee sets up an automation that connects to the CRM through their own account. When they leave the company, the automation keeps running, but no one knows what it does.
- **Intellectual property ambiguity:** In a campaign run with an agency, no one ever discussed the usage rights for AI-generated visuals.

None of these scenarios stems from bad intent. They all stem from **the absence of rules**.

## Who should write the policy, and how long should it be?

In an SME, the policy owner is usually the founder, general manager or operations lead. The ideal team consists of three people:

1. **Decision-maker:** The founder or general manager. Sets the risk appetite.
2. **Heaviest user:** Usually someone from sales or marketing. Knows the real-world use cases.
3. **Data officer:** The person responsible for KVKK processes, or your external legal counsel.

A clear recommendation on length: **3-5 pages for the main document, with appendices kept separate.** Keep frequently updated parts, such as the approved tools list and the data classification table, as appendices. That way, you won't have to get the entire policy re-approved every time a new tool is added.

## Template: SME AI usage policy (fillable)

You can use the template below by filling in the fields in square brackets for your own company. Under each section, I've explained why it matters and how to fill it in.

### 1. Purpose and scope

**Template text:**

> This policy sets out the rules that employees, interns and external service providers working on behalf of [Company Name] must follow when using AI tools. Our goal is to protect customer data, our trade secrets and our brand reputation while benefiting from the productivity AI provides. The policy covers all AI tools used for company work, whether on company devices or personal devices.

**Note:** The phrase "on personal devices for company work" is critical. An employee writing a customer email from an app on their phone should also fall within scope.

### 2. Definitions

4-5 core definitions are enough to ensure everyone reading the policy understands the same thing:

- **AI tool:** Any software that generates or assists in generating text, images, audio, video, code or analysis (including chat assistants, AI features within the CRM and AI nodes in automation platforms).
- **Approved tool:** A tool listed in Appendix 1 that has been evaluated by the company and has defined terms of use.
- **Personal data:** Any information relating to an identified or identifiable natural person (name, email, phone number, LinkedIn profile, meeting notes, etc.).
- **Confidential business information:** Price lists, margins, quote amounts, contracts, customer lists, product roadmap, financial data.
- **External output:** Any content that reaches a person outside the company or the public.

### 3. Approved tools list (Appendix 1)

This section is the heart of the policy. Telling employees "use these" instead of "don't use anything" reduces hidden use.

| Tool | Account type | Permitted data level | Owner |
|---|---|---|---|
| [E.g. ChatGPT] | [Enterprise/Team account] | [Green + Yellow] | [Full Name] |
| [E.g. CRM's built-in AI] | [Company license] | [Green + Yellow] | [Full Name] |
| [E.g. Image generation tool] | [Company account] | [Green only] | [Full Name] |
| [E.g. n8n AI nodes] | [Company server] | [Approval per workflow] | [Full Name] |

**Two points to watch:**

- There are usually significant differences in data usage between **free and individual accounts** and **enterprise/business accounts**. Many providers commit, in their business plans, not to use the data entered for model training. Check the current terms of use for each tool yourself; don't act on assumptions.
- Your CRM's built-in AI features should also go on this list. Keep in mind that platforms such as HubSpot, Pipedrive and Zoho offer different AI features depending on the plan tier.

### 4. Data classification: the traffic light model

The model that works best for SMEs is sorting data into three colors. Before pasting anything into a tool, the employee simply asks, "What color is this?"

**🟢 Green: Free to use**
- Publicly available information on the company website
- Published blog posts and social media posts
- General industry knowledge, draft texts containing no personal data
- Anonymized examples that cannot be linked to anyone

**🟡 Yellow: Only in approved enterprise tools, and only as much as needed**
- Customer information at the company-name level (without individual names)
- Internal process documents, sales scripts
- Aggregated sales data (e.g. "closing rates by industry in Q2")
- Product documentation

**🔴 Red: Never entered into any AI tool (except with special approval)**
- Personal data: full name, email, phone number, ID number
- Contracts, signed proposals, pricing and margin tables
- Financial statements, salary information
- Passwords, API keys, access credentials
- Special categories of personal data such as health, religion and union membership

**Practical tip:** If you need to work with red data, anonymize it first. Writing "Customer A, logistics sector, mid-sized proposal" instead of "Ahmet Yılmaz, ABC Lojistik, 850,000 TL proposal" meets most analysis needs.

Transferring personal data to servers abroad is a matter that must be assessed separately under KVKK (Law No. 6698). I recommend reviewing this section with your legal counsel.

### 5. Permitted and prohibited use cases

The question employees ask most is "Can I do this?" Concrete examples largely eliminate that question.

**Permitted:**
- Drafting emails, proposals, presentations and social media copy
- Summarizing long documents (while paying attention to the data level)
- Extracting action items from meeting notes (with participant names removed or in an approved tool)
- Compiling publicly available information for competitor analysis
- Having it write Excel formulas, simple code snippets and automation logic
- Working on response scripts for sales objections
- Preparing training materials for new employees

**Prohibited:**
- Uploading customer lists or CRM exports to unapproved tools
- Having AI write a final response that goes directly to a customer and sending it without review
- Producing content that imitates a real person's voice, likeness or identity
- Publishing content containing unverified claims about competitors or individuals
- Using AI as the sole decision-maker in hiring, dismissal or performance evaluation
- Setting up automations that connect to company systems through personal accounts

### 6. Human oversight: "A human signs off"

The policy's most important principle can be summed up in one sentence: **AI drafts, humans decide.**

**Template text:**

> Any AI-generated content that will leave the company is read, verified and owned by at least one employee before it is sent or published. The person sending the content is responsible for its accuracy as if they had written it themselves.

You can scale the level of review according to risk:

- **Low risk** (internal notes, draft idea lists): No review required.
- **Medium risk** (individual sales emails, social media posts): The author's own review is sufficient.
- **High risk** (proposals, contract clauses, press releases, mass email campaigns): Approval from a second person is required.

For example, a 500-person outbound email sequence falls into the high-risk category; a single faulty personalization variable could result in the wrong message being sent to hundreds of prospects.

### 7. Transparency and customer disclosure

There's no need to add a "This text was written with AI" note to the bottom of every AI-assisted email. In some situations, however, transparency matters both ethically and commercially.

**Template text:**

> Where a customer interacts directly with an AI system (chatbot, automated response system, AI-generated audio or video), this is clearly disclosed. If the customer requests it, the option to speak with an employee is provided.

Also check whether your contracts with customers contain any restrictions on processing their data with AI tools. Enterprise customers in particular are increasingly adding clauses on this topic.

### 8. Automations and AI agents

Adding AI steps to automations built with n8n, Make or Zapier has become very easy. Having AI research a company and add a note to the CRM when a lead form comes in, or classify incoming emails, is now a few hours' work. We covered the differences between these tools in our [n8n, Make and Zapier comparison](/blog/n8n-vs-make-vs-zapier-smb-comparison); from a policy standpoint, the following rules are critical:

- Every automation has a designated **owner**, who is recorded in an automation inventory.
- Automations are built with **company accounts**, not personal ones.
- Automations that send messages to customers on their own are tested with at least **20-30 realistic test records** before going live.
- The data fields sent to the AI step are **kept to a minimum**: you don't need a person's phone number to classify a company.
- Every automation is reviewed **every three months**; unused ones are shut down.

Automations that work on CRM data require particular care. In [AI-powered CRM data cleaning and enrichment](https://cornergroup.co/blog/yapay-zeka-ile-crm-verilerini-otomatik-temizleme-ve-zenginlestirme-rehberi) processes, defining in advance which fields will be sent to AI protects both data quality and compliance.

### 9. Intellectual property and brand voice

**Template text:**

> AI-generated content is not published until it has been aligned with the company's brand voice guide. Third-party brands, logos, copyrighted content or images of real people are not used as AI input without permission. A clause on AI use is added to contracts with agencies and freelancers.

A practical suggestion on brand voice: Prepare a one-page "voice guide" for your company (words you use and avoid, form of address, 3-4 sample posts). Store this guide as a saved instruction in your approved AI tool. That way, outputs stay consistent even when five different employees are producing content. Our article on [AI-powered B2B social media content strategies](https://cornergroup.co/blog/yapay-zeka-ile-b2b-sosyal-medya-i-cerik-stratejileri-rehberi) is a good starting point for achieving this consistency on LinkedIn and Instagram. For companies that want to fully outsource content production, [Social Media Corner's B2B LinkedIn and Instagram management](https://socialmediacorner.co) service offers a model that combines AI-assisted production with human editing.

### 10. Violations, reporting and updates

**Template text:**

> If an employee realizes they have accidentally entered red-category data into an AI tool, they report it to [Responsible Person] within [24 hours] at the latest. Timely reports are not subject to disciplinary action; the goal is to remedy the mistake quickly. Deliberate and repeated violations are handled under the company's disciplinary procedure. This policy is reviewed [every 6 months].

The "no penalty for timely reporting" principle is very important. Otherwise, employees will hide their mistakes and you'll learn about the problem far too late.

## What should sample rules look like by department?

The general policy applies to everyone, but different questions come up in each department's day-to-day work. Preparing one-page department appendices to the main policy makes things easier.

### Sales team

- For prospect-specific email drafts, AI is given only **company name, industry, role and publicly available information**; the person's email or phone number is not provided.
- Summarizing call recordings with AI is done only in an approved tool and only for calls where the other party has been informed about the recording.
- Pricing, discount and payment term details in proposals are **always checked against the CRM or price list**, not taken from AI output.
- "Best leads to call" lists suggested by AI are treated as recommendations; final prioritization rests with the rep.

New reps need to learn these rules from day one. I recommend adding the policy to the first week of your [new sales rep's first 90 days](/blog/new-sales-rep-first-90-days-smb-plan) plan.

### Marketing and content team

- Every AI-generated blog post goes through a fact check before publication: figures, names and claims are verified one by one.
- AI-generated visuals do not use real people, customer logos or recognizable brands.
- In influencer collaborations, the creator's use of AI is addressed in the contract.

### Operations and finance

- Invoices, payroll and financial statements are in the red category; they are not entered into AI tools.
- **Sample data** is used instead of real data when having AI write Excel formulas or report templates.

### Management

- Strategic plans, investment talks and M&A matters are processed only in enterprise accounts and in anonymized form.
- Managers set the example by being the first to comply with the policy. In a company where the founder uploads customer lists from a personal account, the policy stays on paper.

## How do you put the policy into practice in 30 days?

Writing the policy is only half the job. The plan below offers a realistic timeline for an SME of 10-50 people.

**Week 1: Map the current situation**
1. Send the team a short, anonymous survey: Which AI tools do you use, and for which tasks?
2. List all active automations and integrations.
3. Identify the account types (free/individual/enterprise) of the tools currently in use.

**Week 2: Write the policy**
1. Fill in the template above.
2. Create the approved tools list; open 1-2 enterprise accounts if needed.
3. Populate the data classification table with examples of your own data types.
4. Have your legal counsel and at least two heavy users review the draft.

**Week 3: Introduce it to the team**
1. Hold a 45-minute meeting: 15 minutes on the rules, 30 minutes on a "what color is this?" exercise with real examples.
2. Get confirmation from every employee that they have read the policy.
3. Share 10-15 approved prompt templates the team can use right away.

**Week 4: Review and refine**
1. Collect questions from the team; clarify any ambiguous parts of the policy.
2. Shut down shadow automations or move them to company accounts.
3. Put the next review date on the calendar.

## How much does it cost?

The direct cost of an AI usage policy is usually low; the real investment is time.

- **Preparation time:** Writing the policy using the template takes 1-2 people a total of 8-15 hours.
- **Legal review:** If you already have legal counsel, it's usually a few hours of work.
- **Training:** Roughly 1 hour per employee (meeting + exercise + reading).
- **Tool costs:** This is the most significant item. Moving from free accounts to enterprise accounts means a monthly subscription fee per user. You don't have to buy a license for every employee; you can start with the 3-5 heaviest users and expand as needed.

When you compare this cost with the legal, commercial and reputational damage a single data breach can cause, the picture is quite clear. What's more, a good policy doesn't so much restrict use as **increase it safely**; when employees know what's permitted, they use AI more confidently and more productively.

## What are the most common mistakes?

- **Banning everything:** A total ban doesn't stop use; it just makes it invisible. Employees keep using AI on their personal phones.
- **Copying a policy found online:** A document written by another company under another country's legislation won't fit your processes.
- **Not updating the tools list:** AI tools change every few months. A policy that doesn't update Appendix 1 every 6 months quickly goes out of date.
- **Forgetting external service providers:** If your agency, freelance designer or outbound sales partner also works with your data, the policy should cover them too. For example, if you outsource lead generation, it's good practice to clarify data processing and AI usage terms at the contract stage when working with [a partner providing outbound sales and lead generation services, such as SAAS Corner](https://saascorner.co).
- **Treating training as a one-off:** New employees start work without hearing about the policy from anyone. Make the policy a standard step in your onboarding process.

## Frequently asked questions

### Is an AI usage policy a legal requirement?

In Turkey, there is currently no general regulation specifically requiring SMEs to "write an AI policy." However, under KVKK you are required to take the necessary technical and administrative measures to protect personal data, and a written usage policy is an important part of those measures. If you work with customers in the European Union, you will also need to assess the regulations there separately.

### Should I allow employees to use free ChatGPT accounts?

They can be permitted only for green-category work, meaning tasks that are public and contain no personal data. For any task involving customer, pricing or internal process information, choose enterprise or business accounts where data is not used for model training. Check the provider's current terms of use to see which conditions apply to which account type.

### How often should the policy be updated?

A review every 6 months is sufficient for the main policy text. Appendices such as the approved tools list, however, should be updated immediately when a new tool is added or when an existing tool's terms of use change. In addition, the policy should be updated with lessons learned whenever a data breach or serious error occurs.

### Does a small team (5-10 people) really need this level of detail?

In small teams, the policy can shrink to 1-2 pages, but three sections must be included: approved tools, the traffic light data classification and the "a human signs off" principle. Because a single misuse can affect the entire company in a small team, the basic rules matter not less, but more than in large companies.

## Conclusion

An AI usage policy exists not to protect your SME from AI, but to **scale AI safely and consistently**. A 3-5 page document that clarifies approved tools, classifies data with the traffic light model, leaves the final decision to a human on all outgoing content and assigns owners to automations eliminates the biggest risks without limiting your team's productivity. Start filling in the template above this week, introduce it to your team within the first month and update it every 6 months.

If you'd like support in setting up AI properly across your sales, CRM, social media and automation processes and fitting your policy into real workflows, [get in touch with the Corner Group team](/en/contact). Let's map out a roadmap tailored to your company's needs together.
