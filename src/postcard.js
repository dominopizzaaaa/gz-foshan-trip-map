import { CHAPTERS } from "./passport-model.js";

// Export purposefully does not accept names, notes, addresses or flight records.
export async function createPostcard(date, stampDates, photo, doc = document) {
  const chapter = CHAPTERS.find((item) => item.date === date);
  if (!chapter) throw new Error("Unknown postcard date.");
  const canvas = doc.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 920;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Drawing unavailable.");
  const green = "#15392f",
    paper = "#fcf3df",
    gold = "#d29c5a";
  const type = (
    text,
    x,
    y,
    size,
    color,
    style = "Georgia, serif",
    width = 1060,
  ) => {
    ctx.fillStyle = color;
    ctx.font = `${size}px ${style}`;
    ctx.fillText(text, x, y, width);
  };
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = green;
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 1152, 872);
  type("L I N G N A N   A T L A S", 58, 71, 19, green, "system-ui, sans-serif");
  type(
    `F I E L D   P O S T C A R D    /    0${chapter.index + 1}`,
    668,
    71,
    19,
    green,
    "system-ui, sans-serif",
    474,
  );
  type(chapter.name, 55, 161, 75, green, "Georgia, serif", 780);
  type(chapter.zh, 927, 148, 48, green, "system-ui, sans-serif", 211);
  const frame = { x: 57, y: 197, w: 1086, h: 500 };
  const image = await loadPhoto(photo, doc);
  drawFrame(ctx, frame, image, green, gold);
  type(
    image
      ? `${photo.credit} · ${photo.license} · cropped`
      : "Lingnan Atlas · original artwork",
    60,
    725,
    16,
    green,
    "system-ui, sans-serif",
  );
  type("GUANGDONG, CHINA", 58, 779, 26, green, "system-ui, sans-serif");
  type(
    "29 DEC 2026 — 03 JAN 2027",
    59,
    816,
    21,
    green,
    "system-ui, sans-serif",
  );
  for (const [i, item] of CHAPTERS.entries()) {
    const earned = stampDates.includes(item.date);
    const x = 766 + i * 65;
    ctx.beginPath();
    ctx.arc(x, 791, 23, 0, 2 * Math.PI);
    ctx.fillStyle = earned ? green : paper;
    ctx.fill();
    ctx.strokeStyle = earned ? green : gold;
    ctx.stroke();
    type(
      `0${i + 1}`,
      x - 12,
      797,
      16,
      earned ? paper : green,
      "system-ui, sans-serif",
      25,
    );
  }
  type(
    "Lingnan Atlas postcard artwork · CC BY-SA 4.0",
    59,
    848,
    15,
    green,
    "system-ui, sans-serif",
  );
  type(
    "Photo sources & licences: dominopizzaaaa.github.io/gz-foshan-trip-map/#credits",
    59,
    872,
    15,
    green,
    "system-ui, sans-serif",
  );
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("PNG unavailable."))),
      "image/png",
    ),
  );
}

function loadPhoto(photo, doc) {
  // Same-site assets only: avoids exporting a tainted canvas or contacting an image CDN.
  if (!/^assets\/photos\/[a-z\d-]+\.(webp|jpg)$/i.test(photo?.src ?? ""))
    return null;
  return new Promise((resolve) => {
    const img = doc.createElement("img");
    const done = (result) => {
      clearTimeout(timeout);
      img.onload = img.onerror = null;
      resolve(result);
    };
    const timeout = setTimeout(() => done(null), 2500);
    img.onload = () => done(img.naturalWidth && img.naturalHeight ? img : null);
    img.onerror = () => done(null);
    img.src = photo.src;
  });
}

function drawFrame(ctx, { x, y, w, h }, image, green, gold) {
  if (image) {
    const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
    const sw = w / scale,
      sh = h / scale;
    ctx.drawImage(
      image,
      (image.naturalWidth - sw) / 2,
      (image.naturalHeight - sh) / 2,
      sw,
      sh,
      x,
      y,
      w,
      h,
    );
    return;
  }
  ctx.fillStyle = green;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const side = i * 41;
    ctx.beginPath();
    ctx.moveTo(x + 30, y + 275 + side * 0.6);
    ctx.bezierCurveTo(
      x + 340,
      y + 6 + side,
      x + 620,
      y + 496 - side,
      x + w - 30,
      y + 190 + side,
    );
    ctx.stroke();
  }
}
