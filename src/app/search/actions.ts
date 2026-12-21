"use server";

import { getDb } from "@/db/client";
import { record } from "@/lib/search/record";
import { visitorAddress } from "@/lib/visitor";

export async function recordSearch(query: string): Promise<void> {
  try {
    await record(getDb(), String(query), await visitorAddress());
  } catch (error) {
    console.error("Search not logged", error);
  }
}
