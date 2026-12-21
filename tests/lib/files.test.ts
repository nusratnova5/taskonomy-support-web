import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { sniff } from "@/lib/files/sniff";
import { getFile, putFile } from "@/lib/files/storage";

const bytes = (text: string) => new TextEncoder().encode(text);

describe("sniff", () => {
  it("knows the allowed types by their content", () => {
    expect(sniff(bytes("%PDF-1.7"))).toBe("application/pdf");
    expect(sniff(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
  });
  it.each(["<html><script>", "<svg onload=x>", "MZ", ""])("refuses %j whatever it is called", (content) =>
    expect(sniff(bytes(content))).toBeNull());
});

describe("local storage", () => {
  it("reads back what it wrote and refuses paths", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "support-"));
    vi.stubEnv("STORAGE_DIR", dir);
    const key = "11111111-1111-4111-8111-111111111111";
    await putFile(key, bytes("hello"), "application/pdf");
    expect(await getFile(key, "attachment")).toEqual({ bytes: Buffer.from("hello") });
    await expect(getFile("../../etc/passwd", "attachment")).rejects.toThrow("Bad file key");
    vi.unstubAllEnvs();
    await rm(dir, { recursive: true });
  });
});
