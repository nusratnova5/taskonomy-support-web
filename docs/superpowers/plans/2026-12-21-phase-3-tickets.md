# Phase 3: Tickets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans.

**Goal:** A request goes from customer to agent and back.

**Spec:** `docs/superpowers/specs/2026-12-21-taskonomy-support-design.md` (4.2, 4.3, 4.4, 8)

## Global Constraints

- Every customer query includes the owner in SQL; internal notes are filtered out in SQL.
- Statuses `open`, `waiting`, `solved`, `closed`. Customer reply -> open, agent reply -> waiting. Solved closes after 7 days; closed takes no replies.
- Up to 5 files of 10 MB (PNG, JPEG, GIF, WebP, PDF), checked by content, stored privately: local folder by default, S3 when configured.
- Guest links: random token, only its hash stored, 30 days.
- Email only when `SMTP_URL` and `MAIL_FROM` are set. Guest emails never repeat what the visitor typed.
- Rate limits on contact form, tickets, replies and uploads.
- Every team action checks `requireAgent()` and writes to the audit log.

## Review Focus

1. Another customer's ticket or file requested by number or id: not found.
2. An internal note: never reaches the customer, their email or their files.
3. The contact form used to flood someone's inbox or send them chosen text: refused or harmless.
4. A file that lies about its type, is too big, or belongs to someone else: refused.
5. Email or workspace lookup failing: the ticket is still saved.

## Tasks

1. Rules, tables, ticket queries, rate limits (`src/lib/tickets`, `src/db`).
2. Customer pages, uploads, emails, workspace lookup, suggested guides.
3. Contact form and guest link pages.
4. Team queue, ticket page, saved replies.
5. Browser check with a local stand-in, then one independent review.

Not in this phase: managing agents on screen (use `npm run admin:add` / `admin:remove`), reports (phase 5).

## Left for later

- Before launch: real SMTP, S3 settings and a check of workspace lookup against Supabase.
- CAPTCHA on the contact form if it is abused.
- Unsent uploads are removed when anyone uploads; a scheduled sweep can come with hosting.
