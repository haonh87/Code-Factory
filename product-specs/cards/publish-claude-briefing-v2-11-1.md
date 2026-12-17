---
language: en
artifact_family: spec
artifact_role: primary
source_of_truth: true
status: draft
spec_status: frozen
work_item_slug: publish-claude-briefing-v2-11-1
---

# Patch release 2.11.1

Source: main `9ada64f9f45251b007237646e82d0f73ad27ecb8`; approved repair is `bound-claude-briefing-context`.

The user accepted patch release and selected-target update on 2026-12-16. This draft defines release acceptance; it does not itself pass a gate.

## AC-R1

The release starts at main 9ada64f9f45251b007237646e82d0f73ad27ecb8; the approved briefing helper and test remain byte-identical. Only enumerated release metadata, documentation and release-test expectations change.

Verification: Git ancestry, changed-path review and source hashes.

## AC-R2

One retained 2.11.1 archive is qualified on Node 18/22 for Codex/Claude global/project install, update and upgrade with exactly 48 managed skills per harness.

Verification: Exact tarball SHA256, existing candidate/install-all smoke and payload inventory.

## AC-R3

Core regression, pack audit, authoring/validators and all required PR/main CI checks pass on the reviewed source.

Verification: Raw logs, exit codes and exact-head CI with payload parity.

## AC-R4

Immutable v2.11.1 on the verified merge commit publishes the exact approved archive and SHA256SUMS; both public downloads match.

Verification: Independent QC/Release receipts, tag identity, public SHA256 and download smoke.

## AC-R5

Current EN/VI guidance describes bounded briefing and distinguishes candidate from published status; historical releases and signed gate hosts stay unchanged.

Verification: UTF-8/link/EN-VI review and preserved hashes.

## AC-R6

After publication update only the installed CLI, ~/.codex, ~/.claude and the root Code-Factory project through explicit managed scope; preserve unmanaged instructions, settings, skills, receipts and other registered projects.

Verification: Before/after managed inventory, unmanaged hashes, explicit project-root and selected-target report.

## AC-R7

A fresh Claude session in the root project reports actual loaded instruction sources, managed skill discovery and the bounded selected-work-item handoff; filesystem and subprocess results are separately labelled.

Verification: Real CLI session identity/output plus hook envelope size and selected canonical state comparison; unavailable auth/runtime is reported as a blocker.

## AC-R8

Retain verified immutable 2.11.0 and existing 2.10.2 rollback archives; prove upgrade and intentional restore in temporary homes before real update, with unmanaged bytes preserved.

Verification: Exact 2.11.0 -> 2.11.1 -> 2.11.0 qualification and inherited 2.10.2 rollback smoke.

## Boundaries

- GitHub Releases only; no npm publish
- No new production behavior or additional skills
- No broad project rollout
- No rewriting historical records, tags, archives or trusted receipts
- No branch/worktree cleanup
- No delegated agents
- Master M10 stays PARTIAL until all remaining evidence is complete

## Scenario applicability

No new production behavior is designed. Existing signed briefing scenarios and regression tests remain authoritative. Release scenarios cover fresh install, update from 2.11.0, intentional restore, immutable publication, selected-target preservation and actual fresh-session discovery.
