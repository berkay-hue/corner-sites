---
title: "Excel to CRM Migration: A Step-by-Step Data Guide"
description: "Moving customer and deal lists from Excel to a CRM? Learn how to map columns, clean and deduplicate data, and test your import step by step."
date: "2027-01-01"
category: "Sales Automation"
image: "https://images.pexels.com/photos/6779567/pexels-photo-6779567.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Excel to CRM Migration: Step-by-Step Data Transfer"
alt: "excelden-crmye-gecis-veri-tasima-adim-adim"
---

Moving from Excel to a CRM is more than uploading a file into a new system. A successful data migration means **taking inventory of scattered spreadsheets, cleaning and deduplicating the data, mapping fields to the CRM's data model, validating with a small test import, and then running the full import in the right order**. Cutting this sequence short is the most common reason migrations fail. If you move dirty data into a CRM, you end up with a mess that is more expensive than the one you had before.

In this guide, we walk through the steps a sales team of four or five can follow when moving the Excel files they have relied on for years into a CRM. We also cover a sample field mapping table, pitfalls specific to Turkish-language Excel, how to run a test import, and what to do after the migration so your team doesn't drift back to Excel. If you haven't yet decided which CRM to choose, we recommend reading our [guide to choosing a CRM for B2B sales](/blog/how-to-choose-crm-b2b-sales-sme-guide) first, since your data model is shaped largely by the tool you pick.

## Why does Excel stop being enough at some point?

Excel isn't a bad tool for getting started with sales tracking. It's flexible, everyone knows how to use it, and it comes at no extra cost. But as the team grows and the customer base expands, the same problems keep surfacing:

- **There is no single source of truth.** Files like "Customers_2023_final.xlsx", "Customers_CURRENT_Ahmet.xlsx" and "Quotes_v3.xlsx" all exist at the same time. Nobody knows which one is correct.
- **Relationships can't be built.** Seeing three different contacts at one company, the two quotes sent to that company and the past six months of conversations all linked together in one place is nearly impossible.
- **History gets lost.** A note typed into a cell, such as "Spoke with them, follow up in March," gets overwritten by a new note in April.
- **Automation can't be set up.** Reminders, email sequences and stage-based triggers require a solid data structure.
- **Reporting stays manual.** At the end of every month, someone spends half a day building pivot tables.

The real trigger for switching is usually not the last point but the first two. The CRM conversation starts the day a manager can't get an answer to the question, "Who last spoke with this customer?"

## What should you decide before starting the migration?

Before moving on to the technical steps, you need clarity on three things. Skipping them will force you to backtrack repeatedly during the import.

**1. Scope: What will you migrate?** You don't have to migrate everything. Records with no contact in the past two years, no email address, or belonging to companies that have shut down will clutter your CRM. Set a clear rule, for example: "Records with an interaction in the last 24 months or an active quote will be migrated; the rest will stay in an archive file."

**2. Ownership: Who makes the decisions?** Appoint a data owner. This is usually someone responsible for sales operations or the sales manager. They have the final say on questions like "Should we migrate this field?" or "Are these two records the same company?"

**3. Cutoff date: When will Excel be retired?** The most dangerous period of a migration is the weeks when Excel and the CRM are used in parallel. Set this period in advance and keep it short.

If you're wondering why these decisions are so critical, you'll find similar patterns in our article on [why sales automation projects fail](/blog/why-sales-automation-projects-fail). Most of the problems are organizational, not technical.

## Step 1: Build a data inventory

The first task is to list everywhere your sales data lives. Don't stop at the "main customer file." The following sources typically turn up:

- Main customer/company list
- Reps' personal tracking files
- Quote and pricing tracking sheets
- Business card lists collected at trade shows and events
- Contact lists in email clients
- Customer account lists exported from accounting or ERP

Prepare a simple inventory table for each file:

| File | Owner | Row count | Last updated | Content type | Migrate? |
|---|---|---|---|---|---|
| Customers_main.xlsx | Sales manager | 3,200 | Last week | Company + contact | Yes |
| Tracking_Ahmet.xlsx | Ahmet | 850 | Yesterday | Deal + note | Yes |
| Tradeshow_list.xlsx | Marketing | 1,400 | 8 months ago | Contact | Partially |
| Quotes_v3.xlsx | Sales manager | 620 | Last month | Quote | Yes |

**Example scenario:** Consider a company that sells industrial equipment and has five sales reps. The inventory reveals roughly 8,400 rows spread across six different files. At first glance it looks like 8,400 records need to be migrated, but after the cleanup steps below, that number will be much lower.

## Step 2: Understand and design the CRM's data model

In Excel, everything sits in a single row: company name, contact name, phone, quote amount, latest note. A CRM, on the other hand, splits data into interconnected **objects**. In most B2B CRMs, the core structure looks like this:

- **Company (Account/Company):** Company name, domain, industry, city, employee count
- **Contact:** First name, last name, job title, email, phone. Linked to a company.
- **Deal (Deal/Opportunity):** Quote amount, stage, expected close date, owning rep. Linked to a company and one or more contacts.
- **Activity:** Call, email, meeting, note. Linked to a contact, company or deal.

If you start the import without grasping this distinction, you'll run into a classic mistake: because there are four contacts from the same company, the CRM ends up with four separate "ABC Makina" company records.

Answer the following questions during the design phase:

1. Can a contact be linked to more than one company at a time? (Usually not; a single primary company is enough.)
2. Which stages will deals go through?
3. Which fields will be required? (For example, amount and close date are required on deals.)
4. Which fields will be dropdowns (picklists)? Fields such as industry, source and loss reason should be dropdowns, not free text.

The last point is crucial. In Excel, the "Industry" column might contain "Automotive", "automotive", "Automotive Supplier", "AUTOMOTIVE" and "auto" all at once. If these aren't consolidated into a single value in the CRM, you won't be able to report by industry.

## Step 3: Clean and deduplicate the data

This is the most time-consuming step of the migration, but also the one that delivers the most value. The rule is simple: **Do the cleanup in Excel, not in the CRM.** Bulk corrections after the data is in the CRM are difficult and risk breaking related records.

### Standardization

- **Spaces:** Remove unnecessary leading and trailing spaces with `=KIRP(A2)`. Invisible spaces are the sneakiest problem that breaks deduplication.
- **Capitalization:** Convert email addresses to lowercase with `=KÜÇÜKHARF(C2)`. For first and last names, you can use `=YAZIM.DÜZENİ(B2)`. However, always check the "İ/i" and "I/ı" conversions by eye.
- **Phone numbers:** Convert varying formats such as "0532 123 45 67", "5321234567" and "+90 (532) 123-4567" into a single format, preferably the international format (+905321234567). Set the column to **Text** format so Excel doesn't strip the leading zero or plus sign.
- **Company names:** "ABC Makina San. ve Tic. A.Ş.", "ABC Makina AŞ" and "ABC MAKİNA" are the same company. For deduplication, create a separate "clean name" column and remove legal suffixes (A.Ş., Ltd. Şti., San. Tic.) from it.
- **Industry, city, source:** List the unique values and map each one to a dropdown value in the CRM.

### Use the domain as the key

In B2B data, the most reliable way to deduplicate companies is to use the **website domain** rather than the company name. To extract the domain from an email address:

`=PARÇAAL(C2;BUL("@";C2)+1;100)`

This formula turns "mehmet@abcmakina.com.tr" into "abcmakina.com.tr". Then filter out personal email domains such as gmail.com, hotmail.com and yandex.com, and manually check the company association of those records.

### Find duplicate records

- For contacts, flag duplicates by email address with the formula `=EĞERSAY(C:C;C2)>1`.
- For companies, do the same by domain, or by clean company name if there is no domain.
- **Don't just hit the "Remove Duplicates" button.** First, bring the duplicate rows side by side, decide which one is more up to date and complete, merge the notes, and only then delete.

### Fill in missing data

During cleanup, you'll notice that many records are missing a job title, company website or industry. For a small number of records, you can fill these in by hand. But when hundreds of records are involved, data enrichment tools can speed things up considerably. For example, B2B data platforms like [Apollo.io](https://get.apollo.io/679irkzm35ya) help fill in company and contact details based on a domain or email address. Still, spot-check the enriched data on a sample basis, because no data source is 100% up to date.

**Result in the example scenario:** After out-of-scope old records are filtered out, contacts are deduplicated by email and companies by domain, the 8,400 rows of raw data shrink to roughly 1,900 companies, 5,100 contacts and 410 deals that are either open or closed within the last two years. These numbers vary from company to company, but a significant drop in raw row count after cleanup is entirely normal.

## Step 4: Prepare the field mapping table

Field mapping is a table showing which field of which CRM object each Excel column will go to. This table is the technical blueprint of the migration and must be prepared in writing.

| Excel column | CRM object | CRM field | Transformation rule |
|---|---|---|---|
| Company | Company | Company name | Original name is preserved |
| Website | Company | Domain | "https://" and "www." are removed |
| Industry | Company | Industry (picklist) | Per the mapping list |
| Contact Person | Contact | First name + Last name | Split at the space |
| Email | Contact | Email | Lowercase, no spaces |
| Phone | Contact | Phone | +90 format |
| Quote Amount | Deal | Amount | "1.250.000,00 TL" → 1250000 |
| Status | Deal | Stage | Per the stage mapping table |
| Owner | Deal / Company | Owner | Matched by user email |
| Notes | Activity | Note | Added as a dated note |

There are a few things to watch for in this table:

- **Splitting first and last names:** For records with two first names, such as "Ayşe Nur Demir," a formula may split incorrectly. A rule that treats the last word as the surname and the rest as the first name is safer, but it still needs checking.
- **Currency:** If quotes in TRY, USD and EUR are in the same column, create a separate "Currency" column.
- **Record owner:** Values like "Ahmet," "Ahmet B." and "Mr. A." won't match a CRM user. Map each rep to their user email in the CRM.
- **Orphaned records:** Decide before the import who will be assigned the records of reps who have left the company.

## Step 5: Redefine your pipeline stages

The "Status" column in Excel has usually bloated over time: "Spoke with them," "Quote given," "Quote sent," "Waiting," "Hot," "Thinking it over," "Said the price is too high"... Some of these are stages, some are temperature ratings, and some are loss reasons.

Moving to a CRM is a golden opportunity to clean up your pipeline. A simple structure commonly used in B2B sales looks like this:

1. New deal
2. Needs analysis completed
3. Quote sent
4. Negotiation
5. Won / Lost

Then map the old statuses to the new stages. For example, "Quote given" and "Quote sent" → *Quote sent*; "Said the price is too high" → *Lost* with loss reason: *Price*. If you assign a probability percentage to each stage, you can start [calculating weighted pipeline value](/blog/weighted-pipeline-value-excel) right after the migration and compare your forecasts with the estimates you had in Excel.

## Step 6: Prepare the file against Turkish Excel pitfalls

Many imports fail because of formatting issues in a file that is otherwise technically correct. The most common problems in Turkey are:

- **Character encoding:** Always save the file as **"CSV UTF-8 (Comma delimited)"**. Otherwise, "Şişli" may appear as "Å?iÅ?li".
- **Delimiter:** With Turkish regional settings, Excel may use a semicolon instead of a comma in CSV files. Select the correct delimiter on the CRM's import screen, or check the file in a text editor.
- **Date format:** "05.03.2024" may be read as May 3 by some systems. Converting dates to the **YYYY-MM-DD** format (2024-03-05) is the safest approach.
- **Number format:** The Turkish number format, such as "1.250.000,00", may be read as 1.25 in the CRM. Convert amount columns to plain numbers without separators.
- **Merged cells and formulas:** The import file must not contain merged cells, formulas or hidden rows. Copy the data to a clean sheet using "Paste Values."

## Step 7: Run a small test import

Before the full import, run a test with a sample of 50–100 records. Don't pick the sample at random. Deliberately include difficult records:

- Companies with multiple contacts
- Names heavy in Turkish characters (Ğ, Ş, İ, Ç)
- Records with long notes
- Deals in different currencies
- Records belonging to reps who have left

After the test, go through this checklist:

1. Do the record counts match what you expected?
2. Were contacts linked to the correct companies?
3. Are deals in the correct stage and at the correct amount?
4. Do Turkish characters display properly?
5. Are dates showing the correct day and month?
6. Were record owners assigned correctly?

If you find a problem, delete the test records, fix the mapping table or source file, and repeat the test. Going through this loop two or three times is normal.

## Step 8: Run the full import in the right order

Because objects in a CRM are interconnected, the import order matters. The correct order is:

1. **Users:** CRM accounts must be set up for all reps.
2. **Companies:** Upload companies first. Assign each company a unique **external ID** carried over from Excel (for example, OLD-0001).
3. **Contacts:** When uploading contacts, match them to companies via domain or external ID.
4. **Deals:** Upload them linked to the company and primary contact.
5. **Activities and notes:** These are uploaded last, linked to the relevant records.

The external ID column may seem like a minor detail, but it's a lifesaver. When you need to run a bulk update to fix an error after the import, you can safely match records using this ID.

Before the import, take a dated backup of all source files and put it in a read-only folder. A migration without a rollback plan is an unnecessary risk.

## Step 9: Validate the import

After the full import, validation happens on two levels.

**Numerical validation:** Compare the company, contact and deal counts in the cleaned Excel file with those in the CRM. The total value of open deals should be the same on both sides. Deal counts by stage should also be compared.

**Sample validation:** Ask each rep to open 10–15 customers they know well in the CRM and check them. Feedback like "This company had two contacts, one is missing" or "This deal was actually won" uncovers errors that numerical checks can't catch. This step also helps the team take ownership of the system.

## How long does the migration take?

The timeline depends on data volume and how scattered the data is. For an SME with a few thousand records spread across five or six files, a realistic schedule looks like this:

- **Week 1:** Scope decision, data inventory, CRM data model design
- **Week 2:** Cleanup, standardization, deduplication, enrichment
- **Week 3:** Field mapping, pipeline mapping, test imports
- **Week 4:** Full import, validation, team training, making Excel read-only

The technical import itself usually takes a few hours. Most of the time goes into cleanup and decision-making. Rushing the cleanup and saying "we'll fix it in the CRM later" usually creates data debt that never gets paid off.

## What should you watch out for under KVKK?

Data moved from Excel to a CRM usually includes personal data: first name, last name, phone, email. Review the following during the migration:

- **Data minimization:** Don't migrate personal data you don't use and won't use. The scope decision pays off here as well.
- **Data processor relationship:** The CRM provider acts as a data processor on your behalf. Review the contract and data processing terms.
- **International transfers:** If you use a CRM with servers outside Turkey, assess the current legal requirements for transferring personal data abroad together with your legal counsel.
- **Commercial communication consent:** If your Excel file has a column like "OK to send newsletter," migrate this information to a separate consent field in the CRM. Setting up a flow that sends automated commercial messages to records without consent creates serious risk.
- **Access permissions:** When the Excel file was circulating by email, everyone could see everything. With role-based permissions in the CRM, you can reduce this risk.

This section is for general information only. Always consult a legal expert about circumstances specific to your company.

## What should you do so the team doesn't go back to Excel after the migration?

Even a technically flawless import loses its meaning if the team goes back to Excel. To prevent this:

- **Make the old files read-only.** After the cutoff date, no new records should be entered in Excel.
- **Run meetings from the CRM.** In the weekly sales meeting, the CRM pipeline view, not Excel, should be on the screen. If the manager doesn't look at the CRM, neither will the team.
- **Deliver quick wins.** To help reps see the CRM as a convenience rather than a burden, roll out time-saving features in the first few weeks. For example, [automating sales reminders in your CRM](/blog/automate-sales-reminders-crm) immediately solves the "I forgot to follow up" problem and shows the system's value in concrete terms.
- **Make data entry easy.** Automatically route leads from web forms, emails or other tools into the CRM. For these integrations, our [Zapier, Make and n8n comparison](/blog/zapier-vs-make-vs-n8n-sales-automation) helps you choose the right tool for you.

Once clean data is in your CRM, the next step is to feed this infrastructure with a steady flow of new leads. If you want to build a consistent outbound flow, especially for B2B SaaS companies, [SAAS Corner's outbound and lead generation service built specifically for B2B SaaS](https://saascorner.co) focuses on exactly this need.

## The most common mistakes

These are the mistakes that come up again and again in migration projects:

1. **Migrating without cleaning:** The "let's migrate first and fix it later" approach makes the CRM unreliable from day one.
2. **Migrating everything:** A trade show list from five years ago clutters the pipeline and renders reports meaningless.
3. **Not building company-contact relationships:** Uploading all contacts without companies destroys the account-based view that is the foundation of B2B sales.
4. **Keeping free-text fields:** Fields like industry, source and loss reason can't be reported on unless they are dropdowns.
5. **Skipping the test import:** When date and character issues are discovered after 5,000 records have been uploaded, the cost of fixing them multiplies.
6. **Prolonging parallel use:** Using Excel and the CRM side by side for months creates two versions of reality.
7. **Not involving the team:** If the reps who own the data don't take part in validation, they won't trust the system.

## Frequently asked questions

### How long does it take to move from Excel to a CRM?

For an SME with a few thousand records spread across several files, the process usually takes three to four weeks. The technical import can be completed in a few hours. Most of the time goes into data cleanup, deduplication and field mapping decisions.

### Do you need to migrate all of your old data to the CRM?

No, and doing so is often a mistake. It's healthier to migrate records with an interaction in the last 24 months or an active deal, and keep the rest in a read-only archive. This approach keeps the CRM clean and reduces unnecessary processing of personal data.

### How do you prevent duplicate records?

The most reliable method is to deduplicate contacts by email address and companies by website domain. Deduplication should be done in Excel before uploading to the CRM, and the notes and up-to-date information in duplicate rows should be merged before the rows are deleted.

### What should I do if Turkish characters come out garbled in the CSV file?

Re-save the file in Excel in the "CSV UTF-8 (Comma delimited)" format and select UTF-8 as the encoding on the CRM's import screen. Also check whether a comma or semicolon is being used as the delimiter, since Turkish regional settings can make a difference here.

## Conclusion

Moving from Excel to a CRM is really not a software project but a data discipline project. Building the inventory, cleaning the data, designing the right data model, mapping fields and stages, testing, importing in the right order and validating... Each of these steps ensures the CRM is a reliable source from day one. Once a clean data foundation is in place, reminders, email sequences, pipeline reports and AI-powered automations actually start delivering results.

If you'd like support with data cleanup, field mapping or post-migration automations while planning your migration, you can talk to the Sales Corner team. [Schedule a call](/en/contact) so we can review your current Excel setup together and put together a migration and automation plan tailored to you.
