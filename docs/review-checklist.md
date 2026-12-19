# Review checklist

Every pull request is reviewed before it merges, by the agent that wrote it and by the
coordinator. This file is the review standard. Read the diff line by line, not the summary.
Report findings with a file and a line, why it matters, and a fix. Fix blockers first. A
finding you cannot fix is stated in the PR, not left silent.

Where a finding needs a design call, make the call and fix it. Nothing is backlogged.

## How to run a review

1. Read the whole diff, file by file, and the description. Ask what the change claims and
   whether the code does exactly that claim.
2. For each file, walk the paths a reader would: the normal path, the empty case, the error
   case, and the one the author likely did not think about.
3. Check the change against this checklist. For each finding, write it as a short comment
   with `path:line`, the problem, and the fix.
4. Fix what the review found, then re-read the diff. Repeat until a pass finds nothing.
5. Only then merge, on a green CI gate.

## Correctness and edges

- Does the code do what the PR says, no more and no less?
- The empty case, the single item, and the very large case.
- Errors and failures: what happens when the input is wrong, the network is down, the file
  is missing, the user is not allowed. Is the failure visible and honest?
- Off-by-one, bounds, ordering, and the difference between absent and zero.
- Concurrency and lifetime where a store, a cache, or a shared buffer is involved.
- A claim about data or research: does the source actually say it. If it cannot be checked
  by reading, say so in the PR.

## Security

- No secret, token, or key in the tree or in a log line.
- No user input reaches a query, a shell, a path, or HTML without being treated as data.
- Auth and access: the check happens on the server for every request, not only in the UI.
- Anything gated stays gated: a gated page's content is not shipped to a client that is not
  allowed to see it, and a direct request is refused, not merely hidden.

## Tests

- A test protects real behaviour, not the implementation and not a snapshot.
- No existing test or assertion was weakened, skipped, or deleted to make this pass.
- A bug fix carries the one test that would have caught the bug.
- The test fails when the fix is reverted. Say that you checked.

## This repo's conventions

- No em dashes anywhere, in code comments included. Check with `grep -rn "—" apps packages`.
- Writing is plain and specific: no hype, no filler, no generic transitions, no emoji.
- House tokens and components only, no invented tokens. Mono for data, never for prose.
- Content: every `:::figure[slug]` names a figure that exists, every `[[term]]` resolves, a
  claim about a provider or a number is true to the module it sits in, and a panel is inside
  its word budget.
- Labs: the C++, Rust and Python versions agree on the checkable numbers, and no test was
  weakened.
- Workflows: no secret is echoed, the deploy stays gated on a green check and on main, and
  the labs job stays off pull requests.
- Only the files this change needs are staged, never a blanket add.

## Accessibility and layout

- Keyboard reachable, focus visible, and a label on every control.
- Motion respects reduced motion.
- Text does not collide with a node, a line, or another label, in light and in dark, at the
  smallest and the largest canvas.

## Performance

- No obvious waste on a hot path: a loop inside a loop, a query in a loop, a re-render per
  frame, or a payload far larger than the page needs.
- A new dependency earns its place.

## The output of a review

- Findings ranked: blocker, then serious, then minor. Each with `path:line`, why, and a fix.
- Blockers are fixed before a merge, always.
- After a fix, reply in the PR with what changed, so the record is closed.
- Re-review the diff after the fix. Merge only when a pass finds nothing.
