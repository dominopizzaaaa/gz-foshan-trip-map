import { DON_PREP, DON_TOTAL, NYE_OPTIONS } from "../data/don-plan.js";
import { esc, externalLink, localPlace } from "./common.js";

const donSearches = new Map([
  ["dian", "点都德 广州海珠合生广场"],
  ["perm", "烫发 上下九"],
  ["spa", "云玥汐语 天河北"],
  ["qingyuan-lunch", "清远鸡 古龙峡"],
  ["feidachu", "费大厨辣椒炒肉 广州海珠合生广场"],
  ["mountain", "白云山南门"],
  ["xiajiao", "厦滘夜市 厦滘南路"],
]);
export function donStopLink(stop) {
  const query = donSearches.get(stop.id);
  return query
    ? externalLink(
        "Find in Amap",
        localPlace({
          name_zh: query,
          city: stop.id === "qingyuan-lunch" ? "清远" : "广州",
        }),
        "quiet",
      )
    : "";
}

export const donBudget = (amount) =>
  `¥${amount.toLocaleString("en-SG")} / S$${Math.round(amount / 5.14)}`;
const list = (items) =>
  `<ul>${items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>`;
export function donDayDetails(day) {
  if (!day.details) return "";
  const { legs, bookings, budget, backup } = day.details;
  return `<aside class="don-details" aria-label="Don’s day notes">
    <details open><summary>Don’s transport plan</summary><dl>${legs.map(([label, detail]) => `<dt>${esc(label)}</dt><dd>${esc(detail)}</dd>`).join("")}</dl><p class="fine-print">Planning estimates; check traffic, service and pickup points on the day.</p></details>
    <details><summary>Bookings, budget &amp; backup</summary>${list(bookings)}<p><strong>${donBudget(budget)} per person</strong> · Don’s estimate${day.date === "2026-12-31" ? "; excludes Jiang and evening plans" : ""}.</p><p>${esc(backup)}</p></details>
    ${day.date === "2026-12-31" ? `<details><summary>New Year’s Eve · six options</summary><ol type="A">${NYE_OPTIONS.map(([, title, detail]) => `<li><strong>${esc(title)}</strong> · ${esc(detail)}</li>`).join("")}</ol><p class="fine-print">Discuss and vote on Don’s original page. This guide does not collect or sync votes.</p></details>` : ""}
  </aside>`;
}
export function donPrepDetails() {
  return `<details class="don-prep"><summary>Don’s before-you-go notes</summary>${list(DON_PREP)}<p><strong>${donBudget(DON_TOTAL)} per person</strong> · Don’s baseline, before shopping, the perm, Jiang and the chosen New Year’s Eve outing. Individual spending varies.</p></details>`;
}
