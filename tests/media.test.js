import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { PHOTOS } from "../assets/photos/photos.js";
import { getPlace } from "../src/common.js";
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
