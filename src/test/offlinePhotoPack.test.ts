import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import config from "../../capacitor.config";
import photos from "../data/localWordPhotos.json";
import { soundsData } from "../data/soundsData";
import { SHAPE_WORDS } from "../data/syllableInventory";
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

  it("has a bundled photo for every remaining shape word except the pending Panama image", () => {
    const missing = SHAPE_WORDS
      .filter(({ word }) => word !== "Panama")
      .map(({ word }) => word.trim().toLowerCase())
      .filter((word) => !photos[word]);
    expect(missing).toEqual([]);
  });

  it("uses the supplied shape photos and the confirmed shared picture matches", async () => {
    const expected: Record<string, string> = {
      go: "/photos/go.webp", see: "/photos/see.webp", day: "/photos/day.webp", up: "/photos/up.webp",
      on: "/photos/on.webp", off: "/photos/off.webp", "uh-oh": "/photos/uh-oh.webp", away: "/photos/away.webp",
      "want more": "/photos/want-more.webp", "my turn": "/photos/my-turn.webp", "open it": "/photos/open-it.webp",
      "help me": "/photos/help-me.webp", "go out": "/photos/go-out.webp", "all done": "/photos/all-done.webp",
      "more please": "/photos/more-please.webp", hi: "/photos/hand.webp", ache: "/photos/boo-boo.webp",
      papa: "/photos/daddy.webp", dada: "/photos/daddy.webp", dad: "/photos/daddy.webp", "choo-choo": "/photos/train.webp",
      nanny: "/photos/goat.webp", mummy: "/photos/mommy.webp", pop: "/photos/balloon.webp", peep: "/photos/bird.webp",
      doggie: "/photos/dog.webp", "bunny hop": "/photos/bunny.webp", "happy cat": "/photos/cat.webp",
      "honey pot": "/photos/honey.webp", "kitty cat": "/photos/cat.webp", "teddy bed": "/photos/teddy.webp",
      "bye mama": "/photos/mama.webp", toot: "/photos/toot.webp", tutu: "/photos/tutu.webp",
    };
    for (const [word, src] of Object.entries(expected)) expect(await fetchWordPhoto(word), word).toBe(src);
  });

  it("preserves source crops and native dimensions for the new and corrected photos", () => {
    const review = JSON.parse(readFileSync("public/photos/upload-review.json", "utf8"));
    for (const entry of Object.values(review.shapeImageBatch.approved) as Array<{ crop: number[]; size: number[]; pixels: number[] | number }>) {
      expect(entry.size[0]).toBe(entry.crop[2] - entry.crop[0]);
      expect(entry.size[1]).toBe(entry.crop[3] - entry.crop[1]);
      expect(entry.pixels).toBe(entry.size[0] * entry.size[1]);
    }
    for (const entry of Object.values(review.photoCorrections) as Array<{ current: { upload: string; crop: number[]; size: number[]; pixels: number } }>) {
      expect(entry.current.size[0]).toBe(entry.current.crop[2] - entry.current.crop[0]);
      expect(entry.current.size[1]).toBe(entry.current.crop[3] - entry.current.crop[1]);
      expect(entry.current.pixels).toBe(entry.current.size[0] * entry.current.size[1]);
    }
    expect(review.photoCorrections.shelf.current.upload).toBe("image-30.png");
    expect(review.photoCorrections.goat.current.upload).toBe("image-44.png");
  });

  it("keeps /h/ limited to initial and medial positions", () => {
    const h = soundsData.find((sound) => sound.id === "h");
    expect(h?.words.final).toEqual([]);
  });

  it("keeps one medial Muffin target and removes the mismatched Affair target", () => {
    const f = soundsData.find((sound) => sound.id === "f");
    expect(f?.words.medial.filter(({ word }) => word === "Muffin")).toHaveLength(1);
    expect(f?.words.medial.some(({ word }) => word === "Affair")).toBe(false);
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