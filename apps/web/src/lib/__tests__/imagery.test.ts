import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  PLACE_CATEGORY_LABELS,
  PROFESSIONAL_CATEGORY_LABELS,
  RENTAL_CATEGORY_LABELS,
  SPACE_TYPE_LABELS,
  STORE_CATEGORY_LABELS,
} from "@proximart/shared";
import {
  COVERS,
  PLATE_COUNT,
  createPortraitPicker,
  placeArt,
  platePhoto,
  rentalArt,
  shopArt,
  spaceArt,
  storeArt,
  workArt,
} from "../../data/mock/media";

/**
 * Every image URL in the fixtures must point at a file that exists.
 *
 * The illustrations were swapped for photographs in one place, and a typo in a
 * category key would only show up as a broken card in a browser. This walks the
 * same functions the seed data calls and fails on a missing file, which is what
 * caught the aliased `plate-*` slots.
 */
const publicDir = join(process.cwd(), "public");
const exists = (url: string) => existsSync(join(publicDir, url.replace(/^\//, "")));

describe("seeded imagery", () => {
  it("has a photograph for every professional category and its portfolio", () => {
    const missing: string[] = [];
    for (const category of Object.keys(PROFESSIONAL_CATEGORY_LABELS) as (keyof typeof PROFESSIONAL_CATEGORY_LABELS)[]) {
      for (const url of workArt(category)) if (!exists(url)) missing.push(url);
    }
    expect(missing).toEqual([]);
  });

  it("has a photograph for every store, product and used-item category", () => {
    const missing: string[] = [];
    for (const category of Object.keys(STORE_CATEGORY_LABELS) as (keyof typeof STORE_CATEGORY_LABELS)[]) {
      for (const index of [0, 1]) {
        for (const url of [shopArt(category, index, ""), storeArt(category, index)]) {
          if (!exists(url)) missing.push(url);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it("has a photograph for every rental, space and place category", () => {
    const missing: string[] = [];
    for (const category of Object.keys(RENTAL_CATEGORY_LABELS) as (keyof typeof RENTAL_CATEGORY_LABELS)[]) {
      if (!exists(rentalArt(category))) missing.push(rentalArt(category));
    }
    for (const type of Object.keys(SPACE_TYPE_LABELS) as (keyof typeof SPACE_TYPE_LABELS)[]) {
      if (!exists(spaceArt(type))) missing.push(spaceArt(type));
    }
    for (const category of Object.keys(PLACE_CATEGORY_LABELS) as (keyof typeof PLACE_CATEGORY_LABELS)[]) {
      if (!exists(placeArt(category))) missing.push(placeArt(category));
    }
    expect(missing).toEqual([]);
  });

  it("has the plate photographs every job-photo and evidence slot aliases", () => {
    const missing: string[] = [];
    for (let index = 1; index <= 16; index += 1) {
      const url = platePhoto(index);
      if (!exists(url)) missing.push(url);
    }
    // Aliasing must stay inside the set that actually shipped.
    expect(new Set(Array.from({ length: 16 }, (_, i) => platePhoto(i + 1))).size).toBe(PLATE_COUNT);
    for (const group of Object.values(COVERS)) {
      for (const url of group) if (!exists(url)) missing.push(url);
    }
    expect(missing).toEqual([]);
  });

  it("has a portrait for every name pool, including Aisha's own photograph", () => {
    const portrait = createPortraitPicker();
    const people = [
      "Aisha Bello",
      "Mma Effiong",
      "Grace Okon",
      "Blessing Udo",
      "Comfort Etim",
      "Mercy Bassey",
      "Hannah Nwosu",
      "Precious Eze",
      "Emeka Okafor",
      "Bassey Inyang",
      "Tunde Ojo",
      "Chidi Nwosu",
      "Idongesit Udo",
      "Iniobong Etuk",
      "Idorenyin Akpan",
      "Mfon Asuquo",
      "Itoro Hanson",
    ];
    const url = people.map((name) => portrait(name));
    expect(url.every((entry) => entry.endsWith(".jpg"))).toBe(true);
    expect(url.filter((entry) => !exists(entry))).toEqual([]);
    expect(portrait("Aisha Bello")).toBe("/images/photos/people/f-05.jpg");
  });
});
