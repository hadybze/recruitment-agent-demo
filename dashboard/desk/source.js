// Offline example of people search. No transport is installed.
// Keep canonical member identity across both distance filters and every job.
"use strict";
const Sourcing = (() => {
  const presets = [
    {
      example: "warehouse",
      title: "Warehouse Operations Lead",
      location: "Bình Dương",
      brief:
        "Lead dispatch, inventory and shift handovers for a warehouse team.",
      criteria: [
        "Shift leadership",
        "Inventory counts",
        "Dispatch planning",
        "Team training",
        "Shift handovers",
      ],
      quotes: [
        "Led a shift of 12 warehouse associates.",
        "Owned the weekly cycle count.",
        "Planned dispatch for two loading bays.",
        "Trained new starters on receiving.",
        "Ran the daily handover between shifts.",
      ],
      bonus: "Warehouse systems training",
      deal: "Unavailable for on-site work",
    },
    {
      example: "recruitment",
      title: "Recruitment Specialist",
      location: "Singapore",
      brief: "Own candidate sourcing and screening for a recruiting team.",
      criteria: [
        "Candidate sourcing",
        "Phone screening",
        "Interview scheduling",
        "Brief intake",
        "Pipeline reporting",
      ],
      quotes: [
        "Sourced candidates for three open searches.",
        "Ran first-round screening calls.",
        "Coordinated panel interviews.",
        "Took role briefs from hiring managers.",
        "Prepared weekly pipeline reports.",
      ],
      bonus: "Interviewer training",
      deal: "Unavailable for on-site work",
    },
    {
      example: "backend",
      title: "Senior Backend Engineer",
      location: "Singapore",
      brief: "Build and maintain APIs for a product team. Work with colleagues in English.",
      criteria: ["Java", "Spring Boot", "PostgreSQL", "API design", "English communication"],
      quotes: [
        "Built Java services for order processing.",
        "Maintained a Spring Boot application.",
        "Tuned PostgreSQL queries and wrote migrations.",
        "Designed versioned REST APIs for a mobile team.",
        "Presented designs in English at weekly reviews.",
      ],
      bonus: "GraphQL",
      deal: "Unavailable for full-time work",
    },
    {
      example: "frontend",
      title: "Frontend Engineer",
      location: "Singapore",
      brief: "Build accessible web interfaces for a product team. Work with colleagues in English.",
      criteria: ["React", "TypeScript", "Accessibility", "Browser testing", "English communication"],
      quotes: [
        "Created reusable React forms.",
        "Migrated a web application to TypeScript.",
        "Tested keyboard navigation and screen reader support.",
        "Wrote browser tests for the checkout flow.",
        "Led English-language demos for a distributed team.",
      ],
      bonus: "Design systems",
      deal: "Unavailable for full-time work",
    },
  ];
  const first = ["Mai", "An", "Kim", "Linh", "Vy", "Lan", "Minh"];
  const last = [
    "Trần",
    "Phạm",
    "Lê",
    "Nguyễn",
    "Võ",
    "Đỗ",
    "Bùi",
    "Lý",
    "Phan",
    "Trịnh",
    "Ngô", "Huỳnh", "Hồ", "Cao", "Lâm", "Đặng", "Hà", "Lưu", "Tạ", "Dương", "Đinh",
  ];
  const norm = (s) => s.trim().toLocaleLowerCase("vi");
  const profiles = presets.flatMap((p, family) =>
    Array.from({ length: 36 }, (_, i) => {
      const id = family * 36 + i;
      const facts = Object.fromEntries(
        p.criteria.map((k, n) => {
          let quote = p.quotes[n];
          if (i === 26 && n < 2)
            quote = "No direct experience in " + k.toLowerCase() + ".";
          else if ((i === 25 && n < 2) || (i % 4 === 2 && n === i % 5))
            quote =
              "Assisted the team with " +
              k.toLowerCase() +
              " under supervision.";
          return [norm(k), quote];
        }),
      );
      return {
        id: "sample-" + id,
        name: first[id % 7] + " " + last[Math.floor(id / 7)],
        title: p.title,
        availableDay: i < 28 ? 1 : 2 + Math.floor((i - 28) / 4),
        location: p.location,
        network_distance:
          i < 5 || (i >= 28 && i % 4 === 0) ? "DISTANCE_1" : "DISTANCE_2",
        facts,
        extras: i % 3 === 0 ? [p.bonus] : [],
        conflicts: i === 27 ? [p.deal] : [],
      };
    }),
  );
  // Both production search lanes use the documented People Search body. The local
  // reader implements just these parameters and applies the location on readback.
  function peopleQuery(title, degrees) {
    return {
      api: "sales_navigator",
      category: "people",
      keywords: title,
      network_distance: degrees,
    };
  }
  const place = (s) =>
    norm(s).normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
  function fixtureReader(rows, pageSize) {
    if (!Number.isSafeInteger(pageSize) || pageSize < 1)
      throw new RangeError("Page size must be a positive integer.");
    return function readPage({ cursor }) {
      const start = cursor ?? 0;
      const end = start + pageSize;
      return {
        rows: rows.slice(start, end),
        nextCursor: end < rows.length ? end : null,
      };
    };
  }

  // A reader returns { rows, nextCursor } or { retryAfterMs }. Each job keeps
  // independent cursors for its two searches. Both share the source cooldown.
  function createPagedSource(readPage, now = Date.now) {
    const jobs = new WeakMap();
    let retryAt = 0;
    function search(job, degrees, dayNumber = 1) {
      const query = peopleQuery(job.title, degrees);
      const location = place(job.location);
      let state = jobs.get(job);
      if (
        !state ||
        state.day !== dayNumber ||
        state.title !== job.title ||
        state.location !== location
      ) {
        state = { day: dayNumber, title: job.title, location, lanes: new Map() };
        jobs.set(job, state);
      }
      const lane = [1, 2, 3].filter((d) => degrees.includes(d));
      const key = lane.join(",");
      let session = state.lanes.get(key);
      if (!session) {
        session = {
          cursor: null,
          done: false,
          ids: new Set(),
          cursors: new Set(),
          rows: [],
        };
        state.lanes.set(key, session);
      }
      const distances = new Set(lane.map((degree) => "DISTANCE_" + degree));
      const tokens = norm(query.keywords)
        .split(/\s+/)
        .filter((t) => t.length > 2);
      while (!session.done && now() >= retryAt) {
        const page = readPage({ query, cursor: session.cursor, location, dayNumber });
        if ("retryAfterMs" in page) {
          if (!Number.isSafeInteger(page.retryAfterMs) || page.retryAfterMs < 0)
            throw new Error("Invalid source retry delay.");
          retryAt = now() + Math.max(1, page.retryAfterMs);
          break;
        }
        if (
          page.nextCursor === undefined ||
          (page.nextCursor !== null &&
            (page.nextCursor === session.cursor || session.cursors.has(page.nextCursor)))
        )
          throw new Error("Source cursor did not advance.");
        for (const p of page.rows) {
          if (
            typeof p.id !== "string" ||
            !p.id.trim() ||
            session.ids.has(p.id) ||
            !distances.has(p.network_distance) ||
            !(p.availableDay <= dayNumber) ||
            place(p.location) !== location ||
            (["frontend", "backend"].some((area) => tokens.includes(area) && !norm(p.title).includes(area))) ||
            !tokens.some((t) => norm(p.title).split(/\s+/).includes(t))
          )
            continue;
          session.ids.add(p.id);
          session.rows.push(p);
        }
        session.cursors.add(session.cursor);
        session.cursor = page.nextCursor;
        session.done = page.nextCursor === null;
      }
      return session.rows.slice();
    }
    function canResume(job) {
      const lanes = jobs.get(job)?.lanes;
      if (!lanes || now() < retryAt) return false;
      return [...lanes.values()].some((session) => !session.done);
    }
    return { search, canResume };
  }

  function createFixtureSearch(rows, pageSize = 12) {
    return createPagedSource(fixtureReader(rows, pageSize)).search;
  }
  const source = createPagedSource(fixtureReader(profiles, 12));
  return { ...source, presets, createPagedSource, createFixtureSearch, peopleQuery, norm };
})();
if (typeof module !== "undefined") module.exports = Sourcing;
