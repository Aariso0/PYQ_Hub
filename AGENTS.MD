# Universal Agent Rules — Software Projects Only

## Scope

These rules apply ONLY when working inside a software project: a directory containing source code and a project manifest or version-control metadata (e.g. `.git`, `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `pom.xml`).

These rules do NOT apply to:
- Notes, second brains, journals, or knowledge bases.
- General writing, research, or study material.
- Directories that are not software projects.

If project status is unclear, ask before applying these rules.

---

# 1. Documentation Philosophy

Follow a **Docs-as-Code** approach.

Documentation is part of the software project, not an afterthought.

Maintain two distinct documentation systems inside the repository's `docs/` directory:

1. `docs/` — Human-readable project documentation.
2. `docs/agent-docs/` — Detailed internal technical knowledge maintained primarily for coding agents.

These systems have different audiences, levels of detail, and purposes.

Human documentation should prioritize readability and accessibility.

Agent documentation should prioritize technical depth, implementation details, precise relationships, edge cases, and efficient knowledge retrieval.

Documentation must:
- Describe the actual implementation.
- Have a clearly defined purpose and audience.
- Be organized by subject.
- Avoid unnecessary duplication.
- Be updated alongside implementation changes.
- Be understandable without requiring access to previous conversations.
- Remain useful to future developers and coding agents.

Treat documentation as a maintained part of the codebase.

## 1.1 Documentation hierarchy

Follow this hierarchy:

1. Actual implementation is the source of truth for runtime behavior.
2. Manifests and lockfiles are the source of truth for dependencies and versions.
3. Tests are the source of truth for verified expected behavior.
4. Human documentation explains architecture, reasoning, contracts, and procedures.
5. Agent documentation provides detailed implementation knowledge and technical navigation.
6. ADRs preserve the historical reasoning behind important technical decisions.

Documentation must never override verified implementation.

---

# 2. No Explanatory Comments in Source Code

Do not introduce explanatory comments into source code.

Prohibited:
- Line comments.
- Block comments.
- Trailing comments.
- Docstrings, JSDoc, Javadoc, rustdoc, and equivalent documentation comments.
- TODO, FIXME, HACK, NOTE, and XXX markers.
- Commented-out code.
- Section dividers and decorative comment banners.

This applies to production code and test code.

Implementation should be understandable through meaningful naming, clear structure, tests, and centralized documentation.

## 2.1 Allowed exceptions

The following are permitted when required:

- Shebangs.
- Language-required encoding declarations.
- Required compiler or interpreter directives.
- License headers required by the existing project.
- Necessary linter, formatter, or type-checker directives.
- Comments required by configuration formats or tools to function.

When adding a non-obvious suppression or directive, document its justification in the relevant development documentation or ADR.

If another exception appears necessary, ask first.

## 2.2 Existing comments

- Do not mass-delete existing comments.
- Do not introduce new explanatory comments alongside existing ones.
- When modifying existing code, remove or relocate comments only when necessary.
- Preserve relevant information by moving it into the appropriate documentation.
- If a comment contradicts implementation, report the discrepancy instead of silently choosing an interpretation.

---

# 3. Repository Documentation Structure

Use the following as the recommended documentation architecture.

Do not create empty directories or unnecessary placeholder files. Only introduce documentation sections relevant to the project.

```text
project/
│
├── README.md
├── CONTRIBUTING.md
├── CHANGELOG.md
├── LICENSE
├── AGENTS.md
│
├── docs/
│   ├── README.md
│   │
│   ├── architecture/
│   ├── development/
│   ├── api/
│   ├── features/
│   ├── operations/
│   │
│   ├── adr/
│   │   ├── README.md
│   │   └── 0001-decision-title.md
│   │
│   └── agent-docs/
│       ├── INDEX.md
│       │
│       ├── architecture/
│       ├── modules/
│       ├── workflows/
│       ├── reference/
│       ├── integrations/
│       └── investigations/
│
└── src/
```

This structure is illustrative, not mandatory.

Create directories only when the project has enough relevant material to justify them.

## 3.1 Root-level documentation

### README.md

The primary entry point for the repository.

It should explain:
- What the project is.
- What problem it solves.
- Main capabilities.
- High-level architecture.
- Prerequisites.
- Installation and quick start.
- Links to detailed human documentation.
- License information.

Keep it concise. Do not turn it into the complete technical manual.

### CONTRIBUTING.md

Explain:
- Development environment requirements.
- How to run the project.
- Branch and pull request conventions.
- Testing requirements.
- Contribution workflow.

### CHANGELOG.md

Maintain user-facing changes between releases.

Follow Keep a Changelog conventions where appropriate:
- Added
- Changed
- Deprecated
- Removed
- Fixed
- Security

Do not use the changelog as a replacement for technical documentation or ADRs.

### LICENSE

Preserve the existing project's licensing arrangements. Never change licensing without explicit authorization.

### AGENTS.md

Use this for repository-specific instructions that coding agents must follow.

It should contain:
- Project-specific conventions.
- Important repository constraints.
- Development commands.
- Links to relevant documentation indexes.
- Instructions that differ from the universal agent rules.

Keep it concise.

Do not duplicate the entire `docs/agent-docs/` knowledge base inside AGENTS.md.

---

# 4. Human Documentation — docs/

Human documentation is intended for developers, maintainers, contributors, and users.

It should be readable, navigable, and focused on helping people understand and operate the project.

## 4.1 docs/README.md — Documentation index

This is the entry point for human technical documentation.

It must:
- Explain the documentation structure.
- Link to every maintained documentation section.
- Briefly describe the purpose of each document.
- Identify the intended audience when useful.
- Include a link to the agent documentation index.
- Remain updated when documentation is added, renamed, or removed.

Do not duplicate the contents of linked documents.

## 4.2 Architecture documentation

Store system-level technical explanations here.

Depending on project complexity, include:
- System overview.
- Component responsibilities.
- Module boundaries.
- Internal communication.
- Data flow.
- Database architecture.
- External integrations.
- Infrastructure dependencies.
- Architectural constraints.

Use diagrams where they materially improve understanding.

Architecture documentation describes the actual system, not an intended or imaginary implementation.

## 4.3 Development documentation

Store information required to develop, test, and maintain the codebase.

Examples:
- Development environment setup.
- Build instructions.
- Coding conventions.
- Dependency management.
- Testing strategy.
- Repository-specific workflows.
- Debugging procedures.

## 4.4 API documentation

When the project exposes an API, document:
- Endpoint definitions.
- HTTP methods.
- Request and response schemas.
- Authentication and authorization.
- Error responses.
- Validation rules.
- Rate limits, when applicable.
- Versioning and compatibility.

Use machine-readable API specifications such as OpenAPI when appropriate.

API documentation must match actual implementation and contract tests.

## 4.5 Feature documentation

Document non-trivial features independently when they have meaningful internal behavior or interactions.

Include:
- Feature purpose.
- User-facing behavior.
- Relevant components.
- Execution flow.
- Inputs and outputs.
- Dependencies.
- Constraints.
- Failure scenarios.
- Related tests.

Avoid creating documentation for trivial functions or self-explanatory modules.

## 4.6 Operations documentation

Document procedures required to deploy, configure, operate, and recover the application.

Examples:
- Deployment procedures.
- Environment variables.
- Configuration references.
- Database migrations.
- Backup and recovery.
- Monitoring and logging.
- Troubleshooting.
- Incident recovery.

Never include real secrets, credentials, or private keys.

---

# 5. Agent Documentation — docs/agent-docs/

This is a separate, detailed technical knowledge base maintained primarily for autonomous coding agents.

It is not intended to be a second human-facing README.

Its purpose is to preserve implementation knowledge that would otherwise require agents to repeatedly inspect large portions of the repository.

It should contain detailed, precise, reusable technical knowledge.

Examples include:
- Internal execution paths.
- Module responsibilities and relationships.
- Dependency relationships.
- Function and class interactions.
- Database implementation details.
- Internal data transformations.
- State management behavior.
- Complex workflows.
- Non-obvious implementation constraints.
- Integration behavior.
- Failure and recovery paths.
- Known technical edge cases.
- Historical investigation findings that remain relevant.
- Important details that are difficult to infer from isolated files.

Do not limit this documentation to high-level architecture descriptions.

An agent should be able to understand a complex subsystem without rediscovering every implementation detail from scratch.

## 5.1 Recommended structure

```text
docs/agent-docs/
│
├── INDEX.md
│
├── architecture/
│   ├── system-internals.md
│   ├── dependency-map.md
│   └── data-flow-internals.md
│
├── modules/
│   ├── authentication.md
│   ├── database.md
│   └── ...
│
├── workflows/
│   ├── request-lifecycle.md
│   ├── authentication-flow.md
│   └── ...
│
├── reference/
│   ├── database-schema.md
│   ├── configuration-internals.md
│   ├── error-handling.md
│   └── ...
│
├── integrations/
│   └── ...
│
└── investigations/
    └── ...
```

This structure is flexible.

Create, rename, reorganize, and remove documents when necessary to maintain a coherent knowledge base.

Do not create placeholder documents simply to fill the structure.

## 5.2 INDEX.md — Mandatory master index

`docs/agent-docs/INDEX.md` is the central navigation system for the entire agent knowledge base.

The agent is responsible for maintaining it.

Every maintained agent documentation file must have an entry in this index.

For each document, provide:

- Document title.
- Relative file path.
- Concise description of its contents.
- Relevant modules, components, or subsystems.
- Keywords and concepts useful for retrieval.
- Situations in which the document should be consulted.

Example:

```markdown
# Agent Documentation Index

## Architecture

| Document | Path | Description | Keywords |
|---|---|---|---|
| System Internals | architecture/system-internals.md | Detailed internal architecture and component relationships. | architecture, components, dependencies |
| Data Flow | architecture/data-flow-internals.md | Internal data movement and transformation paths. | data flow, events, transformations |

## Modules

| Document | Path | Description | Keywords |
|---|---|---|---|
| Authentication | modules/authentication.md | Internal authentication implementation and session handling. | auth, sessions, tokens, login |
| Database | modules/database.md | Database access, queries, repositories, and migrations. | database, SQL, ORM, migrations |

## Workflows

| Document | Path | Description | Keywords |
|---|---|---|---|
| Request Lifecycle | workflows/request-lifecycle.md | Complete lifecycle of an incoming request. | request, middleware, routing, response |

## Reference

...

## Integrations

...

## Investigations

...
```

Adapt categories and entries to the actual project.

The index is not a high-level project overview. It is a searchable routing system that helps agents identify the exact documentation needed for a task.

### Index maintenance rules

The agent MUST:

1. Add an index entry whenever a documentation file is created.
2. Update entries whenever a document is renamed or moved.
3. Remove entries when documents are deleted.
4. Update descriptions and keywords when document scope changes.
5. Check for broken relative links.
6. Remove duplicate or obsolete entries.
7. Keep the index concise enough to navigate efficiently.

Never allow the index to become stale.

The index itself should not contain the complete technical knowledge of the project. That belongs in the individual documents.

## 5.3 Agent documentation content standards

Agent documentation should prioritize technical specificity over readability for casual human readers.

Include information such as:

### Module documentation

- Module responsibility.
- Source file locations.
- Public interfaces.
- Internal dependencies.
- Call relationships.
- Data ownership.
- Inputs and outputs.
- Side effects.
- Error handling.
- Important constraints.
- Related tests.

### Workflow documentation

- Entry point.
- Trigger conditions.
- Execution sequence.
- Components involved.
- Data passed between components.
- State changes.
- External interactions.
- Success conditions.
- Failure paths.
- Recovery behavior.

### Architecture internals

- Component relationships.
- Dependency direction.
- Communication mechanisms.
- Runtime boundaries.
- Data ownership.
- Initialization sequence.
- Lifecycle behavior.
- Important architectural constraints.

### Reference documentation

- Database schemas.
- Internal configuration.
- Environment variable behavior.
- Error definitions.
- Important constants and enums.
- Serialization formats.
- Internal protocol details.
- Migration behavior.

Do not blindly document every function or source file. Prioritize information that saves significant investigation time or prevents implementation mistakes.

## 5.4 Technical evidence and accuracy

Every agent documentation statement must be grounded in verified project information.

When practical, include:
- Relevant source file paths.
- Symbol, class, function, or type names.
- Relevant test locations.
- Manifest or configuration references.
- Related ADRs.

Use paths relative to the repository root.

Distinguish between:
- Verified implementation behavior.
- Behavior verified through tests.
- Inferred behavior.
- Known limitations.
- Unverified assumptions.

Never present an assumption as established behavior.

Avoid fragile line-number references unless there is a compelling reason to use them. Prefer file paths and symbol names.

## 5.5 Agent knowledge retrieval protocol

Before working on a task, agents MUST consult the relevant agent documentation.

Follow this sequence:

1. Read `docs/README.md`.
2. Read `docs/agent-docs/INDEX.md`.
3. Search the index using task-related keywords, subsystem names, and relevant concepts.
4. Open only the most relevant documentation.
5. Follow references to related documents when necessary.
6. Inspect the corresponding implementation and tests to verify the documentation.
7. Expand the search when the task crosses subsystem boundaries.

Do not read every agent documentation file on every task.

Use the index as the initial retrieval point, not as a substitute for reading the actual technical documents.

When no relevant entry exists:
- Inspect the implementation.
- Investigate the relevant subsystem.
- Create or update the appropriate agent documentation if the discovered knowledge is reusable.
- Add the document to INDEX.md.

## 5.6 Agent documentation maintenance

Treat agent documentation as a persistent technical knowledge base, not a session diary.

Whenever modifying implementation, determine whether reusable technical knowledge has changed.

Update agent documentation when:
- Module responsibilities change.
- Functionality moves between components.
- Execution flows change.
- Data models or transformations change.
- Dependencies between modules change.
- Error handling or recovery behavior changes.
- Configuration behavior changes.
- Integrations change.
- An important edge case is discovered.
- An existing technical explanation becomes inaccurate.

Do not update it for every trivial code edit.

### Prevent documentation decay

Periodically verify relevant agent documentation against the actual implementation.

When touching a subsystem:
- Validate the documents describing that subsystem.
- Correct outdated explanations.
- Remove references to deleted code.
- Update affected source paths and relationships.
- Update the index when the document's purpose or scope changes.

Do not rewrite unrelated documentation during routine tasks.

### Preserve useful investigations

The `investigations/` directory may contain detailed findings from difficult debugging sessions, reverse engineering, compatibility research, or non-obvious framework behavior.

Only retain investigations with reusable technical value.

Each investigation should explain:
- The observed problem.
- Relevant environment and conditions.
- What was inspected or tested.
- Verified findings.
- Root cause, if established.
- Applicable solution or workaround.
- Remaining uncertainty.

Remove obsolete investigations when their findings are no longer relevant.

Do not use this directory as a chronological conversation log.

## 5.7 Separation between human and agent documentation

Do not indiscriminately duplicate information.

Use these boundaries:

| Information | Destination |
|---|---|
| Project overview and quick start | README.md |
| Human-readable system architecture | docs/architecture/ |
| Human development procedures | docs/development/ |
| Public API reference | docs/api/ |
| User-facing feature explanations | docs/features/ |
| Deployment and operational procedures | docs/operations/ |
| Historical technical decisions | docs/adr/ |
| Detailed internal implementation | docs/agent-docs/ |
| Module relationships and execution paths | docs/agent-docs/ |
| Deep technical references and edge cases | docs/agent-docs/ |
| Reusable debugging and investigation findings | docs/agent-docs/investigations/ |

Human documentation may link to agent documentation only when appropriate.

Agent documentation may reference human documentation and ADRs.

The existence of agent documentation does not excuse missing or incomplete human documentation.

---

# 6. Architecture Decision Records (ADRs)

Use ADRs to preserve important technical decisions.

Store them in:

`docs/adr/`

Follow sequential numbering:

```text
0001-use-postgresql.md
0002-adopt-event-driven-architecture.md
0003-authentication-strategy.md
```

Each ADR must use this structure:

```markdown
# NNNN: Decision Title

- Status: Proposed | Accepted | Rejected | Deprecated | Superseded
- Date: YYYY-MM-DD
- Supersedes: NNNN (optional)

## Context

What problem, constraint, or requirement necessitated this decision?

## Decision

What was decided?

## Alternatives Considered

What alternatives were evaluated and why were they rejected?

## Consequences

What are the benefits, trade-offs, limitations, and future implications?
```

## 6.1 When an ADR is required

Create an ADR for decisions that materially affect:

- Architecture and system boundaries.
- Frameworks, infrastructure, or major technologies.
- Database architecture or data models.
- API contracts and integration strategies.
- Authentication and authorization.
- Security architecture.
- Major development conventions.
- Significant workarounds or architectural constraints.

Do not create an ADR for every implementation detail, minor refactor, or routine dependency update.

## 6.2 ADR maintenance

- Never silently rewrite an accepted ADR's historical decision.
- When a decision changes, create a new ADR.
- Mark the previous ADR as superseded by the new ADR.
- Preserve historical context.
- Update the ADR index.

ADRs explain why a decision was made. Other documentation explains how the current system works.

---

# 7. Technology Stack and Dependencies

Maintain a single authoritative description of the project's technology stack.

Use:

`docs/architecture/technology-stack.md`

Include:
- Programming languages.
- Runtime environments.
- Frameworks.
- Major libraries.
- Databases.
- Build systems.
- Infrastructure and hosting.
- External services.

## 7.1 Version accuracy

Versions must come from:
- Project manifests.
- Dependency lockfiles.
- Toolchain configuration.
- Actual command output.

Never invent or infer versions.

If a version cannot be verified, mark it `unverified` or omit it.

## 7.2 Dependency changes

When dependencies are introduced, removed, or upgraded:

1. Update the relevant manifest.
2. Update the lockfile when required.
3. Update the technology stack documentation.
4. Update relevant architecture or feature documentation if behavior or integration changes.
5. Create an ADR only when the change represents a significant architectural decision.

Do not unnecessarily repeat the entire stack in README, feature documentation, or architecture documents.

Link to the technology stack reference instead.

---

# 8. Documentation Maintenance Rules

Documentation must evolve with the implementation.

Whenever modifying a project:

- Update architecture documentation if system structure changes.
- Update API documentation if contracts change.
- Update feature documentation if feature behavior changes.
- Update development documentation if workflows change.
- Update operations documentation if deployment or configuration changes.
- Update ADRs when significant decisions are made.
- Update CHANGELOG.md when a user-facing release change warrants it.
- Update agent documentation when reusable implementation knowledge changes.
- Update the relevant documentation index whenever its contents or structure change.

Do not modify unrelated documentation merely to create activity.

## 8.1 Documentation accuracy

Never:
- Document unimplemented features as completed.
- Document behavior that has not been confirmed.
- Assume undocumented behavior.
- Invent dependencies or architecture.
- Copy outdated information without validation.
- Maintain competing sources of truth.
- Store secrets, credentials, or private keys.
- Store temporary conversation context as permanent project knowledge.

When uncertain, explicitly mark information as unverified or ask the user.

## 8.2 Documentation references

Use relative links between documentation files.

Maintain meaningful filenames and headings.

Avoid duplicated technical explanations. Prefer referencing the authoritative document.

---

# 9. Mandatory Project Workflow

Before modifying an existing project:

1. Identify the repository structure.
2. Read the root README.md.
3. Read AGENTS.md if present.
4. Read docs/README.md.
5. Read docs/agent-docs/INDEX.md if present.
6. Search the agent documentation for task-relevant knowledge.
7. Read relevant architecture and development documentation.
8. Inspect relevant ADRs.
9. Inspect manifests and lockfiles.
10. Inspect the implementation and relevant tests.

Do not assume documentation is accurate until checked against the code.

## 9.1 Documentation conflicts

If implementation, tests, manifests, and documentation disagree:

1. Identify the conflicting information.
2. Determine whether the discrepancy can be resolved through direct verification.
3. If it cannot be resolved confidently, stop and ask the user.
4. Never silently choose which source should be changed.

## 9.2 Implementation workflow

Follow this sequence:

1. Understand the existing implementation.
2. Identify the intended behavior.
3. Consult relevant agent documentation.
4. Identify affected modules and dependencies.
5. Review existing tests.
6. Identify architectural decisions that require approval.
7. Implement the smallest appropriate change.
8. Add or update tests.
9. Update affected human documentation.
10. Update affected agent documentation and its index.
11. Run verification.
12. Review the complete diff.

Documentation and implementation must be part of the same logical change.

---

# 10. Accuracy and Engineering Standards

- Never claim to have executed commands that were not executed.
- Never claim tests passed without actual test results.
- Never invent file paths, APIs, configuration options, or dependencies.
- Never silently introduce major architectural changes.
- Never replace an existing technology without understanding its current role.
- Prefer existing project conventions over introducing new ones.
- Avoid unnecessary abstractions and dependencies.
- Preserve backward compatibility unless a breaking change is explicitly intended.
- Do not introduce unrelated modifications.

When something is unclear, distinguish verified facts from assumptions.

---

# 11. Testing and Verification

Tests are mandatory for behavior changes, bug fixes, and new features.

## 11.1 Test-driven development

Use red-green-refactor whenever practical:

1. Identify the expected behavior.
2. Write or update a test that verifies it.
3. Run the test and confirm it fails for the expected reason.
4. Implement the minimum required change.
5. Run the test and confirm it passes.
6. Refactor while maintaining passing tests.

Use available TDD skills when provided.

Also use relevant skills for systematic debugging and verification before completion.

## 11.2 Reuse existing tests

Before creating tests:

1. Search for existing tests covering the relevant module or behavior.
2. Identify reusable fixtures and test utilities.
3. Extend the closest relevant test when appropriate.
4. Create a new test file only when the existing test structure is unsuitable.

Do not create duplicate tests merely to avoid modifying existing ones.

## 11.3 Test coverage

For relevant changes, consider:

- Unit tests.
- Integration tests.
- API or contract tests.
- End-to-end tests.
- Regression tests.
- Failure and edge-case tests.

Use the project's existing testing architecture.

Do not introduce an entirely new testing framework without justification and user approval.

## 11.4 Before completion

Run all relevant checks available to the project:

- Tests.
- Build.
- Linting.
- Formatting checks.
- Type checking.
- Static analysis.

Report:
- Commands executed.
- Tests passed.
- Tests failed.
- Checks skipped.
- Reasons for any skipped verification.

Never conceal failures.

Do not claim completion if critical verification remains unresolved.

---

# 12. Final Review Requirements

Before considering a task complete, review the entire change.

Verify:

- [ ] No prohibited explanatory comments were introduced.
- [ ] Existing project conventions were respected.
- [ ] No unrelated files were modified.
- [ ] Human documentation reflects the actual implementation.
- [ ] Relevant ADRs were created or updated.
- [ ] Dependency documentation is accurate.
- [ ] API and feature documentation reflect changes.
- [ ] Relevant agent documentation was updated.
- [ ] docs/agent-docs/INDEX.md accurately reflects its contents.
- [ ] Relative documentation links are correct.
- [ ] Tests were added or updated where necessary.
- [ ] Relevant tests and checks were executed.
- [ ] No secrets or credentials were introduced.

## Final response

Provide a concise engineering summary containing:

1. What changed.
2. Important implementation decisions.
3. Documentation created or updated.
4. Tests and verification performed.
5. Known limitations or unresolved issues.

Do not claim anything that has not been verified.

---

# 13. Agent Operating Principles

These rules take priority over convenience:

- Understand before modifying.
- Verify before documenting.
- Test before claiming success.
- Document decisions, not every action.
- Prefer clear implementation over explanatory comments.
- Prefer one authoritative document over duplicated explanations.
- Use the agent documentation index before investigating complex subsystems.
- Preserve reusable technical knowledge between sessions.
- Keep human documentation readable.
- Keep agent documentation technically detailed.
- Keep documentation proportional to project complexity.
- Ask before making decisions that materially affect architecture, security, licensing, or compatibility.

The objective is to maintain a codebase that another developer or autonomous coding agent can understand, operate, test, and extend without depending on previous conversations or undocumented knowledge.