export const TRANSPORT_SOURCES = {
  gzFare: [
    "Guangzhou taxi tariff",
    "https://www.gz.gov.cn/gfxwj/sbmgfxwj/gzsfzhggwyh/content/mpost_9952034.html",
  ],
  fsFare: [
    "Foshan taxi tariff",
    "https://www.foshan.gov.cn/zsk/?kCode=CNH00002426",
  ],
  metro: ["Guangzhou metro map", "https://gz.bendibao.com/ditie/linemap.shtml"],
  gf: [
    "Foshan Metro network",
    "https://passenger.fmetro.net:31680/mobile/railTransit/index.html",
  ],
  foshanBus: [
    "Chancheng bus guide",
    "https://www.chancheng.gov.cn/fsccjtj/gkmlpt/content/7/7204/mpost_7204197.html",
  ],
  kilnBus: [
    "Kiln bus route guide",
    "https://m.fs.bendibao.com/tour/84231.shtm",
  ],
  gulong: [
    "Gulong Gorge official transport guide",
    "https://www.gulongxia.com/html/cn/userpage-303.html",
  ],
  gulongFare: [
    "Example Gulong charter listing",
    "https://huodong.ctrip.com/ottd-activity/dest/t110377644.html",
  ],
  yingde: [
    "Dongtian Xianjing transport notes",
    "https://www.ly.com/scenery/BookSceneryTicket_24739.html",
  ],
  yingdeFare: [
    "Example Yingde charter listing",
    "https://www.klook.cn/zh-CN/activity/228340-yingde-peak-forest-town-dongtian-wonderland-little-zhaozhou-bridge-chartered-day-tour/",
  ],
  airport: [
    "Baiyun Airport T3 rail connections",
    "https://www.gz.gov.cn/zwfw/zxfw/jtfw/content/post_11132091.html",
  ],
  railway: ["China Railway 12306", "https://www.12306.cn/en/index.html"],
  qyOut: [
    "30 Dec rail timetable: Guangzhou South → Qingyuan",
    "https://huoche.qunar.com/train/tickets/guangzhounan-to-qingyuan/2026-12-30",
  ],
  qyBack: [
    "30 Dec rail timetable: Qingyuan → Guangzhou South",
    "https://huoche.qunar.com/train/tickets/qingyuan-to-guangzhounan/2026-12-30",
  ],
  ydOut: [
    "2 Jan rail timetable: Guangzhou South → Yingde West",
    "https://huoche.qunar.com/train/tickets/guangzhounan-to-yingdexi/2027-01-02",
  ],
  ydBack: [
    "2 Jan rail timetable: Yingde West → Guangzhou South",
    "https://huoche.qunar.com/train/tickets/yingdexi-to-guangzhounan/2027-01-02",
  ],
};
export const LEG_GUIDES = {
  "flight-in>arrive": {
    best: "Prebooked taxi or van",
    distance: "~40–48 km by road",
    time: "45–75 min after pickup",
    fare: "~¥170–260 one way",
    transit:
      "Do not plan on the metro after a 01:00 arrival. Airport coach availability depends on the terminal and date.",
    sources: ["gzFare", "airport"],
  },
  "arrive>dim-sum": {
    best: "Taxi, or Metro 3 → 8",
    distance: "~9–12 km by road",
    time: "Taxi 25–45 min · metro 40–60 min",
    fare: "~¥30–55",
    transit:
      "From Canton Tower (广州塔), Line 3 to Kecun (客村), then Line 8 toward Cultural Park (文化公园). Walk to the Liwan flagship on Dishifu Road. Check the route from your actual hotel.",
    sources: ["gzFare", "metro"],
  },
  "dim-sum>old-town": {
    best: "Walk or short taxi",
    distance: "~1–2 km walking",
    time: "Walk 15–30 min · taxi 10–20 min",
    fare: "~¥12–25",
    transit:
      "No bus or metro needed for this short walk. Use the Liwan branch, not a branch across town.",
    sources: ["gzFare"],
  },
  "old-town>shamian": {
    best: "Walk or short taxi",
    distance: "~1.5–2.5 km walking",
    time: "Walk 20–35 min · taxi 10–20 min",
    fare: "~¥12–25",
    transit:
      "Walking avoids transfers. For a shorter walk, take a taxi to the Shamian entrance the group wants.",
    sources: ["gzFare"],
  },
  "shamian>liwan-back": {
    best: "Taxi or Metro 8 → 3",
    distance: "~10–13 km by road",
    time: "Taxi 25–45 min · metro 40–60 min",
    fare: "~¥35–65",
    transit:
      "Walk to Cultural Park (文化公园), take Line 8 to Kecun (客村), then Line 3 to Canton Tower (广州塔) if that’s near your hotel.",
    sources: ["gzFare", "metro"],
  },
  "old-town>liwan-back": {
    best: "Taxi or Metro 8 → 3",
    distance: "~10–13 km by road",
    time: "Taxi 25–45 min · metro 40–65 min",
    fare: "~¥35–65",
    transit:
      "From Cultural Park (文化公园), take Line 8 to Kecun (客村), then Line 3 to Canton Tower (广州塔). Allow for the walk to the station.",
    sources: ["gzFare", "metro"],
  },
  "gulong-depart>gulong": {
    best: "Private car / van",
    distance: "~100–115 km by road",
    time: "1 hr 30 min–2 hr 15 min",
    fare: "Example from ¥699 round trip per car",
    transit:
      "Rail example: G1164, Guangzhou South (广州南) 08:55 → Qingyuan (清远) 09:18 (23 min; listed ¥41 second class), then taxi or the attraction-listed shuttle. Local bus 220 serves the gorge from Ximentang (西门塘总站). Verify service and seats on 12306.",
    sources: ["gulong", "gulongFare", "qyOut", "railway"],
  },
  "gulong>gulong-back": {
    best: "Same private car / van",
    distance: "~100–115 km by road",
    time: "1 hr 30 min–2 hr 30 min",
    fare: "Covered if you book round trip",
    transit:
      "If using public transport, allow time to reach Qingyuan station by taxi or shuttle. Rail example: G1151, Qingyuan 17:04 → Guangzhou South 17:28 (24 min; listed ¥41 second class). Verify on 12306 and leave connection time.",
    sources: ["gulong", "qyBack", "railway"],
  },
  "late-flight>dec31-arrival": {
    best: "Taxi or prebooked pickup",
    distance: "~40–48 km by road",
    time: "45–80 min after pickup",
    fare: "~¥170–260 one way",
    transit:
      "If arriving at Baiyun T2, check Metro Line 3 from Airport North (机场北), changing at Tiyu Xilu for Canton Tower. If T3, use the Airport East intercity station or a taxi. Confirm terminal and live schedule.",
    sources: ["gzFare", "airport", "metro"],
  },
  "dec31-arrival>tower-food": {
    best: "Walk or short taxi",
    distance: "~0.5–2 km (hotel-dependent)",
    time: "Walk 10–30 min · taxi 5–20 min",
    fare: "~¥12–25 if taking a taxi",
    transit:
      "No numbered service needed if you’re staying near Canton Tower. Check the actual hotel and restaurant branch.",
    sources: ["gzFare"],
  },
  "tower-food>tower": {
    best: "Walk",
    distance: "~0.5–1.5 km walking",
    time: "Walk 10–25 min",
    fare: "~¥12–25 if roads allow a taxi",
    transit:
      "No metro or bus needed. Check barricades and event access close to New Year’s Eve.",
    sources: ["gzFare"],
  },
  "tower>nye": {
    best: "Walk to the riverside",
    distance: "~0.2–0.8 km walking",
    time: "5–20 min, longer in crowds",
    fare: "¥0 on foot; taxi not recommended",
    transit:
      "Stay on the same bank. Closures and any event schedule are unconfirmed.",
  },
  "nye>nye-back": {
    best: "Walk back to the hotel area",
    distance: "~0.5–2 km (hotel-dependent)",
    time: "10–35 min, longer in crowds",
    fare: "¥0 on foot; taxi may be restricted",
    transit:
      "Don’t assume extra metro service after the countdown. Confirm hours and the best place to meet.",
  },
  "tower>nye-back": {
    best: "Walk back to the hotel area",
    distance: "~0.5–2 km (hotel-dependent)",
    time: "10–30 min walking",
    fare: "~¥12–25 if taxi access is open",
    transit:
      "No metro or bus needed if the hotel is nearby. Confirm the actual hotel address.",
    sources: ["gzFare"],
  },
  "foshan-start>zumiao": {
    best: "Metro 3 → 8 → Guangfo",
    distance: "~27–35 km by road",
    time: "Metro 60–90 min · taxi 45–75 min",
    fare: "~¥100–170 one way",
    transit:
      "Canton Tower (广州塔) → Kecun (客村) on Line 3 → Shayuan (沙园) on Line 8 → Zumiao (祖庙) on the Guangfo line. From Zumiao station walk to the Ancestral Temple.",
    sources: ["gzFare", "metro", "gf"],
  },
  "zumiao>lingnan": {
    best: "Walk next door",
    distance: "~0.4–0.8 km walking",
    time: "5–15 min walking",
    fare: "¥0 on foot; taxi not needed",
    transit:
      "No bus or train needed. The temple and Lingnan Tiandi are adjacent.",
  },
  "lingnan>kiln": {
    best: "Short taxi or bus 137",
    distance: "~5–7 km by road",
    time: "Taxi 15–30 min · bus 30–55 min",
    fare: "~¥18–35",
    transit:
      "Walk to the Ancestral Temple bus stops. Route 137 is listed at Zumiao A (祖庙A) and near Nanfeng Kiln (南风古灶 / 忠信市场). Confirm the current direction and stop before boarding.",
    sources: ["fsFare", "foshanBus", "kilnBus"],
  },
  "kiln>foshan-back": {
    best: "Taxi to Zumiao + metro, or taxi throughout",
    distance: "~35–42 km by road",
    time: "Taxi + metro 80–115 min · car 50–90 min",
    fare: "~¥18–35 to Zumiao; ~¥125–195 direct",
    transit:
      "Take bus 137 toward Zumiao, or taxi back to Zumiao station. Guangfo line → Shayuan (沙园) → Line 8 to Kecun (客村) → Line 3 toward Canton Tower.",
    sources: ["fsFare", "gf", "metro", "kilnBus"],
  },
  "lingnan>foshan-back": {
    best: "Guangfo → Metro 8 → 3",
    distance: "~27–35 km by road",
    time: "Metro 60–90 min · car 45–75 min",
    fare: "~¥100–170 direct",
    transit:
      "Walk to Zumiao. Guangfo line to Shayuan → Line 8 to Kecun → Line 3 to Canton Tower if staying there.",
    sources: ["fsFare", "gf", "metro"],
  },
  "yingde-depart>yingde": {
    best: "Private car / van",
    distance: "~145–165 km by road",
    time: "~2 hr 30 min; allow up to 3 hr",
    fare: "Examples ~¥1,500–1,875 round trip for 5–7 seats",
    transit:
      "Rail example: G6290, Guangzhou South (广州南) 08:14 → Yingde West (英德西) 08:48 (34 min; listed ¥65 second class), then a prearranged car to Jiulong (九龙镇). The local coach leaves from Yingde West City bus station (英德城西客运站), not the train station. Verify service and seats on 12306.",
    sources: ["yingde", "yingdeFare", "ydOut", "railway"],
  },
  "yingde>yingde-back": {
    best: "Same private car / van",
    distance: "~145–165 km by road",
    time: "2 hr 30 min–3 hr",
    fare: "Covered if you book round trip",
    transit:
      "Rail example: G6289, Yingde West (英德西) 17:27 → Guangzhou South (广州南) 18:06 (39 min; listed ¥73 second class). Verify on 12306 and book the car from the caves to the station.",
    sources: ["yingde", "ydBack", "railway"],
  },
  "checkout>airport": {
    best: "Prebooked taxi or van",
    distance: "~40–48 km by road",
    time: "45–75 min; leave extra buffer",
    fare: "~¥170–260 one way",
    transit:
      "Don’t rely on the first metro or airport bus for a 07:00 airport target. Verify your terminal; T2 and T3 have different rail stations.",
    sources: ["gzFare", "airport"],
  },
};

// Each default leg is tied to its actual pair of endpoints, not to a slot.
// Clock times here are suggested local times, not bookings.
export const LEGACY_DAYS = [
  {
    date: "2026-12-29",
    tab: "Tue 29 Dec",
    title: "Arrival & old Guangzhou",
    pace: "Easy day · Liwan",
    intro:
      "After the overnight arrival, sleep in. Stay in one part of town and make Shamian optional.",
    stops: [
      {
        id: "flight-in",
        time: "01:00 · scheduled",
        name: "Arrive in Guangzhou",
        airport: true,
        note: "Allow time for immigration and bags. Confirm the airport and terminal from the ticket.",
      },
      {
        id: "arrive",
        time: "Early morning",
        name: "Transfer to hotel",
        note: "Confirm hotel check-in for the night of 28 Dec and use the official taxi queue or meet your driver.",
      },
      {
        id: "dim-sum",
        place: 32,
        time: "11:30",
        note: "Start with a slow dim sum lunch at the Liwan flagship. Reserve for the group or use a backup below.",
        leg: "From Haizhu: ~25–45 min by taxi, depending on the hotel and traffic. Metro is a daytime alternative; check your nearest station.",
        food: [37, 35],
      },
      {
        id: "old-town",
        place: 14,
        time: "13:30",
        note: "Wander Yongqing Fang and the canal lanes. Take a seated break rather than trying to see the whole area.",
        leg: "From dim sum: ~10–25 min on foot, depending on branch and pace; short taxi if needed.",
        food: [58, 68, 40],
      },
      {
        id: "shamian",
        place: 2,
        time: "16:00 · optional",
        note: "End with a short riverside stroll or go straight back to the hotel.",
        food: [43, 40],
      },
      {
        id: "liwan-back",
        time: "Around 17:30",
        name: "Return to Haizhu",
        note: "Keep the evening free to rest after the overnight flight.",
      },
    ],
    returnNote:
      "Return to Haizhu by taxi or metro once everyone is ready. Keep the evening free.",
  },
  {
    date: "2026-12-30",
    tab: "Wed 30 Dec",
    title: "Gulong Gorge",
    pace: "Voted day trip · Qingyuan",
    intro:
      "Do the glass bridge as a separate day trip. This proposed date is before the later arrival on 31 Dec.",
    stops: [
      {
        id: "gulong-depart",
        time: "08:00",
        name: "Meet at the hotel",
        note: "Arrange a return car or van in advance. Confirm capacity, seat belts, pickup point and waiting time.",
      },
      {
        id: "gulong",
        place: 108,
        time: "10:00–14:30",
        note: "Allow time for ticketing, the glass walkway and lunch. The group chat says no winter rafting; do not plan around it. Confirm walkway access, weather and stairs with the venue.",
        leg: "Private car: roughly 1½–2 hours one way from Guangzhou, before holiday traffic or stops.",
        foodArea:
          "Lunch at the venue or near its entrance. The trip export doesn’t name a verified restaurant here.",
      },
      {
        id: "gulong-back",
        time: "Around 15:00",
        name: "Leave for Guangzhou",
        note: "Aim to reach Haizhu before dinner. If someone skips the walkway, agree on a meeting point first.",
        leg: "Return car: budget 1½–2½ hours and keep dinner flexible.",
      },
    ],
    returnNote:
      "Backup if the glass walkway is closed: switch to a Guangzhou day rather than joining Gulong and Yingde into one day.",
  },
  {
    date: "2026-12-31",
    tab: "Thu 31 Dec",
    title: "Meet up & New Year’s Eve",
    pace: "Easy day · Canton Tower area",
    intro:
      "Keep the morning open for the later arrival. The flight is due at 09:30; meet after baggage claim and the transfer, not at 09:30.",
    stops: [
      {
        id: "late-flight",
        time: "09:30 · scheduled",
        name: "Later flight arrives",
        airport: true,
        note: "Allow extra time for bags and immigration. Confirm the terminal before arranging pickup.",
      },
      {
        id: "dec31-arrival",
        time: "Late morning",
        name: "Airport transfer & rest",
        note: "Keep the rest of the group near the hotel until everyone is ready.",
      },
      {
        id: "tower-food",
        place: 54,
        time: "13:30 · flexible",
        note: "Meet for a late lunch near the hotel. Pick a time once the arriving traveler is on their way.",
        leg: "From the hotel: walk or take a short taxi, depending on the location and road access.",
        food: [54, 55, 34],
      },
      {
        id: "tower",
        place: 0,
        time: "16:30",
        note: "Go up the tower if you have tickets, or stick to the riverside. Pick an easy meeting point before it gets busy.",
        leg: "Short walk in the Canton Tower area; allow ~10–20 min and check crossings or detours.",
        food: [54, 55],
      },
      {
        id: "nye",
        place: 31,
        time: "Evening · optional",
        note: "Stay on the hotel side of the river. A public countdown, light show or fireworks are not confirmed. If it’s crowded, skip the waterfront and celebrate near the hotel.",
        food: [54, 55],
      },
      {
        id: "nye-back",
        time: "After dinner or the event",
        name: "Walk back to Haizhu",
        note: "Agree a meeting point and exit route before leaving for the waterfront.",
      },
    ],
    returnNote:
      "Don’t rely on a taxi pickup at the tower after midnight. Agree on a quieter meeting point and a way back before leaving.",
  },
  {
    date: "2027-01-01",
    tab: "Fri 1 Jan",
    title: "Foshan: temple & old lanes",
    pace: "Day trip · Guangfo metro",
    intro:
      "A slower day with an easy way to split up. Check holiday opening hours and lion-dance times before setting out.",
    stops: [
      {
        id: "foshan-start",
        time: "09:30",
        name: "Leave the hotel area",
        note: "Meet at the hotel or at the nearest metro station. Allow extra time for holiday crowds.",
      },
      {
        id: "zumiao",
        place: 102,
        time: "11:00",
        note: "Allow 60–90 minutes for the temple. Treat the lion dance as a bonus until the schedule is confirmed.",
        foodArea: "Lunch is planned next door in Lingnan Tiandi.",
      },
      {
        id: "lingnan",
        place: 103,
        time: "12:45",
        note: "Lunch in Lingnan Tiandi, then explore the lanes. Good point for a seated break or to head back early.",
        leg: "Walk from the temple; allow ~5–15 min depending on the exits.",
        foodArea:
          "Choose lunch inside Lingnan Tiandi. The export recommends the area, not a named restaurant.",
      },
      {
        id: "kiln",
        place: 104,
        time: "15:00 · optional",
        note: "Add the ancient kiln only if the group is still up for it. Check the venue’s holiday hours and prebook pottery if needed.",
      },
      {
        id: "foshan-back",
        time: "Around 16:30",
        name: "Return to Haizhu",
        note: "Head back earlier if you skip the kiln.",
      },
    ],
    returnNote:
      "Allow about 60–90 min from central Foshan to Haizhu by metro, plus extra time if starting at the kiln.",
  },
  {
    date: "2027-01-02",
    tab: "Sat 2 Jan",
    title: "Yingde caves & peak forest",
    pace: "Voted day trip · longest drive",
    intro:
      "Use a separate return car and keep a hard return window so everyone can pack before the morning flight.",
    stops: [
      {
        id: "yingde-depart",
        time: "07:30",
        name: "Meet at the hotel",
        note: "Arrange the driver and pickup point the night before. Bring water, layers and snacks.",
      },
      {
        id: "yingde",
        place: 109,
        time: "10:00–14:00",
        note: "Prioritize Dongtian Xianjing (洞天仙境). Keep extra viewpoints optional. Check cave boat service and how far the group will need to walk.",
        leg: "Private car: ~2½ hours one way per the group chat. Train + taxi is possible in principle, but check schedules and the final transfer before choosing it.",
        foodArea:
          "Have lunch near the attraction or have the driver suggest a stop. No verified restaurant was named in the export.",
      },
      {
        id: "yingde-back",
        time: "By 14:30",
        name: "Leave for Guangzhou",
        note: "Allow a traffic buffer and finish packing tonight. Eat near the hotel instead of adding another cross-town stop.",
        leg: "Budget ~2½–3 hours; allow more if traffic is heavy.",
      },
    ],
    returnNote:
      "If this feels too tiring before the flight, make it optional or swap in Baiyun Mountain. Avoid combining it with Gulong Gorge.",
  },
  {
    date: "2027-01-03",
    tab: "Sun 3 Jan",
    title: "Departure morning",
    pace: "Transfer only",
    intro:
      "The chat says departure is at 10:00. Leave the morning clear and check the airline’s check-in instructions.",
    stops: [
      {
        id: "checkout",
        time: "Around 05:45",
        name: "Check out & meet the driver",
        note: "Confirm the exact airport, terminal, pickup time and luggage capacity the night before.",
      },
      {
        id: "airport",
        time: "Aim for 07:00",
        name: "Arrive at the airport",
        airport: true,
        note: "This is a planning target for a 10:00 flight, not airline guidance. Bring the pickup earlier if the hotel is farther out or the airline requires it.",
      },
    ],
    returnNote: "No sightseeing before the flight.",
  },
];
