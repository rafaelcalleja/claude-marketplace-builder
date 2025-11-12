<!--
Sync Impact Report:
Version change: NEW → 1.0.0
Modified principles: N/A (initial constitution)
Added sections:
  - Core Principles (5 principles)
  - Quality Standards
  - Development Workflow
  - Governance
Templates requiring updates:
  ✅ All templates reviewed and aligned with constitution principles
Follow-up TODOs: None
-->

# Plugin Curator Constitution

## Core Principles

### I. Simplicity First

The Plugin Curator MUST prioritize simplicity and maintainability over feature complexity. Code SHALL remain under 500 lines total. Each function MUST have a single, clear responsibility. Complex abstractions are PROHIBITED unless absolutely necessary and justified in documentation.

**Rationale**: The MVP scope explicitly targets a lightweight tool. Keeping code simple ensures long-term maintainability and reduces cognitive load for contributors.

### II. Test-Driven Development

All critical functionality MUST have integration tests. The test-integration.sh script SHALL validate core workflows (add-plugin, add-marketplace, registry operations). Manual testing MUST be documented for interactive TUI features that cannot be easily automated.

**Rationale**: While unit tests were not required for the MVP, integration tests ensure the complete user workflow functions correctly and prevents regressions.

### III. User Experience Consistency

The CLI interface MUST provide consistent feedback patterns:
- Success messages: `✓ [action completed]`
- Warnings: `⚠️ [warning message]`
- Errors: `✖ [error message]`
- Progress indicators: `📥 [action in progress]...`

Interactive TUI controls MUST follow standard conventions (arrow keys for navigation, Space for toggle, Enter for confirm, q/Esc for cancel). All user-facing output MUST be clear and actionable.

**Rationale**: Consistent UX patterns reduce learning curve and align with Claude Code ecosystem conventions.

### IV. Graceful Error Handling

All external operations (git clone, file I/O, JSON parsing) MUST include try-catch blocks with informative error messages. The tool SHALL continue operation when non-critical errors occur (e.g., skipping failed plugins in marketplace). All error messages MUST guide users toward resolution.

**Rationale**: Users interact with external resources (git repos, file systems) that may fail. Graceful degradation ensures usability in imperfect conditions.

### V. Performance Efficiency

Operations MUST complete within acceptable timeframes:
- Local plugin indexing: < 1 second per plugin
- Remote git clone: Network-bound (show progress)
- TUI rendering: < 100ms for lists up to 1000 items
- Registry save/load: < 100ms

Component discovery MUST use efficient glob patterns rather than recursive tree walking. The registry format MUST enable offline operation after initial indexing.

**Rationale**: CLI tools must feel responsive. Users should not wait unnecessarily for local operations. The offline-capable design ensures performance is not dependent on network availability.

## Quality Standards

### Code Organization

- All functionality SHALL reside in a single curator.py file (MVP scope)
- Functions SHALL be organized by logical grouping: registry operations, discovery functions, CLI commands, TUI components
- Import statements MUST be organized: standard library, third-party, local (if applicable)
- No dead code or commented-out blocks SHALL remain in production

### Documentation Requirements

- README.md MUST include: installation, usage examples, troubleshooting, tech stack
- All CLI commands MUST have docstrings visible via `--help`
- Complex discovery logic MUST include inline comments explaining assumptions
- The registry format MUST be documented with examples

### Dependency Management

- requirements.txt MUST pin major versions only (e.g., `typer>=0.9.0`)
- Dependencies MUST be minimized (current: typer, textual only)
- No dependencies SHALL be added without explicit justification
- Git MUST be the only external system dependency

## Development Workflow

### Implementation Process

1. Feature specification MUST be documented in .specify/ before implementation
2. Integration tests MUST be updated to cover new functionality
3. README documentation MUST be updated for user-facing changes
4. Code review MUST verify compliance with all constitution principles

### Testing Gates

- Integration test suite (test-integration.sh) MUST pass before commits
- Manual TUI testing MUST be performed and results documented
- CLI help output MUST be verified for clarity and accuracy
- Error handling paths MUST be tested with invalid inputs

### Change Management

- Breaking changes to registry format require MAJOR version bump
- New component types or CLI commands require MINOR version bump
- Bug fixes and documentation updates require PATCH version bump
- All changes MUST update CHANGELOG or commit messages appropriately

## Governance

This constitution defines the non-negotiable principles for Plugin Curator development. All code contributions, features, and architectural decisions MUST comply with these principles. Exceptions require explicit documentation and justification.

### Amendment Process

1. Proposed amendments MUST be documented with rationale
2. Impact analysis MUST identify affected code and templates
3. Constitution version MUST be incremented per semantic versioning rules
4. All dependent templates and documentation MUST be updated for consistency

### Compliance Review

- All pull requests MUST self-certify compliance via checklist
- Code reviews MUST explicitly verify principle adherence
- Regular audits SHALL identify drift and technical debt
- Constitution violations MUST be corrected or explicitly approved with permanent documentation

### Versioning Policy

- MAJOR: Backward-incompatible principle removal or fundamental redefinition
- MINOR: New principle added or existing principle materially expanded
- PATCH: Clarifications, wording improvements, non-semantic refinements

**Version**: 1.0.0 | **Ratified**: 2025-11-11 | **Last Amended**: 2025-11-11
