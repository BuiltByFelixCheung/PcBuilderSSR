---
name: compat-change
description: >-
  Change PcBuilderSSR build compatibility rules in Domain/Compatibility and
  Application/Build, with tests. Use when the user changes compatibility logic,
  CompatibilityReason, or related checks. Prefer Grok 4.7 High Fast.
---

# Compatibility change

**Model:** Grok 4.7 High Fast (ambiguous domain). Not a chore for Composer Fast alone.

Rule expressions live in `Backend/src/PcBuilderBackend.Domain/Compatibility`. The checker that runs them is `Backend/src/PcBuilderBackend.Application/Build/CompatibilityChecker.cs`.

## Preconditions

1. Change is in **`Domain/Compatibility`** or **`Application/Build`** (or clearly requires both).
2. Plan **test cases** in `Backend/test/PcBuilderBackend.Application.UnitTests/Build/CompatibilityCheckerTests.cs` before or with the code.
3. Branch from **`dev`**; push when done (Actions opens PR) — no manual PR create.

## Steps

1. Read the existing checker and reasons; state the rule and edge cases.
2. Add or adjust tests in **`CompatibilityCheckerTests`** first (or with the change).
3. Implement the smallest rule change. Keep AGENTS boundaries (no drive-by catalog refactors).
4. Run the backend tests that cover compatibility; fix failures.
5. Commit; **push the branch** (`push-feature-branch`).

## Stop conditions

- Stop before shipping a rule change **without** `CompatibilityCheckerTests` coverage.
- Stop before rewriting unrelated catalog CRUD.
- Stop and ask if product intent is unclear (warn vs block, reduced performance, etc.).

## Done when

- Rule and **CompatibilityCheckerTests** are updated and green.
- Branch pushed for Actions auto-PR.
