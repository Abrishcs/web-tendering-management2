# WSU Tendering System — Use Case Aligned Requirements (SRS Extract)

## 1. Scope
A web and Android-based tendering management system for WSU supporting end-to-end tender lifecycle: advertisement, bidder participation, evaluations (technical and financial), payments, and result publication across defined organizational roles.

Actors per use case diagram:
- Bidder
- Admin
- Purchase Officer
- Tender Committee
- Finance Officer
- Technical Evaluator

System-wide common use cases: `login`, `logout`, `view result`, `generate notification`.


## 2. Functional Requirements by Actor

### 2.1 Bidder
1. Register account
2. Login/Logout
3. View available tenders and download tender documents
4. Place bid (submit proposal and required documents)
5. Make a payment (bid/security/processing fee)
6. Offer complaint on tender outcome or process
7. View result (award status, score, rank)

Implementation mapping:
- Frontend: `frontend/src/components/bids/*`, `PublicTenderBrowsing.js`, `PlaceBid.js`, `PaymentSystem.js`, `ComplaintSystem.js`, `DocumentDownload.js`, `MyBids.js`.
- Backend: routes `backend/routes/tenders.js`, `bids.js`, `payments.js`, `complaints.js`, `documentRoutes.js`; models `Bid.js`, `Payment.js`, `Complaint.js`, `Document.js`.
- Privacy: Bidder document privacy enforced (see `BIDDER_DOCUMENT_PRIVACY_IMPLEMENTATION.md`).

Identified gaps/corrections:
- Ensure registration endpoint and validations cover phone/email uniqueness and strong password policy.
- Confirm payment proof storage and reconciliation with Finance Officer workflow (see §2.4).


### 2.2 Admin
1. Manage accounts (create/update/disable users and roles)
2. Approve requests (e.g., bidder onboarding, employee accounts)
3. Register employees
4. View complaints
5. View result

Implementation mapping:
- Frontend admin: `components/admin/*` (UserManagement, EmployeeRegistration, BidderApprovalManagement, ComplaintManagement, AdminDashboard).
- Backend: `routes/users.js`, `routes/complaints.js`.

Gaps/corrections:
- Add audit trail for admin actions (create/update/disable) (§3.7).
- Enforce least-privilege RBAC in middleware (`middleware/auth.js`) for each admin endpoint.


### 2.3 Purchase Officer
1. Open tender
2. Close tender
3. Extend tender date
4. Cancel tender
5. Post tender advertisement
6. Upload tender documents
7. Generate notification (included automatically on lifecycle events)

Implementation mapping:
- Frontend: `components/tenders/*` (CreateTender, ManageTenders, UploadTenderDocuments, TenderLifecycleManagement).
- Backend: `routes/tenders.js`, `routes/notifications.js`, `utils/tenderCron.js` (auto-close), `utils/notification.js`.

Gaps/corrections:
- Validate date changes (extend only to future, close not earlier than open date) and send notifications to relevant audiences only.


### 2.4 Finance Officer
1. Verify financial document
2. Approve payment request
3. Validate budget compliance
4. Review financial evaluation

Implementation mapping:
- Frontend: `components/finance/FinancialReview.js`, `components/bids/FinancialReportGeneration.js`.
- Backend: `routes/payments.js`, `routes/evaluations.js`.

Gaps/corrections:
- Enforce separation of duties: finance cannot modify tender/evaluation data, only review/approve.
- Upload verification artifacts linked to `Payment` records; status transitions auditable.


### 2.5 Technical Evaluator
1. Evaluate technical compliance
2. Contribute to evaluation dashboards

Implementation mapping:
- Frontend: `components/technical/*` (TechnicalEvaluation, PhysicalInspection, TechnicalDashboard).
- Backend: `routes/evaluation.js` or `routes/evaluations.js` (normalize to one), `models/Bid.js`.

Gaps/corrections:
- Define canonical evaluation schema: criteria, weights, scores, comments, attachment links.
- Prevent seeing other bidders’ private docs before closing (covered by privacy rules).


### 2.6 Tender Committee
1. Download tender documents
2. Generate financial report (aggregated view)
3. View result

Implementation mapping:
- Frontend: `components/tenders/CommitteeTenders.js`, `FinancialReportGeneration.js`, `dashboard/Dashboard.js`.
- Backend: `routes/tenders.js`, `routes/evaluations.js`.

Gaps/corrections:
- Ensure committee role has read-only access to bids during evaluation; no write operations.


## 3. Cross-Cutting Functional Requirements
1. Authentication and Authorization (JWT, RBAC by role)
2. Notifications for lifecycle events (open/extend/close/cancel/upload, payments, complaints)
3. Auto-close tenders after `closingDate`
4. Result publication with calculated winners and scores
5. Complaint workflow with statuses (submitted, under review, resolved)


## 4. Non-Functional Requirements (NFRs) and Status

### 4.1 Security
- JWT-based auth; enforce `Authorization: Bearer` on all protected endpoints.
- RBAC: restrict endpoints per role (Bidder/Admin/PurchaseOfficer/Finance/Technical/Committee).
- Document privacy before closing date (implemented).
- Password policy and secure storage (bcrypt/scrypt) — verify in `User.js`.
- Input validation and sanitization on all POST/PUT.
- File upload scanning/whitelisting by MIME and size (`middleware/upload.js`).

Actions to correct:
- Add centralized RBAC middleware with per-route role arrays.
- Add validation layer (e.g., `express-validator` or custom) for requests.
- Rate-limit auth endpoints; enable CORS policy.

### 4.2 Performance and Scalability
- Pagination on tenders, bids, notifications.
- Efficient document listing with selective fields and indexing on `tenderId`, `bidderId`, `createdAt`.

Actions:
- Ensure Mongo indexes on `Tender`, `Bid`, `Document`, `Notification` models.

### 4.3 Availability and Reliability
- Graceful handling of cron-based auto-close with idempotency.
- Retry strategy for external storage (Cloudinary/S3) in `config/cloudinary.js`.

Actions:
- Add health-check endpoint and logging around cron runs.

### 4.4 Usability and Accessibility
- Consistent UI theme and animations (documented in `BIDDER_UI_SUMMARY.md`).
- Clear empty/loading/permission states.

Actions:
- Provide keyboard navigation and ARIA labels for key components.

### 4.5 Compliance and Auditability
- Maintain audit logs for admin/user changes, tender state changes, evaluations, and finance approvals.
- Retain immutable history for evaluation scoring changes.

Actions:
- Introduce `AuditLog` model and log writes in controllers.

### 4.6 Privacy and Data Protection
- Enforce least disclosure: only necessary fields returned.
- Redact PII in logs and API responses where not needed.

Actions:
- Review all list endpoints for field projection.

### 4.7 Observability
- Structured logs for key actions; error tracking.

Actions:
- Add request-id, correlation-id in logs.


## 5. API Harmonization and Naming
- Consolidate evaluation routes: prefer `routes/evaluations.js` and remove/merge `evaluation.js` to avoid duplication.
- Ensure consistent REST patterns: nouns, plural resources, status transitions via subpaths (e.g., `/payments/:id/approve`).


## 6. Data Model Notes
- `Document`: includes `bidderId` nullable; index `{ tenderId: 1, bidderId: 1 }`.
- `Bid`: ensure references to `Tender` and `User`, and fields for technical/financial scores and status.
- `Payment`: link to `Bid` or `Tender` and `User`; track verification status, approver, timestamp.


## 7. Validation Rules (Illustrative)
- Tender open date < closing date; extensions must be > current closing date.
- Bids cannot be submitted after closing.
- Payments cannot be approved unless verified.
- Complaints must reference a valid tender or decision id.


## 8. Notifications (per Use Case)
- Open, Close, Extend, Cancel Tender
- Document Uploaded
- Payment Verified/Approved
- Evaluation Submitted/Updated
- Result Published

Implementation: `utils/notification.js`, `routes/notifications.js` with unread counts and mark-as-read.


## 9. Result Publication
- After evaluations and finance checks, compute winner based on configured criteria.
- Publish results to Bidders, Committee, and Admin; store snapshot for audit.

Actions:
- Provide endpoint `/tenders/:id/results` returning ranked bids with scores and reasons.


## 10. Open Issues and Action Items
- Add RBAC guard on every route; document allowed roles.
- Normalize evaluation routes and schema; implement indices.
- Implement `AuditLog` and wire to Admin, Tender lifecycle, Payment approvals, Evaluation submissions.
- Add request validation and file type/size checks consistently.
- Create results computation and publication endpoint with caching.


## 11. Acceptance Criteria (per actor)
- Bidder: can register, place bid, pay, see own/private docs before close, view results after publish.
- Admin: can manage users, approve, see complaints, see results; all actions audited.
- Purchase Officer: can manage tender lifecycle with notifications; date rules enforced.
- Finance Officer: can verify and approve payments; cannot alter tender/evaluation data.
- Technical Evaluator: can submit technical evaluations; cannot access other bidders’ private docs before close.
- Committee: read-only access to documents and reports; can view published results.


## 12. References
- `BIDDER_DOCUMENT_PRIVACY_IMPLEMENTATION.md`
- `NOTIFICATIONS_IMPLEMENTATION.md`
- `BIDDER_UI_SUMMARY.md`
- Backend routes and models under `backend/`
