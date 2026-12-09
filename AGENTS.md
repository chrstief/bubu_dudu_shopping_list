# Repository instructions

## Pull requests

Before pushing changes that affect software behavior, ask one subagent for a
read-only review. Skip this review for prose-only documentation or formatting
changes. Give the reviewer the task goal and the proposed pull request diff.
Let it inspect specific callers or tests as needed. Ask for up to three concrete
bugs or regressions, each with a file reference and a scenario that would fail.

Wait for the review, verify the findings, and fix confirmed issues. Request a
second review only if those fixes materially change behavior. Run the relevant
checks on the final changes.

When a task changes this repository, finish any required review and checks, then
commit and push the changes and open a pull request before finishing. If the task
already has a pull request, update it. Include the pull request link in your
final response. If a required review or publishing is blocked, report the blocker.
