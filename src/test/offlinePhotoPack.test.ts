import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import config from "../../capacitor.config";
import photos from "../data/localWordPhotos.json";
import { soundsData } from "../data/soundsData";
import { fetchWordPhoto } from "../lib/wordPhotos";

describe("offline photo packaging", () => {
  it("starts native apps from the local web build, not a remote website", () => {
    expect(config.webDir).toBe("dist");
    expect(config.server?.url).toBeUndefined();
  });

  it("provides a real local WebP file for every bundled photo", () => {
    const entries = Object.values(photos);
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      expect(entry.src.startsWith("/photos/")).toBe(true);
      const path = resolve("public", entry.src.slice(1));
      expect(existsSync(path), entry.src).toBe(true);
      const bytes = readFileSync(path);
      expect(bytes.subarray(0, 4).toString()).toBe("RIFF");
      expect(bytes.subarray(8, 12).toString()).toBe("WEBP");
    }
  });

  it("loads every core p word from a local photo without requesting the photo service", async () => {
    const sound = soundsData.find((item) => item.id === "p");
    expect(sound).toBeDefined();
    if (!sound) throw new Error("Missing p inventory");
    const words = Object.values(sound.words).flat();
    expect(words).toHaveLength(30);
    for (const { word } of words) {
      expect(await fetchWordPhoto(word), word).toMatch(/^\/photos\/.+\.webp$/);
    }
  });

  it("uses the uploaded puppy and goodbye photos for equivalent shape targets", async () => {
    expect(await fetchWordPhoto("pup")).toBe("/photos/puppy.webp");
    expect(await fetchWordPhoto("puppy dog")).toBe("/photos/puppy.webp");
    expect(await fetchWordPhoto("bye")).toBe("/photos/bye-bye.webp");
    expect(await fetchWordPhoto("boo-boo")).toBe("/photos/boo-boo.webp");
  });

  it("does not link the four mislabeled uploads to their incorrect words", () => {
    const indexed: Record<string, { src: string; source: string }> = photos;
    expect(indexed.bat).toBeUndefined();
    expect(indexed.bus).toBeUndefined();
    expect(indexed.cabbage).toBeUndefined();
    expect(indexed.cob.source).toContain("pixabay.com");
    expect(indexed.crab.src).toBe("/photos/crab.webp");
    expect(indexed.crab.source).toContain("b2/crab.png");
  });
});