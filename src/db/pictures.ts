import { eq } from "drizzle-orm";
import type { Database } from "./client";
import { pictures } from "./schema";

export const addPicture = (db: Database, picture: typeof pictures.$inferInsert) => db.insert(pictures).values(picture);

export const removePicture = (db: Database, id: string) => db.delete(pictures).where(eq(pictures.id, id));

export async function getPicture(db: Database, id: string) {
  const [row] = await db.select().from(pictures).where(eq(pictures.id, id));
  return row ?? null;
}
