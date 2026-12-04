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

  it("uses verified replacements instead of the mislabeled b uploads", () => {
    const indexed: Record<string, { src: string; source: string }> = photos;
    expect(indexed.bat.source).toContain("t_pic.png");
    expect(indexed.bus.source).toContain("image-24.png");
    expect(indexed.cabbage.source).toContain("image-43.png");
    expect(indexed.nobody.source).toContain("image-43.png");
    expect(indexed.cob.source).toContain("pixabay.com");
    expect(indexed.crab.src).toBe("/photos/crab.webp");
    expect(indexed.crab.source).toContain("b2/crab.png");
  });

  it("loads all remaining supplied sound pictures and bonus pictures locally", async () => {
    const review = JSON.parse(readFileSync("public/photos/upload-review.json", "utf8"));
    const approved = review.remainingSoundBatch.approved as Record<string, { src: string; size: number[]; crop: number[] }>;
    expect(Object.keys(approved)).toHaveLength(101);
    for (const [word, entry] of Object.entries(approved)) {
      expect(await fetchWordPhoto(word), word).toBe(`/photos/${word}.webp`);
      expect(entry.size[0]).toBe(entry.crop[2] - entry.crop[0]);
      expect(entry.size[1]).toBe(entry.crop[3] - entry.crop[1]);
    }
    for (const word of ["Dog", "Gorilla", "Horse", "Whale", "Vase", "Zoo", "Cabbage", "Nobody"]) {
      expect(await fetchWordPhoto(word)).toBe(`/photos/${word.toLowerCase()}.webp`);
    }
  });

  it("uses Baker as the medial k target with matching practice prompts", () => {
    const k = soundsData.find((sound) => sound.id === "k");
    expect(k?.words.medial.find(({ word }) => word === "Baker")).toMatchObject({
      phrase: "Bread baker", sentence: "The baker bakes bread.",
    });
    expect(k?.words.medial.some(({ word }) => word === "Backer")).toBe(false);
  });

  it("loads newly supplied pictures locally across the app", async () => {
    for (const word of ["Baker", "Bat", "Bus", "Rabbit", "Bow", "Arm", "Candle", "Yak", "Lamp", "Fox", "Jewel", "Teacher", "Thumb", "Shark"]) {
      expect(await fetchWordPhoto(word), word).toBe(`/photos/${word.toLowerCase()}.webp`);
    }
  });
});