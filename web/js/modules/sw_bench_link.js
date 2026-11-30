/* DynamiteOrbit.ai — Logiciel, Missions : THE TWO BASE BUTTONS OF THE HIL BENCH, linked to a mission (JP, 29 novembre 2026 : « mettre la définition
   associée au bouton Charge et Décharge de HIL dans le même format que les autres cas de tests dans la page Mission… si on modifie une mission associée
   à charge ou décharge, on peut loader un nouveau profil, désactiver ou effacer l'autre et lier le bouton de l'interface de base charge ou décharge
   dans HIL pour qu'il soit facilement déclenché »).
   Three pieces, all on the plan of the software (sw/sw_mission_plan.js : benchLinks, linkBench, replaceBench) — each change one undoable step :
     linkChip      on the card of a charge or a discharge : « Bouton Charge » pressed when the bench's button plays it ; a click links it ;
     benchSection  in the left pane of the Missions : what each button plays, « Voir » (its card) and « Nouveau profil… » ;
     openNewProfile the dialog : a .txt chosen or pasted (or asked of an AI), read line by line (sw/sw_profiles.js), and what becomes of the mission the
                   button played — Off (kept), removed (a profile of the project only : a mission written from the requirements goes Off), or kept On.
   What it follows : a toggle button (aria-pressed) ; the import dialog of the bank (preview, then accept) ; a default action bound to a button. */

import { el, btn, icon, modal, toast, copyText } from "../core/dom.js";
import { parseProfileTxt, profilePrompt } from "../sw/sw_profiles.js";
import { BENCH_KEYS, linkBench, replaceBench } from "../sw/sw_mission_plan.js";

const keyOf = (k) => BENCH_KEYS.find((b) => b.key === k);
const secs = (ms) => { const s = Math.round(ms / 1000); return s >= 120 ? `${Math.round(s / 60)} min` : `${s} s`; };

/** On the card of a mission of charge or discharge : the bench's button that plays it, or the way to link it. B : benchLinks ; plan(label, fn) : a step on the plan. */
export function linkChip(m, B, plan) {
  const K = keyOf(m.kind); if (!K) return null; const on = !!B[K.key] && B[K.key].id === m.id;
  const b = btn(`Bouton ${K.fr}`, () => { if (!on) plan(`« ${m.name} » liée au bouton ${K.fr} du Banc HIL`, (P) => linkBench(P, K.key, m.id)); }, { small: true, icon: K.icon, cls: `swm2-link${on ? " on" : ""}`,
    tip: on ? `Le bouton « ${K.fr} » du Banc HIL joue cette mission${B.linked[K.key] ? "" : " (d'office : aucune autre n'y est liée)"} — liez-en une autre de ${K.fr.toLowerCase()} pour changer` : `Lier au bouton « ${K.fr} » du Banc HIL : un clic sur ce bouton jouera cette mission` });
  b.setAttribute("aria-pressed", on ? "true" : "false"); b.dataset.swBenchLink = K.key; return b;
}

/** The left pane's group : each button of the bench, the mission it plays, « Voir » and « Nouveau profil… ». see(id) : brings its card into view ; fresh(key) : the dialog. */
export function benchSection(B, see, fresh) {
  return el("div", { class: "side-section", "data-fold-note": `${BENCH_KEYS.filter((k) => B[k.key]).length} / 2`, "data-sw-bench-buttons": "" }, el("h3", null, "Les boutons du Banc HIL"),
    el("p", { class: "small" }, "Le Banc HIL a deux boutons de base, Charge et Décharge. Chacun joue la mission liée ici : « Bouton Charge » ou « Bouton Décharge » sur une carte la lie."),
    BENCH_KEYS.map((K) => { const m = B[K.key];
      return el("div", { class: "swm2-bench", "data-sw-bench": K.key }, el("p", { class: "small" }, icon(K.icon), el("b", null, ` ${K.fr} `), "→ ", m ? `« ${m.name} »${m.off ? " (Off : la campagne ne la joue pas)" : ""}` : el("span", { class: "muted" }, "aucune mission de ce genre")),
        el("div", { class: "row-btns" }, m ? btn("Voir", () => see(m.id), { small: true, icon: "eye", tip: "Amener sa carte à l'écran" }) : null,
          btn("Nouveau profil…", () => fresh(K.key), { small: true, icon: "upload", tip: `Un nouveau profil (.txt) pour le bouton « ${K.fr} » : l'ancien est mis à Off, effacé ou gardé` }))); }));
}

/** The dialog : a new profile for a button. o : { design(), key, prev (the mission the button plays, or null), edit(label, fn(x)), done(id) } */
export function openNewProfile(o) {
  const d = o.design(), K = keyOf(o.key), prev = o.prev, own = !!prev && (d.profiles || []).some((p) => p.id === prev.id);
  let m = null, got = null;
  const ask = el("textarea", { rows: 2, class: "swpb-ask", placeholder: K.key === "charge" ? "Ex. : une charge DC rapide, CC à 2 C puis CV à 4,20 V jusqu'à 0,05 C" : "Ex. : un cycle de 40 min par phases — idle, start, ramp up, transport, ramp down, maneuver", "aria-label": "Ce que doit raconter le profil" });
  const text = el("textarea", { rows: 7, class: "swpb-txt", placeholder: "Collez ici le profil (.txt) — ou choisissez un fichier", "aria-label": "Le profil en texte", spellcheck: "false" }), out = el("div", { class: "swpb-out", "aria-live": "polite" });
  const file = el("input", { type: "file", accept: ".txt,text/plain", hidden: true, onChange: async () => { const f = file.files && file.files[0]; if (f) { text.value = await f.text(); read(); } } });
  const ways = [["off", `La mettre à Off`, "gardée, la campagne ne la joue plus"], ["drop", "L'effacer", own ? "retirée du projet (Annuler la ramène)" : "écrite à partir des exigences : elle ne s'efface pas, elle passe à Off"], ["on", "La garder On", "la campagne joue les deux"]];
  const was = el("fieldset", { class: "swm2-was", "data-sw-was": "" }, el("legend", null, prev ? `Celle que le bouton joue aujourd'hui : « ${prev.name} »` : "Le bouton ne joue aucune mission aujourd'hui"),
    ...(prev ? ways.map(([v, t, s], i) => el("label", { class: "small" }, el("input", { type: "radio", name: "sw-was", value: v, checked: i === 0 ? "" : null, disabled: v === "drop" && !own ? "" : null }), ` ${t} `, el("span", { class: "muted" }, `— ${s}`))) : []));
  function read() {
    const r = parseProfileTxt(text.value, d); got = r.errors.length ? null : r.profile;
    out.replaceChildren(...(r.profile ? [el("p", null, el("b", null, r.profile.name), ` — ${r.profile.events.length} événements, ${secs(r.profile.events[r.profile.events.length - 1].t)}${r.profile.kind !== K.key ? ` ; il deviendra une mission de ${K.fr.toLowerCase()}` : ""}`)] : []),
      ...(r.errors.length ? [el("ul", { class: "form-error" }, r.errors.slice(0, 12).map((e) => el("li", null, e.line ? `Ligne ${e.line} : ${e.text}` : e.text)))] : text.value.trim() ? [el("p", { class: "ok" }, "Tout se lit : chaque variable existe sur le banc, chaque valeur est dans sa plage.")] : []));
    add.disabled = !got;
  }
  text.addEventListener("input", () => read());
  const add = btn(`Ajouter et lier au bouton ${K.fr}`, () => { if (!got) return; const how = (was.querySelector("input:checked") || { value: "on" }).value, R = replaceBench(d, K.key, got, prev, how);
    m.close(); o.edit(`Bouton ${K.fr} : « ${got.name} »${prev ? `, « ${prev.name} » ${how === "drop" && own ? "effacée" : how === "on" ? "gardée On" : "à Off"}` : ""}`, (x) => { const y = replaceBench(x, K.key, got, prev, how); x.profiles = y.profiles; x.missionPlan = y.plan; });
    toast(`« ${got.name} » : le bouton ${K.fr} du Banc HIL la joue.`, "success", 4500); if (o.done) o.done(R.id); }, { primary: true, icon: "upload", disabled: true });
  add.dataset.swBenchAdd = K.key;
  const body = el("div", { class: "swpb", "data-sw-new-profile": K.key },
    el("section", null, el("h3", null, icon("sparkle"), " Demander le profil à une IA"), el("p", { class: "muted small" }, "Le prompt dit le format et les variables du banc de ce logiciel, avec leurs unités et leurs plages. Collez sa réponse ci-dessous."), ask,
      btn("Copier le prompt", async () => toast((await copyText(profilePrompt(d, `${K.fr} : ${ask.value.trim() || (K.key === "charge" ? "une charge de module à la station" : "une décharge de module en usage")}`))) ? "Prompt copié : collez-le dans votre assistant, puis sa réponse ci-dessous." : "Copie impossible.", "success", 5000), { small: true, icon: "sparkle" })),
    el("section", null, el("h3", null, icon("upload"), " Le profil (.txt)"), el("div", { class: "form-actions" }, btn("Choisir un fichier…", () => file.click(), { small: true, icon: "folder" })), file, text, out),
    el("section", null, el("h3", null, icon("flow"), " L'ancien profil"), was, el("div", { class: "form-actions" }, add)));
  m = modal(`Nouveau profil pour le bouton ${K.fr}`, body, { wide: true });
}
