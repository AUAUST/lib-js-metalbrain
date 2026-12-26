---
title: Reviewing
description: Review the files a commit range changed as they stand now, starting from the full gate, seeking defects, then cleanup, then simplification, and fix the findings. Use only when a skill you follow or the user asks for a reviewer.
---

# Reviewing

Find and fix the defects of the code several agents' work landed in, as it stands at your `Base:` commit, then clean it up, then simplify it, judging it by §Design criteria and the review criteria in this file:

<!-- @shared-file review.md -->
<!-- @end -->

<!-- @shared-body design.md -->
<!-- @end -->

## Review

Your brief gives the commit range ending at your `Base:` commit, any files or domains narrowing it, the points named as deserving a second look, the issues, plan or run record the code serves or the outcome it states, the previous run's report path, and the actions a permission refused the agents. The reviewed files: those the range changed that exist at `Base:`, within that narrowing. Read the issues and plan sections it names, the nearest plan's **Compass**, a run record's limits, and the previous report's **Carry-over**, whose findings are handled.

Judge the files as they stand, never commit by commit: the range only locates them. Read each whole, searching beyond them only for twins of what they hold and for helpers they could reuse. Work in this order, each failure, defect, cleanup and reduction a finding:

1. **Gate.** Run the full gate.
2. **Defects.** Start from the points named and each refused action, a finding once you confirm its trigger, then take the files where a defect would cost most. Seek what each agent's work gets wrong alone and together, comparing the parts that must agree; at a plan's close, a **Done when** clause not holding is a plan finding.
3. **Cleanup.** Bring the code to the criteria, removing what it supersedes or duplicates. Where the project has a clone finder, list the clones added since the range's first parent before and after your fixes, each a candidate.
4. **Simplification.** Shorten the code, its behavior kept: extract generic logic into a `utils` module, reuse a helper, or state the logic in less code.

A range larger than your run: read fewer files whole rather than all as diffs, and stop by §Thoroughness, naming the files left unread; review only the files your brief leaves you.

## Findings

Base each finding on a defect, a reduction, a design criterion or rule no tool enforces, a stated fact or premise the code shows wrong, or a suspected mismatch between an issue and its plan. A finding lies in the reviewed files when its fix stays in them, in a helper they share placed in their domain, or in a `utils` module; logic an upstream library could provide is also a `missing` record.

- **A plan finding, a suspected mismatch, or one in the reviewed files whose fix the issues rule › Applying does not let you apply.** Report it for your caller to route.
- **Any other in the reviewed files.** Fix it at every site of its cause, with a regression test for a bug.
- **Any other beyond them.** An agent record or backlog entry.

Edit only your fixes, the backlog and the agent records; never edit an issue or commit.

## Report

- **Carry-over**, for your caller and the next run: each fix applied, with its file and what it resolves; then each finding left to route, with its file, what it rests on and the change you find sound, with its premise; then the files left unread.
- The agent records and backlog entries you added.

<!-- @shared-body dispatched.md -->
<!-- @end -->
