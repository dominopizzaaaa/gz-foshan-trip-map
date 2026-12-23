import test from "node:test";
import assert from "node:assert/strict";
import { DAYS, refreshTripDetails } from "../data/journey.js";
import { DON_TOTAL } from "../data/don-plan.js";
import { donDayDetails, donStopLink } from "../src/don-details.js";

const liwan = "2026-12-30";
const oldLiwan = [
  { id: "cathedral", place: 7, name: "Sacred Heart Cathedral" },
  {
    id: "fashion",
    place: 92,
    name: "Shisanhang shopping",
    note: "Shisanhang Plaza, not Baima.",
  },
  { id: "taotao", place: 32, name: "Tao Tao Ju" },
  { id: "perm", name: "Nat’s perm", note: "Salon and appointment TBD." },
  { id: "island", place: 2, name: "Shamian" },
  { id: "xihua", place: 42, name: "Xihua Road night market" },
];
test("unmodified saved days get Don’s new stops; personal order and notes survive", () => {
  const baseline = refreshTripDetails({ [liwan]: oldLiwan });
  assert.deepEqual(baseline[liwan], DAYS[1].stops);
  const edited = [
    { ...oldLiwan[4], time: "15:15", personalNote: "Meet by the river" },
    oldLiwan[0],
  ];
  const { [liwan]: migrated } = refreshTripDetails({ [liwan]: edited });
  assert.deepEqual(
    migrated.map((s) => s.id),
    ["island", "cathedral"],
  );
  assert.equal(migrated[0].time, "15:15");
  assert.equal(migrated[0].personalNote, "Meet by the river");
  assert.equal(migrated[1].time, "09:45");
});
test("Don’s unconfirmed branches are searches; NYE is reference-only", () => {
  assert.equal(DON_TOTAL, 2168);
  for (const id of ["dian", "qingyuan-lunch", "feidachu"]) {
    const stop = DAYS.flatMap((day) => day.stops).find((s) => s.id === id);
    assert.equal(stop.place, undefined);
    assert.match(donStopLink(stop), /uri\.amap\.com\/search/);
  }
  assert.match(
    donDayDetails(DAYS[2]),
    /<ol type="A">(?:<li>.*?<\/li>){6}<\/ol>/,
  );
  assert.match(donDayDetails(DAYS[2]), /does not collect or sync votes/);
});
