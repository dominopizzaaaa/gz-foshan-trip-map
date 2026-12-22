import { button, esc } from "./common.js";

// Family-supplied delivery details, not a booking record or a verified front-desk line.
const hotel = Object.freeze({
  zh: "广州海珠盛捷服务中心公寓",
  en: "Somerset Haizhu Centre Guangzhou",
  addressZh: "广州市海珠区叠景路164号合生广场南区C栋",
  addressEn:
    "Block C, South Tower, Hopson Plaza, 164 Diejing Road, Haizhu District, Guangzhou",
  phone: "+86 4006 366 878",
});

export function hotelCard(interactive = false) {
  const { en, zh, addressZh, addressEn, phone } = hotel;
  return `<section class="hotel-card"><p class="eyebrow">DELIVERY ADDRESS · HAIZHU</p><h3>${esc(en)}</h3>
    <p class="hotel-zh" lang="zh-Hans"${interactive ? ' id="hotel-address-zh"' : ""}><strong>${esc(addressZh)}</strong><br>${esc(zh)}</p>
    <p lang="en"${interactive ? ' id="hotel-address-en"' : ""}>${esc(en)}, ${esc(addressEn)}</p>
    ${interactive ? `<div class="actions">${button("Copy Chinese address", "copy-hotel", 'data-lang="zh"', "primary", "copy")}${button("Copy English address", "copy-hotel", 'data-lang="en"', "secondary", "copy")}</div><p id="hotel-copy-status" role="status"></p>` : ""}
    <p><strong>Hotel contact (China):</strong> <a href="tel:${phone.replaceAll(" ", "")}">${esc(phone)}</a></p>
    <p><strong>Taobao / Pinduoduo:</strong> Use the Chinese address for delivery. At checkout, enter the recipient’s name and your own or Mum’s mobile number so the courier can reach you. If a hotel number is requested, use the China contact above.</p></section>`;
}

export async function copyHotelAddress(
  lang,
  doc = document,
  nav = globalThis.navigator,
) {
  if (lang !== "zh" && lang !== "en") return;
  const el = doc.getElementById(`hotel-address-${lang}`);
  const feedback = doc.getElementById("hotel-copy-status");
  if (!el || !feedback) return;
  try {
    // A single line pastes cleanly into checkout fields; no recipient or phone data.
    await nav.clipboard.writeText(
      el.innerText.trim().replace(/\s*\n\s*/g, " "),
    );
    feedback.textContent = `${lang === "zh" ? "Chinese" : "English"} address copied.`;
  } catch {
    if (!el.isConnected) return;
    const selection = doc.getSelection();
    if (selection) {
      const range = doc.createRange();
      range.selectNodeContents(el);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    feedback.textContent =
      "Use your device’s Copy action on the address above.";
  }
}
