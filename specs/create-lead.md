# Create a Lead from the Leads list

## Review (29 Dec 2026)

Drafted by the Playwright planner agent, reviewed by a person.

| Scenario | Decision | Reason |
|---|---|---|
| 1.2 Empty form is blocked | automate in the UI | the user must see which fields are missing |
| 1.4 Create with required fields | automate in the UI | the main path: if it breaks, nobody can add a Lead |
| 1.1 Fields and defaults | not automated | mostly labels; 1.2 and 1.4 already use the fields that matter |
| 1.3 Each required field alone | check through the API | the same rule, faster without a browser |
| 1.5 Cancel | manual, now and then | low risk |

Not in the plan, because the screen doesn't show it: duplicate rules, assignment rules, and a sales user instead of an admin.

## Application Overview

Covers creating a Lead with the New button on the Salesforce Lightning Leads list. Observed on 2026-12-29 in the Developer Edition org, logged in through tests/logged-in/seed.spec.ts (Playwright project logged-in). Steps and expectations marked "NOT VERIFIED" are assumptions from standard Salesforce behaviour and must be confirmed before they are relied on.

Observed facts:
- The seed test lands on the Leads list (/lightning/o/Lead/list, "Recently Viewed"), shown inside the "Agentforce Studio" app. "Recently Viewed" showed 0 items, so use the "All Open Leads" view (/lightning/o/Lead/list?filterName=AllOpenLeads), which showed 15 items before the exploration save.
- The New button opens a full "New Lead" form in a workspace tab, at /lightning/o/Lead/new.
- Fields marked required: Name (only Last Name carries the asterisk), Company, and Lead Status (prefilled "Open - Not Contacted"). Lead Owner is prefilled with the logged-in user.
- Saving with Last Name and Company empty shows "Complete this field." under each of the two fields, and a dialog titled "We hit a snag." with "Review the following fields" and links "Name" and "Company".
- A save with Last Name "PW Agent Lead" and Company "PW Agent Company" succeeded: toast 'Lead "PW Agent Lead" was created.' and redirect to /lightning/r/Lead/<Id>/view.

Data rules:
- Scenarios are independent and each starts from a fresh login on the Leads list.
- Only scenario 4 creates a record. Each run of it adds one Lead, so use a unique Last Name, and delete that Lead after the test through the API. Do not edit or delete records that the test did not create.
- The planner saved one Lead while exploring ("PW Agent Lead"). Tests must use their own unique name.

## Test Scenarios

### 1. Create Lead from the Leads list

**Seed:** `tests/logged-in/seed.spec.ts`

#### 1.1. New opens the Lead form with required fields and defaults

**File:** `tests/logged-in/create-lead/new-form.spec.ts`

**Steps:**
  1. Open the Leads list, All Open Leads view.
    - expect: A 'New' button is visible.
  2. Click 'New'.
    - expect: A 'New Lead' heading is shown and the URL contains /lightning/o/Lead/new.
    - expect: The form shows '* = Required Information'.
    - expect: 'Last Name', 'Company' and 'Lead Status' are marked required.
    - expect: 'Lead Status' is 'Open - Not Contacted'; 'Salutation', 'Lead Source', 'Industry' and 'Rating' are '--None--'.
    - expect: 'Lead Owner' shows the logged-in user.
    - expect: 'Cancel', 'Save & New' and 'Save' buttons are available (observed in the snapshot taken after the first Save attempt).

#### 1.2. Saving an empty form is blocked by required-field errors

**File:** `tests/logged-in/lead-required.spec.ts`

**Steps:**
  1. Open the New Lead form from the Leads list.
    - expect: 'Last Name' and 'Company' are empty.
  2. Click 'Save' (exact name, not 'Save & New') without entering anything.
    - expect: A dialog titled 'We hit a snag.' appears with 'Review the following fields' and links 'Name' and 'Company'.
    - expect: 'Complete this field.' is shown under 'Last Name' and under 'Company', and both inputs are marked invalid.
    - expect: No error is listed for 'Lead Status'.
    - expect: The URL stays on /lightning/o/Lead/new and no success toast appears. Failure: the form closes or a Lead is created.

#### 1.3. Each required field is enforced on its own (NOT VERIFIED)

**File:** `tests/logged-in/create-lead/required-partial.spec.ts`

**Steps:**
  1. Open the New Lead form, enter a Last Name only, leave 'Company' empty, and click 'Save'.
    - expect: NOT VERIFIED: only 'Company' shows 'Complete this field.' and only 'Company' is listed in the error dialog.
    - expect: NOT VERIFIED: the entered Last Name is kept and no Lead is created.
  2. Close the error dialog, clear 'Last Name', enter a Company, and click 'Save'.
    - expect: NOT VERIFIED: only 'Name' is listed in the error dialog and 'Last Name' shows 'Complete this field.'.
    - expect: NOT VERIFIED: the entered Company is kept and no Lead is created.
  3. Safety: never click 'Save' in this scenario while both 'Last Name' and 'Company' are filled.
    - expect: No record is created.

#### 1.4. Create a Lead with only the required fields

**File:** `tests/logged-in/lead-create.spec.ts`

**Steps:**
  1. Open the New Lead form from the Leads list.
    - expect: 'Lead Status' is prefilled with 'Open - Not Contacted'.
  2. Enter a unique Last Name (for example 'PW Lead <timestamp>') and a Company. Leave all other fields at their defaults.
    - expect: Both values are shown in the inputs.
  3. Click 'Save' once. If the outcome is unclear, search the list before any retry.
    - expect: A success toast reads 'Lead "<Last Name>" was created.'.
    - expect: The URL changes to /lightning/r/Lead/<Id>/view.
    - expect: The record heading shows the Last Name and the highlights panel shows the Company.

#### 1.5. Cancel closes the form without creating a Lead (NOT VERIFIED)

**File:** `tests/logged-in/create-lead/cancel.spec.ts`

**Steps:**
  1. Open the All Open Leads view and note the item count. Click 'New'.
    - expect: The New Lead form opens.
  2. Enter a unique Last Name and a Company, then click 'Cancel'.
    - expect: NOT VERIFIED: the form closes and the user returns to the Leads list.
    - expect: NOT VERIFIED: no success toast appears.
  3. Refresh the list and search for the Last Name.
    - expect: NOT VERIFIED: no matching row is found. Prefer the search over the total count, which other users or tests can change.
