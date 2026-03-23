# Feature Specification: Project Management

**Feature Branch**: `001-project-management`
**Created**: 2026-03-23
**Status**: Draft
**Input**: User description: "Project Management module: create, update, soft delete projects with hierarchy, audit log, member validation, and search/filter/sort UI"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - View and Navigate the Project List (Priority: P1)

A user navigates to the Project Management page via the sidebar and immediately sees a
structured list of all projects they have access to. The list shows each project's name,
status, member count, and last activity at a glance. Projects that have child projects
display an expand control; clicking it reveals the sub-projects inline. The user can search
by project name, filter by status, and sort by name, status, or last activity — all without
leaving the page.

**Why this priority**: This is the entry point for every other action. Without a usable
overview, no other story delivers value. It is also the highest-frequency interaction —
users visit the list far more often than they create or delete projects.

**Independent Test**: Navigate to `/dashboard/projects` and verify that all projects load,
hierarchy expand/collapse works, and search/filter/sort produce correct results — without
needing any create or delete capability.

**Acceptance Scenarios**:

1. **Given** a user is authenticated and on the Project Management page, **When** the page
   loads, **Then** all active (non-deleted) projects are displayed with name, status, member
   count, and last activity visible without scrolling horizontally.
2. **Given** a project has child projects, **When** the user clicks the expand control,
   **Then** child projects appear indented beneath the parent in the same list, showing the
   same columns.
3. **Given** the user types a partial project name into the search field, **When** at least
   one matching project exists, **Then** only projects whose names contain the typed text
   are shown; the hierarchy structure of matching results is preserved.
4. **Given** the user selects a status filter (e.g., "On Hold"), **When** the filter is
   applied, **Then** only projects with that status are visible, including any visible
   sub-projects.
5. **Given** multiple projects exist, **When** the user clicks a column header to sort,
   **Then** the list reorders accordingly and an active sort indicator appears on the header.
6. **Given** a large number of projects exists (>50), **When** the list loads, **Then**
   projects are paginated or loaded progressively so the initial load remains responsive.

---

### User Story 2 - Create a New Project (Priority: P2)

A user with the `admin` or `member` role opens a create-project form, fills in the required
details, optionally selects a parent project to nest under, and submits. The new project
appears immediately in the list (or under its parent) without requiring a full page reload.

**Why this priority**: Creating projects is the first meaningful mutation and unblocks all
downstream work (assigning members, tasks). It follows the list view as the second most
critical flow.

**Independent Test**: Submit the create-project form with valid data and verify the new
project appears in the list with correct attributes, including as a child under the selected
parent if one was chosen.

**Acceptance Scenarios**:

1. **Given** a user is on the Project Management page, **When** they click "New Project",
   **Then** a create-project form (modal or dedicated page) opens with fields: Name
   (required), Description (optional), Status (required, default "Active"), and Parent
   Project (optional, searchable dropdown).
2. **Given** the user submits the form with a valid name and status, **When** the
   submission succeeds, **Then** the new project appears in the list (at the top level or
   under the selected parent), and a success notification is shown.
3. **Given** the user submits without a project name, **When** the form is validated,
   **Then** a clear inline error message is shown on the Name field and submission is
   blocked.
4. **Given** a user selects a parent project, **When** the project is created, **Then** it
   appears as a child of that parent in the hierarchy and the parent's child count is
   updated.
5. **Given** the create operation fails due to a server error, **When** the error is
   received, **Then** an actionable error message is displayed and the form data is
   preserved so the user can retry.

---

### User Story 3 - Update an Existing Project (Priority: P2)

A user opens the edit form for an existing project and updates one or more fields
(name, description, status, or parent project). The changes are saved and reflected
immediately in the list and any detail views.

**Why this priority**: Projects evolve — status changes and description updates are
frequent. Equal priority with Create because both are fundamental CRUD operations.

**Independent Test**: Update a project's name and status via the edit form, then verify the
list reflects the new values without a full page reload.

**Acceptance Scenarios**:

1. **Given** a user is on the Project Management page, **When** they click the "Edit" action
   for a project, **Then** the edit form opens pre-populated with the current project data.
2. **Given** the user changes the project name to a valid non-empty value and saves,
   **When** the update succeeds, **Then** the project list reflects the new name immediately
   and a success notification is shown.
3. **Given** the user clears the required Name field and attempts to save, **When** the form
   is validated, **Then** an inline error is shown and the update is blocked.
4. **Given** the user changes the parent project to create a circular relationship (e.g.,
   sets a parent to one of its own descendants), **When** the form is validated, **Then**
   the update is rejected with a clear explanation of why circular hierarchies are not
   permitted.
5. **Given** the user changes the project status to "Archived", **When** the update
   succeeds, **Then** the project's status badge updates in the list and the project remains
   visible (soft-filtering or visual distinction applies).

---

### User Story 4 - Soft Delete a Project with Safety Validation (Priority: P3)

A user attempts to delete a project. The system first checks whether the project has active
members. If it does, deletion is blocked with a clear explanation. If not, the user is
required to enter a mandatory deletion reason in a confirmation dialog before the soft
delete proceeds. The project is hidden from active lists but remains in audit records.

**Why this priority**: Deletion is the most destructive action and carries strict safety
rules, making it lower priority than read and write flows. It must not block the MVP but is
critical for production readiness.

**Independent Test**: Attempt to delete a project with no members (should succeed with
reason input), then attempt to delete a project with at least one member (should be blocked
with a validation error) — verifiable without touching create/update flows.

**Acceptance Scenarios**:

1. **Given** a user clicks "Delete" on a project that has one or more active members,
   **When** the deletion dialog opens, **Then** deletion is blocked and a message clearly
   states that the project cannot be deleted while it has active members, listing the
   member count.
2. **Given** a user clicks "Delete" on a project with no active members, **When** the
   confirmation dialog opens, **Then** a mandatory Reason field is displayed; the "Confirm
   Delete" button remains disabled until the reason field is non-empty.
3. **Given** the user enters a reason and confirms, **When** the deletion succeeds,
   **Then** the project disappears from the active project list, a success notification
   appears, and the action is recorded in the audit log with the reason, timestamp, and
   identity of the user.
4. **Given** the user attempts to delete an already-deleted project (via direct API call or
   race condition), **When** the request is received, **Then** the system responds
   successfully without error (idempotent behavior) and no duplicate audit log entry is
   created.
5. **Given** a deletion attempt fails due to a server error, **When** the error is received,
   **Then** an error message is displayed, the project remains in the active list, and no
   partial state is persisted.
6. **Given** a user clicks "Delete" on a parent project that has one or more active (non-deleted)
   child projects, **When** the deletion dialog opens, **Then** deletion is blocked and a message
   clearly states that all child projects must be individually deleted first, listing the count
   of remaining active children.

---

### Edge Cases

- **Delete project with members**: Deletion MUST be rejected with an explicit error
  identifying member count; the error MUST appear before any confirmation dialog.
- **Delete already-deleted project**: MUST return a success response (idempotent); MUST NOT
  create a duplicate audit log entry.
- **Circular parent-child assignment**: MUST be rejected at both form validation and API
  level (e.g., setting Project A's parent to Project B when Project B is already a child
  of Project A).
- **Create project with a deleted project as parent**: MUST be rejected; deleted projects
  cannot act as parents for new projects.
- **Delete parent project with active children**: Deletion MUST be blocked if any direct
  child project is not yet soft-deleted; the error MUST state how many active children
  remain. Children MUST be individually deleted by users before the parent may be deleted.
- **Simultaneous edits by two users**: Last write wins; the UI MUST reflect the latest
  saved state on next load.
- **Very deep hierarchies (>5 levels)**: The UI MUST remain usable; deep nesting MUST NOT
  break layout or cause horizontal overflow.
- **Empty project list**: The page MUST display a clear empty state with a prompt to create
  the first project.
- **Search with no results**: The page MUST display a "no results" message with an option
  to clear filters.
- **Duplicate sibling project name**: A create or update that would give a project the same
  name (case-insensitive) as an existing non-deleted sibling MUST be rejected with a clear
  error message; the form MUST remain open with the entered data preserved.

## Requirements *(mandatory)*

### Functional Requirements

**Project Lifecycle**

- **FR-001**: System MUST allow authenticated users with `admin` or `member` roles to create
  a new project with name (required), description (optional), status (required), and an
  optional parent project.
- **FR-002**: System MUST allow authenticated users with `admin` or `member` roles to update
  any of a project's editable fields (name, description, status, parent project).
- **FR-003**: System MUST allow authenticated users with `admin` role to soft delete a
  project; soft delete MUST record `deleted_at` timestamp, `deleted_by` user identifier,
  and a mandatory `deletion_reason`.
- **FR-004**: System MUST prevent deletion of any project that has one or more active
  members; the rejection MUST include the count of active members.
- **FR-005**: System MUST enforce idempotent soft delete: re-deleting an already-deleted
  project MUST succeed without error and MUST NOT create a duplicate audit record.
- **FR-006**: Hard deletion of projects is STRICTLY FORBIDDEN; no user role or API endpoint
  may permanently remove a project record.

**Hierarchy**

- **FR-007**: System MUST support optional parent-child project relationships; a project
  may have at most one direct parent and any number of direct children.
- **FR-008**: System MUST prevent circular parent-child relationships at both the business
  logic and API validation layers.
- **FR-009**: Deleted projects MUST NOT be assignable as a parent for new or updated
  projects.
- **FR-010**: The UI MUST visually represent parent-child relationships using an expandable
  tree, nested list, or expandable row pattern.
- **FR-022**: The member count displayed in the project list MUST be derived live from the
  Project Member table at query time; it MUST NOT be read from a cached or denormalized
  field on the project record. This guarantees the deletion safety check (FR-004) always
  reflects the true current state.
- **FR-023**: System MUST block soft deletion of a parent project if any of its direct
  children is not yet soft-deleted; the API rejection MUST include the count of remaining
  active children. There is no automatic cascade — children MUST be individually deleted
  first by authorized users.

**List, Search, Filter, Sort**

- **FR-011**: The Project Management page MUST display all active projects with name,
  status, member count, and last activity date in a single view.
- **FR-012**: Users MUST be able to search projects by name (partial match, case-insensitive).
- **FR-013**: Users MUST be able to filter projects by status.
- **FR-014**: Users MUST be able to sort projects by name, status, or last activity date
  (ascending and descending).
- **FR-015**: When there are more than 50 projects, results MUST be paginated or
  progressively loaded; the initial view MUST load within an acceptable time regardless
  of total project count.

**Audit & Traceability**

- **FR-016**: Every create, update, and soft delete operation MUST produce an audit log
  entry containing: operation type, project identifier, actor identity (user ID), timestamp,
  and changed fields (for updates) or deletion reason (for deletes).
- **FR-017**: Audit log entries MUST be immutable; they cannot be edited or deleted by any
  user or process.
- **FR-018**: All state-changing operations MUST be routed through the API layer; no client
  may directly mutate project state without a server-side transaction.

**Feedback & State**

- **FR-019**: The UI MUST reflect the outcome of every create, update, and delete operation
  with a success or error notification within 2 seconds of the operation completing.
- **FR-020**: Forms MUST preserve user input when a server error occurs so users can retry
  without re-entering data.
- **FR-024**: All project status transitions are freely permitted; any status value
  (Active, On Hold, Completed, Archived) may be changed to any other status value by
  an authenticated user with `admin` or `member` role. No status is terminal — an
  Archived project can be returned to Active, On Hold, or Completed without restriction.
- **FR-025**: Project names MUST be unique within sibling scope: no two non-deleted
  projects sharing the same direct parent (or both at the top level) may have the same
  name (case-insensitive comparison). The API MUST reject create and update requests that
  would violate this constraint with a descriptive error identifying the conflicting name
  and scope.
- **FR-026**: After every successful create, update, or soft delete mutation performed by
  the current user, the UI MUST refetch and re-render the affected project list segment
  from the server within 2 seconds. Real-time push (WebSocket, SSE) for other users'
  concurrent changes is explicitly out of scope for this feature.

### Key Entities

- **Project**: Represents a unit of work within the organization. Key attributes: unique
  identifier, name (must be unique among non-deleted siblings at the same hierarchy level,
  case-insensitive), description, status (Active | On Hold | Completed | Archived),
  last activity timestamp, created-at timestamp, optional parent project reference.
  Soft-delete attributes: deleted-at timestamp, deleted-by user identifier, deletion reason.
  A project belongs to zero or one parent project and may have zero or more child projects.
  Member count is NOT stored on the project record; it is computed live from the Project
  Member table at query time to ensure the deletion safety check is always accurate.

- **Project Member**: An association between a user and a project, establishing their role
  within that specific project. Key attributes: user reference, project reference, role,
  joined-at timestamp. An active member is one where the association is not terminated.

- **Project Audit Log Entry**: An immutable record of a single state-changing event
  affecting a project. Key attributes: entry identifier, project reference, operation type
  (created | updated | deleted), actor user reference, timestamp, operation-specific payload
  (changed fields for updates, deletion reason for deletes).

### Security & Access Control *(required per P-VIII)*

- **Authentication**: All project management actions (list, create, update, delete, view
  audit log) MUST require an authenticated session. Unauthenticated requests MUST receive
  a 401 response.

- **Authorization (RBAC)**:

  | Action | `admin` | `member` | `viewer` |
  |--------|---------|----------|---------|
  | View project list and hierarchy | ✅ | ✅ | ✅ |
  | Search / filter / sort | ✅ | ✅ | ✅ |
  | Create project | ✅ | ✅ | ❌ |
  | Update project | ✅ | ✅ | ❌ |
  | Soft delete project | ✅ | ❌ | ❌ |
  | View audit log | ✅ | ❌ | ❌ |

- **Input Sanitization**: Project name, description, and deletion reason fields MUST be
  sanitized to prevent stored cross-site scripting (XSS). Name and description MUST have
  enforced maximum lengths to prevent oversized payload attacks. Deletion reason MUST be
  non-empty (enforced at API level, not only UI level).

- **Sensitive Data**: Project data does not inherently contain PII. Audit log entries store
  user identifiers (not names or email addresses) to preserve traceability while minimizing
  PII exposure. Deletion reasons MUST NOT contain passwords, tokens, or credentials; the API
  MUST validate that reason length does not exceed defined bounds.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can locate any project by name using the search field in under 10 seconds
  from page load — regardless of total project count.
- **SC-002**: Users can complete the full create-project flow (open form → fill details →
  submit → see confirmation) in under 90 seconds on first use.
- **SC-003**: Users can complete the full update-project flow in under 60 seconds.
- **SC-004**: A deletion attempt on a project with active members is blocked and the user
  receives a clear error message within 2 seconds of clicking "Delete" — 100% of the time,
  no exceptions.
- **SC-005**: A valid soft delete (no active members, reason provided) completes and the
  project is removed from the active list within 3 seconds of confirmation.
- **SC-006**: Every create, update, and delete operation produces a verifiable audit log
  entry; audit completeness rate is 100% (zero operations without a log entry).
- **SC-007**: The project list page with up to 200 projects loads and becomes interactive
  within 3 seconds on a standard broadband connection.
- **SC-008**: Parent-child hierarchy up to 4 levels deep renders correctly and all expand /
  collapse interactions complete within 500ms without page reload.
- **SC-009**: 95% of users successfully complete the project deletion flow (including reason
  entry and confirmation) on their first attempt, as measured by task-completion rate in
  usability review.

## Clarifications

### Session 2026-03-23

- Q: What happens to child projects when a parent project is soft-deleted? → A: Block deletion of parent unless all direct children are already individually soft-deleted first.
- Q: Is the member count on the project list a live derived count or a cached/denormalized counter? → A: Live derived — member count is computed from the Project Member table at query time.
- Q: Which project status transitions are permitted, and is any status terminal? → A: All transitions freely allowed — any status can change to any other status at any time; no status is terminal.
- Q: Is project name uniqueness enforced, and at what scope? → A: Scoped uniqueness — names must be unique among siblings (projects sharing the same direct parent, or among all top-level projects).
- Q: What is the UI state-sync mechanism after mutations — refetch, SSE push, polling, or WebSocket? → A: Refetch on mutation — the client reloads affected list data from the server after every create/update/delete by the current user; no live push for other users' changes.

## Assumptions

- The existing platform RBAC roles (`admin`, `member`, `viewer`) apply at the platform level
  and govern access to project management actions. Per-project permissions are explicitly
  out of scope for this feature (deferred to a future feature).
- Project status values in scope are: **Active**, **On Hold**, **Completed**, **Archived**.
  All transitions between these statuses are freely permitted at any time; no status is
  terminal. Additional statuses may be added via a future schema extension without breaking
  this feature.
- "Active member" is defined as any user currently associated with a project through a
  non-terminated project membership, regardless of their current task assignments.
- "Last activity" is derived from the most recent create/update/delete event recorded in
  the audit log for that project or any of its child projects.
- The dashboard sidebar entry "Project" already exists and routes to the Project Management
  page — no navigation changes are in scope.
- Soft-deleted projects are not visible in the default list view. An "include deleted"
  filter may be added in a future iteration.
- UI state synchronization after mutations uses server refetch (triggered by the current
  user's own action). Other users' concurrent changes are not pushed in real time; users
  see a consistent view reflecting their own actions immediately, and may see peers'
  changes on next page load or manual refresh.

## Out of Scope

- Hard deletion of projects (strictly forbidden by governance rules, not a future option).
- Per-project custom permissions or roles (deferred to a future feature).
- Project analytics, metrics dashboards, or traffic monitoring (separate feature).
- Member management within this feature (managing who belongs to a project is a separate
  "Team & Member Management" feature).
- Task management within this feature (task lists are a separate feature).
- Bulk project operations (bulk delete, bulk status update).
- Project import/export.
- Email or in-app notifications on project state changes.

