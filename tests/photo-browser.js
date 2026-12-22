// Run in a disposable local browser. Does not modify saved places or the itinerary.
export async function testPhotography() {
  const { GUIDE_PLACES } = await import("../data/guide-places.js");
  const { DAYS } = await import("../data/journey.js");
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  function check(ok, message) {
    if (!ok) throw new Error(message);
  }
  async function images(selector, count) {
    const nodes = [...document.querySelectorAll(selector)];
    check(
      nodes.length === count,
      `${selector}: expected ${count}, got ${nodes.length}`,
    );
    await Promise.all(
      nodes.map(async (img) => {
        img.loading = "eager";
        await img.decode();
        check(
          img.naturalWidth > 0 &&
            new URL(img.currentSrc).origin === location.origin,
          `Not a decoded local photo: ${img.currentSrc}`,
        );
        const { objectFit } = getComputedStyle(img);
        const { width, height } = img.getBoundingClientRect();
        check(
          width > 0 &&
            height > 0 &&
            (objectFit === "contain" ||
              Math.abs(width / height - img.naturalWidth / img.naturalHeight) <
                0.02),
          `Cropped or hidden: ${img.currentSrc}`,
        );
      }),
    );
    return nodes;
  }
  const goto = (hash) => {
    const a = document.createElement("a");
    a.href = `#${hash}`;
    a.hidden = true;
    document.body.append(a);
    a.click();
    a.remove();
  };
  goto("explore");
  const more = document.querySelector('[data-action="more"]');
  while (!more.hidden) more.click();
  const all = await images("#place-grid .card-plate img", GUIDE_PLACES.length);
  check(
    new Set(all.map((img) => img.src)).size === GUIDE_PLACES.length,
    "Explore repeats image paths",
  );
  await frame();
  await frame();
  const cards = [...document.querySelectorAll("#place-grid .place-card")];
  const rects = cards.map((card) => card.getBoundingClientRect());
  for (let i = 0; i < rects.length; i++) {
    const a = rects[i];
    for (const b of rects.slice(i + 1)) {
      if (Math.abs(a.left - b.left) < 1)
        check(b.top + 1 >= a.bottom, "Gallery cards overlap");
    }
  }
  for (const p of GUIDE_PLACES) {
    // Use the visible card, not a mocked rendering function.
    document
      .querySelector(`#place-grid .place-card[data-id="${p.id}"]`)
      .click();
    await images("dialog .detail-photo img", 1);
    check(
      document.querySelector(
        "dialog .detail-photo figcaption a[href^='https:']",
      ),
      `Missing source for ${p.name}`,
    );
    document.querySelector('[data-action="close"]').click();
  }
  goto("place/95");
  check(
    document.querySelector("dialog").open &&
      document
        .querySelector("#dialog-title")
        .textContent.includes("Wanguo Outlets"),
    "Wanguo deep link",
  );
  await images("dialog .detail-photo img", 1);
  document.querySelector('[data-action="close"]').click();
  for (const day of DAYS) {
    goto(`itinerary/${day.date}`);
    await images(
      ".pl-day.is-open .pl-stop .venue-visual img",
      day.stops.length,
    );
  }
  for (const [category, count] of [
    ["food", 9],
    ["massage", 5],
  ]) {
    goto(`near-hotel/${category}`);
    await images(".stay-hero img", 1);
    await images(".stay-pick .venue-visual img", count);
  }
  goto("home");
  await images(".cover-art img", 1);
  await images(".journey-picture img", 6);
  goto("explore");
  await images(".outing-photo img", 4);
  check(
    !document.querySelector(".index-art, .venue-art, .venue-visual-base"),
    "A generic placeholder is still present",
  );
  check(
    document.documentElement.scrollWidth <= innerWidth + 1,
    "Horizontal gallery overflow",
  );
  return {
    catalogue: GUIDE_PLACES.length,
    details: GUIDE_PLACES.length,
    stops: DAYS.flatMap((d) => d.stops).length,
    nearby: 14,
  };
}
