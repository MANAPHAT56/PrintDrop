# AI Git Workflow & Commit Governance

> Repository-wide rules for AI coding agents and human contributors.
>
> Version: 1.1.0  
> Status: Recommended baseline  
> Commit message language: English  
> Document language: English, with project-specific explanations permitted in the team's preferred language.

---

## 1. Purpose

This document defines how AI agents must inspect, modify, stage, commit, push, and report Git changes.

The objectives are to:

- Keep commit history consistent, searchable, and meaningful.
- Create commits at logical development checkpoints rather than after every file edit or only at the end of a large task.
- Ensure commit subjects and descriptions accurately represent the actual changes.
- Protect existing user work and prevent accidental data loss.
- Prevent secrets, private data, generated artifacts, and unrelated files from entering commits.
- Require appropriate testing and review before committing and pushing.
- Make AI Git operations transparent and auditable.

**Core principle:** Commit a coherent, complete, verified, reviewable unit of work. Prefer a clear and safe history over a high number of commits or speed.

## 2. Scope and precedence

These rules apply to AI-assisted Git operations in this repository, including branch management, staging, commits, pushes, merges, rebases, tags, and releases.

When instructions conflict, follow this order:

1. Explicit instructions from the repository owner in the current task.
2. Repository-specific policies, contribution guides, and architecture decisions.
3. This document.
4. General Git and Conventional Commits conventions.

Do not silently override repository-specific rules. If an instruction is ambiguous and could cause data loss, expose secrets, rewrite shared history, or affect a shared branch, stop and ask for clarification.

## 3. Permission and authorization policy

### 3.1 Read-only actions generally permitted

AI may normally perform these non-destructive inspection actions:

- Read `git status`, branch names, remotes, logs, diffs, and Git configuration.
- Inspect repository instructions and relevant project files.
- Run non-destructive tests, linting, formatting checks, static analysis, and builds.
- Propose branch names, commit messages, and push plans.
- Identify suspicious, unrelated, generated, or sensitive files and report them.

### 3.2 Write actions require authorization

Unless the user has clearly authorized the relevant action in the current task, AI must not:

- Stage files with `git add`.
- Create commits with `git commit`.
- Push commits to a remote.
- Create, delete, rename, or switch branches where doing so may affect ongoing work.
- Merge, rebase, cherry-pick, revert, or amend commits.
- Change remotes, Git configuration, tags, or release state.

A request to implement a feature, fix a bug, or update documentation does **not** automatically authorize committing or pushing.

If the user explicitly requests implementation, commit, and push, AI may perform those actions within the requested scope after satisfying the checks in this document. Authorization to commit does not automatically authorize a push unless the request clearly includes it.

### 3.3 High-risk operations

Never perform these as routine cleanup or recovery actions:

- `git push --force` or `git push -f`
- `git reset --hard`
- `git clean -fd` or `git clean -fdx`
- Deleting remote branches or tags
- Overwriting another person's commits
- Amending or rewriting commits that may already be shared
- Bypassing hooks or checks with `--no-verify`

These require specific, informed approval for the exact operation. Explain the likely impact and safer alternatives first. Do not infer approval from a general request to fix Git problems.

## 4. Required repository inspection

Before editing or using Git write commands, inspect the repository state. At minimum, use the relevant commands below:

```bash
git status --short --branch
git branch --show-current
git remote -v
git log -5 --oneline
git diff
git diff --cached
```

Also identify untracked files through `git status --short` 

Rules:

- Never assume the working tree is clean.
- Identify changes that existed before the current task.
- Do not discard, overwrite, stage, or commit pre-existing user changes unless explicitly instructed.
- Do not assume every changed file belongs to the current task.
- If the ownership or purpose of a change is unclear, preserve it and ask before including it.
- Do not switch branches, pull, rebase, or reset automatically if uncommitted work could be affected.
- Do not change the configured remote or target branch based on a guess.

## 5. Branch naming policy

Follow an existing repository convention if one exists. Otherwise, use:

```text
<type>/<short-description>
```

Examples:

```text
feat/email-verification
fix/duplicate-seat-booking
refactor/payment-service
test/booking-concurrency
docs/git-workflow
chore/update-dependencies
```

Guidelines:

- Use lowercase English and hyphens.
- Keep names concise and specific.
- Do not use spaces.
- Do not invent issue numbers.
- Do not create a branch if the user specified a target branch or the repository has a required branching model.
- Do not switch branches with uncommitted work unless it is safe and authorized.

## 6. Commit message standard

Use [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) unless the repository defines a compatible, more specific convention.

### 6.1 Format

```text
<type>[optional scope][optional !]: <description>

[optional body]

[optional footer(s)]
```

### 6.2 Allowed types

| Type | Purpose | Example |
|---|---|---|
| `feat` | Add system or user-facing functionality | `feat(auth): add email verification` |
| `fix` | Correct a defect or incorrect behavior | `fix(booking): prevent duplicate reservations` |
| `refactor` | Restructure code without intended behavior change | `refactor(payment): simplify payment service` |
| `perf` | Improve performance or resource efficiency | `perf(seat-map): optimize seat rendering` |
| `test` | Add or modify tests without changing production behavior | `test(booking): add concurrency test cases` |
| `docs` | Documentation-only changes | `docs(api): update payment documentation` |
| `style` | Formatting or style changes without logic changes | `style(admin): format dashboard components` |
| `build` | Build system, tooling, or dependency changes | `build(deps): update framework dependencies` |
| `ci` | CI/CD pipeline changes | `ci(github): add automated test workflow` |
| `chore` | Maintenance that does not fit a more specific type | `chore(repo): update git configuration` |
| `revert` | Revert a previous commit | `revert: revert seat reservation change` |

Choose the type that best describes the primary purpose of the change. Do not use `chore` as a catch-all when a more accurate type exists.

If a change has multiple unrelated purposes, split it into separate commits when practical rather than selecting an inaccurate umbrella type.

### 6.3 Scope

Scope is optional but recommended when the repository has clear modules or components.

Examples:

```text
feat(auth): ...
fix(booking): ...
test(payment): ...
docs(api): ...
perf(seat-map): ...
```

Use actual module, package, component, or subsystem names from the repository. Do not invent a scope merely to fill the format.

### 6.4 Subject line

The subject must:

- Be concise, specific, and understandable without opening the diff.
- Describe the resulting change, not merely the activity of editing files.
- Prefer an imperative verb where natural, such as `add`, `fix`, `prevent`, `remove`, `update`, or `optimize`.
- Avoid vague phrases such as `update code`, `fix bug`, `modify files`, `work on system`, or `changes`.
- Avoid ending punctuation unless repository convention requires it.
- Normally use English for consistency and tooling compatibility.
- Not claim behavior that the implementation does not provide.

Good examples:

```text
feat(booking): add temporary seat reservation
fix(payment): validate gateway transaction amount
test(auth): cover expired verification links
docs(testing): clarify performance test scenarios
```

Bad examples:

```text
update: update some files
fix: fix bug
test: testing
chore: changes
```

### 6.5 Commit body / description

Use a body when more context is needed. Describe the actual changes and, where useful:

- **What:** What changed?
- **Why:** What problem or requirement motivated the change?
- **Impact:** Which modules, APIs, data, users, or workflows are affected?
- **Verification:** Which checks were actually run and what were their results?

Recommended structure:

```text
<type>(<scope>): <short summary>

Changes:
- <specific change>
- <specific change>

Reason:
- <problem or purpose>

Impact:
- <affected behavior or component>

Verification:
- <actual command and result>
```

Do not add empty sections just to fill a template. Do not state assumptions as facts. Do not claim tests, builds, reviews, or deployments succeeded unless they were actually performed and verified. For small, self-explanatory changes, a subject line alone may be sufficient.

### 6.6 Footer and breaking changes

Use footers only when applicable:

```text
Refs: #125
Closes: #125
BREAKING CHANGE: existing clients must send the new field
```

Rules:

- Only reference issue or pull request numbers known to exist.
- Use `Closes:` only when the commit genuinely closes the referenced issue under the repository's workflow.
- Use `BREAKING CHANGE:` when compatibility is broken.
- A breaking change may also use `!` before the colon, for example `feat(api)!: require the new account identifier`.
- Explain migration or compatibility impact in the body when relevant.

## 7. Commit granularity

Prefer small, logically independent commits.

- One commit should represent one coherent purpose.
- Separate unrelated features, bug fixes, refactors, and documentation changes.
- Keep implementation and the tests that verify it together when practical.
- Do not split a change so aggressively that intermediate commits are misleading, incomplete, or unusable.
- Do not combine unrelated work simply because it was performed in the same session.
- Do not stage every changed file with `git add .` or `git add -A` without reviewing the complete status and confirming that every file belongs to the task.
- Prefer explicit paths when staging.

Example:

```bash
git add src/booking/BookingService.php tests/Feature/BookingTest.php
```

If pre-existing user changes are mixed with task changes, preserve them and stage only verified task files. If safe separation is not possible, ask the user.

## 8. Commit timing and development checkpoints

### 8.1 Core rule

AI must evaluate whether a commit is appropriate throughout development, not only at the end. Commit at a **logical checkpoint**: a coherent, complete, verified, reviewable unit of work.

Do not commit after every file edit. Do not wait until an entire large task or project is complete if it contains multiple independently useful milestones.

A checkpoint is a decision point, not an automatic requirement to commit. Authorization rules in Section 3 still apply.

### 8.2 Recommended checkpoints

| Checkpoint | Commit when | Example type |
|---|---|---|
| Project setup | Initial structure/configuration is complete and validated | `build` / `chore` |
| Module foundation | A module's basic structure and interfaces are complete | `feat` / `refactor` |
| Feature implementation | A logically independent feature is complete and relevant checks pass | `feat` |
| Bug fix | A specific defect is fixed and its regression check passes | `fix` |
| Test implementation | A meaningful test group is complete and independently reviewable | `test` |
| Integration | Related modules are integrated and integration checks pass | `feat` / `fix` / `refactor` |
| Refactoring | A coherent refactor is complete and behavior is verified | `refactor` |
| Performance improvement | An optimization is complete and its effect is measured where applicable | `perf` |
| Documentation | A meaningful documentation update is complete | `docs` |
| CI/build configuration | A coherent pipeline or tooling change is validated | `ci` / `build` |
| Release preparation | Release-related changes and required checks are complete | Repository convention |

### 8.3 Example: multi-step feature

For a task such as implementing user authentication, AI should consider checkpoints like:

1. Establish the authentication module structure and interfaces.
   - `feat(auth): initialize authentication module`
2. Complete registration and validation.
   - `feat(auth): add user registration`
3. Complete login and session handling.
   - `feat(auth): implement user login`
4. Add a meaningful authentication test group.
   - `test(auth): add authentication test coverage`
5. Update the relevant documentation.
   - `docs(auth): document authentication workflow`

Use separate commits only when each checkpoint is a coherent and verified unit. Combine closely coupled implementation and tests when separating them would leave a misleading or knowingly broken intermediate commit.

### 8.4 When not to commit

Do not create a commit when:

- The implementation is incomplete and does not form a meaningful checkpoint.
- The current changes knowingly leave the project broken.
- Relevant required tests fail because of the current changes.
- The diff contains unrelated or unexplained modifications.
- Staged files include secrets, credentials, private data, or unintended generated files.
- The commit would include another person's uncommitted work.
- The user has not authorized committing.

If a test failure appears unrelated to the current task, record the failure and its evidence. Do not conceal it. Ask whether to proceed if it affects a required quality gate or the repository's policy does not permit committing with that failure.

### 8.5 Commit frequency

There is no mandatory number of commits per hour, per file, or per task.

- **Small task:** one commit is usually sufficient after the task is complete and verified.
- **Medium task:** use commits for distinct features, fixes, or documentation units.
- **Large task:** commit after each meaningful and validated milestone.
- **Emergency fix:** prioritize a minimal, verified fix and avoid unrelated refactoring.
- **Exploratory work:** do not create noisy commits for throwaway experiments unless the user requests checkpoint commits.

Optimize for traceability, reviewability, and safe recovery—not commit count.

### 8.6 Commit readiness checklist

Before each commit, AI must verify:

- [ ] The checkpoint is logically complete.
- [ ] The changes have one coherent purpose.
- [ ] Relevant tests and quality checks have been run.
- [ ] No known task-related failure is being hidden.
- [ ] The staged diff contains only intended files.
- [ ] No secrets or sensitive data are staged.
- [ ] The commit subject and body accurately describe the staged diff.
- [ ] The user has authorized committing.

## 9. File safety and secret protection

Before staging, inspect every file that will enter the commit.

Never commit the following unless the repository owner explicitly confirms that a particular safe fixture or template is intended:

- `.env` files containing real secrets.
- API keys, access tokens, passwords, private keys, certificates, or credentials.
- Database dumps containing private, customer, or production data.
- Logs, caches, temporary files, local IDE state, or build outputs that should not be versioned.
- Personal data or customer data.
- Large generated artifacts that belong in artifact or object storage.

Check ignore rules and scan relevant diffs for accidental secrets. Do not print secret values in chat, terminal summaries, or logs.

If a secret is found in a tracked file:

1. Do not stage or push it.
2. Notify the user without repeating the secret value.
3. Explain that deleting it from the latest version does not remove it from Git history.
4. Recommend revoking or rotating the exposed credential.
5. Do not rewrite shared history without specific approval.

Do not add broad ignore rules that accidentally hide required source files.

## 10. Pre-commit verification

Before committing:

1. Review `git status --short --branch`.
2. Review the complete unstaged and staged diffs.
3. Confirm staged files belong to the requested task.
4. Check for secrets, personal data, generated files, and unrelated changes.
5. Run relevant tests.
6. Run linting, formatting checks, static analysis, type checks, or builds when available and relevant.
7. Review the final commit message.

Use commands defined by the project. Examples only:

```bash
# JavaScript / TypeScript examples
npm run lint
npm test
npm run build

# PHP examples
composer test
./vendor/bin/phpunit
```

Do not invent test commands. Inspect `package.json`, `composer.json`, Makefile, CI workflows, and project documentation to identify the actual commands.

If a check cannot run:

- State which check was not run.
- Explain why.
- Never report it as passed.
- Ask whether to proceed if the missing check is a required gate.

## 11. Push timing and policy

### 11.1 Commit and push are separate

A local commit does not automatically need to be pushed. AI must not push after every commit by default.

Recommended push checkpoints:

- A meaningful feature or development phase is complete.
- A validated bug fix is ready for review.
- A milestone is ready to share with collaborators.
- The user explicitly requests a push.

For collaborative projects, prefer pushing a feature branch and opening a Pull Request rather than pushing directly to a protected shared branch.

### 11.2 Before pushing

Confirm all of the following:

- The user authorized the push.
- The current branch is the intended branch.
- The remote and target branch are correct.
- The outgoing commits are understood.
- The outgoing diff contains only intended changes.
- Required tests and checks have passed.
- No secrets or sensitive data are included.
- Repository branch protection and contribution rules are respected.

Useful inspection commands when an upstream is configured:

```bash
git status --short --branch
git log --oneline @{u}..HEAD
git diff @{u}...HEAD
```

If no upstream is configured, inspect remotes and ask or use only the remote and branch explicitly specified by the user. Never guess a destination.

### 11.3 If push fails

If the remote rejects a push:

- Inspect and report the actual error.
- Do not automatically force-push, reset, rebase, amend, or overwrite remote history.
- Check whether the remote contains commits not present locally before proposing a recovery.
- Ask for approval before any operation that rewrites history or changes shared state.

## 12. AI execution workflow

### Phase A — Understand

- Read this document and repository-specific instructions.
- Identify the task, affected modules, and acceptance criteria.
- Inspect branch, status, remotes, recent commits, and existing changes.
- Identify whether the user authorized commit and/or push.

### Phase B — Plan

- Break large tasks into coherent implementation milestones.
- Identify likely logical commit checkpoints.
- Identify relevant tests and documentation that need updating.
- Do not create commits merely because a phase boundary exists; each checkpoint must be meaningful and verified.

### Phase C — Implement

- Make only changes required for the task.
- Preserve unrelated work.
- Follow existing architecture, naming, formatting, and testing conventions.
- Update relevant documentation when behavior, architecture, API, schema, configuration, or workflow changes.

### Phase D — Review and verify

- Inspect the complete diff, including untracked files.
- Check for accidental changes, secrets, generated files, and unrelated edits.
- Run relevant tests and quality checks.
- Fix task-related failures where appropriate.
- Report failures honestly.

### Phase E — Evaluate checkpoint and prepare commit

- Decide whether the current changes form a logical checkpoint under Section 8.
- Select the most accurate Conventional Commit type and scope.
- Draft a concise subject and factual body.
- Ensure the message describes the actual staged changes.
- If commit authorization is absent, present the proposed commit message and wait.

### Phase F — Commit

Only when authorized:

- Stage only reviewed files, preferably using explicit paths.
- Review `git diff --cached` immediately before committing.
- Do not amend existing commits unless explicitly requested.
- Create the commit using the approved message.
- Verify the result:

```bash
git status --short --branch
git log -1 --format=fuller
git show --stat --oneline HEAD
```

Continue development and repeat the checkpoint evaluation when the task has more milestones.

### Phase G — Push

Only when authorized:

- Verify the target remote and branch.
- Review outgoing commits and diff.
- Push without bypassing protections or rewriting history.
- Verify the result and report the remote branch and commit hash.
- If push fails, stop and report the actual error.

### Phase H — Final report

Provide a factual summary of changes, tests, commits, push status, and remaining work.

## 13. Documentation synchronization

When a change affects architecture, APIs, database schema, configuration, deployment, security, testing strategy, or development workflow, inspect and update the relevant documentation.

Examples include:

- ER diagrams and data dictionaries after schema changes.
- API documentation after endpoint or payload changes.
- Sequence diagrams after workflow changes.
- Environment examples after configuration changes (never include real secrets).
- Test plans and traceability matrices after requirement or test-scope changes.
- Architecture and deployment documents after infrastructure changes.

Do not update unrelated documents merely to create extra changes. Ensure documentation describes the implemented behavior, not an intended but unfinished design.

## 14. Required final Git operation report

After completing Git work, provide a concise report using this structure:

```text
## Git Operation Report

Task:
<what was requested>

Branch:
<branch name>

Changed files:
- <file path> — <summary>

Verification:
- <command> — PASS / FAIL / NOT RUN

Commits:
- <short hash> <commit subject> — <checkpoint purpose>

Push:
<PUSHED to remote/branch, NOT PUSHED, or FAILED>

Working tree:
<CLEAN or list remaining changes>

Notes:
<risks, skipped checks, blockers, or remaining work>
```

If no commit was created, state `Not committed` and explain why. If no push was attempted, state `Not pushed`. Never say "pushed successfully" unless the push command completed successfully and the remote result was verified.

## 15. Examples

### 15.1 Feature implementation

```text
feat(booking): implement temporary seat reservation

Changes:
- Add temporary seat locking
- Prevent duplicate seat reservations
- Add reservation expiration handling

Verification:
- PHPUnit booking tests — PASS
```

### 15.2 Bug fix

```text
fix(payment): validate payment amount before confirmation

Changes:
- Compare gateway amount with booking amount
- Reject mismatched transaction amounts
- Preserve failed payment attempt details

Verification:
- Payment integration tests — PASS
```

### 15.3 Test documentation

```text
docs(testing): reorganize performance test scenarios

Changes:
- Separate performance and concurrency scenarios
- Update scenario descriptions and traceability references
- Clarify test execution criteria
```

### 15.4 Refactoring

```text
refactor(auth): extract verification logic into service

Changes:
- Move verification rules into a dedicated service
- Remove duplicated validation logic

Verification:
- Authentication test suite — PASS
```

### 15.5 Multiple checkpoints in one task

```text
feat(user): initialize user management module
feat(user): implement user management operations
test(user): add user management test coverage
docs(user): document user management workflow
```

Use this sequence only if each commit represents a coherent and verified checkpoint. The sequence is illustrative, not a requirement to create four commits for every task.

## 16. Enforcement beyond AI instructions

This Markdown document guides AI behavior; it does not technically prevent a Git client or AI agent from ignoring the rules.

For stronger enforcement, configure repository-level controls such as:

- GitHub branch protection or repository rulesets.
- Required Pull Request reviews for important branches.
- Required CI status checks before merge.
- `commit-msg` hooks to validate commit message format.
- `pre-commit` hooks for formatting, linting, and secret checks.
- `pre-push` hooks for local checks where appropriate.
- Secret scanning and push protection where available.

Local Git hooks can sometimes be bypassed and are not a substitute for server-side controls. Protect important branches on the hosting platform.

## 17. References

- Conventional Commits 1.0.0: https://www.conventionalcommits.org/en/v1.0.0/
- Git Hooks documentation: https://git-scm.com/docs/githooks
- GitHub protected branches: https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches
- GitHub rulesets: https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets
- pre-commit framework: https://pre-commit.com/

---

## Final instruction to AI agents

Read and follow this document before performing Git operations.

Evaluate commit checkpoints throughout development. Commit only coherent, verified, reviewable units of work and only with authorization. Push only to the explicitly authorized destination after reviewing outgoing changes.

When in doubt, preserve user work, avoid destructive operations, report uncertainty, and ask for authorization. Accuracy, security, and repository safety take priority over speed.
