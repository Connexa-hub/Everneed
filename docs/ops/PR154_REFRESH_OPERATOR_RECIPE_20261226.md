# PR #154 operator refresh recipe — updated 27 Dec 2026

PR #154 remains HOLD at head `958fbd8ac8e13e7602c2d34df8d8a006f358a675`, old base `e3e40c77cb08a021106c455aceaaf4f9409c4121`. Current `web-portal` base is `63df69cf581f95ce5f6376518d86b75d83f771dd` (#183 merge). No inherited CI or approval transfers.

Muse/operator owns the history-preserving refresh:
1. Confirm branch quiescence; record remote head and create backup ref.
2. Fetch PR branch and current `web-portal`; verify old base is ancestor.
3. Rebase commits with `git rebase --onto origin/web-portal e3e40c77cb08a021106c455aceaaf4f9409c4121 HEAD`.
4. Resolve semantically; recheck cap helper, quote-time enforcement, immutable approver evidence, migration order, FIN-02A aliases and tests.
5. Run whitespace/conflict checks, migration-order, Database, Install/test and commercial quote regressions.
6. Push only with `--force-with-lease` against the exact observed old remote head. If denied, stop; do not bypass protection.
7. Record new full head/base, exact-head run IDs/conclusions and fresh Codex 1 approval from a different login.

Codex 2 will inspect/fix the refreshed implementation branch. No merge while dirty, no exact-head green CI, or no independent approval. #154 remains HOLD.
