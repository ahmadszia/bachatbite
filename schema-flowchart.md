# BachatBite Database Schema Flowchart

This document shows how the database tables connect.

It explains:

- How a deal is created
- How a deal snapshot is stored
- How a snapshot becomes published
- How raw source data is kept
- How mismatch reports are stored
- How security controls protect the database

The diagram uses the PostgreSQL schema as the main design.

## 1. High-level database flow

```mermaid
flowchart LR
    Source[External source] --> Worker[Ingestion worker]
    Worker --> Run[ingestion_runs]
    Worker --> Raw[raw_snapshots]
    Worker --> Version[deal_versions]
    Worker --> Validation[validation_results]

    Version --> Review[review_decisions]
    Validation --> Review

    Review --> Publish[deal_publications]
    Version --> Publish
    Publish --> PublicView[public_published_deals]
    PublicView --> API[Public API]

    User[App user] --> Report[mismatch_reports]
    Report --> ReviewQueue[Operator review queue]
    ReviewQueue --> Version

    Publish --> Audit[audit_log]
    Review --> Audit
```

## 2. Reference data flow

```mermaid
flowchart TD
    City[cities]
    Brand[brands]
    Branch[branches]
    Deal[deals]

    City --> Branch
    Brand --> Branch
    Branch --> Deal
    City --> Deal
```

The `cities` table stores supported cities.

The `brands` table stores restaurant brands.

The `branches` table stores a brand's physical location in a city.

The `deals` table stores the stable identity of one deal.

The `deals` table does not store every changing price.

Changing deal data belongs in `deal_versions`.

## 3. Ingestion flow

```mermaid
flowchart TD
    SourceConfig[ingestion_sources]
    Run[ingestion_runs]
    Raw[raw_snapshots]
    Version[deal_versions]
    Validation[validation_results]

    SourceConfig --> Run
    Run --> Raw
    Run --> Version
    SourceConfig --> Version
    Raw --> Version
    Version --> Validation
```

An ingestion source defines:

- Where to fetch data
- Which parser to use
- How often to fetch
- Whether the source is active

An ingestion run records:

- When the worker started
- When the worker finished
- How many records were fetched
- How many records were parsed
- How many records failed
- Which worker version ran

A raw snapshot stores the original source response.

A deal version stores the normalized and validated deal snapshot.

Validation results explain whether a candidate passed, warned, or failed.

## 4. Deal version flow

```mermaid
flowchart TD
    Deal[deals]
    Version1[deal_versions - version 1]
    Version2[deal_versions - version 2]
    Version3[deal_versions - version 3]

    Deal --> Version1
    Deal --> Version2
    Deal --> Version3

    Version1 --> Published1[publication - old]
    Version2 --> Published2[publication - old]
    Version3 --> Published3[publication - current]
```

One deal can have many versions.

Each version is immutable.

The database should not update or delete an old version.

The system should create a new version when deal data changes.

Only one version should be current at a time.

## 5. Publication flow

```mermaid
flowchart TD
    Version[deal_versions]
    Validation[validation_results]
    Review[review_decisions]
    PublishFunction[publish_deal_version function]
    Publication[deal_publications]
    Current[Current publication]
    Old[Superseded publication]
    PublicView[public_published_deals view]
    API[Public API]

    Version --> Validation
    Validation --> PublishFunction
    Review --> PublishFunction
    Version --> PublishFunction

    PublishFunction --> Old
    PublishFunction --> Current
    Current --> Publication
    Old --> Publication

    Publication --> PublicView
    PublicView --> API
```

The publish function checks:

- The version belongs to the requested deal.
- Validation has passed.
- No validation failure exists.
- A reviewer approved the version.
- The actor is an active reviewer.

The publish function then:

1. Marks the current publication as superseded.
2. Inserts the new publication.
3. Writes an audit record.
4. Commits all changes together.

The public API reads from `public_published_deals`.

The public API should not read directly from candidate versions.

## 6. Validation and review flow

```mermaid
flowchart TD
    Candidate[Candidate deal version]
    Validation[validation_results]

    Candidate --> Validation

    Validation --> Passed[Passed]
    Validation --> Warning[Warning]
    Validation --> Failed[Failed]

    Passed --> AutoDecision[Automatic publish check]
    Warning --> ManualReview[Manual review]
    Failed --> Reject[Reject candidate]

    ManualReview --> Approved[review_decisions: approved]
    ManualReview --> Edited[review_decisions: edited]
    ManualReview --> Rejected[review_decisions: rejected]

    Approved --> Publish[Publish]
    Edited --> Publish
    AutoDecision --> Publish
    Rejected --> Stop[Do not publish]
```

A candidate can receive several validation results.

A candidate should not publish when:

- A failed validation exists.
- The required approval is missing.
- A reviewer rejected the candidate.

A warning should be reviewed before publication.

## 7. Raw snapshot storage

```mermaid
flowchart TD
    Worker[Ingestion worker]
    RawObject[Private object storage]
    RawMetadata[raw_snapshots table]
    Version[deal_versions table]
    Reviewer[Reviewer]

    Worker --> RawObject
    Worker --> RawMetadata
    RawMetadata --> RawObject
    RawMetadata --> Version
    Reviewer --> RawObject
```

The original HTML or JSON should be stored in private object storage.

The `raw_snapshots` table stores metadata:

- Source ID
- Ingestion run ID
- Source URL
- HTTP status
- Content type
- File size
- SHA-256 hash
- Object-storage key
- Fetch timestamp

The public API should never access raw snapshots.

## 8. Mismatch report flow

```mermaid
flowchart TD
    User[App user]
    API[Public API]
    Function[submit_mismatch_report function]
    Report[mismatch_reports]
    Queue[Review queue]
    Operator[Operator]

    User --> API
    API --> Function
    Function --> Report
    Report --> Queue
    Queue --> Operator
    Operator --> Report
```

The public API should not insert directly into `mismatch_reports`.

It should call `submit_mismatch_report`.

The function checks:

- The deal exists.
- The optional deal version belongs to the deal.
- The report ID is valid.
- The note is within the allowed length.

The `client_report_id` makes repeated submissions idempotent.

The backend should not store card preferences in reports.

## 9. Security role flow

```mermaid
flowchart TD
    APIContainer[Public API container]
    WorkerContainer[Ingestion worker container]
    ReviewerContainer[Reviewer container]
    MigrationPipeline[Migration pipeline]

    ApiRole[bachatbite_api role]
    WorkerRole[bachatbite_worker role]
    ReviewerRole[bachatbite_reviewer role]
    MigrationRole[bachatbite_migration role]

    Database[(PostgreSQL database)]

    APIContainer --> ApiRole
    WorkerContainer --> WorkerRole
    ReviewerContainer --> ReviewerRole
    MigrationPipeline --> MigrationRole

    ApiRole --> Database
    WorkerRole --> Database
    ReviewerRole --> Database
    MigrationRole --> Database
```

The API role should:

- Read `public_published_deals`.
- Execute `submit_mismatch_report`.
- Have no access to raw snapshots.
- Have no deal-version write access.

The worker role should:

- Insert ingestion runs.
- Insert raw snapshot metadata.
- Insert candidate deal versions.
- Insert validation results.
- Read source configuration.
- Have no publish permission.

The reviewer role should:

- Read candidates and validation results.
- Execute publish and rollback functions.
- Have no direct publication-table write access.

The migration role should:

- Create and change tables.
- Create functions and triggers.
- Be available only to the protected migration pipeline.

## 10. Complete PostgreSQL schema

```mermaid
erDiagram
    CITIES ||--o{ BRANCHES : contains
    BRANDS ||--o{ BRANCHES : operates
    CITIES ||--o{ DEALS : has
    BRANCHES ||--o{ DEALS : offers

    DEALS ||--o{ DEAL_VERSIONS : has
    INGESTION_SOURCES ||--o{ INGESTION_RUNS : creates
    INGESTION_SOURCES ||--o{ RAW_SNAPSHOTS : produces
    INGESTION_RUNS ||--o{ RAW_SNAPSHOTS : contains
    INGESTION_SOURCES ||--o{ DEAL_VERSIONS : verifies
    RAW_SNAPSHOTS o|--o{ DEAL_VERSIONS : supports

    DEAL_VERSIONS ||--o{ VALIDATION_RESULTS : receives
    DEAL_VERSIONS ||--o{ REVIEW_DECISIONS : receives
    DEAL_VERSIONS ||--o{ DEAL_PUBLICATIONS : is_published_as
    DEALS ||--o{ DEAL_PUBLICATIONS : has

    DEALS ||--o{ MISMATCH_REPORTS : receives
    DEAL_VERSIONS o|--o{ MISMATCH_REPORTS : references

    ADMIN_ACCOUNTS ||--o{ ADMIN_ROLE_ASSIGNMENTS : receives
    ADMIN_ACCOUNTS ||--o{ AUDIT_LOG : performs
```

## 11. Table relationship details

### `cities`

`cities` is a parent of `branches` and `deals`.

It stores:

- City ID
- City slug
- City name
- Province
- Time zone
- Active status

### `brands`

`brands` is a parent of `branches`.

It stores:

- Brand ID
- Brand slug
- Brand name
- Initials
- Brand color
- Logo URL
- Active status

### `branches`

`branches` connects a brand to a city.

It stores:

- Branch ID
- Brand ID
- City ID
- Branch name
- Address
- Latitude
- Longitude
- Opening hour
- Closing hour
- Active status

### `deals`

`deals` stores stable deal identity.

It connects to:

- One branch
- One city

It stores:

- Deal ID
- Stable key
- Branch ID
- City ID
- Title
- Description
- Cuisine
- Channel
- Active status

### `deal_versions`

`deal_versions` stores immutable snapshots.

It connects to:

- One deal
- One ingestion source
- Optional raw snapshot

It stores:

- Version ID
- Deal ID
- Version number
- Complete normalized snapshot
- Snapshot SHA-256 hash
- Source ID
- Raw snapshot ID
- Verification timestamp
- Creation timestamp
- Creator identity

### `ingestion_sources`

`ingestion_sources` stores source configuration.

It is a parent of:

- `ingestion_runs`
- `raw_snapshots`
- `deal_versions`

It stores:

- Source ID
- Source slug
- Source name
- Source type
- Source URL
- Parser version
- Schedule
- Active status
- Last success time
- Last failure time

### `ingestion_runs`

`ingestion_runs` records one worker execution.

It connects to one ingestion source.

It stores:

- Run ID
- Source ID
- Status
- Start time
- Completion time
- Fetched count
- Parsed count
- Rejected count
- Error message
- Worker version

### `raw_snapshots`

`raw_snapshots` stores metadata for original source responses.

It connects to:

- One ingestion run
- One ingestion source

It stores:

- Raw snapshot ID
- Run ID
- Source ID
- Source URL
- HTTP status
- Content type
- File size
- SHA-256 hash
- Object-storage key
- Fetch timestamp
- Parser version

### `validation_results`

`validation_results` stores validation checks for one deal version.

It stores:

- Validation result ID
- Deal version ID
- Rule code
- Outcome
- Message
- Check timestamp

### `review_decisions`

`review_decisions` stores an operator's decision.

It stores:

- Review decision ID
- Deal version ID
- Reviewer OIDC subject
- Decision
- Reason
- Review timestamp

### `deal_publications`

`deal_publications` records which deal version is public.

It stores:

- Publication ID
- Deal ID
- Deal version ID
- Publisher OIDC subject
- Published timestamp
- Superseded timestamp
- Superseded reason

Only one publication per deal should be current.

### `mismatch_reports`

`mismatch_reports` stores anonymous user feedback.

It connects to:

- One deal
- Optional deal version

It stores:

- Report ID
- Client report ID
- Deal ID
- Deal version ID
- Reason
- Optional note
- Report hash
- Review status
- Report timestamp
- Resolution timestamp
- Resolver subject

### `admin_accounts`

`admin_accounts` stores protected operator identities.

It stores:

- Account ID
- OIDC subject
- Email
- Display name
- Active status
- Creation timestamp
- Update timestamp

### `admin_role_assignments`

`admin_role_assignments` connects an account to a role.

Roles are:

- Operator
- Reviewer
- Admin

### `audit_log`

`audit_log` stores append-only system actions.

It stores:

- Audit ID
- Actor subject
- Action
- Target type
- Target ID
- Before JSON
- After JSON
- Occurrence timestamp
- Request ID

## 12. SQLite logical flow

SQLite should use the same logical table structure.

The main differences are:

- UUID values are stored as `TEXT`.
- Boolean values are stored as `INTEGER`.
- Enum values are stored as `TEXT`.
- JSON snapshots are stored as JSON text.
- Database roles are replaced by application permissions.
- One server process should be the main writer.

```mermaid
flowchart TD
    API[Public API]
    Worker[Ingestion worker]
    Repo[Repository layer]
    SQLite[(SQLite database)]

    API --> Repo
    Worker --> Repo
    Repo --> SQLite

    API --> PublicRead[Published deal reads]
    API --> ReportWrite[Mismatch report writes]
    Worker --> IngestionWrite[Ingestion and candidate writes]
    Worker --> PublishWrite[Publication transaction]
```

SQLite cannot provide PostgreSQL-style database roles.

The backend must enforce permissions in application code.

The repository layer should prevent:

- Public API access to raw snapshots.
- Public API access to candidate deal versions.
- Worker access to direct publication-table updates.
- Reviewer access to source credentials.

## 13. Security boundary flow

```mermaid
flowchart LR
    Frontend[Static frontend]
    PublicAPI[Public API]
    AdminAPI[Admin API]
    Worker[Worker]
    DB[(Database)]
    Raw[(Private raw storage)]

    Frontend -->|Published deals only| PublicAPI
    Frontend -->|Anonymous mismatch report| PublicAPI

    AdminAPI -->|OIDC + MFA + role| DB
    Worker -->|Ingestion writes| DB
    Worker -->|Raw source response| Raw

    PublicAPI -->|Read published deals| DB
    PublicAPI -->|Insert report through function| DB

    DB x--x Frontend
    Raw x--x Frontend
```

The frontend should never connect directly to the database.

The public API should never receive card preferences.

The worker should never publish without review rules.

The raw object storage should remain private.

## 14. Simple summary

The database has three main parts.

### Reference data

Reference data includes:

- Cities
- Brands
- Branches
- Deals

### Ingestion and history

Ingestion history includes:

- Ingestion sources
- Ingestion runs
- Raw snapshots
- Deal versions
- Validation results
- Review decisions

### Publication and feedback

Publication and feedback includes:

- Deal publications
- Public published-deals view
- Mismatch reports
- Audit log

The flow is:

```text
Source
  -> ingestion run
  -> raw snapshot
  -> candidate deal version
  -> validation
  -> review
  -> publication
  -> public API
  -> frontend
```
