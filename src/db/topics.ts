import { asc } from "drizzle-orm";
import type { Database } from "./client";
import { topics } from "./schema";

/** Every topic, for a list to choose from. */
export const listTopics = (db: Database) => db.select({ id: topics.id, title: topics.title }).from(topics).orderBy(asc(topics.position));
