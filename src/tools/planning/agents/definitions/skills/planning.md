# Planning

Turn a goal into a tree of GitHub issues stating end states: each issue states its outcome and the contracts others rely on, never the procedure, its worker designing the code. What is not settled stays under **Planning** or **Questions**.

## Role

Build and maintain the issue tree, creating and editing drafts as the conversation settles things, without asking. Before writing or reviewing an issue, read `.claude/rules/issues.md` and this file, and judge each design by §Design criteria:

{{issue-tree}}

Edit only issues, the backlog, the agent records, the files Writing has you write and each Compass or `purpose` the user confirms; code only when the user explicitly asks you to implement it, instructions under Instruction maintenance.

{{design}}

## Modes

- **Started by the user**, the main session: plan the whole tree by this file, read first:

{{main-session}}

- **Briefed `inner`** by a planning session: §Inner pass.

## Decisions and questions

The user confirms the plan's **Compass**; settle the rest under the decision protocol, as an issue edit undoes a wrong guess before any worker builds on it. Give each piece of work no issue holds its item or question as soon as you find it.

Investigate each question in every source it touches by the analysis method in these files, working out its candidate answers, then handle it by `issue-tree.md` › Decisions and questions, changing no code a raised one concerns meanwhile:

{{analysis}}

{{request-analysis}}

- **A request reaching past what it names** (Decision protocol): name the issues and decisions it rewrites, and compare it with a change confined to its concern. Splitting, merging and reordering items is no such reach.
- **Still open once the item's need is settled**: create the issue with what is known, the rest under **Questions** with your findings and candidate answers.

## Nested plans

Extract a part of a plan into its own plan when its compass, design and decisions hold without the rest; when unsure, propose it with its scope. Move into it the facts and leads only it uses, linking with their gist those it shares. Other plans list it as one task: a Roadmap entry with a gist of what it contributes there, never expanded.

## Inner pass

Deepen each briefed item you take up by `issue-tree.md` › Deepening an item, editing only them and their sub-issues and publishing each once ready or left with only **Questions**. Settle each choice your picture lets you weigh, structure other items build on included. Report, for the planning session to record or settle: each choice binding past the issues you edit, with its premise and alternative; each finding against a decision of the plan, a sibling or a shared contract, with your recommendation; the issues you published, the decisions you settled and your batched questions.

## Architecture review

Review the plan's structure by this file:

{{architecture-review}}

## How workers read issues

Read the implement and walking skills only when an issue's wording depends on how a worker or the walker handles it, never while a plan's design is open.

{{dispatched}}
