import { articles, faqs, topics } from "@/db/schema";
import { db } from "./helpers";

export async function seed() {
  const [topic] = await db
    .insert(topics)
    .values({ slug: "time", title: "Time", position: 0 })
    .returning();
  const [live, draft] = await db
    .insert(articles)
    .values([
      { topicId: topic.id, slug: "biometric", title: "Biometric attendance devices", body: "Connect a ZKTeco terminal for attendance notifications.", status: "published" },
      { topicId: topic.id, slug: "secret", title: "Secret biometric plan", body: "Not ready.", status: "draft" },
    ])
    .returning();
  await db.insert(faqs).values([
    { topicId: topic.id, question: "Do you support biometric clocks?", answer: "Yes.", status: "published" },
    { topicId: topic.id, question: "Unreleased biometric question?", answer: "No.", status: "draft" },
  ]);
  return { topic, live, draft };
}
