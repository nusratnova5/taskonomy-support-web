/** Cached public reads. Team actions call updateTag(CONTENT_TAG) after a change. */
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db/client";
import * as content from "@/db/content";
import { listEntries, statusOverview } from "@/db/updates";

export const CONTENT_TAG = "content";

function cached() {
  cacheTag(CONTENT_TAG);
  // Short, so changes made outside the site (the importer) also appear.
  cacheLife("minutes");
}

export async function topics() {
  "use cache";
  cached();
  return content.listTopics(getDb());
}
export async function navTopics() {
  "use cache";
  cached();
  return content.navTopics(getDb());
}
export async function topic(slug: string) {
  "use cache";
  cached();
  return content.getTopic(getDb(), slug);
}
export async function article(topicSlug: string, slug: string) {
  "use cache";
  cached();
  return content.getArticle(getDb(), topicSlug, slug);
}
export async function popular() {
  "use cache";
  cached();
  return content.popularArticles(getDb(), 6);
}
export async function faqList() {
  "use cache";
  cached();
  return content.listFaqs(getDb());
}
export async function paths() {
  "use cache";
  cached();
  return content.publishedPaths(getDb());
}

export const CHANGELOG_TAG = "changelog";
export const STATUS_TAG = "status";

export async function changelog() {
  "use cache";
  cacheTag(CHANGELOG_TAG);
  cacheLife("minutes");
  return listEntries(getDb());
}
export async function status() {
  "use cache";
  cacheTag(STATUS_TAG);
  // Short `stale`, so visitors moving between pages see a status change within half a minute.
  cacheLife({ stale: 30, revalidate: 60, expire: 3600 });
  return statusOverview(getDb());
}
