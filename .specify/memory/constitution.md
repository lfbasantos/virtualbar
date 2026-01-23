<!--
SYNC IMPACT REPORT
==================
Constitution Version: 1.0.0 (INITIAL)
Ratified: 2026-01-22
Principles Established: 3 (Code Quality, UX Consistency, Performance Requirements)
Additional Sections: Design Principles (Simplicity Over Complexity)

KEY POINTS:
- Simplicity and clarity prioritized over state-of-the-art complexity
- Non-negotiable rules defined for each principle with explicit rationale
- Governance includes compliance verification and version management
- Templates requiring alignment checks:
  ✅ plan-template.md - "Constitution Check" section READY FOR USE
  ⚠️  spec-template.md - Recommend adding performance/consistency requirements section
  ⚠️  tasks-template.md - Contract tests and integration test requirements align with principles
  ✅ plan-template.md - Performance goals are now MANDATORY per constitution

RECOMMENDED FOLLOW-UP:
- Add "Performance Goals" mandatory field to plan-template.md technical context
- Update spec-template.md to include "UX Consistency Requirements" section
- Ensure all code reviews reference these three principles
-->

# VirtualBar Constitution

## Core Principles

### I. Code Quality and Maintainability

All code MUST prioritize clarity, simplicity, and long-term maintainability over complex or "state-of-the-art" solutions.

**Non-negotiable rules**:
- Code MUST be readable first—complex logic requires clear comments explaining the "why"
- MUST follow consistent formatting and naming conventions across the codebase
- MUST avoid unnecessary dependencies; prefer standard library solutions when viable
- Code review MUST verify readability and simplicity, not just functionality

**Rationale**: Simple, clear code reduces bugs, onboarding time, and long-term maintenance cost. Clarity always wins over clever implementations.

---

### II. User Experience Consistency

All user-facing features MUST deliver a cohesive, predictable experience across all interfaces (CLI, API, UI).

**Non-negotiable rules**:
- MUST follow consistent design patterns across all interfaces
- Error messages MUST be clear, actionable, and human-readable (no cryptic codes without explanation)
- MUST maintain consistent terminology and naming throughout the application
- API contracts MUST be documented and stable; breaking changes require major version bumps and migration guidance
- MUST test UX workflows end-to-end before release (contract tests + integration tests mandatory)

**Rationale**: Consistency reduces user friction, lowers support burden, and builds trust through predictable behavior.

---

### III. Performance Requirements

All features MUST meet explicit performance standards appropriate to their use case; performance degradation requires justification and impact analysis.

**Non-negotiable rules**:
- MUST define performance targets (latency, throughput, memory, storage) during design phase (see plan.md)
- MUST measure and validate performance targets via automated benchmarks or profiling before merge
- MUST avoid premature optimization; optimizations beyond requirements require approval via design review
- MUST monitor and log performance metrics in production; degradation triggers investigation
- Simplicity and clarity take precedence; complexity for marginal performance gain is not acceptable

**Rationale**: Explicit performance targets ensure the system meets user expectations while avoiding gold-plating. Simplicity-first prevents unnecessary complexity that complicates maintenance.

---

## Design Principles: Simplicity Over Complexity

**Core tenant**: Start simple, add complexity only when demonstrated necessary.

This principle supersedes technical fashion, "best practices" trends, or state-of-the-art architectures. When in doubt:

- Choose the simplest solution that solves the problem
- Defer advanced features unless explicitly required
- Avoid multi-layer abstractions; direct, clear code is preferred
- Use YAGNI (You Ain't Gonna Need It): only implement what's needed today
- Document why complex solutions were chosen (justified complexity has a reason)

---

## Governance

### Amendment and Decision-Making

1. **Constitution Authority**: This constitution supersedes all other practices and conventions. All technical decisions MUST align with these principles.

2. **Complexity Justification**: Any feature or implementation that violates these principles (e.g., complex state-of-the-art solution chosen over simplicity) MUST:
   - Be documented in a design review
   - Include explicit justification (performance benchmark, business requirement, etc.)
   - Receive approval from project stakeholders
   - Include a sunset review date (reconsider in 6 months)

3. **Amendment Process**:
   - Proposed amendments MUST be documented with rationale
   - Changes to principles require consensus among active contributors
   - Version numbering follows semantic versioning (see below)
   - All amendments MUST be reflected in dependent templates (plan.md, spec.md, tasks.md)

4. **Compliance Verification**:
   - Code review MUST verify alignment with principles
   - Automated linting/formatting enforces style consistency
   - Test coverage gates (unit + integration) enforce quality principle
   - Plan documents MUST include performance targets and UX consistency requirements
   - Task breakdowns MUST include contract tests for API consistency

5. **Version and Dating Policy**:
   - **MAJOR** bump: Principle removal, major redefinition, or backwards-incompatible governance change
   - **MINOR** bump: New principle, material expansion of principle guidance
   - **PATCH** bump: Clarifications, wording improvements, non-semantic refinements
   - Dates use ISO 8601 format (YYYY-MM-DD)

---

**Version**: 1.0.0 | **Ratified**: 2026-01-22 | **Last Amended**: 2026-01-22
