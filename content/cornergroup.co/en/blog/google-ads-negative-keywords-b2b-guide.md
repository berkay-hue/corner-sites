---
title: "Google Ads Negative Keywords: A B2B Guide"
description: "How do you stop wasted clicks in B2B Google Ads? A step-by-step guide to building a negative keyword list, with practical examples."
date: "2026-12-27"
category: "Guide"
image: "https://images.pexels.com/photos/7779772/pexels-photo-7779772.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Google Ads Negative Keywords: A B2B Guide"
alt: "google-ads-negatif-anahtar-kelime-b2b-rehberi"
---

In Google Ads, negative keywords are the filter that determines which searches your ad will **not be shown** for. In B2B companies, most wasted budget comes from ads shown to the wrong people. The main culprits are job seekers, students, individual users looking for free tools and existing customers searching for your login page. A well-built negative keyword structure cuts off this traffic. With the same budget, you get fewer leads, but they're the ones your sales team actually wants to talk to.

In this guide, we cover how negative match types work, the pitfalls created by the agglutinative structure of Turkish and a ready-made starter list for B2B. We then walk you step by step through analyzing the search terms report on a regular basis, connecting CRM data to the process and automating the work with n8n and AI.

## What are negative keywords, and why are they so critical in B2B?

In Google Ads, positive keywords tell Google **where you want your ad to appear**, while negative keywords tell it **where it shouldn't appear**. For example, if you're bidding on "CRM software", Google may also show your ad for searches like "free CRM software", "CRM software job posting" or "what is CRM software homework". When you add "free", "job posting" and "homework" as negatives, these searches are filtered out.

In B2C, an irrelevant click usually costs you just a few liras. In B2B, the situation is different:

- **Click costs are high.** In categories such as software, consulting and industrial products, cost per click is often above B2C averages. Every wasted click costs more.
- **The target audience is narrow.** Only a limited number of people make the purchasing decision. Irrelevant traffic eats up the budget meant to reach this narrow audience.
- **The sales cycle is long.** Bad leads aren't weeded out right away. They fill out a form, take up space on an SDR's calendar and are only identified as unqualified after several touchpoints. The real cost shows up in your sales team's time, not in the ads dashboard.
- **Smart bidding strategies learn from the wrong signals.** Strategies like "Maximize conversions" count a form submission as a success. The more students and job seekers fill out forms, the more the algorithm learns to bring in students and job seekers.

In short, negative keywords in B2B aren't a "cleanup" task. They are **the core control mechanism for lead quality**.

## How do negative match types work?

Negative keywords also come in three match types. However, they differ from positive keywords in one important way: **negative keywords don't automatically expand to close variants, synonyms or misspellings.** For the most part, they block exactly what you type.

### Negative broad match

Example: `free crm`

If **both words appear in the search in any order**, the ad won't be shown.

- "crm free trial" → blocked
- "free sales tracking software" → not blocked (because "crm" isn't present)

Single-word negatives (e.g., `internship`) are most often used with this match type. They cut off every search containing that word.

### Negative phrase match

Example: `"what is crm"`

The search is blocked if the words appear **in this order and next to each other**.

- "what is crm and what does it do" → blocked
- "what exactly is crm" → not blocked

It's ideal for expressions that are harmless on their own but change the intent when used together.

### Negative exact match

Example: `[crm]`

The search is blocked only if it is **exactly** this phrase.

- "crm" → blocked
- "crm software pricing" → not blocked

Use it when you want to cut off very generic, single-word searches with unclear intent while leaving long-tail variations open.

## Special pitfalls of negative keywords in Turkish

Directly translating negative keyword lists from English-language sources leaves serious gaps in Turkish. The reason is that Turkish is an agglutinative language.

**Suffixes behave like separate words.** Adding `ilan` (posting) as a negative won't always block searches for "ilanı", "ilanları" or "ilanlarında". Because negative keywords don't expand to close variants, you also need to add the inflected forms of critical words:

- staj, stajı, stajyer, stajyerlik (internship, intern)
- ilan, ilanı, ilanları (posting, postings)
- maaş, maaşı, maaşları (salary, salaries)
- eleman, elemanı, eleman arıyor (staff, hiring)
- kariyer, kariyeri (career)

**The Turkish character problem.** Users often search with an English keyboard. If you've blocked "ücretsiz" (free), add "ucretsiz" as well. The same applies to "bedava" (free), "öğrenci/ogrenci" (student), "ödev/odev" (homework) and "iş ilanı/is ilani" (job posting).

**Joined and separate spellings.** Check for different spellings such as "crack" and "craklı" (cracked), "pdf" and "pdf indir" (pdf download), and "e-kitap" and "ekitap" (e-book).

**Mixed-language searches.** B2B users search by mixing Turkish and English: "crm free", "sales software job", "hubspot certification". At a minimum, add basic English equivalents such as "free", "job", "jobs", "career", "salary", "intern", "course" and "certification" to your negative list.

## Starter negative keyword list for B2B

The categories below work for most B2B accounts. However, don't add any of them blindly. For example, if you sell training, blocking the word "eğitim" (training) means blocking your own customers.

### 1. Job and career searches

iş ilanı (job posting), kariyer (career), maaş (salary), staj (internship), stajyer (intern), eleman (staff), işe alım (recruitment), mülakat (interview), mülakat soruları (interview questions), cv, özgeçmiş (résumé), pozisyon (position), part time, job, career, salary

For example, without this list, a consulting firm bidding on "satış danışmanı" (sales consultant) will spend budget on searches for "satış danışmanı iş ilanı" (sales consultant job posting).

### 2. People looking for free or pirated software

ücretsiz, ucretsiz (free), bedava (free), free, crack, crackli (cracked), full indir (full download), apk, torrent, keygen, lisans kırma (license cracking)

Note: If you're a SaaS company offering a free trial, the phrase "ücretsiz deneme" (free trial) may be valuable to you. In that case, instead of the broad match `ücretsiz`, add only specific combinations (`"ücretsiz indir"` (free download), `"bedava crack"` (free crack)) as negatives.

### 3. Educational and academic searches

ödev (homework), tez (thesis), proje ödevi (project assignment), makale (article), pdf, slayt (slides), sunum indir (download presentation), ders notu (lecture notes), nedir ödev (what is homework), üniversite (university), sınav (exam), kpss (Turkish civil service exam), sertifika programı (certificate program), kurs (course), udemy

### 4. Signals of individual and small-scale use

kişisel (personal), bireysel (individual), evde (at home), ev için (for home), öğrenci için (for students), telefon için (for phone), android, iphone uygulaması (iPhone app) (if you don't have a mobile app)

### 5. Existing customer and support searches

giriş (sign in), login, şifre (password), şifremi unuttum (forgot my password), müşteri hizmetleri (customer service), destek hattı (support line), iptal (cancel), abonelik iptali (cancel subscription), fatura (invoice)

This category is often overlooked. Someone searching for your brand name together with "giriş" (login) is already your customer. Showing them an ad means paying for a click you would have received for free through the organic result.

### 6. Areas you don't serve

Region (if you only serve Turkey, the names of other countries and cities), industry (verticals you don't serve) and product type (if you don't offer on-premise, phrases such as "kurulum dosyası" (installation file) and "sunucuya kurulum" (server installation)).

### 7. Competitor brands (a strategic decision)

Adding competitor brands as negatives or bidding on them with a separate campaign should be a deliberate decision. If you run a separate competitor campaign, **add competitor names as negatives in your general campaigns**. This keeps budget control and reporting clear.

## Step by step: how to do negative keyword work

### 1. Build a preliminary list before the campaign launches

Select the categories above that fit your business and create a **shared negative keyword list**. In Google Ads, you can create a list in the shared library section under the Tools menu and link it to multiple campaigns. That way, a single update is reflected across all campaigns at once.

### 2. Review the search terms report regularly

The real work begins after the campaign goes live. The search terms report lists the searches your ad was actually shown for. The recommended cadence is:

- **First 2-4 weeks:** 2-3 times a week
- **Once the campaign has stabilized:** once a week
- **In mature accounts:** every two weeks, with an additional check after major changes

### 3. Classify terms by intent

Put each term into one of these four groups:

1. **High purchase intent:** "crm pricing for smbs", "sales automation software quote". Add these terms as positive keywords.
2. **Research stage:** "how to choose a crm". Depending on the situation, these terms can be directed to a separate campaign or to your content strategy.
3. **Irrelevant:** "crm job posting". Add them as negatives immediately.
4. **Unclear:** If there isn't enough data, wait and monitor.

### 4. Add them at the right level with the right match type

Block **the root of the problem**, not just a single term. Adding "crm software job listing istanbul" as an exact match only cuts off that one search. Instead, adding the words `listing` and `listings` to the account-level list as broad match cuts off all similar searches.

### 5. Check for conflicts

Check whether the negative keyword you've just added blocks any of your positive keywords. Google Ads shows warnings for some conflicts, but it doesn't catch every case. For example, if you've added `pdf` as a negative and you sell "pdf signature software", you've blocked your own product.

### 6. Log your changes

Keep a simple spreadsheet: date, keyword added, match type, level, rationale. A few months later, when performance drops, this log is the first place to look.

### 7. Measure the impact

2-4 weeks after the change, compare click-through rate, conversion rate, cost per lead and, most importantly, **the qualified lead rate in your CRM**.

## Account, campaign and ad group level: which one should you use and when?

- **Account level or shared list:** Use it for terms you don't want in any campaign (job postings, cracks, homework, etc.). You set it up once, and all campaigns are protected.
- **Campaign level:** Use it for terms that fall outside the scope of a specific campaign. For example, adding "CRM" as a negative in an "Accounting Software" campaign prevents the two campaigns from taking each other's traffic.
- **Ad group level:** Use it for traffic sculpting. If you have a "Pricing" ad group, adding `pricing` as a negative in your general ad group ensures these searches go to the price-focused ad.

**Practical example:** Picture a company that sells both CRM and marketing automation. In the "CRM" campaign, `marketing automation` is added as a negative, and in the "Marketing Automation" campaign, `crm` is added as a negative, both in phrase match. This way, every search goes to the right ad, the right landing page and the right bidding logic.

## Do negatives still matter in the era of Performance Max and smart bidding?

Yes, even more so. As automation increases, your signals determine what the algorithm counts as "success". Support for negative keywords in Performance Max campaigns was limited for a long time. Google has started offering new controls in this area, most notably account-level negatives. Since these features are updated frequently, check the current status in your account. The general principles are:

- If you use Performance Max, make sure to set up your **account-level negative list**.
- If you don't want brand searches to shift to Performance Max, consider the brand exclusion settings.
- In search campaigns running on broad match and smart bidding, the negative list sets the boundaries of the algorithm's exploration space. If you use broad match, you need to check the search terms report **more often**.

An important note: If smart bidding is learning from the "form submitted" signal, negative keywords alone aren't enough. Sending the algorithm deeper conversion signals from your CRM, such as **qualified lead** or **opportunity created**, multiplies the impact of your negative keyword work.

## How do you feed negative keywords with CRM data?

A search term that looks good in the ads dashboard may be producing no results at all for your sales team. The real negative keyword opportunities are often hidden in your CRM.

### Connect each lead to its search term

You need two things for this:

1. **Source tracking with GCLID or UTM.** Pass campaign, ad group and, if possible, keyword information through to your form submissions. We explain this setup step by step in our [guide to lead source tracking with UTM parameters](/blog/utm-parameters-lead-source-tracking-sme-guide).
2. **A qualification field in your CRM.** In HubSpot, Pipedrive or Zoho, keep fields for each lead marking it "qualified / unqualified" along with the reason for disqualification (no budget, student, job seeker, wrong country, competitor).

### Run the analysis

Example scenario: Imagine you're reviewing CRM data by keyword for a campaign that brings in 200 leads a month. You may find that most leads from the keyword "sales tracking program" are one-person businesses, while those from "sales tracking software for teams" progress to the demo stage far more often. In that case, it may make sense to add negatives such as `individual`, `sole proprietor` and `one-person` to the first keyword, or even pause it entirely.

When doing this analysis, look at **cost per qualified lead**, not the CPL in the ads dashboard. We explain the logic behind the calculation in detail in our article [How to calculate B2B cost per lead (CPL)](/blog/how-to-calculate-b2b-cost-per-lead-cpl). Low-CPL but unqualified traffic is always more expensive than high-CPL traffic that turns into sales.

### Involve your sales team in the process

SDRs and sales reps know best which leads are a "waste of time". Adding a 5-minute "unqualified leads from ads" item to your weekly sales meeting can be the most productive source of negative keyword ideas. For the overall structure of that meeting, take a look at our [guide to running a weekly pipeline meeting](/blog/weekly-pipeline-meeting-guide).

## Automating search term analysis with n8n and AI

For teams with growing monthly budgets that manage multiple brands, the search terms report can run to thousands of rows. At that point, manual review is both exhausting and error-prone. You can set up the process with a simple n8n automation like this:

1. **Schedule trigger:** Runs every Monday morning.
2. **Data retrieval:** The last 7 days of search terms are pulled via the Google Ads API, along with impressions, clicks, cost and conversions. If you'd rather not set up API access, a report exported to Google Sheets using Google Ads' scheduled report feature can also serve as the source.
3. **Rule-based pre-filter:** New terms are scanned for the patterns in your existing negative list and their inflected forms. Terms that should already be blocked but have slipped through are flagged.
4. **AI classification:** The remaining terms are sent to a language model. In the prompt, clearly define your business, your ideal customer profile and the four intent categories. For each term, the model returns a category, a suggested negative keyword and a match type.
5. **Threshold filter:** Only terms that have exceeded a certain spend without generating conversions make it onto the suggestion list. This filters out low-volume noise.
6. **Human approval:** Suggestions are sent to Slack or by email as a table. A marketing specialist approves them.
7. **Implementation:** Approved keywords are added to the shared list via the API or a bulk upload file and recorded in the log spreadsheet.

**Critical rule:** Don't let AI add negative keywords directly without approval. The model might mistake the word "demo" for a "freebie seeker" signal and block it. Yet for B2B SaaS, "demo request" is one of the most valuable searches there is. Automation saves time, but the decision should stay with a human.

## The most common negative keyword mistakes

- **Over-blocking.** Accidentally adding a broad word like `software` as a negative can wipe out a campaign's impressions overnight. If you see a sudden drop in impressions, look at the most recently added negatives first.
- **Using only exact match.** Adding every term one by one as an exact match leaves the hundreds of variations that will show up tomorrow wide open. Find the root word.
- **Forgetting inflected forms.** In Turkish, adding the word `ilan` (posting) isn't enough. "ilanı" and "ilanları" must be added too.
- **Setting up a list and forgetting about it.** Markets, competitors and the language users search with all change. A negative list is a living document.
- **Not managing overlap between campaigns.** If two of your campaigns compete with each other for the same search, reporting breaks down and costs go up.
- **Looking only at ad metrics.** Not every converting term is a good one. Conversions that turn out to be unqualified in your CRM are also negative candidates.
- **Blocking "free" across the board while offering a free trial.** Align your negative list with your product model.

Many of these mistakes are symptoms of a broader lead generation problem. We cover similar patterns holistically in our article [B2B SaaS lead generation mistakes and how to fix them](/blog/b2b-saas-lead-generation-mistakes-solution-guide).

## How much time does negative keyword work take, and what does it cost?

Adding negative keywords is free in Google Ads. The real cost is time. Here's a general framework:

- **Initial setup:** A few hours of work is enough for an initial list tailored to your industry, plus its inflected variations.
- **Routine maintenance:** 30-60 minutes a week for a mid-sized account.
- **Automated setup:** Building the n8n workflow requires a one-time effort. After that, the weekly work comes down to approving suggestions.

Think about the return this way: Suppose that in an account spending 50,000 TL a month, the search terms report shows that 15 percent of the budget is going to clearly irrelevant searches. That's 7,500 TL a month. Blocking that amount and redirecting it to qualified searches means growing the campaign without adding any extra budget. The percentage in your account will be different. But running this calculation with your own data makes the priority of this work clear.

Google Ads is only one lead generation channel in B2B. In niche markets where paid search traffic is limited, a setup supported by outbound sales often delivers more predictable results. If you're looking for support on that side, you can build a pipeline that complements your ad channel with [SAAS Corner, which provides outbound sales and lead generation services for B2B SaaS companies](https://saascorner.co).

## Frequently asked questions

### How many negative keywords should I add in Google Ads?

There's no single right number. Most B2B accounts start with a preliminary list of 50-150 keywords and expand it based on the search terms report. What matters isn't the number but that the keywords are based on real search data and don't conflict with your positive keywords.

### Do negative keywords also block misspellings and plural forms?

No. Unlike positive keywords, negative keywords don't automatically expand to close variants, synonyms or misspellings. This is especially important in Turkish. You need to add "ilan", "ilanı", "ilanları" and their spellings without Turkish characters separately.

### Should I add competitor brands as negative keywords?

If you're not running a competitor campaign and aren't getting conversions from competitor searches, adding them protects your budget. If you have a separate competitor campaign, add competitor names as negatives only in your general campaigns. This way, traffic goes to the right campaign and reporting stays clear.

### How often should I review the search terms report?

A good starting point is 2-3 times a week during the first weeks of a new campaign and once a week for established campaigns. If you've switched to broad match or a new bidding strategy, temporarily increase how often you review during that period.

## Conclusion

Success with Google Ads in B2B is as much about not showing your ad to the wrong people as it is about showing it to the right ones. Using negative match types correctly, closing the suffix and character gaps specific to Turkish, building a solid account-level list and reading search terms alongside lead quality in your CRM turns your budget into a qualified pipeline. n8n and AI speed up this process, but the final decision should always rest with a person who knows your business.

If you want to turn your ad channel into a growth system integrated with CRM, outbound and automation, [get in touch with the Corner Group team](/en/contact). Let's review your account together and map out a roadmap tailored to you.
