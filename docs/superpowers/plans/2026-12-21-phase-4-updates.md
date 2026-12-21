# Phase 4: Changelog and Status Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans.

**Goal:** The team can publish product news and the state of the service.

**Spec:** `docs/superpowers/specs/2026-12-21-taskonomy-support-design.md` (4.5)

## Global Constraints

- Public pages show published changelog entries only.
- Component states: Working, Degraded, Down, set by the team. Incidents: Investigating, Identified, Monitoring, Resolved.
- Every team action checks `requireAgent()` and writes to the audit log.
- The importer fills empty tables only. Changelog entries come from the live taskonomy.app/changelog.
- A team change shows on public pages at once (`updateTag`).

## Review Focus

1. A draft entry never appears on the changelog, home page or sitemap.
2. Reopening a resolved incident makes it active again.
3. Two agents editing one entry: the second is told, not overwritten.
4. A non-agent calling any publishing action is refused.
5. An empty changelog or component list shows a readable page.

## Tasks

1. Tables, queries, import. 2. `/changelog`, `/status`, home notice. 3. `/admin/changelog`, `/admin/status`. 4. Browser check and independent review.
