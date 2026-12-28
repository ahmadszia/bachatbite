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

PostgreSQL is the proposed database.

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

## 36. Specific PostgreSQL schema

This section gives a concrete schema for v1.

The schema uses UUID primary keys.

It uses `TIMESTAMPTZ` for timestamps.

It stores timestamps in UTC.

The frontend converts timestamps to Pakistan time.

The schema uses JSONB for the complete normalized deal snapshot.

It uses relational columns for fields that are filtered or joined.

### PostgreSQL extensions

The database should enable these extensions:

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;
```

`pgcrypto` provides UUID generation.

`citext` provides case-insensitive text comparisons.

### PostgreSQL enum types

```sql
CREATE TYPE ingestion_run_status AS ENUM (
  'running',
  'succeeded',
  'failed',
  'partial'
);

CREATE TYPE validation_outcome AS ENUM (
  'passed',
  'warning',
  'failed'
);

CREATE TYPE review_decision AS ENUM (
  'approved',
  'rejected',
  'edited'
);

CREATE TYPE mismatch_reason AS ENUM (
  'price_higher_than_shown',
  'promo_code_failed_or_expired',
  'card_discount_rejected',
  'hidden_fee_changed',
  'branch_closed_or_unavailable'
);

CREATE TYPE mismatch_review_status AS ENUM (
  'open',
  'reviewing',
  'resolved',
  'dismissed'
);

CREATE TYPE admin_role AS ENUM (
  'operator',
  'reviewer',
  'admin'
);
```

### Core reference tables

#### Cities

```sql
CREATE TABLE cities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  province TEXT NOT NULL,
  time_zone TEXT NOT NULL DEFAULT 'Asia/Karachi',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT cities_slug_format CHECK (slug ~ '^[a-z0-9-]+$')
);
```

#### Brands

```sql
CREATE TABLE brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  initials TEXT NOT NULL,
  brand_color CHAR(7) NOT NULL,
  logo_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT brands_color_format CHECK (brand_color ~ '^#[0-9A-Fa-f]{6}$')
);
```

#### Branches

```sql
CREATE TABLE branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES brands(id),
  city_id UUID NOT NULL REFERENCES cities(id),
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  latitude NUMERIC(9,6),
  longitude NUMERIC(9,6),
  open_hour_pkt NUMERIC(5,2) NOT NULL,
  close_hour_pkt NUMERIC(5,2) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT branches_hours_range CHECK (
    open_hour_pkt >= 0
    AND open_hour_pkt < 24
    AND close_hour_pkt > open_hour_pkt
    AND close_hour_pkt <= 26
  ),
  CONSTRAINT branches_coordinates_pair CHECK (
    (latitude IS NULL AND longitude IS NULL)
    OR (latitude IS NOT NULL AND longitude IS NOT NULL)
  )
);

CREATE INDEX branches_city_active_idx
  ON branches(city_id, is_active);
```

The `close_hour_pkt` value can be greater than 24.

For example, 26 means 2:00 AM the next day.

### Deal identity

```sql
CREATE TABLE deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stable_key TEXT NOT NULL UNIQUE,
  branch_id UUID NOT NULL REFERENCES branches(id),
  city_id UUID NOT NULL REFERENCES cities(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  cuisine TEXT NOT NULL,
  channel TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT deals_channel_check CHECK (
    channel IN ('foodpanda', 'direct_app', 'counter')
  )
);

CREATE INDEX deals_city_active_idx
  ON deals(city_id, is_active);
```

The `deals` table is the stable identity.

The changing deal data belongs in deal versions.

### Ingestion sources and runs

```sql
CREATE TABLE ingestion_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  source_type TEXT NOT NULL,
  source_url TEXT,
  parser_version TEXT NOT NULL,
  schedule_cron TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_success_at TIMESTAMPTZ,
  last_failure_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT ingestion_source_type_check CHECK (
    source_type IN ('website', 'api', 'feed', 'supplier_file', 'manual')
  )
);

CREATE TABLE ingestion_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID NOT NULL REFERENCES ingestion_sources(id),
  status ingestion_run_status NOT NULL DEFAULT 'running',
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  fetched_count INTEGER NOT NULL DEFAULT 0,
  parsed_count INTEGER NOT NULL DEFAULT 0,
  rejected_count INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  worker_version TEXT NOT NULL,
  CONSTRAINT ingestion_run_counts_check CHECK (
    fetched_count >= 0
    AND parsed_count >= 0
    AND rejected_count >= 0
  ),
  CONSTRAINT ingestion_run_completion_check CHECK (
    (status = 'running' AND completed_at IS NULL)
    OR (status <> 'running' AND completed_at IS NOT NULL)
  )
);

CREATE INDEX ingestion_runs_source_started_idx
  ON ingestion_runs(source_id, started_at DESC);
```

### Raw snapshots

Large raw responses should live in private object storage.

PostgreSQL should store the metadata.

```sql
CREATE TABLE raw_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ingestion_run_id UUID NOT NULL REFERENCES ingestion_runs(id),
  source_id UUID NOT NULL REFERENCES ingestion_sources(id),
  source_url TEXT,
  http_status INTEGER,
  content_type TEXT,
  byte_size BIGINT NOT NULL,
  sha256 CHAR(64) NOT NULL,
  object_key TEXT NOT NULL UNIQUE,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  parser_version TEXT NOT NULL,
  CONSTRAINT raw_snapshot_http_status_check CHECK (
    http_status IS NULL OR http_status BETWEEN 100 AND 599
  ),
  CONSTRAINT raw_snapshot_size_check CHECK (byte_size >= 0),
  CONSTRAINT raw_snapshot_hash_format CHECK (
    sha256 ~ '^[0-9a-f]{64}$'
  )
);

CREATE INDEX raw_snapshots_run_idx
  ON raw_snapshots(ingestion_run_id);
```

The object bucket should be private.

It should use server-side encryption.

The database should not store raw HTML or JSON in a public table.

### Immutable deal versions

```sql
CREATE TABLE deal_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id),
  version_number INTEGER NOT NULL,
  normalized_snapshot JSONB NOT NULL,
  snapshot_sha256 CHAR(64) NOT NULL,
  source_id UUID NOT NULL REFERENCES ingestion_sources(id),
  raw_snapshot_id UUID REFERENCES raw_snapshots(id),
  verified_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by TEXT NOT NULL,
  CONSTRAINT deal_versions_number_positive CHECK (version_number > 0),
  CONSTRAINT deal_versions_hash_format CHECK (
    snapshot_sha256 ~ '^[0-9a-f]{64}$'
  ),
  CONSTRAINT deal_versions_unique_number UNIQUE (deal_id, version_number),
  CONSTRAINT deal_versions_unique_identity UNIQUE (deal_id, id)
);

CREATE INDEX deal_versions_deal_created_idx
  ON deal_versions(deal_id, created_at DESC);

CREATE INDEX deal_versions_verified_idx
  ON deal_versions(verified_at DESC);

CREATE INDEX deal_versions_snapshot_gin_idx
  ON deal_versions USING GIN (normalized_snapshot);
```

The `normalized_snapshot` JSONB must contain the complete current `Deal` shape.

The `snapshot_sha256` is a hash of the exact canonical JSON.

The hash allows the backend to prove that the snapshot was not changed.

The table must be immutable.

Use this trigger:

```sql
CREATE OR REPLACE FUNCTION prevent_deal_version_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'deal_versions rows are immutable';
END;
$$;

CREATE TRIGGER deal_versions_immutable
BEFORE UPDATE OR DELETE ON deal_versions
FOR EACH ROW
EXECUTE FUNCTION prevent_deal_version_mutation();
```

The table should only allow `INSERT`.

### Validation results

```sql
CREATE TABLE validation_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_version_id UUID NOT NULL REFERENCES deal_versions(id),
  rule_code TEXT NOT NULL,
  outcome validation_outcome NOT NULL,
  message TEXT,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX validation_results_version_idx
  ON validation_results(deal_version_id, checked_at DESC);
```

A version may have several validation results.

A version can be published only if:

- No `failed` result exists.
- Any `warning` result has been reviewed.

### Review decisions

```sql
CREATE TABLE review_decisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_version_id UUID NOT NULL REFERENCES deal_versions(id),
  reviewer_subject TEXT NOT NULL,
  decision review_decision NOT NULL,
  reason TEXT,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT review_reason_required CHECK (
    decision = 'approved'
    OR (reason IS NOT NULL AND LENGTH(reason) BETWEEN 3 AND 1000)
  )
);

CREATE INDEX review_decisions_version_idx
  ON review_decisions(deal_version_id, reviewed_at DESC);
```

The `reviewer_subject` is the stable OIDC subject ID.

It should not be a mutable email address.

### Publications

```sql
CREATE TABLE deal_publications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL,
  deal_version_id UUID NOT NULL,
  published_by_subject TEXT NOT NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  superseded_at TIMESTAMPTZ,
  superseded_reason TEXT,
  CONSTRAINT deal_publications_version_belongs_to_deal
    FOREIGN KEY (deal_id, deal_version_id)
    REFERENCES deal_versions(deal_id, id),
  CONSTRAINT deal_publications_supersede_check CHECK (
    (superseded_at IS NULL AND superseded_reason IS NULL)
    OR (superseded_at IS NOT NULL AND superseded_reason IS NOT NULL)
  )
);

CREATE UNIQUE INDEX deal_publications_one_current_idx
  ON deal_publications(deal_id)
  WHERE superseded_at IS NULL;

CREATE INDEX deal_publications_version_idx
  ON deal_publications(deal_version_id);
```

The partial unique index allows only one current publication per deal.

Publishing a new version should be a database transaction.

The transaction should:

1. Check that the candidate has passed validation.
2. Check that the candidate has approval when required.
3. Set the current publication's `superseded_at`.
4. Insert the new publication.

The transaction should fail if any step fails.

### Public published-deals view

```sql
CREATE VIEW public_published_deals AS
SELECT
  d.id AS deal_id,
  d.stable_key,
  d.city_id,
  d.title,
  d.description,
  d.cuisine,
  d.channel,
  dv.id AS deal_version_id,
  dv.normalized_snapshot,
  dv.verified_at,
  dp.published_at
FROM deal_publications dp
JOIN deals d ON d.id = dp.deal_id
JOIN deal_versions dv ON dv.id = dp.deal_version_id
WHERE dp.superseded_at IS NULL
  AND d.is_active = TRUE;
```

The public API should query this view.

The view should expose only public deal fields.

### Mismatch reports

```sql
CREATE TABLE mismatch_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_report_id UUID NOT NULL UNIQUE,
  deal_id UUID NOT NULL REFERENCES deals(id),
  deal_version_id UUID REFERENCES deal_versions(id),
  reason mismatch_reason NOT NULL,
  note TEXT,
  report_hash CHAR(64) NOT NULL,
  review_status mismatch_review_status NOT NULL DEFAULT 'open',
  reported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  resolved_by_subject TEXT,
  CONSTRAINT mismatch_note_length CHECK (
    note IS NULL OR LENGTH(note) BETWEEN 1 AND 1000
  ),
  CONSTRAINT mismatch_report_hash_format CHECK (
    report_hash ~ '^[0-9a-f]{64}$'
  ),
  CONSTRAINT mismatch_resolution_check CHECK (
    (review_status = 'resolved'
      AND resolved_at IS NOT NULL
      AND resolved_by_subject IS NOT NULL)
    OR (review_status <> 'resolved'
      AND resolved_at IS NULL
      AND resolved_by_subject IS NULL)
  )
);

CREATE INDEX mismatch_reports_deal_reported_idx
  ON mismatch_reports(deal_id, reported_at DESC);

CREATE INDEX mismatch_reports_open_idx
  ON mismatch_reports(review_status, reported_at DESC)
  WHERE review_status IN ('open', 'reviewing');
```

The `report_hash` should be an HMAC of request metadata.

It should not store the raw IP address.

The `client_report_id` makes repeated submissions idempotent.

The public API should not insert into this table directly.

It should call a restricted database function:

```sql
CREATE OR REPLACE FUNCTION submit_mismatch_report(
  p_client_report_id UUID,
  p_deal_id UUID,
  p_deal_version_id UUID,
  p_reason mismatch_reason,
  p_note TEXT,
  p_report_hash CHAR(64)
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_report_id UUID;
BEGIN
  IF p_deal_version_id IS NOT NULL
     AND NOT EXISTS (
       SELECT 1
       FROM deal_versions
       WHERE id = p_deal_version_id
         AND deal_id = p_deal_id
     ) THEN
    RAISE EXCEPTION 'deal version does not belong to deal';
  END IF;

  INSERT INTO mismatch_reports (
    client_report_id,
    deal_id,
    deal_version_id,
    reason,
    note,
    report_hash
  )
  VALUES (
    p_client_report_id,
    p_deal_id,
    p_deal_version_id,
    p_reason,
    p_note,
    p_report_hash
  )
  ON CONFLICT (client_report_id) DO NOTHING
  RETURNING id INTO v_report_id;

  RETURN v_report_id;
END;
$$;

REVOKE ALL ON FUNCTION submit_mismatch_report(
  UUID,
  UUID,
  UUID,
  mismatch_reason,
  TEXT,
  CHAR(64)
) FROM PUBLIC;
```

The function owner should be the migration role.

Only the API database role should execute this function.

### Admin identities and audit log

```sql
CREATE TABLE admin_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  oidc_subject TEXT NOT NULL UNIQUE,
  email CITEXT NOT NULL,
  display_name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE admin_role_assignments (
  admin_account_id UUID NOT NULL REFERENCES admin_accounts(id),
  role admin_role NOT NULL,
  assigned_by_subject TEXT NOT NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (admin_account_id, role)
);

CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_subject TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id UUID,
  before_json JSONB,
  after_json JSONB,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  request_id UUID NOT NULL
);

CREATE INDEX audit_log_actor_idx
  ON audit_log(actor_subject, occurred_at DESC);

CREATE INDEX audit_log_target_idx
  ON audit_log(target_type, target_id, occurred_at DESC);
```

The audit log should be append-only.

Use this trigger to prevent updates and deletes:

```sql
CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'audit_log rows are append-only';
END;
$$;

CREATE TRIGGER audit_log_append_only
BEFORE UPDATE OR DELETE ON audit_log
FOR EACH ROW
EXECUTE FUNCTION prevent_audit_log_mutation();
```

The application roles should not have `TRUNCATE` permission.

### Required database constraints

The database should enforce:

- Valid city and branch relationships.
- Valid deal and version relationships.
- One current publication per deal.
- Positive version numbers.
- Positive prices and fee values.
- Valid discount percentages.
- Valid card tiers.
- Valid allowed-day arrays.
- Valid fulfillment modes.
- Valid snapshot hashes.
- Valid raw response hashes.
- Required review reasons.
- Required mismatch note length.

The backend should also validate these rules in application code.

The database constraints are the final safety net.

## 37. Security

### Use HTTPS everywhere

The frontend, API, CDN, worker, and object storage must use HTTPS.

The API should:

- Redirect HTTP to HTTPS.
- Use HSTS.
- Reject old TLS versions.
- Use a valid certificate.

The public CDN should use HTTPS-only mode.

### Separate public and admin systems

The public API should have only read operations.

The admin API should be on a separate route or service.

The admin service should have:

- No public DNS name if possible.
- OIDC authentication.
- MFA requirement.
- Role checks.
- Short-lived sessions.

The public API should not accept admin tokens.

The admin API should not accept anonymous requests.

### Use OIDC and MFA

Admin users should sign in through an OIDC provider.

The backend should verify:

- Issuer
- Audience
- Signature
- Expiry
- Required role claim

The OIDC provider should require MFA.

The backend should not store passwords.

The backend should use the OIDC subject as the stable actor ID.

### Use role-based access

Use these roles:

- **Operator:** create and edit candidates.
- **Reviewer:** approve or reject candidates.
- **Admin:** manage users and system configuration.

An operator should not publish a deal.

A reviewer should not edit source credentials.

An admin should not bypass audit logs.

### Use separate database roles

Create separate PostgreSQL roles:

- `bachatbite_api`
- `bachatbite_worker`
- `bachatbite_reviewer`
- `bachatbite_migration`

The API role should:

- Select from `public_published_deals`.
- Insert mismatch reports through a restricted function.
- Have no access to raw snapshots.
- Have no access to deal-version insert operations.

The worker role should:

- Insert ingestion runs.
- Insert raw snapshot metadata.
- Insert candidate deal versions.
- Insert validation results.
- Select ingestion source configuration.
- Have no publish permission.

The reviewer role should:

- Select candidates and validation results.
- Execute the publish stored procedure.
- Execute the rollback stored procedure.
- Have no direct insert or update access to publication tables.

The migration role should:

- Run schema migrations.
- Have no application runtime access.

The migration role should be used only from a protected deployment pipeline.

The database roles should be created with no default privileges:

```sql
CREATE ROLE bachatbite_api LOGIN;
CREATE ROLE bachatbite_worker LOGIN;
CREATE ROLE bachatbite_reviewer LOGIN;
CREATE ROLE bachatbite_migration LOGIN;

REVOKE ALL ON SCHEMA public FROM PUBLIC;

GRANT USAGE ON SCHEMA public TO
  bachatbite_api,
  bachatbite_worker,
  bachatbite_reviewer;

GRANT SELECT ON public_published_deals TO bachatbite_api;

GRANT EXECUTE ON FUNCTION submit_mismatch_report(
  UUID,
  UUID,
  UUID,
  mismatch_reason,
  TEXT,
  CHAR(64)
) TO bachatbite_api;

GRANT SELECT ON ingestion_sources TO bachatbite_worker;

GRANT INSERT ON
  ingestion_runs,
  raw_snapshots,
  deal_versions,
  validation_results
TO bachatbite_worker;

GRANT UPDATE (
  status,
  completed_at,
  fetched_count,
  parsed_count,
  rejected_count,
  error_message
) ON ingestion_runs TO bachatbite_worker;

GRANT SELECT ON
  ingestion_runs,
  raw_snapshots,
  deal_versions,
  validation_results
TO bachatbite_worker;

GRANT SELECT ON
  deals,
  deal_versions,
  validation_results,
  review_decisions,
  deal_publications
TO bachatbite_reviewer;

GRANT EXECUTE ON FUNCTION publish_deal_version(
  UUID,
  UUID,
  TEXT,
  UUID
) TO bachatbite_reviewer;

GRANT EXECUTE ON FUNCTION rollback_deal_version(
  UUID,
  UUID,
  TEXT,
  UUID
) TO bachatbite_reviewer;

GRANT ALL PRIVILEGES ON SCHEMA public TO bachatbite_migration;
```

The migration role should own the tables and security-definer functions.

The migration role should not be available to the API or worker containers.

The API role should not receive `SELECT` on `raw_snapshots`.

The worker role should not receive `UPDATE` or `DELETE` on `deal_versions`.

The reviewer role should not receive direct `INSERT` or `UPDATE` on `deal_publications`.

### Use stored procedures for risky operations

Publishing should not be a direct table update.

Use a database function such as:

```sql
publish_deal_version(
  p_deal_id UUID,
  p_deal_version_id UUID,
  p_actor_subject TEXT,
  p_request_id UUID
)
```

The function should:

1. Check that the version belongs to the deal.
2. Check that validation has passed.
3. Check that approval exists when required.
4. Check that the actor has reviewer permission.
5. Supersede the current publication.
6. Insert the new publication.
7. Write an audit-log entry.
8. Commit all changes together.

This is a concrete implementation:

```sql
CREATE OR REPLACE FUNCTION publish_deal_version(
  p_deal_id UUID,
  p_deal_version_id UUID,
  p_actor_subject TEXT,
  p_request_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_publication_id UUID;
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM admin_accounts aa
    JOIN admin_role_assignments ara
      ON ara.admin_account_id = aa.id
    WHERE aa.oidc_subject = p_actor_subject
      AND aa.is_active = TRUE
      AND ara.role = 'reviewer'
  ) THEN
    RAISE EXCEPTION 'actor is not an active reviewer';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM deal_versions
    WHERE id = p_deal_version_id
      AND deal_id = p_deal_id
  ) THEN
    RAISE EXCEPTION 'deal version does not belong to deal';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM validation_results
    WHERE deal_version_id = p_deal_version_id
      AND outcome = 'failed'
  ) THEN
    RAISE EXCEPTION 'deal version has failed validation';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM validation_results
    WHERE deal_version_id = p_deal_version_id
      AND outcome = 'passed'
  ) THEN
    RAISE EXCEPTION 'deal version has not passed validation';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM review_decisions
    WHERE deal_version_id = p_deal_version_id
      AND decision IN ('approved', 'edited')
  ) THEN
    RAISE EXCEPTION 'deal version has no approval';
  END IF;

  UPDATE deal_publications
  SET
    superseded_at = NOW(),
    superseded_reason = 'superseded by newer publication'
  WHERE deal_id = p_deal_id
    AND superseded_at IS NULL;

  INSERT INTO deal_publications (
    deal_id,
    deal_version_id,
    published_by_subject
  )
  VALUES (
    p_deal_id,
    p_deal_version_id,
    p_actor_subject
  )
  RETURNING id INTO v_publication_id;

  INSERT INTO audit_log (
    actor_subject,
    action,
    target_type,
    target_id,
    after_json,
    request_id
  )
  VALUES (
    p_actor_subject,
    'publish_deal_version',
    'deal_version',
    p_deal_version_id,
    jsonb_build_object(
      'deal_id', p_deal_id,
      'publication_id', v_publication_id
    ),
    p_request_id
  );

  RETURN v_publication_id;
END;
$$;

CREATE OR REPLACE FUNCTION rollback_deal_version(
  p_deal_id UUID,
  p_deal_version_id UUID,
  p_actor_subject TEXT,
  p_request_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_publication_id UUID;
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM admin_accounts aa
    JOIN admin_role_assignments ara
      ON ara.admin_account_id = aa.id
    WHERE aa.oidc_subject = p_actor_subject
      AND aa.is_active = TRUE
      AND ara.role = 'reviewer'
  ) THEN
    RAISE EXCEPTION 'actor is not an active reviewer';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM deal_versions
    WHERE id = p_deal_version_id
      AND deal_id = p_deal_id
  ) THEN
    RAISE EXCEPTION 'deal version does not belong to deal';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM deal_publications
    WHERE deal_id = p_deal_id
      AND deal_version_id = p_deal_version_id
  ) THEN
    RAISE EXCEPTION 'deal version was never published';
  END IF;

  UPDATE deal_publications
  SET
    superseded_at = NOW(),
    superseded_reason = 'superseded by rollback'
  WHERE deal_id = p_deal_id
    AND superseded_at IS NULL;

  INSERT INTO deal_publications (
    deal_id,
    deal_version_id,
    published_by_subject
  )
  VALUES (
    p_deal_id,
    p_deal_version_id,
    p_actor_subject
  )
  RETURNING id INTO v_publication_id;

  INSERT INTO audit_log (
    actor_subject,
    action,
    target_type,
    target_id,
    after_json,
    request_id
  )
  VALUES (
    p_actor_subject,
    'rollback_deal_version',
    'deal_version',
    p_deal_version_id,
    jsonb_build_object(
      'deal_id', p_deal_id,
      'publication_id', v_publication_id
    ),
    p_request_id
  );

  RETURN v_publication_id;
END;
$$;

REVOKE ALL ON FUNCTION publish_deal_version(
  UUID,
  UUID,
  TEXT,
  UUID
) FROM PUBLIC;

REVOKE ALL ON FUNCTION rollback_deal_version(
  UUID,
  UUID,
  TEXT,
  UUID
) FROM PUBLIC;
```

The function should use `SECURITY DEFINER`.

It should set a fixed search path.

It should revoke direct execution from `PUBLIC`.

Only the reviewer database role should execute it.

### Keep database access private

The PostgreSQL database should not have a public IP.

It should be reachable only from:

- The API service
- The worker service
- The migration pipeline

The database should require TLS.

The database should use network security groups or firewall rules.

The database password should be stored in a secrets manager.

The password should never appear in:

- Source code
- Git
- Docker images
- Frontend JavaScript
- Logs

### Protect secrets

Use a managed secrets service.

Examples include:

- AWS Secrets Manager
- Google Secret Manager
- Azure Key Vault

The backend should fetch secrets at runtime.

The backend should rotate:

- Database passwords
- OIDC client secrets
- Worker API tokens
- Object-storage credentials

The frontend should have no backend secrets.

### Validate every input

The API should validate:

- City slug
- Deal ID
- Report reason
- Report note length
- Client report ID
- Pagination values
- Request size
- Content type

Use strict schemas.

Reject unknown fields.

Use parameterized database queries.

Never build SQL with raw user input.

### Limit request size and rate

The public API should enforce:

- Request size limits
- Per-IP rate limits
- Per-client rate limits
- CDN caching
- Request timeout limits

The mismatch-report endpoint should have a stricter limit.

The API should use a token bucket or equivalent algorithm.

The API should return a standard `429 Too Many Requests` response.

### Protect mismatch reports

Mismatch reports are anonymous.

The backend should not store:

- Raw IP addresses
- Browser fingerprints
- Card preferences
- Card details
- Full backup JSON

The backend may store:

- A salted HMAC of the IP address
- A short-lived abuse-control key
- The deal ID
- The reason
- The optional note
- A client report ID

The HMAC key should be in a secrets manager.

The HMAC key should rotate.

The backend should delete old abuse-control metadata.

### Prevent data leakage

The public API should return only:

- Public deal fields
- Verification timestamps
- Source labels
- Publication timestamps

It should not return:

- Raw snapshots
- Parser errors
- Internal source credentials
- Reviewer identity
- Admin account details
- Database errors
- Stack traces

The API should use generic error responses.

Detailed errors should go only to protected logs.

### Protect object storage

Raw source responses should use private object storage.

The bucket should:

- Block public access.
- Use server-side encryption.
- Require TLS.
- Use lifecycle rules.
- Restrict access by service role.
- Enable access logging.

The worker should upload raw responses.

The reviewer service should download them only when needed.

The public API should never have object-storage access.

### Use secure headers

The frontend and API should use:

- `Content-Security-Policy`
- `Strict-Transport-Security`
- `X-Content-Type-Options`
- `Referrer-Policy`
- `Permissions-Policy`
- `Cross-Origin-Opener-Policy`
- `Cross-Origin-Resource-Policy`

The frontend should avoid unsafe inline scripts.

The frontend should use nonces or hashes when inline scripts are required.

### Configure CORS carefully

The public API should allow only the expected frontend origins.

It should not use `Access-Control-Allow-Origin: *` for authenticated routes.

The API should reject unknown origins for admin operations.

The static PWA can use the public API domain.

The API should use explicit allowed origins.

### Log safely

Logs should contain:

- Request ID
- Route
- Status code
- Duration
- Worker source ID
- Error code

Logs should not contain:

- Card details
- Raw request bodies
- Authorization headers
- OIDC tokens
- Database passwords
- Raw IP addresses
- Full backup JSON

Use structured JSON logs.

Use log redaction for sensitive fields.

### Monitor and alert

The system should alert on:

- Repeated API 5xx responses
- Repeated worker failures
- Database connection failures
- Publish failures
- Sudden large price changes
- A source returning unexpected HTML
- High mismatch-report volume
- Repeated rate-limit violations
- Admin login anomalies

The alerts should go to a protected operator channel.

### Back up and recover

PostgreSQL should have:

- Automated daily backups
- Point-in-time recovery
- Encrypted backups
- A tested restore procedure
- A recovery time objective
- A recovery point objective

The database backup should be separate from the application server.

The backup should be tested regularly.

### Keep dependencies secure

The project should:

- Pin dependency versions.
- Run dependency vulnerability scans.
- Run container vulnerability scans.
- Update supported runtime versions.
- Remove unused packages.
- Use signed container images.

The deployment pipeline should block known critical vulnerabilities.

### Use audit logs

The audit log should record:

- Who approved a deal
- Who rejected a deal
- Who published a deal
- Who rolled back a deal
- Who changed a source
- Who changed an admin role

The audit log should be append-only.

The audit log should have no application update or delete permission.

### Test the security

Before launch:

- Run static application security testing.
- Run dependency scans.
- Run secret scans.
- Run a penetration test.
- Test admin-role boundaries.
- Test database-role boundaries.
- Test public endpoint data leakage.
- Test rate limits.
- Test restore procedures.

The security tests should run again after major changes.

### Simple security summary

The frontend should store only local card preferences.

The backend should store only public deal data and anonymous reports.

The public API should be read-only.

The admin API should require OIDC, MFA, and roles.

The database should use separate service roles.

The worker should not publish.

The reviewer should publish only through a protected procedure.

Raw responses should remain private.

Secrets should remain in a secrets manager.

The system should log, alert, audit, and back up every important action.
