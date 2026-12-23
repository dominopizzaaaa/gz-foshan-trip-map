// Transcribed from Don’s itinerary supplied on 23 Dec. Times are China local.
// Legs, budgets and booking targets are planning notes, not live quotes or reservations.
const stop = (id, time, name, place, note, duration, type) => ({
  id,
  name,
  ...(time ? { time } : { timeLabel: "After dinner" }),
  ...(place !== undefined ? { place } : {}),
  note,
  ...(duration ? { duration } : {}),
  ...(type ? { type } : {}),
});
export const DON_STOPS = [
  [
    stop(
      "landing",
      "07:55",
      "Kohs land at Guangzhou Baiyun T2",
      undefined,
      "CZ8490 · Changi T1 03:55 → Baiyun T2 07:55. Tans’ early-arrival party lands around 01:00; Jayden travels separately on 31 Dec.",
      60,
      "flight",
    ),
    stop(
      "bag-drop",
      "09:00",
      "Somerset · drop bags",
      undefined,
      "Leave the Kohs’ luggage in the Tans’ room. Evening check-in is planned.",
      15,
      "transfer",
    ),
    stop(
      "dian",
      "09:15",
      "Dian Dou De · near Somerset",
      undefined,
      "Quick dim sum breakfast in Haizhu; exact branch not specified in Don’s plan.",
      60,
      "food",
    ),
    stop(
      "lanes",
      "11:45",
      "Lingnan Tiandi",
      103,
      "Old lanes and snacks: double-skin milk, meatballs or wonton noodles.",
      75,
    ),
    stop(
      "temple-show",
      "13:15",
      "Ancestral Temple · lion dance and martial arts",
      102,
      "Aim for the 14:15 show; outdoor performance is weather-dependent. Don’s ticket estimate: ¥20.",
      105,
      "activity",
    ),
    stop(
      "ancient-kiln",
      "15:20",
      "Nanfeng Ancient Kiln",
      104,
      "Pottery if time permits. Don’s ticket estimate: ¥25.",
      95,
    ),
    stop(
      "hotel-checkin",
      "18:15",
      "Somerset · Kohs check in",
      undefined,
      "Collect luggage and freshen up.",
      60,
      "transfer",
    ),
    stop(
      "bingsheng",
      "19:30",
      "BingSheng Pin Wei · Dongxiao Road / Haiyin",
      34,
      "Dinner for 8; crispy char siu is a group pick.",
      90,
    ),
  ],
  [
    stop(
      "cathedral",
      "09:45",
      "Sacred Heart Cathedral",
      7,
      "Interior access depends on mass and opening hours.",
      35,
    ),
    stop(
      "fashion",
      "10:30",
      "Shisanhang shopping",
      92,
      "Shisanhang Plaza, not Baima.",
      75,
    ),
    stop(
      "taotao",
      "12:00",
      "Tao Tao Ju · Dishifu Road flagship",
      32,
      "Lunch for 8; ask for a private room. Longjin West Road branch is the backup.",
      80,
    ),
    stop(
      "nanxin",
      "13:30",
      "Nanxin dessert",
      40,
      "Double-skin milk a few doors down from Tao Tao Ju.",
      30,
    ),
    stop(
      "perm",
      "13:30",
      "Nat’s perm",
      undefined,
      "Parallel appointment for Natalie only. Book a salon near Shangxiajiu; allow about 3 hours and rejoin at Yongqing Fang.",
      180,
      "appointment",
    ),
    stop(
      "island",
      "14:15",
      "Shamian Island",
      2,
      "Group riverfront walk while Natalie is at the salon.",
      105,
    ),
    stop(
      "yongqing",
      "16:15",
      "Yongqing Fang",
      14,
      "Natalie rejoins here after the perm, around 16:30. Moon Bridge at dusk.",
      120,
    ),
    stop(
      "xihua",
      "18:30",
      "Xihua Road night market",
      42,
      "Beef offal, boat congee and rice rolls.",
      90,
    ),
  ],
  [
    stop(
      "outlets",
      "10:00",
      "Wanguo Outlets",
      95,
      "Jayden lands at Baiyun T2 at 09:30, drops his bag at Somerset, and aims to join here around 11:30.",
      125,
    ),
    stop(
      "nanyuan",
      "12:15",
      "Nan Yuan dim sum",
      52,
      "Reserve lunch for 9.",
      90,
    ),
    stop(
      "spa",
      "16:00",
      "Yun Yue Xi Yu foot spa · Tianhe North",
      100,
      "Reserve for 9; confirm the exact branch and treatment inclusions.",
      110,
    ),
    stop(
      "jiang",
      "18:30",
      "Jiang by Chef Fei",
      51,
      "Dinner for 9 for the options that include Jiang. Ask for the New Year’s Eve set-menu price.",
      120,
    ),
    stop(
      "nye-vote",
      null,
      "New Year’s Eve · choose an evening plan",
      undefined,
      "Six choices below; no countdown, fireworks or late transport service is treated as confirmed.",
      undefined,
      "activity",
    ),
  ],
  [
    stop(
      "van",
      "07:30",
      "Hired 9-seater van · Somerset",
      undefined,
      "Pickup: Block C, Hopson Plaza South. Bring passports, a jacket and water.",
      90,
      "transfer",
    ),
    stop(
      "glass",
      "09:00",
      "Gulong Gorge · glass platform and cliff walkway",
      108,
      "Don’s ticket estimate: ¥128 glass only or ¥188 with cliff coaster. Recheck access and weather.",
      90,
    ),
    stop(
      "waterfalls",
      "10:30",
      "Nine Waterfalls trail",
      undefined,
      "Around 1.8 km uphill on steps, 45–60 min. Café near the gate is the easier option.",
      60,
      "hike",
    ),
    stop(
      "qingyuan-lunch",
      "12:15",
      "Qingyuan chicken lunch · ask the driver",
      undefined,
      "Choose a restaurant near the gorge with the driver; no specific restaurant in Don’s plan.",
      60,
      "food",
    ),
    stop(
      "gorge-extra",
      "13:30",
      "Cliff coaster or zipline · optional",
      108,
      "Confirm which activity the ticket includes and whether it is operating. Leave around 14:30.",
      60,
      "activity",
    ),
    stop(
      "gorge-return",
      "16:30",
      "Somerset · return and rest",
      undefined,
      "16:30 is a target; allow for holiday traffic.",
      120,
      "transfer",
    ),
    stop(
      "feidachu",
      "19:00",
      "Fei Da Chu · chilli pork",
      undefined,
      "Choose the nearby branch in Amap and take a queue number early. Exact branch not specified.",
      90,
      "food",
    ),
    stop(
      "gorge-finish",
      "21:00",
      "Back at Somerset",
      undefined,
      "Approximate end of day.",
      undefined,
      "transfer",
    ),
  ],
  [
    stop(
      "mountain",
      "08:45",
      "Baiyun Mountain · South Gate",
      15,
      "Cable car toward Summit Square, then Moxing Ridge if conditions allow. Entry and cable car estimate: ¥30 combined.",
      195,
    ),
    stop(
      "grandview",
      "12:45",
      "Grandview Mall · lunch and Tianhe shops",
      91,
      "Lingnan Food Street on 5F, then Grandview and Taikoo Hui.",
      165,
      "food",
    ),
    stop(
      "sunset",
      "16:00",
      "Canton Tower · Bubble Tram combo",
      0,
      "Book the 16:00 Bubble Tram combo, not decks only (about ¥298). Bring passports; recheck light-up times.",
      180,
      "activity",
    ),
    stop(
      "xiajiao",
      "19:30",
      "Xiajiao night market",
      38,
      "Search 厦滘夜市 in Amap; Don’s address reference is 厦滘南路104–108号. Verify entrance and last train.",
      75,
    ),
  ],
  [
    stop(
      "departure-breakfast",
      "06:45",
      "Breakfast · Somerset, Hopson Plaza or T2",
      undefined,
      "Tans can eat at T2; Kohs can eat at the hotel or Hopson Plaza.",
      15,
      "food",
    ),
    stop(
      "tans",
      "07:00",
      "Tans leave Somerset for Baiyun T2",
      undefined,
      "Group plan: airport by about 08:00 for the 10:00 flight. Confirm against tickets.",
      60,
      "transfer",
    ),
    stop(
      "kohs",
      "08:45",
      "Kohs check out at Somerset",
      undefined,
      "Take the scheduled Didi to T2. Aim to arrive around 10:00.",
      75,
      "transfer",
    ),
    stop(
      "departures-t2",
      "10:00",
      "Baiyun T2 · Tans depart / Kohs check in",
      undefined,
      "10:00 is the Tans’ reported flight time and the Kohs’ airport arrival target, not the same flight.",
      undefined,
      "flight",
    ),
    stop(
      "flight-home",
      "12:30",
      "CZ3039 · Kohs fly from Baiyun T2",
      undefined,
      "Singapore Changi T1 arrival · 16:45",
      undefined,
      "flight",
    ),
  ],
];

// Ordered lines match Don’s proposed routes, including parallel travel on 30/31 Dec.
export const DON_DETAILS = [
  {
    legs: [
      ["Baiyun T2 → Somerset", "Didi ~50–60 min, ~45 km, ~¥150/car."],
      ["Somerset → Dian Dou De", "Nearby Haizhu branch to choose."],
      [
        "Dian Dou De → Lingnan Tiandi",
        "10:30 Didi to Kecun (~10 min, ~¥12/car). Metro Line 8 to Shayuan, then Guangfo Line to Zumiao. ~1 hr 10 min total; Metro ~¥8–9/person.",
      ],
      [
        "Lingnan Tiandi → Ancestral Temple",
        "Walk to the adjacent temple district.",
      ],
      ["Ancestral Temple → Nanfeng Kiln", "15:00 Didi ~20 min, ~¥25/car."],
      [
        "Nanfeng Kiln → Somerset",
        "17:00 Didi ~1 hr, ~¥100–120/car; or return by metro.",
      ],
      [
        "Somerset → BingSheng → Somerset",
        "Use Amap for the Dongxiao Road branch (东晓路33号); check the local Didi/walk at departure.",
      ],
    ],
    budget: 426,
    bookings: [
      "BingSheng: dinner for 8 by 27 Dec · +86 20 3428 6910.",
      "Temple tickets on site; carry passports.",
    ],
    backup:
      "Rain or red-eye fatigue: skip the kiln; use temple halls and the shops at Lingnan Tiandi. Liang’s Garden is the optional swap.",
  },
  {
    legs: [
      ["Somerset → Sacred Heart Cathedral", "09:15 Didi ~25 min, ~¥30/car."],
      ["Cathedral → Shisanhang", "Walk ~10 min west along Yide Road."],
      ["Shisanhang → Tao Tao Ju", "Didi ~10 min to Dishifu Road."],
      [
        "Tao Tao Ju → Nanxin / salon",
        "Walk a few doors to Nanxin; Natalie heads separately to the salon near Shangxiajiu.",
      ],
      [
        "Nanxin → Shamian → Yongqing Fang",
        "Walk ~15 min to Shamian; then walk or Didi ~15 min to Yongqing Fang. Natalie meets the group there.",
      ],
      [
        "Yongqing Fang → Xihua Road → Somerset",
        "Didi ~10 min to Xihua; Didi ~25 min home.",
      ],
    ],
    budget: 282,
    bookings: [
      "Tao Tao Ju: lunch for 8 by 27 Dec; request private room.",
      "Natalie: book a 13:30 perm near Shangxiajiu by 27 Dec.",
    ],
    backup:
      "Rain: replace Shamian with the Cantonese Opera Art Museum and a longer lunch. Optional swaps: Beijing Road or Liu Fu Ji wonton noodles.",
  },
  {
    legs: [
      [
        "Somerset → Wanguo",
        "09:40 Didi ~15–20 min, ~¥20–25/car. Jayden: T2 → Somerset ~1 hr/~¥150, then Didi ~15 min to Wanguo.",
      ],
      [
        "Wanguo → Nan Yuan",
        "Walk nearby; check the actual entrance and walking time in Amap.",
      ],
      [
        "Nan Yuan → Yun Yue Xi Yu",
        "15:30 Didi ~30 min, ~¥35/car; optional hotel stop for shopping bags.",
      ],
      [
        "Yun Yue Xi Yu → Jiang",
        "Both stops in Tianhe; use Amap once the spa entrance is confirmed.",
      ],
      [
        "Jiang / evening venue → Somerset",
        "Depends on the selected evening plan; arrange the return before heading out.",
      ],
    ],
    budget: 390,
    bookings: [
      "Jiang: 9 seats, target 22 Dec · +86 20 3808 8885; ask menu price.",
      "Nan Yuan: 12:15 for 9 by 28 Dec.",
      "Foot spa for 9 by 29 Dec.",
    ],
    backup:
      "Shopping and the spa are indoors. Choose an evening plan that suits the weather and confirmed services. Lei Garden is the possible Jiang swap.",
  },
  {
    legs: [
      [
        "Somerset → Gulong Gorge",
        "07:30 private van. ~1 hr 20 min, up to ~2 hr on the holiday.",
      ],
      [
        "Glass platform → Nine Waterfalls",
        "Walk within the gorge; waterfall trail ~45–60 min uphill.",
      ],
      [
        "Waterfalls → lunch → optional coaster/zipline",
        "Ask the driver for a nearby Qingyuan chicken restaurant and arrange the return to the gorge if doing the optional activity.",
      ],
      [
        "Gulong Gorge → Somerset",
        "14:30 private van back; ~1 hr 20 min to 2 hr.",
      ],
      [
        "Somerset → Fei Da Chu → Somerset",
        "Select the nearby branch first; check walk or Didi in Amap.",
      ],
    ],
    budget: 478,
    bookings: [
      "9-seater/driver by 26 Dec: confirm 07:30 pickup, passenger capacity and return.",
      "Gulong real-name tickets for 9 by 30 Dec; choose glass-only or glass-plus-coaster.",
    ],
    backup:
      "If heavy rain disrupts the gorge: Beijing Road and Min Ji claypot rice, then Tianhe malls.",
  },
  {
    legs: [
      [
        "Somerset → Baiyun Mountain South Gate",
        "08:15 Didi ~25 min, ~¥35/car. Ask for 白云山南门.",
      ],
      ["Baiyun → Grandview Mall", "12:15 Didi ~20 min, ~¥25/car."],
      [
        "Grandview → Canton Tower",
        "15:30 APM from Tianhe Nan to Canton Tower, ~10 min, ~¥2/person.",
      ],
      [
        "Canton Tower → Xiajiao",
        "19:00 Metro Line 3 south to Xiajiao, ~20 min, ~¥3–4/person. Follow Amap for the market entrance.",
      ],
      [
        "Xiajiao → Somerset",
        "Didi ~20 min in Don’s plan; check pickup and last metro on the day.",
      ],
    ],
    budget: 502,
    bookings: [
      "Bubble Tram combo for 9: book the 16:00 slot by 28 Dec; use each passport for real-name booking.",
    ],
    backup:
      "Rain: replace Baiyun with indoor attractions at Grandview; recheck outdoor tower rides. Da Ge Fan roast squab is the optional lunch swap.",
  },
  {
    legs: [
      [
        "Somerset → Baiyun T2 · Tans",
        "07:00 Didi, ~45 km / 50–60 min / ~¥150/car. Aim for 08:00 at T2 for the reported 10:00 flight.",
      ],
      [
        "Somerset → Baiyun T2 · Kohs",
        "08:45 Didi, same estimate; aim for ~10:00 at T2. CZ3039 leaves 12:30 and lands Changi T1 at 16:45.",
      ],
    ],
    budget: 90,
    bookings: [
      "Schedule two family airport pickups by 2 Jan; verify check-in cutoffs and terminal.",
    ],
    backup: "No additional outing; keep the airport buffer.",
  },
];
export const NYE_OPTIONS = [
  [
    "A",
    "Jiang + countdown cruise",
    "~¥206/person + dinner; confirm an actual midnight sailing.",
  ],
  [
    "B",
    "Chimelong Paradise fireworks night",
    "~¥112/person + tickets/extras as applicable; confirm the show.",
  ],
  [
    "C",
    "Jiang + watch Chimelong fireworks from outside",
    "~¥23/person + dinner; confirm show and viewing conditions.",
  ],
  [
    "D",
    "Jiang + Parc Central lights + midnight at Somerset",
    "~¥15/person + dinner; low-key option.",
  ],
  [
    "E",
    "Jiang + Party Pier",
    "~¥135/person + dinner; check entry and transport.",
  ],
  [
    "F",
    "Bai’etan + Shamian",
    "~¥170/person; quieter old-town evening instead of Jiang.",
  ],
];
export const DON_PREP = [
  "Tans: confirm hotel coverage for the night of 28 Dec (early arrival).",
  "Submit the online arrival card via NIA / NIA 12367 before travel if applicable.",
  "Check passport validity and current entry rules; carry passports for real-name bookings.",
  "Set up Alipay and WeChat Pay; test Didi, download Amap and arrange roaming/eSIM.",
  "Arrange travel insurance, MFA eRegistration and some backup CNY cash.",
  "For nine travellers, allow for two 6-seat Didis or three regular cars; confirm capacity and luggage.",
];
export const DON_TOTAL = DON_DETAILS.reduce(
  (total, day) => total + day.budget,
  0,
);
