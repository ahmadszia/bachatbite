## 1. What BachatBite does

BachatBite helps users find the cheapest takeout deal.

It compares:

- Pickup prices
- Delivery prices
- Bank card discounts
- Wallet discounts
- Promo codes
- Extra fees

It also shows:

- Price per serving
- Approximate cost per core item
- Savings from pickup
- Deal freshness
- A guided "Steal This Deal" playbook

The app does not process payments.
The user finishes the order in the restaurant app or at the counter.

## 2. Current app architecture

The current app is a Next.js PWA.

It uses static export.
This means the app can be hosted as static files.
It can also be wrapped in Capacitor for mobile app stores.

The current app has four main areas.

### The frontend

The frontend shows the user interface.

It includes:

- The Deals page
- The My Cards page
- The Playbooks page
- The settings modal
- The filter drawer
- The compare sheet
- The deal detail sheet

The frontend is built with React and Next.js.

### The local device storage

The app stores user data in the browser.

It uses `localStorage`.

It stores:

- Selected city
- Number of servings
- Pickup savings threshold
- Saved card preferences
- Saved playbooks
- Mismatch reports
- Backup settings

This data stays on the user's device.

The app does not store card numbers.
It does not store CVV codes.
It does not store expiry dates.
It does not store bank passwords.

### The deal data

The current app uses local seed data.

The seed data is stored in the frontend project.

The app reads this data from `deals-api.ts`.

The current data includes:

- Deal title
- Restaurant brand
- Branch
- Items
- Prices
- Fees
- Promo rules
- Bank card rules
- Nutrition estimates
- Verification age

The current app does not call a live backend.

### The pricing engine

The pricing engine is in `pricing.ts`.

It calculates the final bill for pickup and delivery.

It uses:

- Menu subtotal
- Markup
- Packaging fee
- Service fee
- Delivery fee
- Tax
- Promo code discount
- Bank card discount

It also:

- Finds the best saved card
- Checks allowed card types
- Checks allowed networks
- Checks card tiers
- Checks allowed days
- Checks minimum spend
- Calculates price per serving
- Calculates approximate cost per core item
- Scores deals by value

The pricing engine runs in the user's browser.

This keeps card preferences private.

### The offline behavior

The app has a service worker.

The service worker can cache app files.

This allows the app to work without a network connection after it has been opened once.

The app can also use local seed deals as an offline fallback.

## 3. Why a backend is needed

The current seed data is useful for testing.
It is not enough for a live product.

A backend is needed to:

- Collect fresh deal data
- Store deal history
- Validate deal changes
- Publish approved deals
- Handle mismatch reports
- Track ingestion failures
- Give the frontend a live API

The backend should not replace the pricing engine.

The backend should provide verified deal data.
The frontend should calculate the final bill.

## 4. Proposed backend architecture

The proposed system has these main parts:

```text
External restaurant and bank sources
                |
                v
        Ingestion workers
                |
                v
        Raw snapshots
                |
                v
      Validation and review
                |
                v
       Published snapshots
                |
                v
          Public API
                |
                v
      BachatBite frontend
                |
                v
      Local pricing and matching
```


## 5. External sources

External sources provide the original deal information.

Examples include:

- Restaurant websites
- Restaurant apps
- Public deal feeds
- Bank promotion pages
- Supplier files
- Manual operator entry

The backend should not assume that a source is always correct.

Every source value should be checked.

## 6. Ingestion workers

An ingestion worker is a background process.

It collects deal information from a source.

A worker can do these jobs:

1. Fetch the source.
2. Save the original response.
3. Parse the response.
4. Convert it to BachatBite's deal format.
5. Validate the converted data.
6. Save a candidate snapshot.
7. Send uncertain data for review.

The worker runs in the background.
It does not wait for a user to open the app.

For example, a worker may check a restaurant website every few hours.

It may notice that:

- A menu price changed
- A promo code expired
- A card rule changed
- A packaging fee was added

The worker should save the new information.
It should not publish an uncertain change immediately.

## 7. Snapshots:

A snapshot is a complete saved copy of deal information at one moment.

For example:

```json
{
  "dealId": "lhr-cheezious",
  "basePrice": 1500,
  "promoCode": "BACHAT20",
  "verifiedAt": "2026-12-28T10:30:00+05:00"
}
```

This is a snapshot from 10:30 AM PKT.

If the price changes later, the system creates a new snapshot.

The old snapshot is not deleted.

The system can then see:

- What changed
- When it changed
- Which source reported it
- Whether the change was approved

Snapshots protect the app from lost history.

## 8. Raw snapshots

A raw snapshot is the original source response.

Examples include:

- HTML from a website
- JSON from an API
- CSV from a supplier
- A screenshot
- A manually entered source file

The raw snapshot is saved almost exactly as received.

It is useful for:

- Debugging
- Checking parser mistakes
- Showing evidence
- Re-running an old ingestion
- Investigating a reported mismatch

The frontend should never receive raw snapshots.

## 9. Candidate snapshots

A candidate snapshot is a parsed and normalized deal.

It follows BachatBite's deal format.

It can include:

- Brand
- Branch
- City
- Items
- Pricing
- Fees
- Tax
- Promo rules
- Bank card rules
- Verification time
- Source label

A candidate is not published yet.

It is waiting for validation or review.

## 10. Published snapshots

A published snapshot is an approved deal version.

It is safe for the frontend to use.

The public API should return only published snapshots.

The system should keep older published snapshots.

This allows:

- Rollback
- Audit history
- Comparison between versions
- Accurate freshness calculation

## 11. Validation

Validation checks whether a candidate snapshot looks correct.

Examples:

- Is the city valid?
- Is the price a positive number?
- Is the discount percentage between 0 and 100?
- Is the card network valid?
- Is the card tier valid?
- Is the allowed-day list valid?
- Is the minimum spend valid?
- Is a required field missing?
- Is the price much higher than the previous version?

The system should not replace missing data with zero.

Missing data should remain missing.
The frontend can display "Not published."

## 12. Manual review

Some changes are too risky for automatic publishing.

Examples:

- A very large price increase
- A new bank rule
- A removed promo
- A changed minimum spend
- A parser failure
- A source that returned unexpected content

These changes should enter a review queue.

A human operator can:

- Approve the change
- Reject the change
- Edit the candidate
- Mark the source as broken

Automatic publishing should only happen when validation passes.

## 13. Database

postgresql cause that's the meta these days:
The database should have these main tables.

### Cities

Stores supported cities.

### Brands

Stores restaurant brands.

### Branches

Stores restaurant branch locations.

### Deals

Stores the stable identity of a deal.

### Deal versions

Stores each immutable deal snapshot.

One deal can have many versions.

Example:

```text
Deal: Cheezious Lahore Box
    |
    +-- Version 1
    +-- Version 2
    +-- Version 3
```

Only one version should be published at a time.

### Pricing configurations

Stores:

- Base price
- Online markup
- Packaging fee
- Service fee
- Delivery fee
- Tax percentages

### Promo code rules

Stores promo code conditions.

### Bank promo rules

Stores card and wallet conditions.

### Ingestion sources

Stores source names and source configuration.

### Ingestion runs

Stores when a worker ran.

It also stores:

- Success or failure
- Start time
- End time
- Number of parsed deals
- Error details

### Raw snapshots

Stores the original source response.

### Verification events

Stores when an operator or worker verified a deal.

### Mismatch reports

Stores user reports about incorrect deals.

## 14. Public API

The public API gives the frontend approved deal data.

The main endpoints should be:

```http
GET /api/v1/deals?city=lahore
GET /api/v1/deals/{dealId}
GET /api/v1/cities
GET /api/v1/health
```

### Get deals by city

This endpoint returns the currently published deals for one city.

The response should include:

- Schema version
- Published time
- City
- Deal list

### Get one deal

This endpoint returns one current published deal.

It is useful for:

- Deep links
- Refreshing one deal
- Debugging

### Get cities

This endpoint returns supported cities.

### Health check

This endpoint confirms that the API is running.

## 15. API caching

Deal data does not need to change every second.

The API should use caching.

The backend can return:

- `ETag`
- `Cache-Control`
- `Last-Modified`

The frontend can send:

- `If-None-Match`

If the data has not changed, the server can return `304 Not Modified`.

This saves bandwidth.

A CDN can cache public deal responses.

The CDN should be cleared when a new deal snapshot is published.

## 16. Mismatch reports

A mismatch report tells the backend that a deal may be wrong.

The frontend can send:

```http
POST /api/v1/mismatch-reports
```

The payload can include:

- Deal ID
- Reason
- Optional note
- A client-generated report ID

The backend should not receive card details.

The report should be stored in the database.

The system can use reports to:

- Mark a deal for review
- Find repeated problems
- Detect a broken source
- Improve verification rules

For example:

- 2 reports in 24 hours can mark a deal for review.
- 3 reports or a serious reason can mark the deal stale.

These thresholds should be configurable.

## 17. Admin API

The admin API is for operators.

It should be protected by authentication.

Examples:

```http
GET  /api/internal/deals/pending
POST /api/internal/deals/{id}/approve
POST /api/internal/deals/{id}/reject
GET  /api/internal/ingestion/runs
```

The admin API should not be exposed to normal users.

It should include:

- Role-based access
- Audit logs
- Approval history
- Rejection reasons

## 18. Queue and scheduled jobs

An ingestion worker needs work to perform.

A queue can hold jobs.

For example:

```text
Check HBL promotion page
Check Cheezious menu
Check KFC delivery pricing
```

The queue can retry failed jobs.

For example:

- Try once
- Wait 1 minute
- Try again
- Wait 5 minutes
- Try again
- Mark the source as failed

Scheduled jobs can create these queue items.

The schedule can be:

- Every hour
- Every few hours
- Once per day
- On demand

The schedule should depend on the source's importance.

## 19. Freshness

Freshness tells users how old a deal snapshot is.

The backend should store an exact verification time.

The frontend should calculate the status.

The current rules are:

- **Fresh:** less than 6 hours old
- **Aging:** 6 to 24 hours old
- **Stale:** more than 24 hours old

The frontend should use Pakistan time.

The current time zone is `Asia/Karachi`.

The backend can store timestamps in UTC.

The frontend can convert them to Pakistan time.

## 20. Privacy boundary

The backend should receive as little user data as possible.

The backend should never receive:

- Card numbers
- CVV codes
- Expiry dates
- Bank login details
- Full backup JSON
- Saved card preferences

The browser should continue to:

- Store card preferences
- Match cards with deal rules
- Calculate the final bill
- Rank deals

The backend should only receive:

- Public deal data
- Anonymous mismatch reports
- Basic request metadata needed for security

## 21. Proposed technology

The proposed v1 backend can use:

- **API:** Node.js with TypeScript and Fastify
- **Database:** PostgreSQL
- **Queue:** BullMQ with Redis
- **Raw file storage:** S3-compatible object storage
- **Public cache:** CDN
- **Admin UI:** Protected Next.js dashboard
- **Logs:** Structured application logs
- **Metrics:** API and worker metrics
- **Alerts:** Worker failure and stale-deal alerts

This is a practical v1 stack.

It does not require a monorepo.

## 23. Full request flow

This is the normal flow for one user.

1. The user opens BachatBite.
2. The frontend loads local preferences.
3. The frontend loads saved card preferences.
4. The frontend requests deals for the selected city.
5. The public API returns published deal snapshots.
6. The frontend evaluates each deal.
7. The pricing engine checks saved cards.
8. The pricing engine calculates pickup and delivery totals.
9. The frontend ranks the deals.
10. The user sees the final results.

No card detail is sent to the backend.

## 24. Full ingestion flow

This is the normal flow for one deal update.

1. A scheduled job creates an ingestion task.
2. A worker fetches the source.
3. The worker saves the raw response.
4. The worker parses the response.
5. The worker creates a candidate snapshot.
6. Validation checks the candidate.
7. Low-risk changes are prepared for publishing.
8. High-risk changes go to the review queue.
9. An operator approves or rejects the change.
10. The approved snapshot becomes published.
11. The public API cache is refreshed.
12. The frontend receives the new data.

## 25. Error handling

The system should fail safely.

If a source fails:

- Keep the last published snapshot.
- Record the worker error.
- Mark the source as unhealthy.
- Alert the operator.

If the API fails:

- Use the cached deal response.
- Then use the seed-data fallback.
- Show a clear offline or stale warning.

If parsing fails:

- Save the raw response.
- Do not publish an empty or guessed deal.
- Send the run to review.

If the database fails:

- Do not overwrite the last good snapshot.
- Return a safe error.
- Alert the operator.

## 26. Security

The backend should use:

- HTTPS
- Authentication for admin routes
- Role-based access
- Input validation
- Rate limits
- Secret management
- Audit logs
- Restricted database access

Public endpoints should be read-only.

Admin endpoints should be separate from public endpoints.

## 27. Deployment

The frontend can remain static.

It can be hosted on:

- A static hosting service
- A CDN
- Capacitor for mobile apps

The backend can run as:

- A containerized API
- A worker service
- A queue service
- A managed PostgreSQL database

The API and worker should be separate processes.

This allows the worker to fail without stopping the public API.

## 30. What can be stored in a snapshot

A snapshot is a complete record of one deal at one moment.

It can store everything the frontend needs to evaluate that deal.

### Deal identity

A snapshot can store:

- Deal ID
- City
- Restaurant brand
- Branch name
- Branch address
- Distance from the user
- Cuisine
- Deal title
- Deal description
- Channel, such as direct app, counter, or foodpanda

### Items and serving details

A snapshot can store:

- Included items
- Item quantities
- Extra items
- Number of servings
- Maximum units per order
- Core item label
- Core item count
- Core item weighting
- Explanation of the weighting

### Pricing

A snapshot can store:

- Base in-store price
- Online markup percentage
- Markup application rules
- Packaging fee
- Service fee
- Small-order fee
- Delivery fee
- Digital payment tax
- Cash payment tax
- Tax authority

### Promo code rules

A snapshot can store:

- Promo code
- Promo label
- Discount type
- Discount value
- Maximum discount cap
- Minimum spend
- Allowed days
- Allowed fulfillment modes
- Fine print

### Bank and wallet rules

A snapshot can store:

- Bank or wallet name
- Allowed card types
- Allowed card networks
- Minimum card tier
- Allowed days
- Discount type
- Discount value
- Maximum discount cap
- Minimum spend
- Allowed fulfillment modes
- Fine print
- Optional dine-in warning

### Nutrition information

A snapshot can store:

- Calories
- Protein
- Nutrition source
- Whether the values are published or estimated
- Nutrition note

### Freshness and source information

A snapshot can store:

- Verification timestamp
- Source name
- Source URL
- Source label
- Last checked time
- Freshness status
- Verification method
- Operator or worker that verified it

### Trust information

A snapshot can store:

- Hidden fee warnings
- Checkout tip
- Missing-field status
- Validation status
- Publication status
- Published timestamp
- Previous snapshot ID
- Change summary

A snapshot should not contain a user's saved card data.

It should not contain card numbers, CVV codes, expiry dates, or bank login details.

## 31. Raw snapshots

A raw snapshot stores the original source response.

It can contain:

- Original website HTML
- Original JSON response
- CSV file contents
- Supplier document data
- Screenshot URL
- Source URL
- Fetch timestamp
- HTTP status
- Response headers
- Parser version
- Ingestion run ID

Raw snapshots are mainly for debugging and evidence.

The frontend should never receive raw snapshots.

## 32. Published snapshots

A published snapshot is a clean, validated version.

It follows BachatBite's standard deal format.

The frontend should receive only published snapshots.

The backend should keep older published snapshots.

This allows:

- Rollback
- Audit history
- Comparison between versions
- Accurate freshness calculation

## 33. What can be stored in PostgreSQL

PostgreSQL can store the structured information used by the backend.

### Cities

It can store:

- City ID
- City name
- Province
- Time zone
- Active status

### Brands

It can store:

- Brand ID
- Brand name
- Brand initials
- Brand color
- Logo URL
- Active status

### Branches

It can store:

- Branch ID
- Brand ID
- City ID
- Branch name
- Address
- Latitude
- Longitude
- Opening hours
- Closing hours
- Active status

### Deals

It can store:

- Deal ID
- Brand ID
- Branch ID
- City ID
- Title
- Description
- Cuisine
- Channel
- Active status
- Current published version ID

A deal row represents the stable identity of a deal.

It does not need to contain every changing price.

### Deal versions

A deal version stores one immutable snapshot.

It can store:

- Deal ID
- Version number
- Complete normalized deal data
- Verification timestamp
- Source ID
- Validation status
- Publication status
- Published timestamp
- Change summary
- Previous version ID

PostgreSQL can use JSONB for the complete normalized snapshot.

It can also use separate relational columns for fields that need filtering.

### Pricing configurations

It can store:

- Base price
- Online markup
- Packaging fee
- Service fee
- Delivery fee
- Small-order threshold
- Small-order fee
- Digital tax
- Cash tax
- Tax authority
- Effective date
- Expiry date

### Promo code rules

It can store:

- Promo code
- Label
- Discount type
- Discount value
- Maximum cap
- Minimum spend
- Allowed days
- Allowed fulfillment modes
- Fine print
- Effective date
- Expiry date

### Bank promo rules

It can store:

- Bank or wallet name
- Allowed card types
- Allowed networks
- Minimum tier
- Allowed days
- Discount type
- Discount value
- Maximum cap
- Minimum spend
- Allowed fulfillment modes
- Fine print
- Effective date
- Expiry date

### Ingestion sources

It can store:

- Source ID
- Source name
- Source type
- Source URL
- Fetch schedule
- Parser version
- Active status
- Last successful run
- Last failure time

### Ingestion runs

It can store:

- Run ID
- Source ID
- Start time
- End time
- Status
- Number of fetched records
- Number of parsed records
- Number of rejected records
- Error message
- Worker version

### Raw snapshots

It can store:

- Raw snapshot ID
- Ingestion run ID
- Source ID
- Original response
- Response type
- Source URL
- HTTP status
- Fetch timestamp
- Response hash
- Storage object URL

Large HTML or JSON responses can be stored in object storage.

PostgreSQL can store the metadata and the object-storage URL.

### Validation records

It can store:

- Candidate snapshot ID
- Validation rule
- Validation result
- Error message
- Warning message
- Checked timestamp

### Review records

It can store:

- Candidate snapshot ID
- Reviewer ID
- Decision
- Rejection reason
- Review timestamp
- Edited fields

### Verification events

It can store:

- Deal version ID
- Verification timestamp
- Verification method
- Source ID
- Operator ID
- Worker ID
- Verification note

### Mismatch reports

It can store:

- Report ID
- Deal ID
- Reason
- Optional note
- Client report ID
- Report timestamp
- Review status
- Reviewer decision

The backend should not store card preferences in mismatch reports.

### Publication records

It can store:

- Deal version ID
- Published timestamp
- Published by
- Publication status
- Previous published version
- Rollback timestamp

## 34. Snapshot and database relationship

A snapshot is a complete deal record.

PostgreSQL stores many snapshots and the information around them.

The relationship looks like this:

```text
Deal
  |
  +-- Version 1 snapshot
  +-- Version 2 snapshot
  +-- Version 3 snapshot
        |
        +-- Raw source response
        +-- Validation result
        +-- Review result
        +-- Publication record
```

## 35. Simple summary

A snapshot contains the deal data at one moment.

PostgreSQL stores:

- The deal identity
- All deal versions
- Raw source responses
- Validation results
- Review decisions
- Publication history
- Ingestion history
- Mismatch reports

The frontend receives only the latest approved published snapshot.

The backend keeps the history behind that snapshot.
