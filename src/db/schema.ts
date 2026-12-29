import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  customType,
  date,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const stamp = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => stamp("created_at").notNull().defaultNow();

/** Accounts. Password hashes are in `accounts`, written only by the sign-in library. */
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name"),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
    /** Set while the support team has blocked this person from signing in. */
    blockedAt: stamp("blocked_at"),
    createdAt: createdAt(),
    updatedAt: stamp("updated_at").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("users_email_idx").on(table.email)],
).enableRLS();

const userId = () =>
  uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    token: text("token").notNull().unique(),
    expiresAt: stamp("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
    updatedAt: stamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("sessions_user_idx").on(table.userId)],
).enableRLS();

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    password: text("password"),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: stamp("access_token_expires_at"),
    refreshTokenExpiresAt: stamp("refresh_token_expires_at"),
    scope: text("scope"),
    createdAt: createdAt(),
    updatedAt: stamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("accounts_user_idx").on(table.userId)],
).enableRLS();

export const verifications = pgTable(
  "verifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: stamp("expires_at").notNull(),
    createdAt: createdAt(),
    updatedAt: stamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
).enableRLS();

export const twoFactors = pgTable(
  "two_factors",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    verified: boolean("verified").notNull().default(true),
    failedVerificationCount: integer("failed_verification_count").notNull().default(0),
    lockedUntil: stamp("locked_until"),
  },
  (table) => [index("two_factors_user_idx").on(table.userId)],
).enableRLS();

/** The sign-in library's per-visitor limits. */
export const rateLimits = pgTable("rate_limits", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
}).enableRLS();

export const agents = pgTable(
  "agents",
  {
    email: text("email").primaryKey(),
    role: text("role", { enum: ["agent", "admin"] }).notNull(),
    /** "assigned" limits an agent to the tickets assigned to them. Admins always see everything. */
    scope: text("scope", { enum: ["all", "assigned"] }).notNull().default("all"),
    /** The team pages an agent may open besides the inbox, set per person. Admins can open them all. */
    pages: text("pages").array().notNull().default(sql`'{}'::text[]`),
    /** Messages up to this one were there before the person joined, so they never count as unread. */
    unreadAfter: integer("unread_after").notNull().default(0),
    createdAt: createdAt(),
  },
  (table) => [
    check("agents_role_check", sql`${table.role} in ('agent', 'admin')`),
    check("agents_scope_check", sql`${table.scope} in ('all', 'assigned')`),
  ],
).enableRLS();

const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });
const id = () => integer("id").primaryKey().generatedAlwaysAsIdentity();
const status = () => text("status", { enum: ["draft", "published"] }).notNull().default("draft");
const position = () => integer("position").notNull().default(0);
const updatedAt = () => stamp("updated_at").notNull().defaultNow();
const topicId = () =>
  integer("topic_id")
    .notNull()
    .references(() => topics.id, { onDelete: "restrict" });

export const topics = pgTable("topics", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  position: position(),
}).enableRLS();

export const articles = pgTable(
  "articles",
  {
    id: id(),
    topicId: topicId(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    status: status(),
    position: position(),
    updatedAt: updatedAt(),
    search: tsvector("search").generatedAlwaysAs(
      sql`setweight(to_tsvector('english', title), 'A') || to_tsvector('english', body)`,
    ),
  },
  (table) => [
    check("articles_status_check", sql`${table.status} in ('draft', 'published')`),
    index("articles_topic_id_idx").on(table.topicId),
    index("articles_search_idx").using("gin", table.search),
  ],
).enableRLS();

export const faqs = pgTable(
  "faqs",
  {
    id: id(),
    topicId: topicId(),
    question: text("question").notNull().unique(),
    answer: text("answer").notNull(),
    status: status(),
    position: position(),
    updatedAt: updatedAt(),
    search: tsvector("search").generatedAlwaysAs(
      sql`setweight(to_tsvector('english', question), 'A') || to_tsvector('english', answer)`,
    ),
  },
  (table) => [
    check("faqs_status_check", sql`${table.status} in ('draft', 'published')`),
    index("faqs_topic_id_idx").on(table.topicId),
    index("faqs_search_idx").using("gin", table.search),
  ],
).enableRLS();

export const articleRatings = pgTable(
  "article_ratings",
  {
    id: id(),
    articleId: integer("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    visitor: uuid("visitor").notNull(),
    helpful: boolean("helpful").notNull(),
    /** What was missing, in the reader's words. Asked for after "No". */
    comment: text("comment"),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("article_ratings_one_vote_idx").on(table.articleId, table.visitor)],
).enableRLS();

/** Pictures the team uploads for guides. Unlike ticket files, anyone may open them. */
export const pictures = pgTable("pictures", {
  id: uuid("id").primaryKey(),
  contentType: text("content_type").notNull(),
  uploader: text("uploader").notNull(),
  createdAt: createdAt(),
}).enableRLS();

export const searchLog = pgTable("search_log", {
  id: id(),
  query: text("query").notNull(),
  results: integer("results").notNull(),
  createdAt: createdAt(),
}).enableRLS();

export const auditLog = pgTable("audit_log", {
  id: id(),
  actor: text("actor").notNull(),
  action: text("action").notNull(),
  target: text("target").notNull(),
  createdAt: createdAt(),
}).enableRLS();

/** Every email the site tried to send, kept for 30 days so a broken mail setting shows up. No message text, only who it went to and the subject. */
export const emailLog = pgTable(
  "email_log",
  {
    id: id(),
    recipient: text("recipient").notNull(),
    subject: text("subject").notNull(),
    status: text("status", { enum: ["sent", "failed"] }).notNull(),
    attempts: integer("attempts").notNull(),
    /** What the mail server or network said, when it failed. */
    error: text("error"),
    createdAt: createdAt(),
  },
  (table) => [index("email_log_created_idx").on(table.createdAt), check("email_log_status_check", sql`${table.status} in ('sent', 'failed')`)],
).enableRLS();

const ticketId = () =>
  integer("ticket_id")
    .notNull()
    .references(() => tickets.id, { onDelete: "cascade" });

export const tickets = pgTable(
  "tickets",
  {
    id: id(),
    /** Null for requests from the contact form. */
    requesterId: uuid("requester_id"),
    requesterEmail: text("requester_email").notNull(),
    requesterName: text("requester_name"),
    topicId: integer("topic_id").references(() => topics.id, { onDelete: "set null" }),
    subject: text("subject").notNull(),
    priority: text("priority", { enum: ["low", "normal", "urgent"] }).notNull().default("normal"),
    status: text("status", { enum: ["open", "waiting", "solved", "closed"] }).notNull().default("open"),
    /** Public tickets are the forum. A private one never becomes public. */
    visibility: text("visibility", { enum: ["private", "public"] }).notNull().default("private"),
    assignee: text("assignee").references(() => agents.email, { onDelete: "set null" }),
    workspaceName: text("workspace_name"),
    workspacePlan: text("workspace_plan"),
    workspaceRole: text("workspace_role"),
    rating: integer("rating"),
    ratingComment: text("rating_comment"),
    /** The newest message the asker has seen. Anything from someone else after it is a new reply for them. */
    requesterSeen: integer("requester_seen").notNull().default(0),
    solvedAt: stamp("solved_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    check("tickets_priority_check", sql`${table.priority} in ('low', 'normal', 'urgent')`),
    check("tickets_status_check", sql`${table.status} in ('open', 'waiting', 'solved', 'closed')`),
    check("tickets_visibility_check", sql`${table.visibility} in ('private', 'public')`),
    // Requests from the contact form have no account, and are always private.
    check("tickets_public_owner_check", sql`${table.visibility} = 'private' or ${table.requesterId} is not null`),
    check("tickets_rating_check", sql`${table.rating} between 1 and 5`),
    index("tickets_requester_idx").on(table.requesterId),
    index("tickets_status_idx").on(table.status),
    index("tickets_assignee_idx").on(table.assignee),
    index("tickets_topic_idx").on(table.topicId),
    index("tickets_public_idx").on(table.createdAt).where(sql`${table.visibility} = 'public'`),
  ],
).enableRLS();

export const ticketMessages = pgTable(
  "ticket_messages",
  {
    id: id(),
    ticketId: ticketId(),
    /** "customer" asked the question; "member" is another customer replying on the forum. */
    authorKind: text("author_kind", { enum: ["customer", "agent", "member"] }).notNull(),
    /** The account that wrote it. Empty on contact form requests and older messages. */
    authorId: uuid("author_id"),
    authorName: text("author_name").notNull(),
    body: text("body").notNull(),
    internal: boolean("internal").notNull().default(false),
    /** The reply this one answers; empty for an answer to the question itself. */
    parentId: integer("parent_id"),
    removedAt: stamp("removed_at"),
    createdAt: createdAt(),
  },
  (table) => [
    index("ticket_messages_ticket_idx").on(table.ticketId),
    unique("ticket_messages_ticket_id_key").on(table.ticketId, table.id),
    // Both columns, so a reply can only answer a message of the same ticket.
    foreignKey({
      name: "ticket_messages_parent_fk",
      columns: [table.ticketId, table.parentId],
      foreignColumns: [table.ticketId, table.id],
    }).onDelete("cascade"),
  ],
).enableRLS();

/** The newest message each person on the team has seen, per ticket. No row: they have not opened it. */
export const ticketReads = pgTable(
  "ticket_reads",
  {
    agentEmail: text("agent_email")
      .notNull()
      .references(() => agents.email, { onDelete: "cascade" }),
    ticketId: ticketId(),
    messageId: integer("message_id").notNull(),
  },
  (table) => [primaryKey({ columns: [table.agentEmail, table.ticketId] }), index("ticket_reads_ticket_idx").on(table.ticketId)],
).enableRLS();

/** Who likes which forum reply. Only the count is ever shown. */
export const messageLikes = pgTable(
  "message_likes",
  {
    messageId: integer("message_id")
      .notNull()
      .references(() => ticketMessages.id, { onDelete: "cascade" }),
    userId: userId(),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.messageId, table.userId] }), index("message_likes_user_idx").on(table.userId)],
).enableRLS();

export const attachments = pgTable(
  "attachments",
  {
    id: uuid("id").primaryKey(),
    /** Null until the message it was uploaded for is sent. */
    messageId: integer("message_id").references(() => ticketMessages.id, { onDelete: "cascade" }),
    uploader: uuid("uploader").notNull(),
    fileName: text("file_name").notNull(),
    contentType: text("content_type").notNull(),
    size: integer("size").notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("attachments_message_idx").on(table.messageId)],
).enableRLS();

export const guestLinks = pgTable(
  "guest_links",
  {
    tokenHash: text("token_hash").primaryKey(),
    ticketId: ticketId(),
    expiresAt: stamp("expires_at").notNull(),
  },
  (table) => [index("guest_links_ticket_idx").on(table.ticketId)],
).enableRLS();

export const savedReplies = pgTable("saved_replies", {
  id: id(),
  title: text("title").notNull().unique(),
  body: text("body").notNull(),
}).enableRLS();

export const rateEvents = pgTable(
  "rate_events",
  { id: id(), key: text("key").notNull(), createdAt: createdAt() },
  (table) => [index("rate_events_key_idx").on(table.key, table.createdAt)],
).enableRLS();

/** What admins changed under Limits. A limit without a row here has the number in `lib/limits.ts`. */
export const limits = pgTable(
  "limits",
  {
    key: text("key").primaryKey(),
    amount: integer("amount").notNull(),
    /** Off means no limit; the number is kept for when it is switched on again. */
    on: boolean("is_on").notNull().default(true),
  },
  (table) => [check("limits_amount_check", sql`${table.amount} between 1 and 1000`)],
).enableRLS();

export const changelogEntries = pgTable(
  "changelog_entries",
  {
    id: id(),
    releasedOn: date("released_on").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    status: status(),
    updatedAt: updatedAt(),
  },
  (table) => [
    check("changelog_entries_status_check", sql`${table.status} in ('draft', 'published')`),
    index("changelog_entries_date_idx").on(table.releasedOn),
  ],
).enableRLS();

export const components = pgTable(
  "components",
  {
    id: id(),
    name: text("name").notNull().unique(),
    state: text("state", { enum: ["operational", "degraded", "down"] }).notNull().default("operational"),
    position: position(),
    updatedAt: updatedAt(),
  },
  (table) => [check("components_state_check", sql`${table.state} in ('operational', 'degraded', 'down')`)],
).enableRLS();

export const incidents = pgTable("incidents", {
  id: id(),
  title: text("title").notNull(),
  createdAt: createdAt(),
  resolvedAt: stamp("resolved_at"),
}).enableRLS();

export const incidentUpdates = pgTable(
  "incident_updates",
  {
    id: id(),
    incidentId: integer("incident_id")
      .notNull()
      .references(() => incidents.id, { onDelete: "cascade" }),
    state: text("state", { enum: ["investigating", "identified", "monitoring", "resolved"] }).notNull(),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    check("incident_updates_state_check", sql`${table.state} in ('investigating', 'identified', 'monitoring', 'resolved')`),
    index("incident_updates_incident_idx").on(table.incidentId),
  ],
).enableRLS();

/** Team labels on tickets. Customers never see them. */
export const tags = pgTable(
  "tags",
  { id: id(), name: text("name").notNull(), createdAt: createdAt() },
  (table) => [uniqueIndex("tags_name_idx").on(sql`lower(${table.name})`)],
).enableRLS();

export const ticketTags = pgTable(
  "ticket_tags",
  {
    ticketId: ticketId(),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.ticketId, table.tagId] }), index("ticket_tags_tag_idx").on(table.tagId)],
).enableRLS();
