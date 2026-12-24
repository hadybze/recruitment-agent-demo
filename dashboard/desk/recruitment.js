"use strict";
const RecruitmentKB = (() => {
  const roles = [
    "Database Service Desk Engineer", "Senior Backend Engineer", "Senior Frontend Engineer",
    "Backend Engineer", "Frontend Engineer", "Software Engineer", "Database Administrator",
    "Warehouse Operations Lead", "Recruitment Specialist", "DevOps Engineer", "Data Engineer",
    "IT Support Specialist", "Project Manager", "Sales Manager", "Business Analyst",
  ];
  const topics = [
    "PostgreSQL", "Oracle", "SQL", "Python", "Java", "React", "TypeScript", "Kubernetes",
    "AWS", "Azure", "Linux", "ITIL", "incident management", "customer support",
    "shift leadership", "inventory counts", "recruitment", "candidate sourcing",
  ];
  const entries = {
    invite: ["Connection request", "Would you be open to connecting?"],
    first: ["First message", "Would you like to hear more about it?"],
    follow: ["Follow-up", "Would you still like to discuss this opportunity? It’s fine if the timing isn’t right."],
    screening: ["Screening", "Could you describe a recent project relevant to this role and your part in it?"],
    availability: ["Availability", "What notice period would you need before starting a new role?"],
    interview: ["Interview request", "What times and time zone would work for you? I’ll check with the team before confirming.", "Confirm with Jamie"],
    reschedule: ["Rescheduling", "Which alternative times and time zone would work for you? I’ll check availability.", "Confirm with Jamie"],
    process: ["Next steps", "The recruiter reviews your experience and interest before deciding on interviews."],
    compensation: ["Compensation", "I’ll check which compensation details I can share with you.", "Check approved range with Jamie"],
    employer: ["Employer identity", "I’ll check what I can share about the hiring company.", "Check disclosure permission"],
    conditions: ["Work arrangements", "I’ll confirm the working arrangements with the hiring team.", "Verify against the brief"],
    decision: ["Application outcome", "I’ll ask the recruiter for an update on your application.", "Jamie decides on interviews and hiring"],
    interest: ["Interested", "", "Shortlist for Jamie with screening notes and the conversation"],
    decline: ["Declined", "", "End outreach for this role"],
    stop: ["Opt-out", "", "Stop contact across all jobs"],
    review: ["Needs review", "", "Ask Jamie before replying"],
  };
  const matches = (text, terms) => terms.find(term =>
    new RegExp("\\b" + term + "\\b", "i").test(text));
  function lookup(intent, job) {
    if (!Object.hasOwn(entries, intent)) intent = "review";
    const [title, copy, action = "Review draft"] = entries[intent];
    let draft = copy;
    if (intent === "first" || intent === "invite") {
      const role = matches(job.title, roles);
      draft = "Hi, I’m recruiting for " + (role ? "a " + role + " role" : "an open role") + ". " + copy;
    }
    if (intent === "screening") {
      const skill = matches(job.criteria.join(" "), topics);
      if (skill) draft = "Could you describe a recent example of your work with " + skill + " and your responsibilities?";
      if (/\bbackend engineer\b/i.test(job.title)) draft = "Could you describe a recent API project you worked on and your responsibilities?";
      if (/\bfrontend engineer\b/i.test(job.title)) draft = "Could you describe a recent interface you built and your responsibilities?";
    }
    return {intent, title, draft, action};
  }

  // Rules are suggestions for a reviewer. They never approve, schedule or send.
  function reply(text, job) {
    const message = text.toLowerCase().replaceAll("’", "'").trim();
    const is = pattern => pattern.test(message);
    if (is(/\b(unsubscribe|opt[ -]?out|remove me|stop|never contact|do not contact|don't contact|leave me alone|no more messages)\b/))
      return lookup("stop", job);
    if (is(/\b(not interested|no thanks|i('ll| will) pass|withdraw|decline)\b/)) return lookup("decline", job);
    if (is(/\b(offer|rejected|hired|application status|feedback|selected)\b/)) return lookup("decision", job);
    if (is(/\b(salary|pay|package|compensation|benefits|bonus|range)\b/)) return lookup("compensation", job);
    if (is(/\b(company|client|employer|who is hiring)\b/)) return lookup("employer", job);
    if (is(/\b(remote|hybrid|office|relocation|visa|location|hours|contract)\b/)) return lookup("conditions", job);
    if (is(/\b(reschedule|move our|another time)\b/)) return lookup("reschedule", job);
    if (is(/\b(next steps|process|what happens next|interview rounds)\b/)) return lookup("process", job);
    if (is(/\b(schedule|book|arrange) (an? )?(interview|call)\b/)) return lookup("interview", job);
    if (is(/\b(notice period|start date|availability)\b/)) return lookup("availability", job);
    if (is(/\b(requirements|experience|skills|share more about the role)\b/)) return lookup("screening", job);
    if (is(/^(yes,? )?i('m| am) interested( in (this|the) role)?[!.]?$/)) return lookup("interest", job);
    return lookup("review", job);
  }
  return {lookup, reply, intents:Object.keys(entries)};
})();
if (typeof module !== "undefined") module.exports = RecruitmentKB;
