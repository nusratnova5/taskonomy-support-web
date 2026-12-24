/** Cached public reads. Team actions call updateTag(CONTENT_TAG) after a change. */
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db/client";
import * as content from "@/db/content";
import { listTopics } from "@/db/topics";
import { listEntries } from "@/db/updates";

export const CONTENT_TAG = "content";

function cached() {
  cacheTag(CONTENT_TAG);
  // Short, so changes made outside the site (the importer) also appear.
  cacheLife("minutes");
}

export async function navTopics() {
  "use cache";
  cached();
  return content.navTopics(getDb());
}
/** Every topic, for the contact form to choose from. */
export async function topicOptions() {
  "use cache";
  cached();
  return listTopics(getDb());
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
  return content.popularArticles(getDb(), 3);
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

export async function changelog() {
  "use cache";
  cacheTag(CHANGELOG_TAG);
  cacheLife("minutes");
  return listEntries(getDb());
}
