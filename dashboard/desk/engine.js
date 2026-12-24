"use strict";
const Source =
  typeof module !== "undefined" ? require("./source.js") : Sourcing;
const DailyDesk = (() => {
  const tierNames = {
    advance: "Cleared the bar",
    hold: "On hold",
    reject: "Not a fit",
  };
  const points = { met: 18, partial: 9, unknown: 4, missing: 0 };
  const groupNames = ["technical", "experience", "language", "soft"];
  const criterionKey = text => Source.norm(text).replace(/\s+/g, " ").replace(/[.!]+$/, "");
  function validateRubric(rubric, length) {
    const fail = () => {
      throw Error("Invalid scoring rubric.");
    };
    if (!rubric || typeof rubric !== "object" || !Array.isArray(rubric.groups))
      fail();
    if (!rubric.groups.length || (length !== undefined && rubric.groups.length !== length))
      fail();
    if (rubric.groups.some((group) => !groupNames.includes(group))) fail();
    const source = rubric.weights;
    if (!source || typeof source !== "object") fail();
    const weights = {};
    for (const name of groupNames) {
      const value = source[name];
      if (!Number.isInteger(value) || value < 1 || value > 100) fail();
      weights[name] = value;
    }
    return { weights, groups: [...rubric.groups] };
  }
  function shares(rubric, length) {
    const valid = validateRubric(rubric, length);
    const counts = {};
    for (const group of valid.groups)
      counts[group] = (counts[group] || 0) + 1;
    const total = Object.keys(counts).reduce(
      (sum, group) => sum + valid.weights[group],
      0,
    );
    return valid.groups.map(
      (group) => valid.weights[group] / (counts[group] * total),
    );
  }
  // Only equivalent, unqualified descriptions may use the same evidence.
  // Constraints such as years, certifications or tools must appear in the evidence.
  const equivalences = {
    "shift leadership": [
      "lead warehouse shifts",
      "lead shifts",
      "manage a warehouse shift",
    ],
    "inventory counts": [
      "perform inventory counts",
      "cycle counting",
      "run cycle counts",
    ],
    "dispatch planning": ["plan dispatch", "plan outbound dispatch"],
    "team training": [
      "train new starters",
      "train team members",
      "train warehouse staff",
    ],
    "shift handovers": ["manage shift handovers", "coordinate shift handovers"],
    "candidate sourcing": ["source candidates", "source qualified candidates"],
    "phone screening": ["screen candidates by phone", "conduct phone screens"],
    "interview scheduling": ["schedule interviews", "coordinate interviews"],
    "brief intake": ["take role briefs", "collect hiring briefs"],
    "pipeline reporting": [
      "prepare pipeline reports",
      "report on the recruitment pipeline",
    ],
  };
  const normalized = (value) =>
    Source.norm(value)
      .replace(/[.!;]+$/, "")
      .replace(
        /^(?:the )?(?:candidates?|applicants?) (?:must|should|need to) /,
        "",
      )
      .replace(/^(?:must |should |will )/, "")
      .replace(/^(?:have |demonstrate |be able to )/, "")
      .replace(
        /^(?:(?:proven |demonstrated )?experience (?:in|with) |ability to )/,
        "",
      )
      .replace(/ (?:experience|skills)(?: is required)?$/, "")
      .replace(/ (?:would be a plus|is preferred|is desirable)$/, "")
      .trim();
  // Verify what the quote actually says, even when a source assigns the wrong topic.
  const demonstrations = {
    java: [/\bJava\b/i, /^(?:built|maintained|developed) .*?\bJava\b/i],
    "spring boot": [/\bSpring Boot\b/i, /^(?:built|maintained|developed) .*?\bSpring Boot\b/i],
    postgresql: [/\bPostgreSQL\b/i, /^(?:tuned|maintained|migrated) .*?\bPostgreSQL\b/i],
    "api design": [/\bAPIs?\b/i, /^designed .*?\bAPIs?\b/i],
    react: [/\bReact\b/i, /^(?:created|built|maintained) .*?\bReact\b/i],
    typescript: [/\bTypeScript\b/i, /^(?:migrated|built|maintained) .*?\bTypeScript\b/i],
    accessibility: [/accessibility|keyboard navigation|screen reader/i, /^tested .*?(?:keyboard navigation|screen reader)/i],
    "browser testing": [/browser test/i, /^wrote browser tests\b/i],
    "english communication": [/\bEnglish\b/i, /^(?:presented .* in English|led English-language demos)\b/i],
    "shift leadership": [
      /shift|warehouse associates/i,
      /^(?:led|managed|supervised) (?:a |the )?(?:warehouse )?shift\b/i,
    ],
    "inventory counts": [
      /inventory count|cycle count/i,
      /^(?:owned|ran|performed|conducted) .*(?:cycle|inventory) counts?\b/i,
    ],
    "dispatch planning": [
      /dispatch/i,
      /^(?:planned|scheduled|coordinated) (?:outbound )?dispatch\b/i,
    ],
    "team training": [
      /train|new starters/i,
      /^(?:trained|coached) (?:new starters|warehouse staff|team members)\b/i,
    ],
    "shift handovers": [
      /handover/i,
      /^(?:ran|led|managed) .*(?:handover|handovers)\b/i,
    ],
    "candidate sourcing": [/sourc/i, /^sourced (?:qualified )?candidates\b/i],
    "phone screening": [
      /phone screen|screening call/i,
      /^(?:ran|conducted|led) .*(?:screening calls?|phone screens?)\b/i,
    ],
    "interview scheduling": [
      /schedul|coordinat.*interview/i,
      /^(?:scheduled|coordinated) (?:panel )?interviews\b/i,
    ],
    "brief intake": [
      /brief/i,
      /^(?:took|collected|gathered) (?:role|job|hiring) briefs\b/i,
    ],
    "pipeline reporting": [
      /pipeline report/i,
      /^(?:prepared|created|compiled) .*(?:pipeline reports?)\b/i,
    ],
  };
  function verifyQuote(key, quote) {
    const patterns = demonstrations[key];
    if (!patterns || !patterns[0].test(quote)) return "unknown";
    if (
      /\b(?:no direct experience|never conducted|did not conduct|have never|has never)\b/i.test(
        quote,
      )
    )
      return "missing";
    if (
      /\b(?:not|never|no|without|would|might|could|hopes? to|plans? to)\b/i.test(
        quote,
      )
    )
      return "unknown";
    if (/^(?:assisted|supported|observed)\b/i.test(quote)) return "partial";
    return patterns[1].test(quote) ? "met" : "unknown";
  }
  function screen(job, profile) {
    const evidence = job.criteria.map((criterion) => {
      const text = normalized(criterion);
      const key = Object.keys(profile.facts).find(
        (key) =>
          text === key ||
          equivalences[key]?.includes(text) ||
          (text === normalized(profile.facts[key]) &&
            verifyQuote(key, profile.facts[key]) === "met"),
      );
      const quote = key ? profile.facts[key] : "";
      const status = verifyQuote(key, quote);
      return {
        criterion,
        status,
        quote: quote || "No supporting evidence in this profile.",
        points: points[status],
      };
    });
    const matches = (items, target) => {
      const required = (target || "").split(/[;\n]/).map(normalized);
      return items.filter((s) => required.includes(normalized(s)));
    };
    const extras = matches(profile.extras, job.bonus);
    const conflicts = matches(profile.conflicts, job.deal);
    return scoreProfile(profile, evidence, extras, conflicts, job.rubric);
  }

  function fromAssessment(profile, result, rubric) {
    const evidence = result.criteria.map((item) => ({
      ...item,
      quote: item.quote || "No supporting evidence in this profile.",
      points: points[item.status],
    }));
    const bonus = result.bonus.filter((item) => item.status === "met");
    const deal = result.deal.filter((item) => item.status === "met");
    return {
      ...scoreProfile(
        profile,
        evidence,
        bonus.map((i) => i.criterion),
        deal.map((i) => i.criterion),
        rubric,
      ),
      adjustments: [...bonus, ...deal],
    };
  }

  function scoreProfile(profile, evidence, extras, conflicts, rubric) {
    const bonus = Math.min(10, extras.length * 3);
    const fractions = rubric && shares(rubric, evidence.length);
    const weighted = evidence.reduce((sum, item, i) => {
      if (rubric) {
        item.group = rubric.groups[i];
        item.share = fractions[i];
      }
      return sum + item.points * (fractions ? fractions[i] : 1 / evidence.length);
    }, 0);
    const base = Math.round(5 * weighted + 1e-10);
    const score = Math.min(conflicts.length ? 60 : 100, base + bonus);
    const missing = evidence.filter((e) => e.status === "missing").length;
    const uncertain = evidence.filter((e) =>
      ["partial", "unknown"].includes(e.status),
    ).length;
    let tier = "advance";
    if (score < 45 || missing >= 2) tier = "reject";
    else if (missing || uncertain >= 2 || conflicts.length) tier = "hold";
    return {
      ...profile,
      evidence,
      base,
      bonus,
      score,
      tier,
      extras,
      conflicts,
      sourceExtras: profile.extras,
      sourceConflicts: profile.conflicts,
      warm: profile.network_distance === "DISTANCE_1",
      stage: "ready",
      log: [],
    };
  }

  function create({ invites = 20, dms = 8, monthly = 1000, jobs: jobLimit = 2, inviteGoal = 10, source = Source } = {}) {
    const readLimits = (input) => {
      if (!input || typeof input !== "object" || Array.isArray(input))
        throw Error("Invalid sample limits.");
      const mins = { jobs: 1, invites: 0, dms: 0, monthly: 0, inviteGoal: 0 };
      const result = {};
      for (const key of Object.keys(mins)) {
        const value = input[key];
        if (!Number.isSafeInteger(value) || value < mins[key])
          throw Error("Invalid sample limits.");
        result[key] = value;
      }
      return Object.freeze(result);
    };
    let limits = readLimits({ jobs: jobLimit, invites, dms, monthly, inviteGoal });
    const jobs = [],
      events = [],
      queue = [],
      owners = new Map(),
      stopped = new Set();
    let dayNumber = 1;
    let date = new Date("2026-12-02T00:00:00Z");
    const day = () => date.toISOString().slice(0, 10);
    const active = () => jobs.filter((j) => !j.discovery && j.status === "active");
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    function fullMessage(count) {
      if (count === 2) return "Two jobs are active. Pause or close one first.";
      return `${count} ${count === 1 ? "job is" : "jobs are"} active. Pause or close one first.`;
    }
    function availableSlot() {
      check(active().length < limits.jobs, fullMessage(limits.jobs));
    }
    function setLimits(input) {
      const next = readLimits(input);
      const count = active().length;
      check(next.jobs >= count, fullMessage(count));
      limits = next;
      drain();
    }
    function prepare(input) {
      const job = {};
      for (const key of [
        "title",
        "location",
        "brief",
        "bonus",
        "deal",
        "exclusions",
      ])
        job[key] = (input[key] || "").trim();
      job.criteria = input.criteria.map((s) => s.trim()).filter(Boolean);
      check(
        job.title &&
          job.location &&
          job.brief &&
          job.criteria.length > 0 &&
          new Set(job.criteria.map(input.rubric ? criterionKey : Source.norm)).size === job.criteria.length,
        "Enter a title, location, description and distinct must-haves, one per line.",
      );
      if (input.rubric !== undefined && input.rubric !== null)
        job.rubric = validateRubric(input.rubric, job.criteria.length);
      if (Array.isArray(input.answers))
        job.answers = input.answers.map(({ question, answer }) => ({
          question,
          answer,
        }));
      return job;
    }
    function start(input, assessedPool) {
      availableSlot();
      const job = prepare(input);
      if (assessedPool) job.assessedPool = assessedPool;
      Object.assign(job, { id: "job-" + (jobs.length + 1), status: "active" });
      job.candidates = [];
      refresh(job);
      jobs.push(job);
      return job;
    }
    function refresh(job) {
      check(
        job.status === "active",
        job.status === "closed"
          ? "This job is closed."
          : "This job is paused. Resume it before sourcing new candidates.",
      );
      const pool = job.assessedPool?.filter(
        (p) => p.availableDay <= dayNumber,
      ) ?? [
        ...source.search(job, [2, 3], dayNumber),
        ...source.search(job, [1], dayNumber),
      ];
      const known = new Set(job.candidates.map((c) => c.id));
      const nameKey = name => name.normalize("NFC").trim().replace(/[.!?;。]+$/u, "").trim().replace(/\s+/gu, " ").toLocaleLowerCase("vi");
      const excluded = new Set(job.exclusions.split(/[,\n]/).map(nameKey));
      for (const profile of pool) {
        if (
          known.has(profile.id) ||
          stopped.has(profile.id) ||
          excluded.has(nameKey(profile.name))
        )
          continue;
        known.add(profile.id);
        job.candidates.push(job.assessedPool ? profile : screen(job, profile));
      }
      job.candidates.sort(
        (a, b) => b.score - a.score || a.id.localeCompare(b.id),
      );
    }
    function status(job, to) {
      check(jobs.includes(job), "This job is no longer available.");
      check(job.status !== "closed", "This job is closed.");
      check(["active", "paused", "closed"].includes(to), "Invalid status.");
      if (job.status === to) return job;
      if (to === "active") availableSlot();
      job.status = to;
      if (to === "active") refresh(job);
      drain();
      return job;
    }
    function usage() {
      const today = events.filter((e) => e.date === day());
      return {
        invites: today.filter((e) => e.kind === "invite").length,
        dms: today.filter((e) => e.kind === "dm").length,
        monthly: events.filter(
          (e) => ["dm","reply","follow"].includes(e.kind) && e.date.slice(0, 7) === day().slice(0, 7),
        ).length,
      };
    }
    function eligible(j, c) {
      return (
        !c.profileOnly &&
        !stopped.has(c.id) &&
        (!owners.has(c.id) || owners.get(c.id) === j.id) &&
        c.tier === "advance"
      );
    }
    function canQueue(job,c) {
      return jobs.includes(job) && !job.discovery && job.status==="active" && job.candidates.includes(c)
        && eligible(job,c) && ["ready","accepted"].includes(c.stage);
    }
    function record(item, reason) {
      if (item.reason === reason) return;
      item.reason = reason;
      item.log.push(day() + " · " + reason);
    }
    function drain() {
      let head;
      for (const item of queue) {
        if (item.done) continue;
        const {job,c,kind,body} = item;
        if (job.status==="closed" || !eligible(job,c)) {
          item.done = true;
          record(item, stopped.has(c.id) ? "Opted out" : "Cancelled");
          if (c.stage==="queued") {
            c.stage = "skipped";
            if (!item.accepted) owners.delete(c.id);
          }
        } else if (job.status==="paused") {
          record(item,"On hold while job paused");
        } else if (head) {
          record(item,"Waiting behind #" + head);
        } else {
          const used = usage();
          const monthly = kind==="dm" && used.monthly >= limits.monthly;
          const full = kind==="dm" ? used.dms >= limits.dms :
            used.invites >= limits.invites || events.filter(e=>e.date===day() && e.job===job.id && e.kind==="invite").length >= limits.inviteGoal;
          if (monthly || full) {
            head = item.number;
            record(item,monthly ? "Monthly limit reached" : "Daily limit reached. Next morning.");
            continue;
          }
          item.done = true;
          record(item,"Simulated");
          events.push({date:day(),job:job.id,kind});
          if (kind==="dm") c.messages = (c.messages || 0) + 1;
          c.stage = kind==="invite" ? "invited" : "sent";
          c.log.push(day() + " · Jamie approved " + (kind==="invite" ? "invitation" : "DM") + ": " + body);
        }
      }
    }
    function enqueue(job,c,body) {
      check(canQueue(job,c), "Candidate unavailable for outreach.");
      check(body.trim(), "Enter a draft before approving.");
      const accepted = c.stage==="accepted";
      const kind = c.warm || accepted ? "dm" : "invite";
      const item = {job,c,body:body.trim(),kind,accepted,number:queue.length+1,log:[]};
      queue.push(item);
      record(item,"Manually queued");
      owners.set(c.id,job.id);
      c.stage = "queued";
      drain();
      if (!item.done) c.log.push(day() + " · Queued #" + item.number);
    }
    function plan() {
      const used = usage();
      const rows = active().map((job) => {
        if (source.canResume(job)) refresh(job);
        const today = events.filter(
          (e) => e.date === day() && e.job === job.id,
        );
        const people = job.candidates.filter((c) => eligible(job, c));
        return {
          job,
          inviteGoal: limits.inviteGoal,
          invited: today.filter((e) => e.kind === "invite").length,
          messaged: today.filter((e) => e.kind === "dm").length,
          invites: [],
          dms: [],
          coldPool: people.filter((c) => !c.warm && c.stage === "ready"),
          dmPool: ["question", "accepted", "ready"].flatMap((stage) =>
            people.filter(
              (c) => c.stage === stage && (stage !== "ready" || c.warm),
            ),
          ),
        };
      });
      function allocate(pool, lane, remaining, count, target) {
        const reserved = new Set();
        // Use exclusive matches before competing for shared people.
        const eligibleJobs = new Map();
        for (const row of rows)
          for (const c of row[pool])
            eligibleJobs.set(c.id, (eligibleJobs.get(c.id) || 0) + 1);
        const ordered = new Map(
          rows.map((r) => [
            r,
            [...r[pool]].sort(
              (a, b) =>
                (lane === "dms"
                  ? Number(b.stage === "question") -
                    Number(a.stage === "question")
                  : 0) || eligibleJobs.get(a.id) - eligibleJobs.get(b.id),
            ),
          ]),
        );
        while (remaining > 0) {
          const options = rows
            .map((r) => ({
              r,
              c: ordered.get(r).find((c) => !reserved.has(c.id)),
            }))
            .filter(({ r, c }) => c && r[count] + r[lane].length < target);
          if (!options.length) break;
          options.sort(
            (a, b) =>
              (lane === "dms"
                ? Number(b.c.stage === "question") -
                  Number(a.c.stage === "question")
                : 0) ||
              a.r[count] + a.r[lane].length - (b.r[count] + b.r[lane].length),
          );
          const { r, c } = options[0];
          reserved.add(c.id);
          r[lane].push(c);
          remaining--;
        }
      }
      allocate(
        "coldPool",
        "invites",
        limits.invites - used.invites,
        "invited",
        limits.inviteGoal,
      );
      // Replies share monthly usage, but cannot displace a first DM from its daily budget.
      let monthly = limits.monthly - used.monthly;
      for (const row of rows) {
        row.firstPool = row.dmPool.filter(c=>c.stage!=="question");
        for (const c of row.dmPool) {
          if (monthly > 0 && c.stage==="question") {
            row.dms.push(c);
            monthly--;
          }
        }
      }
      allocate(
        "firstPool",
        "dms",
        Math.min(limits.dms - used.dms, monthly),
        "messaged",
        Infinity,
      );
      return rows;
    }
    function act(job, c, action, body = "") {
      check(
        jobs.includes(job) && job.candidates.includes(c),
        "Unknown candidate.",
      );
      const log = (text) => c.log.push(day() + " · " + text);
      const late = action === "late-accept" || action === "late-reply";
      if (late || action === "mark-read" || action === "flag") {
        check(job.status === "closed", "This job is still open.");
        check(owners.get(c.id) === job.id, "No conversation for this job.");
        check(!stopped.has(c.id), "Candidate has opted out.");
        if (!late) {
          check(c.unread && c.late, "No unread late activity.");
          c.unread = false;
          c.flagged = action === "flag";
          log(c.flagged ? "Jamie flagged this candidate for another role." : "Jamie reviewed the update.");
        } else if (action === "late-accept") {
          check(c.stage === "invited", "No pending invitation.");
          Object.assign(c, {stage:"accepted", late:"acceptance", unread:true});
          log("Candidate accepted the invitation after this job closed.");
        } else {
          check(c.stage === "sent", "No sent message to reply to.");
          Object.assign(c, {stage:"question", late:"reply", unread:true});
          log("Candidate replied after closure: Is the role still available?");
        }
        return;
      }
      check(
        ["accept", "interested", "question", "declined", "stop", "skip", "invite", "dm", "follow"].includes(action),
        "Unknown action.",
      );
      // Opt-outs stay available on paused and closed jobs.
      if (action !== "stop") {
        check(job.status !== "closed", "This job is closed.");
        check(job.status === "active", "This job is paused. Resume it before continuing.");
      }
      const row = action === "stop" ? null : plan().find((r) => r.job === job);
      check(action === "stop" || row, "This job is paused or closed.");
      check(eligible(job, c), "Candidate unavailable for this role.");
      if (action === "stop") {
        check(owners.get(c.id) === job.id, "No conversation for this job.");
        stopped.add(c.id);
        log("Candidate: Please stop contacting me.");
        jobs.forEach((j) =>
          j.candidates
            .filter((p) => p.id === c.id)
            .forEach((p) => {
              p.stage = "stopped";
              p.unread = false;
              p.flagged = false;
            }),
        );
        drain();
      } else if (action === "follow") {
        check(c.stage==="sent" && !c.followed && usage().monthly<limits.monthly && body.trim(),
              "Follow-up unavailable.");
        c.followed = true;
        c.messages++;
        events.push({date:day(),job:job.id,kind:"follow"});
        log("Jamie approved follow-up: " + body.trim());
      } else if (action === "accept") {
        check(c.stage === "invited", "No pending invitation.");
        c.stage = "accepted";
        log("Candidate accepted the invitation.");
      } else if (["interested", "question", "declined"].includes(action)) {
        check(c.stage === "sent", "No new reply available.");
        const replies = {
          interested: "Yes, I’d like to discuss the role.",
          question: "Can you share more about the role?",
          declined: "I’ll pass on this role.",
        };
        c.stage = action;
        c.incoming = body.trim() || replies[action];
        log("Candidate: " + c.incoming);
      } else if (action === "skip") {
        check(
          c.stage === "ready" || c.stage === "accepted",
          "Cannot skip this action.",
        );
        c.stage = "skipped";
        log("Jamie skipped outreach.");
      } else {
        const invite = action === "invite";
        check(invite || action === "dm", "Unknown action.");
        check(
          row[invite ? "invites" : "dms"].includes(c),
          "Outside today’s available queue.",
        );
        check(body.trim(), "Enter a draft before approving.");
        if (c.stage !== "question") return enqueue(job,c,body);
        events.push({date:day(),job:job.id,kind:"reply"});
        c.messages++;
        c.stage = "sent";
        log("Jamie approved DM: " + body.trim());
      }
    }
    return {
      jobs,
      get limits() {
        return limits;
      },
      setLimits,
      enqueue, canQueue, queue,
      day,
      prepare,
      start,
      status,
      usage,
      plan,
      act,
      owns(job, c) {
        return owners.get(c.id) === job.id;
      },
      nextDay() {
        date.setUTCDate(date.getUTCDate() + 1);
        dayNumber++;
        active().forEach(refresh);
        drain();
      },
      stage(job, c) {
        if (stopped.has(c.id)) return "stopped";
        if (owners.has(c.id) && owners.get(c.id) !== job.id) return "other job";
        return c.stage;
      },
    };
  }
  return { create, screen, fromAssessment, shares, criterionKey, tierNames };
})();
if (typeof module !== "undefined") module.exports = DailyDesk;
