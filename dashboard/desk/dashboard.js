"use strict";
const RecruitmentGuide = {pause() {}, render() {}, play() {}};
const desk = DailyDesk.create();
const aiEnabled = document.body.dataset.aiService === "enabled";
const aiIntakeEnabled = document.body.dataset.aiIntake === "enabled";
const privateSearch = aiIntakeEnabled && document.body.dataset.operator === "enabled";
const sharedRehearsal = privateSearch || (aiIntakeEnabled && document.body.dataset.shared === "enabled");
const aiExtraction = aiEnabled || aiIntakeEnabled;
function intakeService() {
  if (!aiExtraction) return BriefAgent;
  if (typeof ModelService === "undefined")
    throw Error("The AI service failed to load. Reload the dashboard and retry.");
  return ModelService;
}
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let tab = "Jobs",
  selected = "",
  tier = "all",
  channel = "Email",
  person = "",
  notice = "";
const workspaceRoutes = {"#jobs": "Jobs", "#morning-brief": "Morning brief", "#discord-thread": "Discord thread"};
if (sharedRehearsal) {
  delete workspaceRoutes["#discord-thread"];
  workspaceRoutes["#discord"] = "Discord";
  workspaceRoutes["#fifo"] = "FIFO";
}
const tabs = Object.values(workspaceRoutes);
if (sharedRehearsal) {
  workspaceRoutes["#discord-thread"] = "Discord";
  workspaceRoutes["#practice"] = "Discord thread";
}
function tabForHash(hash) {
  return workspaceRoutes[hash] || "Jobs";
}
tab = tabForHash(location.hash);
function navigateToTab(next) {
  tab = next;
  const route = tab === "Guide" ? "#guide" : Object.keys(workspaceRoutes).find(key => workspaceRoutes[key] === tab);
  if (location.hash !== route) history.pushState(null, "", route);
}
const types = DailyDesk.tierNames;
const jobStatusLabels = { active: "Active", paused: "Paused", closed: "Closed" };
const jobStatusLabel = (job) => jobStatusLabels[job.status] || job.status;
function jobStatusNote(job) {
  if (job === exampleJob || job.status === "active") return "";
  return job.status === "closed"
    ? '<p class="note">Closed. Drafts are cancelled. Pending invitations stay open. No follow-ups will be sent.</p>'
    : '<p class="note">Paused. Drafts are on hold until you resume this job.</p>';
}
function jobStatusControls(job) {
  if (!job || job === exampleJob) return "";
  const controls = [];
  if (job.status === "active")
    controls.push(btn("Pause job", "status", 'data-job="' + job.id + '" data-id="paused"', false, "pause"));
  if (job.status === "paused")
    controls.push(btn("Resume job", "status", 'data-job="' + job.id + '" data-id="active"', false, "play"));
  if (job.status !== "closed")
    controls.push(btn("Close job", "status", 'data-job="' + job.id + '" data-id="closed"', false, "close"));
  return controls.length
    ? '<div class="role-controls">' + controls.join("") + "</div>"
    : "";
}
const rehearsalEnabled = document.body.dataset.rehearsal === "enabled" && !aiIntakeEnabled;
const btn = (label, action, data = "", primary = false, symbol = "") =>
  `<button type="button" data-action="${action}" ${data} class="${primary ? "primary" : ""}">${symbol ? icon(symbol) : ""}${esc(label)}</button>`;
const options = (values, current) =>
  values
    .map(
      ([v, n]) =>
        `<option value="${esc(v)}" ${v === current ? "selected" : ""}>${esc(n)}</option>`,
    )
    .join("");
function jobPicker() {
  return `<label for="job">Job</label><select id="job">${options(
    desk.jobs.map((j) => [j.id, j.title + " · " + jobStatusLabel(j)]),
    selected,
  )}</select>`;
}
function stats(items) {
  return (
    '<div class="stats">' +
    items
      .map(([n, l]) => `<div><b>${esc(n)}</b><small>${esc(l)}</small></div>`)
      .join("") +
    "</div>"
  );
}
const symbols = {
  chevron: '<path d="m9 5 7 7-7 7"/>',
  send: '<path d="m3 10 18-7-7 18-3-8zM11 13 21 3"/>',
  sliders: '<path d="M3 7h3m4 0h11M3 17h11m4 0h3"/><circle cx="8" cy="7" r="2.5"/><circle cx="16" cy="17" r="2.5"/>',
  pause: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6m4-6v6"/>',
  close: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',
  shield: '<path d="M12 3 4 6v6q0 6 8 10 8-4 8-10V6zM9 12l2 2 4-4"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m16 16 5 5"/>',
  follow: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2 M19 7v6m-3-3h6"/>',
  Jobs: '<rect x="2" y="7" width="20" height="14" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 12q10 4 20 0M12 13v3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l5-3.5z"/>',
  backend: '<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7h1M7 17h1"/>',
  frontend: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9h20M6 6.5h.2M9 6.5h.2M8 9v11"/>',
  pin: '<path d="M20 10q0 5-8 12-8-7-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',
  Guide: '<path d="M3 4c3-1 6-1 9 1 3-2 6-2 9-1v15c-3-1-6-1-9 1-3-2-6-2-9-1z M12 5v15"/>',
  Dashboard:
    '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="11" width="7" height="10" rx="2"/><rect x="3" y="14" width="8" height="7" rx="2"/>',
  "Morning brief":
    '<path d="M3 15h18M5 19h14M7 12a5 5 0 1 1 10 0M12 2v2M3 7l2 1M21 7l-2 1"/>',
  "Discord thread": '<path d="M4 4h16v12H9l-5 4z M8 8h8M8 12h5"/>',
  file: '<path d="M14 3H6v18h12V7z M14 3v5h4 M9 12h6M9 16h4"/>',
  layers: '<path d="m3 8 9-5 9 5-9 5z M4 12l8 4 8-4 M4 16l8 4 8-4"/>',
  people:
    '<circle cx="10" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2 M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5"/>',
  warehouse: '<path d="M3 9l9-6 9 6v12H3z M7 21V11h10v10 M7 15h10M7 18h10"/>',
};
function icon(key) {
  if (key === "FIFO") key = "layers";
  if (key === "Discord") key = "Discord thread";
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${symbols[key]}</svg>`;
}
let savedBrief = {}, savedReview = [], briefReview;
const editableReview = aiExtraction && !rehearsalEnabled;
function activeJobCount(live = false) {
  return desk.jobs.filter(j => j.status === "active" && Boolean(j.discovery) === live).length +
    Number(!live && Boolean(savedJob));
}
function slotError(live) {
  const max = live ? OperatorSearch.account()?.limits.jobs : desk.limits.jobs;
  if (activeJobCount(live) < max) return "";
  if (!max) return "Wait for the private search limits to load.";
  return (max === 2 ? "Two jobs are active." : "Active job limit reached.") + " Pause or close one first.";
}
const sampleFields = {
  jobs: "Active jobs", inviteGoal: "Daily invitations per job", invites: "Daily invitations",
  dms: "Daily first DMs", monthly: "Monthly messages",
};
function capacityPanel(title, used, limits, labels, live, blocked = false) {
  const symbols = {jobs:"Jobs", invites:"follow", dms:"send", monthly:"calendar", reads:"people", pages:"file"};
  return `<section class="panel capacity"><h2>${icon("layers")}${title}</h2>${Object.entries(used).map(([key,n]) => {
    const max = limits[key], label = labels[key];
    return `<div class="quota" data-limit="${key}"><div><span>${icon(symbols[key])}${label}</span><b>${n} <small>/ ${max}</small></b></div>
      <progress aria-label="${label}" value="${Math.min(n,max)}" max="${max || 1}"></progress></div>`;
  }).join("")}
    ${blocked ? '<p class="note">Account safety stop. No more reads today.</p>' : ""}
    ${btn(live ? "Edit search limits" : "Edit limits", live ? "search-limits" : "limits", "", false, "sliders")}</section>`;
}
function capacity() {
  if (sharedRehearsal && !privateSearch) return "";
  const account = privateSearch && OperatorSearch.account();
  return `<div class="capacity-stack">${account ? OperatorSearch.capacity(account) : ""}
    ${privateSearch ? '<details class="practice-limits"><summary>Offline practice limits</summary>' : ""}
    ${capacityPanel(privateSearch ? "Offline practice limits" : "Account capacity",
      {jobs:activeJobCount(), ...desk.usage()}, desk.limits, sampleFields, false)}${privateSearch ? "</details>" : ""}</div>`;
}
function openLimits(live) {
  const {limits, fields, maximum} = live ? OperatorSearch.account() : {limits:desk.limits, fields:sampleFields};
  detailJob = null;
  const inputs = Object.entries(fields).map(([key,label]) => {
    const max = maximum?.[key] ?? Number.MAX_SAFE_INTEGER;
    return `<div><label for="limit-${key}">${label}${maximum ? `<small>Max ${max}</small>` : ""}</label>
      <input id="limit-${key}" name="${key}" type="number" inputmode="numeric" min="${key === "jobs" ? 1 : 0}"
        max="${max}" step="1" required value="${limits[key]}"></div>`;
  }).join("");
  openWindow(live ? "Private search limits" : "Practice limits",
    `<form id="limits-form"><p class="muted">${live ?
      "Profile and review limits apply to each job. Search pages are shared. Changes keep today’s usage." :
      "These settings apply to this practice session. Reload to restore the defaults."}</p>
      <div class="grid">${inputs}</div><p role="alert" class="error"></p>
      <div class="actions">${btn("Cancel","cancel-limits")}<button class="primary">Save limits</button></div></form>`);
  const form = $("#limits-form");
  form.onsubmit = async event => {
    event.preventDefault();
    if (form.inert) return;
    const next = Object.fromEntries([...new FormData(form)].map(([k,v]) => [k, Number(v)]));
    try {
      if (next.jobs < activeJobCount(live)) throw Error("Pause or close a job before lowering the active job limit.");
      form.inert = true;
      if (live) await OperatorSearch.saveLimits(next, limits);
      else desk.setLimits(next);
      form.inert = false;
      notice = live ? "Private search limits saved." : "Practice limits updated.";
      closeWindow();
      draw();
    } catch (err) {
      form.inert = false;
      form.querySelector('[role="alert"]').textContent = err.message;
      if (live) void OperatorSearch.refresh();
    }
  };
}
function form() {
  return `${!sharedRehearsal && slotError(false) ? `<p class="note">${slotError(false)}</p>` : ""}
  <section class="intake-upload">${aiIntakeEnabled ? '<p class="note" id="ai-intake-disclosure">AI reviews the text and file name when you upload a brief or select Extract fields. Use approved briefs only.' + (sharedRehearsal ? '' : ' Candidates are fictional.') + '</p>' : ""}<label class="upload-zone" for="jd-file"><span class="tile-icon">${icon("file")}</span><strong>Upload job description</strong><span>Choose a file or drop it here</span><input id="jd-file" type="file" accept=".pdf,.docx,.txt,.md"></label>
  ${aiEnabled ? "<p>Use fictional data. The AI service processes the JD and candidate profile text.</p>" : ""}
  <small>Text-based PDF, DOCX or text · up to 8 MB</small>
  <details><summary>Paste a job description</summary><label for="jd-text">Source text</label><textarea id="jd-text" rows="4"></textarea>${btn("Extract fields", "extract")}</details>
  ${btn("Enter details manually", "manual")}
  <div class="sample-choices"><b>Examples</b>${examples.map(({preset: p, i}) =>
    `<button type="button" data-action="preset" data-id="${i}" aria-label="Use ${p.example} example">${icon(p.example === "recruitment" ? "people" : p.example)}${esc(p.title)}</button>`
  ).join("")}</div>
  <p class="intake-status" id="import-status" aria-live="polite"></p></section>
  <form id="brief"><h3>Check the brief</h3><div id="extract-review" class="${editableReview ? "review-panel" : "note"}" hidden></div><div class="grid"><div><label for="title">Job title</label><input id="title" name="title" placeholder="e.g. Warehouse Operations Lead" required></div><div><label for="location">Location</label><input id="location" name="location" placeholder="City or region" required></div></div>
  <label for="description">Job description</label><textarea id="description" name="brief" rows="3" placeholder="Paste the responsibilities and scope of the role" required></textarea>
  <label for="criteria">Must-haves <small>One per line</small></label><textarea id="criteria" name="criteria" rows="4" placeholder="Enter the requirements used for screening" required></textarea>
  ${editableReview ? '<section id="weight-editor"></section>' : ""}
  <details class="optional"><summary>Additional screening criteria</summary><div class="grid"><div><label for="bonus">Nice-to-have</label><textarea rows="2" id="bonus" name="bonus"></textarea></div><div><label for="deal">Deal-breaker</label><textarea rows="2" id="deal" name="deal"></textarea></div></div><label for="exclusions">Exclude candidates by name</label><textarea rows="2" id="exclusions" name="exclusions"></textarea></details>
  ${aiEnabled ? '<label for="profiles">Candidate profiles</label><small id="profile-help">Enter a fictional name on the first line and profile text below. Separate candidates with a line containing ---. Leave blank to use matching examples.</small><textarea id="profiles" name="profiles" aria-describedby="profile-help" rows="5"></textarea>' : ""}
  ${rehearsalEnabled ? '<label><input id="save-to-discord" name="saveToDiscord" type="checkbox"> Review this fictional backend job in Discord</label><a href="/fictional-backend.txt" download>Download fictional backend brief</a>' : ""}
  <div class="form-footer">
    ${sharedRehearsal ? `<div class="practice-modes">
      <label class="search-option"><input type="radio" name="mode" value="discord" id="practice-discord" checked>
        <span>Fictional candidates · Discord approval<small>Select one candidate before drafting. LinkedIn sending is off.</small></span></label>
      <label class="search-option"><input type="radio" name="mode" value="local" id="local-only">
        <span>Offline practice</span></label>
      ${privateSearch ? `<label class="search-option"><input type="radio" name="mode" value="search" id="search-live">
      <span>Search my LinkedIn network<small>Up to 25 at a time · Connections first · No outreach</small><small>Jobs and results stay on the operator Mac. AI checks professional history.</small></span></label>` : ""}</div>` : ""}
    <button class="primary">Start job</button></div></form>`;
}
function dossier(c) {
  return `<ul class="evidence">${c.evidence.map((e) => `<li><b>${esc(e.criterion)}</b> · ${esc(e.status === "unknown" ? "Not shown" : e.status)} · ${e.points}/18${e.group ? " · " + BriefReview.names[e.group] + " · " + BriefReview.pct(e.share) + " of base score" : ""}<br>${esc(e.quote)}</li>`).join("")}</ul>${c.extras.length ? "<p>Nice-to-have: " + esc(c.extras.join(", ")) + " (+" + c.bonus + ")</p>" : ""}${c.conflicts.length ? "<p>Deal-breaker: " + esc(c.conflicts.join(", ")) + "</p>" : ""}${(c.adjustments || []).map((a) => "<p><b>" + esc(a.criterion) + "</b><br>" + esc(a.quote) + "</p>").join("")}${c.log.length ? "<h4>Conversation and decisions</h4><ol class='timeline'>" + c.log.map((l) => "<li>" + esc(l) + "</li>").join("") + "</ol>" : ""}`;
}
function initials(name) {
  const words = name.trim().split(/\s+/);
  return esc(
    words[0][0] + (words.length > 1 ? words[words.length - 1][0] : ""),
  );
}
function portrait(c) {
  if (c.profileOnly)
    return `<span class="avatar" aria-hidden="true">${initials(c.name)}</span>`;
  const id = Number(c.id.split("-").pop()) % 72;
  return `<span class="portrait" aria-hidden="true" style="background-position:${(id % 9) * 12.5}% ${(Math.floor(id / 9) * 100) / 7}%"></span>`;
}
const exampleDesk = DailyDesk.create();
const exampleJob = exampleDesk.start(Sourcing.presets[0]);
const samplePerson = exampleDesk.plan()[0].dms[0];
exampleDesk.act(
  exampleJob,
  samplePerson,
  "dm",
  "Would you be interested in the warehouse lead role?",
);
exampleDesk.act(exampleJob, samplePerson, "interested");
const dialog = $("#job-window");
let detailJob = null,
  agentRun = null;
let savedJob = null;
let summaryRequest = 0;
async function refreshSavedJob() {
  if (!rehearsalEnabled) return;
  const request = ++summaryRequest;
  try {
    const response = await fetch("/api/rehearsal");
    if (!response.ok) throw Error("Could not load the saved Discord job.");
    const {job} = await response.json();
    if (request !== summaryRequest) return;
    savedJob = job;
    const summary = $("#saved-thread-summary");
    if (summary) {
      summary.innerHTML = savedJobCard();
    } else {
      draw();
    }
  } catch {
    if (request === summaryRequest) {
      error(new Error("Could not refresh the saved Discord job."));
    }
  }
}
function savedJobCard() {
  if (!savedJob) return "";
  const {approved, replies, interested} = savedJob.brief;
  const counts = [approved + (approved === 1 ? " simulated send" : " simulated sends"),
    replies + (replies === 1 ? " reply" : " replies"), interested + " interested"];
  return `<a class="role-card" href="/rehearsal"><span class="card-meta">Discord test job</span><strong>${esc(savedJob.title)}</strong><span>${counts.join(" · ")}</span></a>`;
}
async function openSavedJob() {
  detailJob = null;
  openWindow("Discord test job", '<div id="saved-job-detail">Opening job…</div>');
  const host = $("#saved-job-detail");
  try {
    const response = await fetch("/rehearsal");
    if (!response.ok) throw Error("Could not open the saved job.");
    const page = new DOMParser().parseFromString(await response.text(), "text/html");
    const view = page.getElementById("rehearsal-view");
    if (!host.isConnected) return;
    host.replaceChildren(view);
    showRehearsal(view);
  } catch {
    host.textContent = "Could not open the saved job. Close and try again.";
  }
}
function readyForReview(row) {
  return row ? [...row.dms, ...row.invites] : [];
}
const examples = Sourcing.presets.map((preset, i) => ({preset, i})).sort((a, b) =>
  Number(["backend", "frontend"].includes(b.preset.example)) - Number(["backend", "frontend"].includes(a.preset.example))
);
function sampleJobs() {
  const samples = examples.slice(0, 2).map(({preset, i}) => {
    return `<button type="button" data-action="sample" data-id="${i}">
      <span class="tile-icon ${preset.example}">${icon(preset.example)}</span>
      <span>${esc(preset.title)}<small>${esc(preset.location)}</small></span>${icon("chevron")}</button>`;
  });
  return `<section class="samples">
    <h2>Start with a sample job</h2>
    <div class="sample-links">${samples.join("")}</div>
    ${$("#sample-art").innerHTML}
  </section>`;
}
let boardFilter = "all", showPrivate = false;
function boardJobs() {
  return desk.jobs.filter(job => !job.discovery || showPrivate);
}
function jobFilters() {
  const counts = {all:boardJobs().length + Number(Boolean(savedJob)), active:activeJobCount() + (showPrivate ? activeJobCount(true) : 0),
    paused:0, closed:0};
  for (const job of boardJobs()) if (job.status !== "active") counts[job.status]++;
  if (sharedRehearsal) for (const job of PracticeBoard.jobs()) {
    counts.all++;
    counts[job.status]++;
  }
  return `<div class="job-filters" role="group" aria-label="Filter jobs by status">${Object.entries(counts).map(([id,n]) =>
    `<button type="button" data-action="job-filter" data-id="${id}" aria-pressed="${boardFilter === id}">${jobStatusLabels[id] || "All jobs"} <b>${n}</b></button>`
  ).join("")}</div>`;
}
const stageLabels = {
  queued:"Queued for outreach", invited:"Invitation pending", accepted:"Invitation accepted", sent:"Message sent",
  question:"Question received", interested:"Interested", declined:"Declined",
  skipped:"Skipped", stopped:"Opted out", ready:"Not contacted", "other job":"Other job",
};
function outreachStatus(c) {
  if (c.stage === "stopped") return stageLabels.stopped;
  if (!c.late) return stageLabels[c.stage];
  const event = c.late === "acceptance" ? "Accepted after closure" : "Replied after closure";
  return event + (c.unread ? " · New" : c.flagged ? " · Consider for another role" : " · Reviewed");
}
function outreachButton(job) {
  const count = job.candidates.filter(c => c.unread).length;
  return btn(count ? `Outreach · ${count} new` : "Outreach", "outreach", `data-id="${job.id}"`, count > 0, "Discord thread");
}
function jobToolbar(job, inOutreach = false) {
  return `<div class="job-toolbar"><span class="card-meta status-${job.status}">${jobStatusLabel(job)}</span>
    ${inOutreach ? btn("View job", "inspect", `data-id="${job.id}"`) : outreachButton(job)}
    ${jobStatusControls(job)}</div>`;
}
function practiceQueue() {
  const waiting = desk.queue.filter(i=>!i.done);
  const rows = [...waiting,...desk.queue.filter(i=>i.done).reverse()];
  if (!rows.length) return "";
  return `<details class="fifo-item" ${waiting.length?"open":""}>
    <summary>Outreach queue · All jobs · ${waiting.length} waiting</summary>
    ${rows.map((i,index)=>`<details class="preview-line"><summary>#${i.number} · ${esc(i.c.name)} · ${esc(i.job.title)} ·
      ${i.done ? "" : "Position "+(index+1)+" · "}${esc(i.reason)}</summary>
      <p>${esc(i.body)}</p><ol class="timeline">${i.log.map(line=>`<li>${esc(line)}</li>`).join("")}</ol></details>`).join("")}
    </details>`;
}
function practiceOffer(job,c) {
  if (!desk.canQueue(job,c)) return "";
  const intent = c.warm || c.stage==="accepted" ? "first" : "invite";
  const copy = RecruitmentKB.lookup(intent,job);
  return `<div class="preview-line"><strong>${copy.title} · Practice only</strong>
    <p>${esc(edits.get(c) ?? copy.draft)}</p>
    ${btn(intent==="invite" ? "Send connection request" : c.stage==="accepted" ? "Send first touch" : "Queue outreach","practice-contact",`data-person="${esc(c.id)}"`,true)}</div>`;
}
function knowledge(job) {
  return `<details class="fifo-item" data-key="knowledge"><summary>Recruitment knowledge base</summary>
    ${RecruitmentKB.intents.map(intent=>{
      const entry = RecruitmentKB.lookup(intent,job);
      return `<details data-key="kb-${intent}" class="preview-line"><summary>${esc(entry.title)}</summary>
        ${entry.draft?`<p>${esc(entry.draft)}</p>`:""}<strong>${esc(entry.action)}</strong></details>`;
    }).join("")}</details>`;
}
function outreach(job, filter = "all") {
  const row = desk.plan().find(r => r.job === job);
  const ready = new Set(readyForReview(row));
  const paused = job.status === "paused";
  const records = [];
  for (const c of job.candidates) {
    const draft = ready.has(c) ? reviewLabel(c) + " ready" :
      job.status === "active" && edits.has(c) && c.stage !== "stopped" ? "Edited draft waiting" :
      job.heldDrafts?.has(c) && c.stage !== "stopped" ? job.heldDrafts.get(c) + (paused ? " on hold" : " cancelled") : "";
    if (!draft && !c.log.length) continue;
    const status = [c.log.length ? outreachStatus(c) : "", draft].filter(Boolean).join(" · ");
    records.push({c, status, draft, pending:c.stage === "invited", messages:c.messages, late:c.late});
  }
  records.sort((a,b) => Number(Boolean(b.c.unread)) - Number(Boolean(a.c.unread)));
  const draftLabel = paused ? "Drafts on hold" : job.status === "closed" ? "Cancelled drafts" : "Drafts";
  const groups = {all:"All", draft:draftLabel, pending:"Pending invitations", messages:"Messages", late:"After closure"};
  const matching = key => records.filter(r => key === "all" || r[key]);
  const shown = matching(filter);
  const filters = Object.entries(groups).filter(([key]) => key !== "late" || job.status === "closed")
    .map(([key,label]) => `<button type="button" data-action="activity-filter" data-id="${key}" aria-pressed="${key === filter}">${label} <b>${matching(key).length}</b></button>`).join("");
  return `<section id="outreach" data-filter="${filter}">
    ${jobToolbar(job,true)}
    ${jobStatusNote(job)}
    <div class="job-filters" role="group" aria-label="Filter outreach">${filters}</div>
    <p class="muted">Practice only · No messages sent</p>
    ${practiceQueue()}${knowledge(job)}
    ${shown.map(({c,status}) => {
      const canOpen = ready.has(c) || (desk.owns(job,c) && c.stage !== "stopped");
      const action = ready.has(c) ? "Review draft" : c.unread ? "Review update" : "Conversation";
      return `<article class="activity-row">${portrait(c)}
        <div><strong>${esc(c.name)}</strong><p class="${c.unread ? "unread" : ""}">${esc(status)}</p>
          ${c.log.length ? `<details><summary>History</summary><ol class="timeline">${c.log.map(l=>`<li>${esc(l)}</li>`).join("")}</ol></details>` : ""}
        </div>${canOpen ? btn(action,"thread",`data-id="${job.id}" data-person="${esc(c.id)}"`,Boolean(c.unread)) : ""}</article>`;
    }).join("") || '<p class="note">No activity in this group.</p>'}
  </section>`;
}
function openOutreach(job, filter = "all") {
  detailJob = job;
  openWindow("Outreach · " + job.title, outreach(job, filter));
}
function roleIcon(job) {
  const type = job.discovery ? "search" :
    (examples.find(({preset}) => preset.title === job.title)?.preset.example || "Jobs");
  return `<span class="tile-icon ${type}">${icon(type === "recruitment" ? "people" : type)}</span>`;
}
function roleHeading(job) {
  const sample = job === exampleJob;
  const status = sample ? "Example job" : jobStatusLabel(job) + (job.discovery ? " · Private search" : "");
  return `<span class="role-heading">
    ${roleIcon(job)}
    <strong>${esc(job.title)}</strong>
    <span class="location">${icon("pin")}${esc(job.discovery?.region || job.location)}</span>
    <span class="card-meta status-${sample ? "example" : job.status}">${status}</span>
    <span class="view-link">${job.discovery ? "Review results" : "View job"}${icon("chevron")}</span>
  </span>`;
}
function roleCard(job, row) {
  const example = job === exampleJob;
  if (job.discovery) return `<article class="role-card">
    <button type="button" class="role-main" data-action="inspect" data-id="${job.id}">
      ${roleHeading(job)}
      ${OperatorSearch.cardProgress(job)}
    </button>${job.status === "closed" ? "" : `<div class="card-bottom">${jobStatusControls(job)}</div>`}</article>`;
  const qualified = job.candidates.filter(c => c.tier === "advance");
  const interested = job.candidates.filter(c => c.stage === "interested");
  const count = readyForReview(row).length;
  return `<article class="role-card">
    <button type="button" class="role-main" data-action="inspect" data-id="${example ? "example" : job.id}">
      ${roleHeading(job)}
      <span class="role-numbers">
        <span class="portrait-stack">${qualified.slice(0, 4).map(portrait).join("")}</span>
        <span><b>${job.candidates.length}</b> Screened</span><span><b>${qualified.length}</b> Qualified</span><span><b>${interested.length}</b> Shortlisted</span>
      </span>
    </button>
    ${example ? "" : `<div class="card-bottom">${jobStatusControls(job)}<div class="card-actions">${outreachButton(job)}
      ${row ? btn(count ? "Review drafts (" + count + ")" : "Open job thread", "thread", 'data-id="' + job.id + '"', count > 0) : ""}
    </div></div>`}
  </article>`;
}
function board() {
  const practice = sharedRehearsal ? PracticeBoard.jobs() : [];
  const cards = practice.filter(j=>boardFilter==="all" || j.status===boardFilter).map(j=>PracticeBoard.card(j)).join("");
  const privateCount = desk.jobs.filter(job=>job.discovery).length;
  const empty = !boardJobs().length && !savedJob && !practice.length;
  const jobs = empty && !sharedRehearsal ? [exampleJob] : boardJobs().filter(j => boardFilter === "all" || j.status === boardFilter);
  const saved = ["all","active"].includes(boardFilter) ? savedJobCard() : "";
  const plan = desk.plan();
  return `<div class="board-top"><h1>Job board</h1><div class="board-actions">
    ${privateCount ? btn((showPrivate ? "Hide" : "Show")+" private searches ("+privateCount+")","toggle-private",'aria-pressed="'+showPrivate+'"') : ""}
    
    <button type="button" data-action="new" class="primary">${icon("plus")}New job</button>
  </div></div>
  ${empty ? sharedRehearsal ? "" : sampleJobs() : jobFilters()}
  ${!sharedRehearsal && slotError(false) ? `<p class="note">${slotError(false)}</p>` : ""}
  <div class="board-layout${sharedRehearsal && !privateSearch ? " shared-board" : ""}"><div class="role-cards">${cards}${saved}${jobs.map(job => roleCard(job, plan.find(r => r.job === job))).join("")}
    ${!cards && !saved && !jobs.length ? empty ? `<section class="panel studio-empty">
      ${icon("Jobs")}<h2>No jobs yet.</h2><p>Choose New job to start with a fictional brief.</p></section>` : `<p class="panel">No ${boardFilter} jobs.</p>` : ""}</div>${capacity()}</div>`;
}
function fitSummary(c) {
  const gaps = c.evidence.filter(e => e.status !== "met");
  const met = c.evidence.length - gaps.length;
  return `${met} of ${c.evidence.length} must-haves met${gaps.length ? " · Check " + esc(gaps.map(e => e.criterion).join(", ")) : ""}`;
}
function reviewLabel(c) {
  if (c.stage === "question") return "Reply";
  if (c.stage === "accepted") return "Follow-up DM";
  return c.warm ? "DM" : "Invitation";
}
function reviewedRules(job) {
  if (!job.rubric) return "";
  const shares = DailyDesk.shares(job.rubric);
  const totals = {};
  job.rubric.groups.forEach((k, i) => totals[k] = (totals[k] || 0) + shares[i]);
  return `<h4>Screening weights</h4><p>${Object.entries(totals).map(([k, n]) =>
    BriefReview.names[k] + " " + BriefReview.pct(n)).join(" · ")}</p>
    ${job.answers?.length ? "<h4>Brief decisions</h4><dl>" + job.answers.map(a =>
      "<dt>" + esc(a.question) + "</dt><dd>" + esc(a.answer) + "</dd>").join("") + "</dl>" : ""}`;
}
// Extraction checks quotations with whitespace collapsed. Recover the selected
// passage's original line breaks without adding any surrounding source text.
function descriptionLines(brief, source, pdf) {
  const lines = source.replace(/\s+/g, space => /[\r\n]/.test(space) ? "\n" : " ");
  const start = lines.replaceAll("\n", " ").indexOf(brief);
  let text = start < 0 ? brief : lines.slice(start, start + brief.length);
  if (pdf) {
    // PDF line endings often mark the page width, even within a compound word.
    text = text.replace(/(\p{L})-\n(?=\p{Ll})/gu, "$1-")
      .replace(/\n(?![-–—] )/g, " ")
      .replace(/\( +/g, "(").replace(/ +([),.])/g, "$1");
  }
  return text.replace(/[ \t]*([●•])[ \t]*/g, "\n$1 ").trim();
}

function jobDescription(text) {
  const blocks = [], items = [];
  const flushList = () => {
    if (!items.length) return;
    const rows = items.length > 1 && items.every(item => item.labeled);
    const list = items.map(item => `<li>${item.body}</li>`).join("");
    blocks.push(`<ul${rows ? ' class="description-rows"' : ""}>${list}</ul>`);
    items.length = 0;
  };
  for (const raw of text.replace(/([●•])/g, "\n$1").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const marker = line.match(/^(?:[●•]\s*|[-–—]\s+)/);
    const content = line.slice(marker?.[0].length || 0);
    if (!content) continue;
    const heading = content.match(/^([^:!?]{1,48}:)\s+(.+)$/);
    const labeled = heading && heading[1].split(/\s+/).length <= 7;
    const body = labeled
      ? `<strong>${esc(heading[1])}</strong> <span>${esc(heading[2])}</span>`
      : esc(content);
    if (marker || labeled) items.push({labeled, body});
    else {
      flushList();
      blocks.push(`<p>${body}</p>`);
    }
  }
  flushList();
  return `<div class="job-description">${blocks.join("")}</div>`;
}
function jobBrief(job) {
  return `<details class="job-overview" data-key="description" open>
    <summary>Job description <span class="card-meta">${job === exampleJob ? "Example job" : esc(jobStatusLabel(job))} · ${esc(job.location)}</span></summary>
    ${jobDescription(job.brief)}
  </details>${job.discovery ? "" : jobStatusNote(job)}
  <details class="role-spec" data-key="requirements"><summary>Role requirements</summary>${reviewedRules(job)}<ul>${job.criteria.map((v,i) => "<li>" + esc(v) + (job.rubric ? " · " + BriefReview.names[job.rubric.groups[i]] : "") + "</li>").join("")}</ul>${["bonus", "deal", "exclusions"].map((k, i) => (job[k] ? `<p><b>${["Nice-to-have", "Deal-breaker", "Exclusions"][i]}</b> · ${esc(job[k])}</p>` : "")).join("")}</details>
  `;
}
function dashboard(job) {
  if (job.discovery) return OperatorSearch.results(job);
  const pending = readyForReview(desk.plan().find(r => r.job === job));
  const interested = job.candidates.filter((c) => c.stage === "interested");
  const shown = job.candidates.filter(
    (c) =>
      tier === "all" || (tier === "ready" && pending.includes(c)) ||
      (tier === "interested" ? c.stage === "interested" : c.tier === tier),
  );
  const context = job === exampleJob ? exampleDesk : desk;
  const brief = jobBrief(job);
  return (job === exampleJob ? "" : jobToolbar(job)) + brief + `<div class="stats">${[
    ["all", job.candidates.length, "Screened"],
    ["advance", job.candidates.filter(c => c.tier === "advance").length, "Qualified"],
    ["interested", interested.length, "Interested shortlist"],
  ].map(([key, count, label]) =>
    `<button type="button" data-action="filter" data-id="${key}" aria-pressed="${tier === key}"><b>${count}</b><small>${label}</small></button>`
  ).join("")}</div>
  <div class="head filters"><div><label for="tier">Show candidates</label><select id="tier">${options(
    [
      ["advance", "Qualified"],
      ...(job === exampleJob ? [] : [["ready", "Ready to review (" + pending.length + ")"]]),
      ["interested", "Interested shortlist"],
      ["hold", "On hold"],
      ["reject", "Not a fit"],
      ["all", "All candidates"],
    ],
    tier,
  )}</select></div><input id="find-candidate" type="search" placeholder="Find by name" aria-label="Find by name">${job !== exampleJob ? btn("Open job thread", "thread", 'data-id="' + job.id + '"') : ""}</div>
  <p id="no-results" hidden role="status">No matching names in this group.</p>
  <div class="candidate-grid">${
    shown
      .map(
        (
          c,
        ) => `<details class="profile"><summary>${portrait(c)}<span class="profile-info"><strong>${esc(c.name)}</strong><small>${esc(c.title)}</small></span><span class="match">${fitSummary(c)}</span><span class="pill ${c.tier}">${c.stage === "interested" ? "Interested shortlist" : pending.includes(c) ? reviewLabel(c) + " ready" : types[c.tier]}</span><b class="score">${c.score}<small>/100</small></b></summary>
  <p>${c.profileOnly ? "Supplied profile" : esc(c.location) + " · " + (c.warm ? "First-degree connection" : "Outside your connections")} · ${esc(c.late ? outreachStatus(c) : stageLabels[context.stage(job,c)])}</p>
  ${pending.includes(c) ? btn("Review draft", "thread", `data-id="${job.id}" data-person="${esc(c.id)}"`, true) : ""}
  ${practiceOffer(job,c)}
  <p><b>Score calculation</b> · ${c.base}/90 for ${job.rubric ? "weighted " : ""}must-haves + ${c.bonus}/10 for nice-to-haves${c.conflicts.length ? " · capped at 60 for a deal-breaker" : ""}.</p>${dossier(c)}${c.log.length ? "" : "<p>No outreach recorded.</p>"}<details class="source-notes"><summary>${c.profileOnly ? "Full supplied profile" : "Full sample profile"}</summary><ul>${[...Object.values(c.facts), ...c.sourceExtras, ...c.sourceConflicts].map((v) => "<li>" + esc(v) + "</li>").join("")}</ul></details></details>`,
      )
      .join("") || (job.candidates.length ? "<p>No candidates in this group. Try All candidates.</p>" : "<p>No sample candidates match this role and location.</p>")
  }</div>`;
}
function filterNames() {
  const normalize = name => name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replaceAll("đ", "d");
  const query = normalize($("#find-candidate").value.trim());
  const profiles = document.querySelectorAll(".profile");
  let visible = 0;
  for (const profile of profiles) {
    profile.hidden = !normalize(profile.querySelector(".profile-info strong").textContent).includes(query);
    if (!profile.hidden) visible++;
  }
  $("#no-results").hidden = !profiles.length || visible > 0;
}
function changeTier(value, focus) {
  const query = $("#find-candidate").value;
  tier = value;
  const expanded = $(".job-overview").open;
  $("#window-content").innerHTML = dashboard(detailJob);
  $(".job-overview").open = expanded;
  $("#find-candidate").value = query;
  filterNames();
  $(focus).focus({preventScroll: true});
}
function openWindow(title, body) {
  $("#window-title").textContent = title;
  $("#window-content").innerHTML = body;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function briefFields() {
  const data = new FormData($("#brief"));
  data.delete("mode");
  return data;
}
function openIntake() {
  detailJob = null;
  openWindow("New job", form());
  const {saveToDiscord, ...fields} = savedBrief;
  if (rehearsalEnabled) $("#save-to-discord").checked = Boolean(saveToDiscord);
  $("#brief").hidden = !Object.values(fields).some(Boolean);
  for (const [k, v] of Object.entries(fields))
    $("#brief").elements[k].value = v;
  if (editableReview) {
    briefReview ??= BriefReview.create();
    briefReview.mount($("#brief"));
  } else showExtractionReview(savedReview);
  if (!$("#brief").hidden) showFields();
}
function showExtractionReview(items = [], result) {
  if (editableReview) {
    briefReview = BriefReview.create(result);
    if (sharedRehearsal) $("#practice-discord").checked = true;
    briefReview.mount($("#brief"));
    return;
  }
  savedReview = items;
  const box = $("#extract-review");
  box.replaceChildren();
  box.hidden = !items.length;
  if (!items.length) return;
  const heading = document.createElement("strong");
  heading.textContent = "Source excerpts to confirm";
  const list = document.createElement("ul");
  for (const excerpt of items) {
    const item = document.createElement("li");
    item.textContent = excerpt;
    list.append(item);
  }
  box.append(heading, list);
}
function showFields() {
  const form = $("#brief");
  form.hidden = false;
  form.querySelector(".optional").open = ["bonus", "deal", "exclusions"].some(k => form.elements[k].value);
  form.elements.title.focus({preventScroll: true});
  const status = $("#import-status");
  (status.textContent ? status : form).scrollIntoView({block: "start"});
}
function openDetail(job) {
  detailJob = job;
  tier = job.assessedPool ? "all" : "advance";
  openWindow(job.title, dashboard(job));
  if (job.discovery) void OperatorSearch.refresh(1);
}
function closeWindow() {
  if ($("#limits-form")?.inert) return;
  const viewedSavedJob = Boolean($("#saved-job-detail"));
  const viewedDemo = privateSearch && $("#demo-action");
  if ($("#brief")) savedBrief = Object.fromEntries(briefFields());
  agentRun?.abort();
  dialog.close();
  $("#window-content").replaceChildren();
  if (viewedSavedJob) refreshSavedJob();
  if (viewedDemo) {
    if (privateSearch && location.hash === "#outreach-demo") history.replaceState(null, "", "#jobs");
    void OperatorSearch.refresh();
  }
}
$("#dismiss").addEventListener("click", closeWindow);
dialog.addEventListener("cancel", (e) => {
  e.preventDefault();
  closeWindow();
});
async function importBrief(input) {
  agentRun?.abort();
  const run = new AbortController();
  agentRun = run;
  let imported = false;
  const form = $("#brief"),
    message = $("#import-status");
  form.inert = true;
  message.classList.remove("error");
  message.textContent = aiExtraction ? "" : "Reading the job description…";
  let reader;
  function stopWaiting() {
    reader.close();
    if (!form.isConnected || agentRun !== run) return;
    form.inert = false;
    message.textContent = "Stopped waiting. A review already sent may still finish.";
    message.scrollIntoView({block: "nearest"});
    agentRun = null;
  }

  try {
    const service = intakeService();
    if (aiExtraction) {
      reader = service.openReader(run, input.name);
      run.signal.addEventListener("abort", stopWaiting, {once: true});
    }
    const text =
      typeof input === "string" ? input : await BriefAgent.read(input);
    if (run.signal.aborted) return;
    reader?.reviewing();
    const label = aiExtraction && typeof input !== "string" ? input.name.replace(/\.[^.]+$/, "").trim() : "";
    const result = await service.extract(text, run.signal, label);
    const { values, method, review } = result;
    if (run.signal.aborted || !form.isConnected) return;
    for (const [key, value] of Object.entries(values))
      form.elements[key].value = value;
    if (editableReview && values.brief)
      form.elements.brief.value = descriptionLines(values.brief, text, /\.pdf$/i.test(input.name || ""));
    showExtractionReview(review, result);

    imported = true;
    const missing = ["title", "location", "brief", "criteria"].filter(
      (k) => !values[k],
    );
    message.textContent =
      method +
      " · Review the extracted fields." +
      (missing.length
        ? " Add " +
          missing
            .map(
              (k) =>
                ({
                  title: "job title",
                  location: "location",
                  criteria: "must-haves",
                  brief: "description",
                })[k],
            )
            .join(", ") +
          "."
        : "");
  } catch (e) {
    if (!run.signal.aborted) {
      message.classList.add("error");
      message.textContent = e.message;
      message.scrollIntoView({block:"nearest"});
    }
  } finally {
    run.signal.removeEventListener("abort", stopWaiting);
    if (agentRun === run) {
      reader?.close();
      form.inert = false;
      if (!run.signal.aborted && imported) showFields();
      agentRun = null;
    }
  }
}
function emptyJobs(title) {
  return `<h1>${title}</h1><section class="panel empty"><h2>No active jobs</h2>
    <p>${desk.jobs.some(j => j.status === "paused") ? "Resume a paused job or start a new one." : "Start a job to review fictional candidates and drafts."}</p>
    <div class="actions">${btn("New job", "new", "", true)}${btn("Go to jobs", "tab", 'data-id="Jobs"')}</div></section>`;
}
function morning() {
  const rows = desk.plan().filter(r => !r.job.discovery), used = desk.usage();
  const connections = sharedRehearsal ? OperatorSearch.morning() : "";
  if (sharedRehearsal && !rows.length && !savedJob)
    return `<div class="board-top"><h1>Morning brief</h1>${btn("Review jobs", "tab", 'data-id="Jobs"')}</div>${connections}`;
  if (!rows.length && !savedJob) return emptyJobs("Morning brief");
  return `<div class="board-top"><div><h1>Morning brief</h1>
    <p class="muted">08:00 Vietnam time · ${esc(desk.day())} · Preview only</p></div>
    <div class="channels">${["Email", "Discord"].map(v => btn(v, "channel", `data-id="${v}" aria-pressed="${channel === v}"`)).join("")}</div></div>
  ${connections}<section class="brief-delivery"><h2>${channel === "Email" ? "Morning email to Jamie" : "Morning posts in job threads"}</h2><div class="job-cards">${savedJobCard()}
 ${rows
   .map((r) => {
     const gap = Math.max(0, r.inviteGoal - r.invited - r.invites.length);
     const questions = r.dmPool.filter(c => c.stage === "question");
     const waiting = questions.filter(c => !r.dms.includes(c)).length;
     const count = readyForReview(r).length;
     return `<article class="cardrow panel"><div class="brief-title">${roleIcon(r.job)}<div><span class="eyebrow">${channel === "Email" ? "Job goal" : "Private job thread"}</span><h3>${esc(r.job.title)}</h3></div></div>
 <p class="draft-total"><b>${count} drafts ready</b> · ${r.dms.length} DMs · ${r.invites.length} invitations</p>
 ${waiting ? `<p class="note">Replies waiting for DM capacity: ${waiting}. ${used.monthly >= desk.limits.monthly ? "Monthly limit reached." : "Daily limit reached."}</p>` : ""}
 <p><b>${r.inviteGoal} connection request${r.inviteGoal === 1 ? "" : "s"}</b> · ${r.invited} sent · ${r.invites.length} ready for approval</p>
 <dl class="dm-breakdown">${[
   [
     r.dms.filter((c) => c.warm && c.stage === "ready").length,
     "Warm introductions",
   ],
   [r.dms.filter((c) => c.stage === "accepted").length, "Accepted connections"],
   [questions.length, "Replies to review"],
   [r.messaged, "DMs sent today"],
 ]
   .map(([n, label]) => `<div><dt>${label}</dt><dd>${n}</dd></div>`)
   .join("")}</dl>
 ${gap ? `<p class="note">Short by ${gap}. ${r.coldPool.length < r.inviteGoal - r.invited ? "Too few eligible new candidates." : "Shared invitation slots or overlapping candidates are reserved for another job."}</p>` : ""}
 ${r.dmPool.length > r.dms.length ? "<p class='muted'>Remaining DM reviews wait for available capacity or another job’s review.</p>" : ""}
 <p>Pending invitations: ${r.job.candidates.filter((c) => c.stage === "invited").length}. Interested shortlist: ${r.job.candidates.filter((c) => c.stage === "interested").length}.</p>
 ${r.job.candidates.filter(c=>c.stage==="accepted" && desk.canQueue(r.job,c)).map(c=>
    `<div class="preview-line"><strong>${esc(c.name)} · Accepted</strong>
     <p>${esc(edits.get(c) ?? RecruitmentKB.lookup("first",r.job).draft)}</p>
     ${btn("Send first touch","practice-contact",`data-job="${r.job.id}" data-person="${esc(c.id)}"`,true)}</div>`).join("")}
 ${btn("Review", "thread", `data-id="${r.job.id}" aria-label="Review ${esc(r.job.title)}"`, count > 0, "chevron")}</article>`;
   })
   .join("")}</div></section>
   <section class="panel usage"><div class="head"><h2>${savedJob ? "Browser simulation usage" : "Account usage"}</h2>${btn("Preview next morning", "tomorrow")}</div>
   ${stats([
     [used.invites + " / " + desk.limits.invites, "Invitations today"],
     [used.dms + " / " + desk.limits.dms, "First DMs today"],
     [used.monthly + " / " + desk.limits.monthly, "Monthly messages"],
   ])}</section>`;
}
// Candidate objects are unique to one job and live only until reload.
const edits = new WeakMap();
function currentCandidate() {
  return desk.jobs.find(j => j.id === selected)?.candidates.find(c => c.id === person);
}
function queueList(group, label, pending) {
  if (!group.length) return "";
  return `<h3>${label} · ${group.length}</h3>${group.map(c =>
    `<button type="button" data-action="pick" data-id="${esc(c.id)}" aria-current="${person === c.id}">
      ${portrait(c)}<span>${esc(c.name)}<small>${pending ? reviewLabel(c) : esc(outreachStatus(c))}${edits.has(c) ? " · Edited" : ""}</small></span>
      <b>${c.score}</b></button>`).join("")}`;
}
function thread(job) {
  if (job.discovery) return `<div class="board-top"><h1>Private search</h1><div class="job-picker">${jobPicker()}</div></div>
    <section class="panel"><h2>${esc(job.title)}</h2><p>Outreach is off. Open the job to rehearse outreach.</p>
    ${btn("Review results", "inspect", 'data-id="' + job.id + '"')}</section>`;
  const r = desk.plan().find((row) => row.job === job);
  const pending = readyForReview(r);
  const history = job.candidates.filter(c => desk.owns(job, c) && c.stage !== "stopped" && !pending.includes(c));
  const queue = [...pending, ...history];
  const c = queue.find(p => p.id === person) || queue[0];
  const next = pending[pending.indexOf(c) + 1] || pending[0];
  const used = desk.usage();
  let card = "<h2>No decisions waiting</h2>";
  if (c) {
    person = c.id;
    const invite = r?.invites.includes(c), dm = r?.dms.includes(c);
    const reply = c.stage === "question";
    const remaining = invite ? desk.limits.invites - used.invites : reply ? desk.limits.monthly - used.monthly :
      Math.min(desk.limits.dms - used.dms, desk.limits.monthly - used.monthly);
    const entry = reply ? RecruitmentKB.reply(c.incoming || "",job) : RecruitmentKB.lookup(invite?"invite":"first",job);
    const draft = entry.draft;
    const inbound = (action, label) =>
      btn(label, "candidate", `data-step="${action}"`);
    const simulation = [
      r && c.stage === "invited" && inbound("accept", "Simulate acceptance"),
      r && c.stage === "sent" && (inbound("interested", "Simulate interest") + inbound("question", "Simulate question") + inbound("declined", "Simulate decline")),
      job.status === "closed" && c.stage === "invited" && inbound("late-accept", "Simulate late acceptance"),
      job.status === "closed" && c.stage === "sent" && inbound("late-reply", "Simulate late reply"),
      desk.owns(job, c) && inbound("stop", "Simulate opt-out"),
    ].filter(Boolean).join("");
    const latest = c.log.at(-1);
    card = `<div class="head">
      <div class="person-name">${portrait(c)}<div><h2 id="review-name" tabindex="-1">${esc(c.name)}</h2>
      <span class="muted">${c.warm ? "First-degree connection" : "Outside your connections"}</span></div></div>
      <span class="pill ${c.tier}">${types[c.tier]} · ${c.score}/100</span>
    </div>
    <p class="match-summary">${fitSummary(c)}</p>
    <details><summary>Screening evidence and conversation</summary>${dossier(c)}</details>
    ${latest ? `<p class="latest">${esc(latest)}</p>` : ""}
    ${dm || invite ? `<div class="compose"><label for="draft">${invite ? "Invitation" : c.stage === "question" ? "Reply" : "Direct message"} draft</label>
      ${reply ? `<p class="muted">${esc(entry.title)} · ${esc(entry.action)}</p>` : ""}
      <textarea id="draft" rows="4">${esc(edits.get(c) ?? draft)}</textarea>
      <div class="actions">${btn("Approve " + (invite ? "invitation" : "DM"), "candidate", `data-step="${invite ? "invite" : "dm"}"`, true)}
        ${["ready", "accepted"].includes(c.stage) ? inbound("skip", "Skip") : ""}
        <button type="button" data-action="discard" ${edits.has(c) ? "" : "hidden"}>Discard edits</button>
        <small>${Math.max(0,remaining)} ${invite ? "invitation" : reply ? "message" : "first DM"}${remaining === 1 ? "" : "s"} left ${reply ? "this month" : "today"}</small>
      </div></div>` : `<p class="state">${r && ["question","accepted"].includes(c.stage) ? "Waiting for DM capacity" : esc(c.stage === "interested" ? "On the interested shortlist" : outreachStatus(c))}</p>`}
    ${c.unread ? `<div class="actions">${inbound("mark-read","Mark reviewed")}${inbound("flag","Consider for another role")}</div>` : ""}
    ${r && c.stage==="sent" ? `<div class="preview-line">
      <label for="fictional-reply">Try a fictional candidate reply</label>
      <textarea rows="2" maxlength="1000" id="fictional-reply"></textarea>
      ${inbound("incoming","Simulate reply")}
      ${!c.followed && used.monthly < desk.limits.monthly ? `<details><summary>Follow-up</summary>
        <p>${esc(RecruitmentKB.lookup("follow",job).draft)}</p>${inbound("follow","Approve follow-up")}</details>` : ""}
    </div>` : ""}
    ${simulation ? `<div class="simulation"><h3>Simulate a response</h3><div class="actions">${simulation}</div></div>` : ""}`;
  }
  return `<div class="board-top"><h1>Discord thread</h1><div class="job-picker">${jobPicker()}</div></div>
    ${jobToolbar(job)}${jobStatusNote(job)}
    <div class="thread-layout">
      <section class="panel queue"><h2>Review queue</h2>
        <div class="queue-list">${pending.length ? queueList(pending, "Ready", true) : "<p>No drafts ready</p>"}${queueList(history, "Conversations", false)}</div>
        ${queue.length ? `<div class="mobile-queue"><label for="candidate">Review queue · ${pending.length} ready</label><select id="candidate">${options(queue.map(p => [p.id, p.name + " · " + (pending.includes(p) ? reviewLabel(p) : outreachStatus(p))]), person)}</select></div>` : ""}
      </section>
      <section class="panel thread-card">
        <div class="head review-head"><span>${icon("Discord thread")} Practice only · No messages sent</span>
          ${next && next !== c ? btn("Next review", "pick", 'data-id="' + esc(next.id) + '"') : ""}
        </div>
        ${card}
      </section>
      <section class="panel thread-summary"><details><summary>Job brief</summary><h3>${esc(job.title)}</h3>
      ${jobDescription(job.brief)}<ul class="requirements">${job.criteria.map(k => `<li>${esc(k)}</li>`).join("")}</ul></details></section>
    </div>`;
}
function draw() {
  const previousFocus = document.activeElement;
  const view = $("#view");
  const previousTab = view.dataset.tab;
  const switched = previousTab !== tab;
  view.dataset.tab = tab;
  view.classList.toggle("entering", switched);
  const job = desk.jobs.find((j) => j.id === selected) || desk.jobs[0];
  if (job) selected = job.id;
  const displayedDay = ["Discord","FIFO"].includes(tab)
    ? new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Ho_Chi_Minh"}).format(new Date())
    : (sharedRehearsal && OperatorSearch.day()) || desk.day();
  $("#date").innerHTML = icon("calendar") + " " + displayedDay + " · Vietnam";
  if (sharedRehearsal && switched && previousTab && (tab==="Morning brief" ||
      (tab==="Jobs" && ["Discord","FIFO"].includes(previousTab)))) void OperatorSearch.refresh();
  $("#session-note").hidden = aiEnabled || (sharedRehearsal && ["Discord","FIFO"].includes(tab));
  $("#navigation").innerHTML = tabs
    .map(
      (t) =>
        `<button type="button" data-action="tab" data-id="${t}" aria-current="${t === tab ? "page" : "false"}" class="${t === tab ? "active" : ""}"><span class="nav-icon">${icon(t)}</span><span>${t}</span></button>`,
    )
    .join("");
  document.body.classList.toggle("reading-guide", tab === "Guide");
  if (switched) RecruitmentGuide.pause();
  if (sharedRehearsal && tab === "Discord") {
    document.title = "Discord | Recruitment Studio";
    if (switched || !$("#discord-inbox")) DiscordInbox.mount(view);
  } else if (sharedRehearsal && tab === "FIFO") {
    document.title = "FIFO | Recruitment Studio";
    if (switched || !$("#operator-fifo")) OperatorSearch.mountFIFO(view);
  } else if (tab === "Guide") {
    if (switched) view.replaceChildren();
    RecruitmentGuide.render(view, location.hash);
  } else {
    document.title = "Recruitment Studio";
    view.innerHTML =
      tab === "Jobs"
        ? board()
        : tab === "Morning brief"
          ? morning()
          : job
            ? (rehearsalEnabled ? '<div id="saved-thread-summary">' + savedJobCard() + '</div>' : "") + thread(job)
            : savedJob ? savedJobCard()
            : emptyJobs("Discord thread");
  }
  if (previousFocus !== document.body && !previousFocus.isConnected) {
    let target = previousFocus.id && document.getElementById(previousFocus.id);
    if (!target && previousFocus.dataset.action) {
      target = Array.from(
        document.querySelectorAll("button[data-action]"),
      ).find(
        (el) =>
          ["action", "id", "job", "step", "firstJob", "person", "intent", "candidate", "revision"]
            .every(key => el.dataset[key] === previousFocus.dataset[key]),
      );
    }
    (target || view).focus({ preventScroll: true });
  }
  const activeRow = $('.queue-list [aria-current="true"]');
  if (activeRow) {
    const list = $(".queue-list");
    list.scrollTop = activeRow.offsetTop - list.clientHeight / 2;
  }
  $("#notice").classList.remove("error");
  $("#notice").hidden = !notice;
  $("#notice").textContent = notice;
  notice = "";
}
dialog.addEventListener("dragover", (e) => {
  if (e.target.closest(".upload-zone")) e.preventDefault();
});
dialog.addEventListener("drop", (e) => {
  if (!e.target.closest(".upload-zone")) return;
  e.preventDefault();
  if (e.dataTransfer.files.length === 1) importBrief(e.dataTransfer.files[0]);
  else
    $("#import-status").textContent = "Choose one job description at a time.";
});
function error(e) {
  const toolbar = dialog.querySelector(".job-toolbar");
  if (dialog.open && toolbar) {
    let alert = toolbar.querySelector("[role=alert]");
    if (!alert) {
      alert = document.createElement("p");
      alert.setAttribute("role","alert");
      toolbar.append(alert);
    }
    alert.textContent = e.message;
    alert.scrollIntoView({block:"nearest"});
    return;
  }
  $("#notice").classList.add("error");
  $("#notice").hidden = false;
  $("#notice").textContent = e.message;
  $("#notice").scrollIntoView({block: "nearest"});
}
document.addEventListener("submit", async (e) => {
  if (e.target.id !== "brief") return;
  e.preventDefault();
  const form = e.target;
  if (form.inert) return;
  const input = Object.fromEntries(new FormData(form));
  input.criteria = input.criteria.split("\n");
  if (editableReview) Object.assign(input, briefReview.read());
  const run = new AbortController();
  agentRun = run;
  form.inert = true;
  const message = $("#import-status");
  message.classList.remove("error");
  try {
    let pool, discovery;
    const live = privateSearch && $("#search-live").checked;
    if (sharedRehearsal && $("#practice-discord").checked) {
      const id = await PracticeBoard.create(desk.prepare(input), run.signal);
      if (run.signal.aborted || !form.isConnected) return;
      savedBrief = {};
      savedReview = [];
      briefReview = null;
      boardFilter = "all";
      draw();
      PracticeBoard.show(id);
      return;
    }
    if (slotError(live)) throw Error(slotError(live));
    if (live) {
      const job = desk.prepare(input);
      discovery = await OperatorSearch.run(job, run);
    } else if (aiEnabled) {
      const job = desk.prepare(input);
      const connected = rehearsalEnabled && $("#save-to-discord").checked;
      let fixture;
      if (connected) {
        const response = await fetch("/api/rehearsal", {signal: run.signal});
        if (!response.ok) throw Error("Could not open the Discord test job.");
        fixture = await response.json();
        if (job.title !== "Senior Backend Engineer" || job.location !== "Da Nang" ||
            job.criteria.some(s => !fixture.skills.includes(s)) ||
            [input.profiles, job.exclusions, job.bonus, job.deal].some(s => s.trim()))
          throw Error("Use the fictional backend template, Da Nang and its listed skills. Leave additional criteria and profiles empty.");
      }
      pool = await intakeService().screen(
        job,
        input.profiles,
        run.signal,
        (index, count) => {
          message.textContent = `Scoring profile ${index} of ${count} against the reviewed requirements…`;
          message.scrollIntoView({ block: "nearest" });
        }, fixture?.profiles
      );
      if (connected) {
        run.signal.throwIfAborted();
        const results = Object.fromEntries(pool.map(c => [c.id, {score:c.score, tier:c.tier,
          notes:Object.fromEntries(c.evidence.map(e => [e.criterion, e.status === "unknown" ? "Not shown" : e.quote]))}]));
        const response = await fetch("/api/rehearsal", {method:"POST", headers:{"Content-Type":"application/json"},
          body:JSON.stringify({criteria:job.criteria, description:job.brief, results}), signal:run.signal});
        const saved = await response.json();
        if (!response.ok) throw Error(saved.error);
        if (desk.jobs.length) {
          savedJob = saved.job;
          savedBrief = {};
          draw();
          await openSavedJob();
        } else {
          window.location.assign("/rehearsal");
        }
        return;
      }
    }
    if (run.signal.aborted || !form.isConnected) return;
    if (!discovery && slotError(false)) throw Error(slotError(false));
    const started = discovery || desk.start(input, pool);
    if (discovery) showPrivate = true;
    boardFilter = "all";
    selected = started.id;
    savedBrief = {};
    savedReview = [];
    briefReview = null;
    navigateToTab("Jobs");
    tier = "all";
    person = "";
    agentRun?.abort();
    dialog.close();
    draw();
    openDetail(desk.jobs.find((j) => j.id === selected));
  } catch (err) {
    if (run.signal.aborted && form.isConnected) {
      message.textContent = "Search stopped. Your draft is ready to edit.";
      message.scrollIntoView({block: "nearest"});
    } else if (!run.signal.aborted) {
      message.classList.add("error");
      message.textContent = err.message;
      message.scrollIntoView({ block: "nearest" });
    }
  } finally {
    if (agentRun === run) {
      form.inert = false;
      agentRun = null;
    }
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "find-candidate") return filterNames();
  if (e.target.id !== "draft") return;
  edits.set(currentCandidate(), e.target.value);
  $('[data-action="discard"]').hidden = false;
});
document.addEventListener("change", (e) => {
  if (e.target.id === "jd-file") {
    const file = e.target.files[0];
    e.target.value = "";
    if (file) importBrief(file);
    return;
  }
  if (sharedRehearsal && e.target.name === "mode") return;
  if (e.target.id === "job") {
    selected = e.target.value;
    person = "";
  } else if (e.target.id === "tier") {
    changeTier(e.target.value, "#tier");
    return;
  } else if (e.target.id === "candidate") person = e.target.value;
  else return;
  draw();
});
document.addEventListener("click", (e) => {
  const link = e.target.closest("a[href]");
  if (link?.hasAttribute("data-open-fifo")) closeWindow();
  if (link?.classList.contains("skip-link")) {
    e.preventDefault();
    $("#view").focus();
    return;
  }
  if (rehearsalEnabled && desk.jobs.length && link && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
    if (link.getAttribute("href") === "/rehearsal") {
      e.preventDefault();
      openSavedJob();
      return;
    }
    if (link.getAttribute("href") === "/#new-discord-job") {
      e.preventDefault();
      openIntake();
      $("#save-to-discord").checked = true;
      return;
    }
  }
  const b = e.target.closest("button[data-action]");
  if (!b) return;
  const job = desk.jobs.find((j) => j.id === (b.dataset.job || selected));
  try {
    switch (b.dataset.action) {
      case "check-demo":
      case "draft-demo":
        if (privateSearch) void OperatorSearch.demoAction(b.dataset.action === "draft-demo" ? "draft" : "status");
        return;
      case "limits":
      case "search-limits":
        openLimits(b.dataset.action === "search-limits");
        return;
      case "cancel-limits":
        closeWindow();
        return;
      case "watch":
        navigateToTab("Guide");
        draw();
        window.scrollTo(0, 0);
        RecruitmentGuide.play();
        return;
      case "new":
        openIntake();
        return;
      case "job-section":
        if (privateSearch) OperatorSearch.navigate(b.dataset.viewName);
        return;
      case "page":
        if (privateSearch) void OperatorSearch.refresh(Number(b.dataset.id));
        return;
      case "connection-filter":
        if (privateSearch) void OperatorSearch.refresh(1, b.dataset.id);
        return;
      case "practice-contact": {
        const targetJob = b.dataset.job ? job : detailJob;
        const c = targetJob.candidates.find(p=>p.id===b.dataset.person);
        const intent = c.warm || c.stage==="accepted" ? "first" : "invite";
        desk.enqueue(targetJob,c,edits.get(c) ?? RecruitmentKB.lookup(intent,targetJob).draft);
        edits.delete(c);
        if (b.dataset.job) notice = "First touch added to the practice queue.";
        else openOutreach(targetJob);
        draw();
        return;
      }
      case "first-touches":
        if (sharedRehearsal) void OperatorSearch.firstTouches(b);
        return;
      case "refresh-brief":
        if (sharedRehearsal) void OperatorSearch.refresh();
        return;
      case "preview-contact":
        if (privateSearch) void OperatorSearch.preview(b.dataset.firstJob
          ? desk.jobs.find(j=>j.discovery?.id===b.dataset.firstJob) : detailJob,b);
        return;
      case "queue-page":
        if (privateSearch) void OperatorSearch.refresh(undefined,undefined,Number(b.dataset.page));
        return;
      case "search-navigator":
        if (privateSearch) void OperatorSearch.change(detailJob, "navigator");
        return;
      case "search-more":
        if (privateSearch) void OperatorSearch.change(detailJob, "more");
        return;
      case "round":
        if (privateSearch) void OperatorSearch.change(detailJob);
        return;
      case "filter":
        changeTier(b.dataset.id, `[data-action="filter"][data-id="${b.dataset.id}"]`);
        return;
      case "toggle-private":
        showPrivate = !showPrivate;
        boardFilter = "all";
        break;
      case "job-filter":
        boardFilter = b.dataset.id;
        break;
      case "outreach":
        openOutreach(desk.jobs.find(j => j.id === b.dataset.id));
        return;
      case "activity-filter":
        openOutreach(detailJob, b.dataset.id);
        $(`[data-action="activity-filter"][data-id="${b.dataset.id}"]`).focus();
        return;
      case "inspect":
        openDetail(
          b.dataset.id === "example"
            ? exampleJob
            : desk.jobs.find((j) => j.id === b.dataset.id),
        );
        return;
      case "extract":
        importBrief($("#jd-text").value);
        return;
      case "manual":
        agentRun?.abort();
        $("#brief").inert = false;
        $("#brief").hidden = false;
        $("#import-status").classList.remove("error");
        $("#import-status").textContent = "";
        showFields();
        return;
      case "sample":
      case "preset": {
        if (b.dataset.action === "sample") openIntake();
        if (Array.from(briefFields().values()).some(Boolean) &&
            !window.confirm("Replace the current draft with this example?")) return;
        $("#brief").reset();
        agentRun?.abort();
        $("#brief").inert = false;
        $("#brief").elements.exclusions.value = "";
        $("#import-status").classList.remove("error");
        $("#import-status").textContent =
          "Example loaded. Review the fields before starting.";
        const p = Sourcing.presets[Number(b.dataset.id)];
        for (const k of [
          "title",
          "location",
          "brief",
          "criteria",
          "bonus",
          "deal",
        ])
          $("#brief").elements[k].value =
            k === "criteria" ? p[k].join("\n") : p[k];
        showExtractionReview();
        showFields();
        return;
      }
      case "tab":
        if ($("#brief"))
          savedBrief = Object.fromEntries(briefFields());
        navigateToTab(b.dataset.id);
        if (tab !== "Guide") refreshSavedJob();
        break;
      case "channel":
        channel = b.dataset.id;
        break;
      case "tomorrow":
        desk.nextDay();
        break;
      case "thread":
        if (dialog.open) closeWindow();
        navigateToTab("Discord thread");
        selected = b.dataset.id || selected;
        person = b.dataset.person || "";
        break;
      case "pick":
        person = b.dataset.id;
        break;
      case "discard":
        edits.delete(currentCandidate());
        break;
      case "status":
        if (b.dataset.id === "active" && job.status !== "active" && slotError(Boolean(job.discovery)))
          throw Error(slotError(Boolean(job.discovery)));
        if (b.dataset.id === "closed") {
          const impact = job.discovery ? "New searches and reviews stop. A check already in progress may finish." :
            "Unsent drafts will be cancelled. Sent messages and pending invitations stay in place. No follow-ups will be sent.";
          if (!window.confirm("Close " + job.title + "?\n\n" + impact + "\n\nYou can review the history but cannot reopen this job.")) return;
        }
        boardFilter = "all";
        if (job.discovery) {
          void OperatorSearch.change(job,b.dataset.id);
          return;
        }
        if (job.status === "active") {
          const queued = readyForReview(desk.plan().find(r => r.job === job));
          job.heldDrafts = new Map(job.candidates.filter(c => queued.includes(c) || edits.has(c))
            .map(c => [c, reviewLabel(c)]));
        }
        desk.status(job, b.dataset.id);
        if (job.status === "active") delete job.heldDrafts;
        if (job.status === "closed") job.candidates.forEach(c => edits.delete(c));
        if (dialog.open && job === detailJob) {
          if ($("#outreach")) openOutreach(job, $("#outreach").dataset.filter);
          else openDetail(job);
        }
        break;
      case "candidate": {
        const c = currentCandidate();
        let step = b.dataset.step;
        let body = $("#draft")?.value || "";
        if (step==="incoming") {
          body = $("#fictional-reply").value.trim();
          if (!body) throw Error("Enter a fictional reply.");
          const {intent} = RecruitmentKB.reply(body,job);
          step = ({stop:"stop",decline:"declined",interest:"interested"})[intent] || "question";
        } else if (step==="follow") {
          body = RecruitmentKB.lookup("follow",job).draft;
        }
        if (step === "stop" && !window.confirm("Stop contacting " + c.name + " across all demo jobs?")) return;
        desk.act(job, c, step, body);
        edits.delete(c);
        const outcome = {
          "late-accept":"Invitation accepted after closure", "late-reply":"New reply after closure",
          "mark-read":"Reviewed", flag:"Flagged for another role",
          follow: "Follow-up approved", dm: "DM approved", invite: "Invitation approved", skip: "Skipped for this job",
          accept: "Invitation accepted", question: "Question received", declined: "Declined",
          interested: "Added to the interested shortlist", stop: "Opted out across all jobs",
        };
        notice = c.name + " · " + (c.stage==="queued" ? "Queued for outreach" : outcome[step]);
        break;
      }
      default:
        return;
    }
    draw();
    if (["tab", "thread", "pick", "candidate"].includes(b.dataset.action)) window.scrollTo(0, 0);
    if (["pick", "candidate", "discard"].includes(b.dataset.action))
      $("#review-name")?.focus({preventScroll:true});
  } catch (err) {
    error(err);
  }
});
window.addEventListener("hashchange", () => {
  if (!workspaceRoutes[location.hash] && !/^#guide(?:\/|$)/.test(location.hash) && location.hash) return;
  const fromGuide = tab === "Guide";
  tab = tabForHash(location.hash);
  draw();
  if (fromGuide || tab === "Guide") {
    window.scrollTo(0, 0);
    if (tab === "Guide") $("#view h1")?.focus({preventScroll: true});
  }
});
draw();

if (rehearsalEnabled && location.hash === "#new-discord-job") {
  openIntake();
  $("#save-to-discord").checked = true;
}

if (rehearsalEnabled) window.addEventListener("pageshow", refreshSavedJob);

if (sharedRehearsal) {
  if (privateSearch && location.hash === "#outreach-demo") OperatorSearch.openDemo();
  void OperatorSearch.refresh();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) void OperatorSearch.refresh(); });
}
