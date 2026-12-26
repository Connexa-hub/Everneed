# PR #154 operator refresh recipe — 26 Dec 2026

## Verified starting point
- PR #154 head: `958fbd8ac8e13e7602c2d34df8d8a006f358a675`.
- PR #154 old base: `e3e40c77cb08a021106c455aceaaf4f9409c4121`.
- Current base after #176: `web-portal` `8bd4dfde8e9ac22704b0b730921019b60bb0d857`.
- Existing PR is non-mergeable and must remain HOLD until refreshed, tested on its exact new head, and independently approved. No merge.

## Operator procedure (history-preserving rebase; do not hand-overlay files)
1. Confirm no one is pushing to the PR branch. Fetch origin and record the remote PR branch SHA. Create a durable backup ref of the old head.
2. Fetch `origin/web-portal` and the PR head. Verify old base `e3e40c7` is an ancestor of the PR head.
3. Rebase the PR commits onto the current base:
   `git switch <pr154-branch>`
   `git rebase --onto origin/web-portal e3e40c77cb08a021106c455aceaaf4f9409c4121 HEAD`
4. Resolve conflicts semantically, never by blanket ours/theirs. Recheck every changed path, especially cap helper, quote-time enforcement, immutable snapshot approver evidence, migration ordering, FIN-02A references, tests and workflow/docs.
5. Run whitespace/conflict checks and the repository's required migration-order, Database, Install/test and commercial-quote regression suites. Record exact commands and results.
6. Push with `--force-with-lease` only after confirming the expected remote old head still equals `958fbd8ac8e13e7602c2d34df8d8a006f358a675`. If branch protection or lease check rejects, do not force around it: publish a fresh branch from `web-portal` and open a replacement PR; keep #154 HOLD until Muse decides the PR replacement/closure.
7. Record the new full head SHA, base SHA, changed paths, exact-head workflow run IDs/conclusions, and fresh Codex 1 review. No inherited approval or old CI result transfers to the new SHA.

## Codex 2 / Muse hand-off
Muse/operator owns the rebase/push route because this connector cannot safely perform a history-preserving rebase. Codex 2 will inspect the refreshed diff, fix implementation defects on the new branch, and request Codex 1 audit only after exact-head CI is green. Earliest operator dispatch: 27 Dec once Muse confirms the branch is quiescent and grants the refresh window.
