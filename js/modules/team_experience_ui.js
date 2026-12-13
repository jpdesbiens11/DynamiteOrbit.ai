/* DynamiteOrbit.ai — the experience of the team, on the screen (core/team_experience.js) : one section of Produit › Expérience. « Synchroniser » writes
   MY file in my Drive (DynamiteOrbit.ai › « Expérience d'équipe — @nom.dwiz », role « experience ») with what this project confirmed, then reads the files
   of the members I pointed at once (the picker : the permission stays drive.file, like the mirror of a project), merges them and keeps the result in
   this browser, read by every project (setTeamExperience). Without Drive : download my file, read a file. « Prendre les règles maison de l'équipe » :
   one undoable step. The browser keeps a copy of what was read (dw.experience.*) — a convenience : the files in Drive are the source. */

import { el, btn, toast, download, promptBox, icon } from "../core/dom.js";
import { store } from "../core/store.js";
import { session } from "../core/access.js";
import { setTeamExperience, teamExperience } from "../core/experience.js";
import { parseExperience, writeExperience, publishInto, teamOf, emptyExperience, takeTeamRules, teamRulesPlan, teamGuide } from "../core/team_experience.js";
import { guideBox } from "../core/guide.js";

const K = { mine: "dw.experience.mine", file: "dw.experience.file", links: "dw.experience.links", team: "dw.experience.team", read: "dw.experience.read" };
const get = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* a private window : read again from Drive next time */ } };
const handle = () => { try { return localStorage.getItem("dw.handle") || ""; } catch (e) { return ""; } };      // the name the person gave in the team (modules/team.js)
const who = () => (store.project && store.project.team && store.project.team.owner) || handle();
/** What this browser read last time : the team, read by every project from the start of the page. */
export function loadTeamCache() { const t = get(K.team, null); if (t && Array.isArray(t.lessons)) setTeamExperience(t); return t; }
loadTeamCache();

const mine = () => get(K.mine, null) || emptyExperience(who());
const keep = (m, others) => { const t = teamOf(m, others); put(K.mine, m); put(K.team, t); put(K.read, new Date().toISOString()); setTeamExperience(t); return t; };
const otherDocs = () => get("dw.experience.others", []);

async function pickInDrive(title) { const { pickInDrive: pk } = await import("./team.js"); return pk({ title }); }
const sayGoogle = async (e) => { const { sayGoogle: s } = await import("./team.js"); s(e); };

/** Write my file in my Drive, read the members' files, merge. */
export async function syncTeam(redraw) {
  const p = store.project, P = publishInto(mine(), p, { owner: who() });
  let others = otherDocs();
  if (session.drive && session.fs) {
    try {
      const root = await session.fs.rootFolder(), text = writeExperience(P.doc), name = `Expérience d'équipe — @${P.doc.owner || "moi"}.dwiz`;
      let id = get(K.file, null);
      if (id) { try { await session.drive.replace(id, { mime: "text/plain", bytes: text }); } catch (e) { id = null; } }
      if (!id) { const found = (await session.drive.find({ role: "experience", parent: root.id, limit: 5 }))[0]; id = found ? found.id : (await session.drive.upload({ name, mime: "text/plain", bytes: text, parent: root.id, role: "experience" })).id; if (found) await session.drive.replace(id, { mime: "text/plain", bytes: text }); put(K.file, id); }
      const read = [];
      for (const l of get(K.links, [])) { try { read.push(parseExperience(await session.drive.text(l.id))); } catch (e) { toast(`Le fichier de @${l.handle} ne se lit pas : ${e.message}`, "warn", 7000); } }
      if (read.length) { others = read; put("dw.experience.others", others); }
    } catch (e) { await sayGoogle(e); }
  } else toast("Sans connexion à Google : votre expérience est gardée dans ce navigateur ; « Télécharger mon expérience » la donne en fichier.", "info", 7000);
  const t = keep(P.doc, others);
  toast(`Expérience d'équipe : ${P.added.length} leçon${P.added.length > 1 ? "s" : ""} partagée${P.added.length > 1 ? "s" : ""}, ${P.changed.length} mise${P.changed.length > 1 ? "s" : ""} à jour, ${P.retired.length} retirée${P.retired.length > 1 ? "s" : ""} ; l'équipe en compte ${t.lessons.filter((x) => !x.retired).length}.`, "success", 7000);
  if (redraw) redraw();
}
/** Point once at a member's file in Drive : read now and at every synchronisation. */
async function linkMember(redraw) {
  try {
    const got = await pickInDrive("Le fichier d'expérience qu'un coéquipier vous a partagé"); if (!got) return;
    const d = parseExperience(await session.drive.text(got.id)), links = get(K.links, []).filter((l) => l.id !== got.id);
    links.push({ handle: d.owner || "?", id: got.id }); put(K.links, links);
    const others = [...otherDocs().filter((o) => o.owner !== d.owner), d]; put("dw.experience.others", others); keep(mine(), others);
    toast(`L'expérience de @${d.owner || "?"} est lue : ${d.lessons.filter((x) => !x.retired).length} leçons.`, "success"); if (redraw) redraw();
  } catch (e) { await sayGoogle(e); }
}
function readFile(redraw) {
  const i = el("input", { type: "file", accept: ".dwiz,.txt,.json" });
  i.addEventListener("change", async () => { const f = i.files[0]; if (!f) return; try { const d = parseExperience(await f.text()), others = [...otherDocs().filter((o) => o.owner !== d.owner), d]; put("dw.experience.others", others); keep(mine(), others); toast(`L'expérience de @${d.owner || "?"} est lue.`, "success"); if (redraw) redraw(); } catch (e) { toast(e.message, "error", 7000); } });
  i.click();
}
async function shareMine() {
  const id = get(K.file, null); if (!id || !session.drive) { toast("« Synchroniser » d'abord : votre fichier naît dans votre Drive.", "warn"); return; }
  const mail = await promptBox("Partager mon expérience", "L'adresse Google du coéquipier", "", "Il la lira en lecture seule, et vous lirez la sienne : « Lire le fichier d'un coéquipier »."); if (!mail) return;
  try { await session.drive.share(id, mail.trim()); toast("Partagé : il désigne votre fichier une fois, puis « Synchroniser ».", "success"); } catch (e) { await sayGoogle(e); }
}

/** The section of the screen. */
export function teamSection(p, redraw) {
  const t = teamExperience(), when = get(K.read, ""), stale = when && Date.now() - Date.parse(when) > 7 * 864e5, links = get(K.links, []);
  const P = teamRulesPlan(p, t), live = t ? t.lessons.filter((x) => !x.retired).length : 0;
  return el("div", { class: "side-section", "data-xp-team": "", "data-fold-note": t ? `${live} leçons` : "aucune" }, el("h3", null, "Expérience d'équipe"),
    el("p", { class: "muted small" }, `Une leçon confirmée part dans l'expérience de l'équipe à la synchronisation (JP, par menu : « Confirmée = partagée ») — sauf « Ce projet seulement ». Chaque membre garde son fichier dans son Drive ; tous vos projets la lisent. ${when ? `Lue le ${when.slice(0, 16).replace("T", " ")}.` : "Jamais lue dans ce navigateur."}`),
    el("div", { class: "row-btns" }, btn("Synchroniser", () => syncTeam(redraw), { small: true, primary: true, icon: "refresh", cls: "xp-sync", tip: "Écrire votre fichier dans votre Drive avec les leçons confirmées de ce projet, puis lire ceux de vos coéquipiers" }),
      btn("Lire le fichier d'un coéquipier", () => linkMember(redraw), { small: true, icon: "user", tip: "Le désigner une fois dans Drive : il est relu à chaque synchronisation" }),
      btn("Partager mon fichier…", shareMine, { small: true, icon: "link" })),
    links.length ? el("p", { class: "small" }, icon("user"), ` Lus : ${links.map((l) => `@${l.handle}`).join(", ")}`) : null,
    el("div", { class: "row-btns" }, P.added.length || P.changed.length ? btn(`Prendre les règles maison de l'équipe (${P.added.length + P.changed.length})`, () => store.commit("Expérience : règles maison de l'équipe prises", (x) => takeTeamRules(x, t)), { small: true, icon: "library", tip: "Les règles maison des autres projets et des coéquipiers, fusionnées dans ce projet (une étape annulable)" }) : null,
      btn("Télécharger mon expérience", () => download(`Expérience d'équipe — @${who() || "moi"}.dwiz`, writeExperience(publishInto(mine(), p, { owner: who() }).doc), "text/plain"), { small: true, icon: "download" }),
      btn("Lire un fichier…", () => readFile(redraw), { small: true, icon: "upload" })),
    guideBox(teamGuide(p, t, { stale }), { quiet: "L'expérience d'équipe est à jour." }));
}
