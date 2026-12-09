# Repository instructions

## Pull requests

Before pushing changes that affect software behavior, ask one subagent for a
read-only review. Skip this review for prose-only documentation or formatting
changes. Give the reviewer the original task goal, the PR base, and the proposed
diff against that base. Ask it to check for missing or incorrect requested
behavior and regressions in existing behavior. It may inspect relevant callers
and tests as needed. Tell it to review directly without delegating, leave style
and lint to tooling, and report up to three concrete issues, each with a file
reference and a scenario that would fail.

Wait for the review, verify the findings, and fix confirmed issues. Use a
targeted check to demonstrate each fix, such as rerunning the failing scenario.
Request a second review only if the fixes materially change behavior, and scope
it to the fixes and any unresolved findings. Run the relevant checks on the final
changes.

When a task changes this repository, finish any required review and checks, then
commit and push the changes and open a pull request before finishing. If the task
already has a pull request, update it. Include the pull request link in your
final response. If a required review or publishing is blocked, report the blocker.

## Preview links

When a working app preview is available for the current changes, include its
direct URL as a clickable link in the final response alongside the pull request
link.
