import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { PHOTOS } from "../assets/photos/photos.js";
import { getPlace } from "../src/common.js";
import { GUIDE_PLACES } from "../data/guide-places.js";
import { imageForPlace, photoFigure } from "../src/media.js";
import { CATALOGUE_PHOTOS, EXTRA_PHOTOS } from "../assets/photos/venues.js";
test("photo manifest references local, nonempty images with attribution, licences and valid place IDs", async () => {
  assert.ok(PHOTOS.hero);
  for (const [key, p] of Object.entries(PHOTOS)) {
    assert.ok(p.alt && p.caption && p.credit && p.license, key);
    assert.ok(new URL(p.source).protocol === "https:", key);
    assert.match(p.src, /^(\.\/)?assets\/photos\/[a-zA-Z0-9._/-]+$/);
    assert.ok(!p.src.includes(".."));
    const file = new URL("../" + p.src, import.meta.url);
    assert.ok((await stat(file)).size > 0, p.src);
    for (const id of p.places || []) assert.ok(getPlace(id), `${key}: ${id}`);
    if (p.srcset)
      for (const part of p.srcset.split(",")) {
        const path = part.trim().split(/\s+/)[0];
        assert.ok(
          (await stat(new URL("../" + path, import.meta.url))).size > 0,
          path,
        );
      }
  }
});

test("every catalogue place has a local photo, unique image path and source caption", async () => {
  assert.equal(GUIDE_PLACES.length, 114);
  const paths = new Set();
  for (const place of GUIDE_PLACES) {
    const photo = imageForPlace(place);
    assert.ok(photo?.src && photo.alt && photo.credit, place.name);
    assert.match(photo.src, /^assets\/photos\//);
    assert.match(photo.source, /^https:\/\//);
    assert.ok(
      (await stat(new URL(`../${photo.src}`, import.meta.url))).size > 1024,
    );
    assert.ok(!paths.has(photo.src), `Duplicate image for ${place.name}`);
    paths.add(photo.src);
  }
  assert.match(imageForPlace(getPlace(95)).caption, /Wanguo Outlets/);
  assert.match(
    photoFigure(imageForPlace(getPlace(100))),
    /Area photo · spa not pictured/,
  );
});

test("new thumbnails and full-size photos are valid bounded local WebP assets", async () => {
  const entries = [
    ...Object.values(CATALOGUE_PHOTOS),
    ...Object.values(EXTRA_PHOTOS),
  ];
  for (const photo of entries) {
    assert.ok(photo.width >= 270 && photo.height >= 270);
    assert.ok(photo.width <= 1040 && photo.height <= 1260);
    assert.match(photo.imageSource, /^https:\/\//);
    for (const path of [
      photo.src,
      ...(photo.srcset?.split(", ").map((s) => s.split(" ")[0]) ?? []),
    ]) {
      assert.match(path, /^assets\/photos\/venues\/[\w-]+\.webp$/);
      const file = await readFile(new URL(`../${path}`, import.meta.url));
      assert.equal(file.toString("ascii", 0, 4), "RIFF", path);
      assert.equal(file.toString("ascii", 8, 12), "WEBP", path);
      assert.ok(file.length < 500_000, path);
    }
  }
});
