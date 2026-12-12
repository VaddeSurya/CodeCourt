# CodeCourt — Online Coding Practice and Assessment Platform

## 1. Project overview

Build a deployed full-stack product where anyone can practise programming and organisations can run private, timed coding assessments. A candidate should be able to use one account to solve a public problem today and take an employer’s invitation-only test tomorrow. An organisation should be able to run the entire assessment, from writing its first question to releasing results, through the product.

The central requirement is a working judge. When a candidate submits code, the platform must execute that submission in the selected language and evaluate it against the question author’s visible **and** hidden test cases. A reviewer must be able to create a fresh question after deployment and see its cases determine the outcome.

Use your own interface, wording, and original or appropriately licensed practice problems. You choose the stack, architecture, execution service, and hosting. Your submission will be assessed on observable behaviour and the decisions you can explain.

## 2. Users and access

| User | What they should be able to do |
|---|---|
| Candidate | Browse public problems, practise, accept assessment invitations, complete attempts, and see their own submission history and released results. |
| Organisation administrator | Set up an organisation workspace, invite staff, assign responsibilities, manage assessments and candidates, and control result release. |
| Question author or test setter | Maintain the organisation’s private question bank, write and validate test cases, assemble assessments, and preview the candidate experience. |
| Assessment reviewer | Review attempts for assigned assessments, inspect submitted code and judging results, examine integrity events, and record review notes. |
| Platform administrator | Manage organisations and accounts, curate the public practice catalogue, and investigate problems affecting the judging service. |

A small organisation may give one person several responsibilities. Demonstrate the permissions with separate accounts. Each organisation owns its private questions, tests, invitations, and results. A candidate’s activity with one employer and their personal practice history stay outside another employer’s workspace.

## 3. Public coding practice

- Provide a searchable catalogue with topic, difficulty, and completion filters. Show enough information for a candidate to choose their next problem.
- Each problem needs a clear task, input and output format, constraints, and worked examples. The workspace should include a language selector, editor, run controls, and results. Support at least two programming languages end to end and identify their available versions.
- Let candidates run examples, try their own input, submit a solution for judging, and revisit earlier submissions. Preserve their source code, selected language, verdict, and submission time.
- Show attempted and solved problems on the candidate dashboard. A problem counts as solved when a submission passes the complete suite.
- Keep private assessment questions out of catalogue pages, public search, and practice history.

## 4. Organisation question bank

An author must be able to create, preview, revise, and retire a question. Capture its title, statement, constraints, input and output conventions, difficulty, topic tags, supported languages, and test suite. Starter code is optional.

| Case type | What the author supplies | What the candidate sees |
|---|---|---|
| Visible case | Input and expected output, with an optional explanation. | Input, expected output, their output, and the outcome when run. |
| Hidden case | Private input and expected output for boundaries, unusual inputs, or larger workloads within the published constraints. | Only the permitted verdict or aggregate result. Keep hidden inputs, expected outputs, and execution output private, including in error messages and candidate-facing responses. |

Require at least one visible case and one hidden case before a question can be published. Explain how output is compared, including whitespace handling. Give authors a way to try a known-good and a deliberately incomplete solution against the full suite before publishing. A later edit to the question bank must preserve the statement, cases, and scoring rules used in an already published assessment.

## 5. Assessment creation and invitations

An organisation should be able to do the following from its workspace.

1. Create a draft with a title, instructions, opening and closing times, attempt duration, and allowed languages.
2. Select and order questions, assign marks, and review the total. Catch incompatible settings before publication, including a question with no permitted language.
3. Configure integrity controls and decide what results candidates may see after the test.
4. Preview the complete assessment as a candidate, then publish it and invite named candidates. Show who is invited, in progress, finished, or absent after closing.
5. Release results when judging and review are complete. Preserve past attempts when an assessment is archived.

Invitations must grant access only to the intended candidate and assessment. Handle duplicate invitations, revoked invitations before start, early access, and late arrivals. A sign-in flow should return the candidate to the invitation they opened.

## 6. Candidate test experience

**Before starting.** Show the organisation, assessment window with time zone, duration, question count, marks, languages, scoring policy, and integrity settings. The candidate explicitly starts the attempt. Opening an invitation or reading the instructions does not consume time.

**During the test.** Show remaining time, question navigation, marks, and each question’s draft and submission status. Candidates can switch questions, edit, run, and resubmit until the deadline. Distinguish a saved draft from code submitted for marking. A refresh or reconnect should restore the same attempt, saved work, and deadline. Make unsaved changes visible during a connection loss.

**Finishing.** Use the earlier of the candidate’s duration limit and the assessment closing time. Warn candidates before they finish manually, especially if they have unsubmitted edits. On expiry, close the attempt automatically, including when the browser is closed. Count eligible submissions received before the deadline even if judging completes later. A second tab, repeated click, or device clock change must not extend the attempt or reopen it.

**After finishing.** Provide a receipt with completion time, submission status by question, and result availability. A candidate waiting for judging or publication should be able to return later.

## 7. Running, submitting, and scoring

| Action | Required behaviour |
|---|---|
| Run examples | Execute the current code against visible cases and show the comparison. Runs carry no marks. |
| Run custom input | Execute the current code on candidate-supplied input and show output or a useful error. Custom runs carry no marks. |
| Submit a question | Record the submitted source and language, evaluate all author-supplied visible and hidden cases, and display progress until judging finishes. |
| Finish assessment | Lock the attempt and calculate the total from the counting submission for each question. Preserve earlier submissions for review. |

Use a simple, published scoring rule for the core assignment. Award each question’s marks in proportion to the number of its cases passed, with equal weight per case. Count the **highest-scoring eligible submission** per question. Unsubmitted questions receive zero. Keep full precision until the total is calculated and state how the displayed score is rounded.

For example, a 20-mark question has two visible and three hidden cases. Passing both visible cases and one hidden case earns 12 marks. If a later submission passes only two cases, the question still contributes 12. Reviewers should be able to trace that figure back to the counting submission.

Distinguish queued or running submissions from accepted solutions, wrong answers, compilation or syntax errors, runtime errors, and exceeded execution limits. Set and disclose execution limits. Candidate programs must run within bounded resources and be isolated from other users’ work, platform data, and credentials. A judging-service failure must have a recoverable status. Retrying a failed evaluation must preserve the original submission and its deadline eligibility.

## 8. Integrity controls

Let the organisation configure these options per assessment and preview the candidate notice.

- **Clipboard policy.** Allow normal editing or restrict copy, cut, and paste within the assessment editor. Explain the restriction before the test and give clear feedback when it applies.
- **Leaving the assessment tab.** Offer an option to record when the assessment loses visibility and when the candidate returns. Show a warning on return if configured. Describe this as detection within the assessment page. Candidates retain control of their browser.
- **Review.** Give authorised reviewers a timestamped event history with the active question where available. A reviewer can record context and a conclusion. An observed event alone must never change the coding score or automatically label the candidate as having cheated.

Keep these controls off in public practice. Demonstrate an assessment with controls enabled and another with them disabled.

## 9. Results and platform operations

**Organisation results.** Provide a roster with invitation status, attempt status, score, and review status. Let a reviewer open an attempt, inspect source and language for each submission, see the case outcomes, identify the counting submission, and view integrity events. Keep internal notes private. Show pending evaluations explicitly so an incomplete total cannot be mistaken for a final result.

**Candidate results.** Once released, show the total, maximum marks, and permitted question-level feedback. Hidden cases remain private after release. Practice results remain available independently of an organisation’s release policy.

**Product administration.** Provide an operational view of organisations, accounts, public problems, and judging activity. An administrator should be able to publish or retire a practice problem, locate a stalled or failed evaluation, and initiate recovery. Record significant administrative actions with the actor, time, and reason where relevant.

## 10. Live acceptance scenarios

The deployed product should support the following walkthroughs using ordinary user accounts.

| Scenario | What the assessor should be able to verify |
|---|---|
| Fresh question | As an author, create a question whose examples use positive numbers and whose stated input range also allows zero. Add a hidden zero case. Submit one solution that fails on zero and another that handles it. Check both scores and the candidate’s view of the hidden result. |
| Full hiring test | Publish a two-question assessment, invite a candidate, submit twice on one question, and leave the other as a draft. Finish, review, and release. Trace the candidate’s final score to the correct submission. |
| Interrupted attempt | Refresh midway, sign back in, and leave a short attempt to expire. Verify that saved work returns, the timer continues, and a late submission is refused. |
| Organisation boundaries | Sign in as staff from a second organisation and try opening the first organisation’s private question and report by direct link. Both must remain inaccessible. |
| Integrity review | With monitoring enabled, leave the tab and return. Try pasting into a restricted editor. Check the candidate feedback, reviewer timeline for the tab event, and unchanged marks. |
| Historical accuracy | Edit a bank question after an assessment has been completed. Reopen the old report and verify that the original question, score, and supporting results are intact. |

## 11. Deployment and submission

Deliver a publicly accessible application with a working frontend, backend, persistent data, and live code evaluation. Reviewers must be able to author a problem and judge fresh submissions without local setup or manual database changes.

Provide the following alongside your source repository.

- **Live links and demo access** for a candidate, organisation administrator, author, reviewer, platform administrator, and staff member from a second organisation. Identify any accounts with combined roles.
- **Seeded data** with public practice problems, private organisation questions, an invitation ready to start, and completed attempts with full, partial, and zero marks. Include a short-duration assessment for testing expiry.
- **A short README** covering the product flows, supported languages, judging and scoring rules, role permissions, deployment, and known limitations. Explain your main design decisions and trade-offs.
- **Test evidence** covering judging in each supported language, hidden-case privacy, score calculation, timing, organisation boundaries, and recovery from a judging failure.

## 12. Evaluation focus

| Area | What a strong submission demonstrates |
|---|---|
| Product completeness | A new question can go from authoring to a released candidate result. Public practice also works independently. |
| Judging correctness | Different programs receive reproducible verdicts, partial credit is accurate, and hidden cases stay private. |
| Reliability | Concurrent candidates, retries, refreshes, and deadlines produce consistent attempts and results. |
| Usability | Candidates can tell what is saved, submitted, judged, and counted. Staff can identify who or what needs attention. |
| Engineering quality | Clear responsibility across the frontend, backend, and judge, enforceable permissions, maintainable code, and meaningful tests. |

## 13. Optional later phase — AI assistance and plagiarism review

These extensions are outside the core submission. Choose one only after the complete assessment workflow works.

- **Similarity review.** Compare submissions within an assessment, highlight matching passages side by side, and account for shared starter code and common short solutions. Let a reviewer dismiss or investigate a match and record their reasoning.
- **AI-assisted authoring.** Suggest edge cases or clarify a question statement. An author must inspect and approve proposed inputs and expected outputs before publication.
- **AI-enabled assessments.** Let an organisation explicitly allow an assistant for selected tests. Disclose what help is permitted, keep assistance history available for authorised review, and grade the submitted program using the same published test cases and scoring rule.

A successful core submission ends with a simple demonstration. An organisation writes an original problem, a candidate solves it under test conditions, and a reviewer can explain exactly why the candidate earned their marks.
