---
name: test-audit
description: Audits new or changed unit and integration tests in the iNaturalistReactNative app for realism, accurate descriptions, and whether each test is worth a human reviewer's time. Covers uncommitted work, a branch, or a PR. Use when asked whether tests are any good, to check tests before opening a PR, or when the user invokes /test-audit.
argument-hint: [target]
---

# Test audit

Judge the tests a change adds or modifies, one test at a time, against three questions. If you notice a defect
in production code along the way, mention it in one line at the end and move on.

## 1. Resolve the target

- **No argument:** if the working tree has uncommitted test changes, audit those —
  `git diff`, `git diff --cached`, and `git ls-files --others --exclude-standard` for
  untracked files, which never appear in a diff, so read them in full. Otherwise audit the
  branch: `git diff main...HEAD`.
- **A PR number:** `gh pr diff <number>`.
- **`branch`** or **`--staged`**: `main...HEAD` or `git diff --cached` only.

Say which target you resolved to in the first line of the report.

Keep files under `tests/unit/` and `tests/integration/` only.

## 2. Read the rules and the code under test

Hold every test to `.claude/rules/tests.md` and `agent-docs/testing/test-core.md`.

For each changed test, read the code it exercises. Judge the test against what that code
really receives and does, not against the test's own claims.

## 3. Answer three questions per test

**Realistic scenario?** Could these inputs, this state, and this call sequence happen in the
app?

**Does the description match the contents?** Compare the `describe` / `it` / `test` text with
what the test does and asserts.

**Worth human review?** Would reading this test give a reviewer enough confidence to justify
the time? Flag:

- **Tests that would still pass if the change were broken.** Mentally revert or invert the
  production change and walk through the test.
- Duplicate coverage of another test, in this change or already in the suite.
- Tests of trivial code or of React, RNTL or a library itself.

## 4. Report

Group findings by file. For each test with a problem, give:

- the test's name;
- which question it fails;
- a concrete fix: rewrite it, retitle it, merge it with another test, or delete it.

Name the tests that pass all three checks briefly, by name only. End with a one-line verdict
on the change's tests as a whole.

This is a read-only audit. Don't edit files unless the user asks.
