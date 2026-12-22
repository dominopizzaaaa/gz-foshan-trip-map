// Snapshot links carry a copy, not a live group document. Bound both input and inflation.
// Accommodate every valid 280k-character plan, including multibyte Chinese text.
export const FILE_LIMIT = 1100000,
  LINK_LIMIT = 12000;
export const envelope = (plan) => ({
  format: "lingnan-atlas",
  version: 1,
  trip: "gz-foshan-2026",
  plan,
});
export function unwrap(value) {
  if (
    value?.format !== "lingnan-atlas" ||
    value.version !== 1 ||
    value.trip !== "gz-foshan-2026"
  )
    throw Error("Not a trip copy for this journey.");
  return value.plan;
}
const bytes64 = (buf) =>
  btoa(Array.from(buf, (b) => String.fromCharCode(b)).join(""))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
async function bounded(stream, max) {
  const reader = stream.getReader(),
    chunks = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if ((size += value.length) > max) {
        await reader.cancel();
        throw Error("This trip copy is too large.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const arr = new Uint8Array(size);
  let pos = 0;
  for (const c of chunks) {
    arr.set(c, pos);
    pos += c.length;
  }
  return arr;
}
export async function packLink(plan) {
  let bytes = new TextEncoder().encode(JSON.stringify(envelope(plan)));
  if (bytes.length > FILE_LIMIT)
    throw Error("Use a file for a trip of this size.");
  let type = "u";
  if (typeof CompressionStream === "function") {
    bytes = await bounded(
      new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip")),
      FILE_LIMIT,
    );
    type = "z";
  }
  const code = type + bytes64(bytes);
  if (code.length > LINK_LIMIT)
    throw Error(
      "This copy is too long for a convenient link. Download the trip file instead.",
    );
  return code;
}
export async function unpackLink(code) {
  if (
    typeof code !== "string" ||
    code.length > LINK_LIMIT ||
    !/^([zu])[\w-]+$/.test(code)
  )
    throw Error("This trip link is incomplete or invalid.");
  let bytes = Uint8Array.from(
    atob(code.slice(1).replace(/-/g, "+").replace(/_/g, "/")),
    (c) => c.charCodeAt(0),
  );
  if (code[0] === "z") {
    if (typeof DecompressionStream !== "function")
      throw Error("This browser needs a trip file instead.");
    bytes = await bounded(
      new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
      FILE_LIMIT,
    );
  }
  return unwrap(
    JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)),
  );
}
export function download(name, contents, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([contents], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
