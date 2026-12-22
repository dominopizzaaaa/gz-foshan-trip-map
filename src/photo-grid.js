// Measure natural-height cards into grid rows without reordering their DOM or tab order.
export function photoGrid(grid) {
  if (!grid || typeof ResizeObserver === "undefined") return { update() {} };
  let frame,
    cards = [];
  function layout() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!grid.offsetWidth) return;
      const unit = parseFloat(getComputedStyle(grid).gridAutoRows);
      if (!unit) return;
      const gap = cards.length
        ? parseFloat(getComputedStyle(cards[0]).marginBottom)
        : 0;
      const spans = cards.map((card) =>
        Math.ceil((card.getBoundingClientRect().height + gap) / unit),
      );
      cards.forEach((card, i) => {
        card.style.gridRowEnd = `span ${Math.max(1, spans[i])}`;
      });
    });
  }
  const observer = new ResizeObserver(layout);
  return {
    update() {
      observer.disconnect();
      cards = [...grid.querySelectorAll(":scope > .editorial-card")];
      grid.classList.toggle("photo-grid", cards.length > 0);
      cards.forEach((card) => observer.observe(card));
      layout();
    },
  };
}
