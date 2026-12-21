# Phase 5: Launch Readiness Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans.

**Goal:** Everything in section 8 of the spec is checked, and the site can be deployed.

**Spec:** `docs/superpowers/specs/2026-12-21-taskonomy-support-design.md` (2, 3, 7, 8, 9)

## Global Constraints

- Reports: first reply time, solve time, searches with no result, article ratings, ticket ratings. Agents only.
- Settings: only an **admin** manages the team. The last admin cannot be removed.
- Rate limits on votes and searches.
- Docker image builds without a database. Daily backup of database and files, with a tested restore.
- No secret is baked into the image; only `NEXT_PUBLIC_*` values are build arguments.

## Review Focus

1. A plain agent or customer reaching reports or settings, or changing the team.
2. Removing or demoting the last admin.
3. A restore that silently restores nothing.
4. Reports with no data: readable, no division errors.
5. A deployment with a missing setting: fails clearly, not half-working.

## Tasks

1. Reports, settings, limits. 2. Build without database, Docker, health check, housekeeping, backup and restore.
3. Headers, accessibility check. 4. Independent review.

## Checked, and still open

- Docker image and compose file: not run (no Docker on the build machine).
- Missing guide or topic pages answered status 200 on the local production server.
- No screen reader or keyboard-only pass. Error monitoring is log lines only.
- Real Supabase, SMTP and S3: not tried.
