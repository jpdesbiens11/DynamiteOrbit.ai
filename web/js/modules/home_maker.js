/* DynamiteOrbit.ai — the HOME PAGE of the Bricoleur (core/modes.js ; JP, 9 décembre 2026 : « un mode "Bricoleur" avec un visuel simplifié de
   l'interface et des exemples de la première page d'Accueil »). The promise first : one part, or a few, that works the first time with
   what one has at hand ; then the examples in tiles grouped by what they are made with (an example not there yet is « à venir ») ; what
   the tool does not promise, in one line ; then the projects. Same address as the home of the Concepteur (#/home) : the welcome portal
   the QR code opens keeps working, its film and its presentation too. */

import { el, icon, btn, promptBox } from "../core/dom.js";
import { go, app, rebuildShell } from "../core/app.js";
import { store } from "../core/store.js";
import { showFilm, filmLength } from "../core/film.js";
import { MODES } from "../core/modes.js";
import { MAKER_NATURES, examplesOf, OUTSIDE, YOUTH, AT_HAND } from "../core/maker_examples.js";
import { MAKER_SEEDS, placeMakerExample } from "../demo/demo_maker.js";
import { exampleName } from "../core/examples.js";

/* an example of the Bricoleur : put in the open project — or in a new one — marked, in one undoable step ; then its screen « ça tient ? » */
async function putExample(seed) {
  if (!store.project) await store.create("Exemples du Bricoleur");
  let id = null; store.commit(`Exemple ajouté : ${exampleName(seed)}`, (p) => { id = placeMakerExample(p, seed); });
  if (id) go(MAKER_SEEDS[seed].open(encodeURIComponent(id)));
}

/* a door needs a project : the first one is made on the way, named by the person */
async function withProject(hash) {
  if (!store.project) { const name = await promptBox("Nouveau projet", "Nom du projet", "Mon bricolage"); if (!name) return; await store.create(name); }
  go(hash);
}

/** Draws the page in `page`. opts : projects() draws the list of projects ; reopen() the button « Rouvrir… ». */
export function makerHome(page, opts = {}) {
  page.classList.add("maker-home");
  page.append(el("section", { class: "hero maker-hero" },
    el("div", null,
      el("p", { class: "hero-title" }, "Une pièce qui marche ", el("mark", null, "du premier coup"), "."),
      el("p", null, "Décrivez ce que vous voulez faire. DynamiteOrbit propose la pièce, vérifie qu'elle se fabrique et qu'elle tient, puis vous donne ce qu'il faut pour la faire — le fichier pour l'imprimante ou la découpe laser, le plan, les étapes. Une pièce, ou quelques-unes, avec ce que vous avez sous la main :"),
      el("ul", { class: "maker-hand", "aria-label": "Ce que vous avez sous la main" }, AT_HAND.map((t) => el("li", { "data-tip": t.en }, icon(t.icon), el("span", null, t.label)))),
      el("div", { class: "form-actions", style: { justifyContent: "flex-start" } },
        btn("Commencer une pièce", () => withProject("#/shop/new"), { primary: true, icon: "intent", tip: "Six questions, une à la fois : à quoi sert la pièce, ce qui la touche, sa matière, comment vous la faites" }),
        btn("La décrire à une IA…", () => withProject("#/shop/ai"), { icon: "sparkle", tip: "Une phrase ; l'outil écrit la consigne, l'IA de votre choix répond, vous voyez ce qui change avant de l'appliquer" }),
        opts.reopen ? opts.reopen() : null,
        btn("Importer…", () => app.pickFile && app.pickFile(), { icon: "upload", tip: "Un projet .dwiz, une pièce, un fichier STEP — vous pouvez aussi le déposer n'importe où" }),
        btn(`Voir la vidéo (${filmLength()})`, () => showFilm(), { icon: "play" }),
        el("a", { class: "btn", href: "presentation.html", target: "_blank", rel: "noopener" }, icon("eye"), "Présentation guidée"))),
    el("img", { src: `img/sketch/hero-${document.documentElement.dataset.theme || "carnet"}.svg`, alt: "" })));

  page.append(el("h2", null, "Des exemples"),
    el("p", { class: "muted", style: { marginTop: "-.3rem" } }, "Fictifs, chacun complet : la pièce, ses vérifications, ce qu'il faut pour la faire. Un exemple « à venir » n'est pas encore là, et c'est dit."));
  page.append(el("div", { class: "maker-groups" }, MAKER_NATURES.map((N) => el("section", { class: "maker-group", "data-nature": N.key, style: { "--dom": N.color } },
    el("h3", null, icon(N.icon), el("span", null, N.label), el("small", null, N.en)),
    el("div", { class: "maker-tiles" }, examplesOf(N.key).map((x) => tile(x, N)))))));

  page.append(el("p", { class: "maker-outside", role: "note" }, icon("warning"), el("span", null, OUTSIDE, " ", el("b", null, YOUTH))));

  opts.projects && opts.projects();
  page.append(el("p", { class: "muted small maker-more" }, `Le mode ${MODES.designer.label} montre toute la plateforme — électronique, logiciel, banc HIL, isolation. `,
    el("a", { href: "#/home", onClick: (e) => { e.preventDefault(); const b = document.querySelector('.mode-switch [data-mode-opt="designer"]'); if (b) b.click(); else rebuildShell(); } }, `Passer en ${MODES.designer.label} →`)));
}

/* an example : ready, it loads ; else it is said « à venir », and who brings it */
function tile(x, N) {
  const body = [icon(N.icon), el("b", null, x.title), el("small", null, x.text), x.ready ? el("span", { class: "maker-go" }, "Ouvrir l'exemple →") : el("span", { class: "maker-soon", "data-tip": `Apporté par ${x.by}` }, "à venir")];
  return x.ready && MAKER_SEEDS[x.seed]
    ? el("button", { class: "maker-tile", type: "button", "data-maker-example": x.key, "data-tip": "Mis dans votre projet, marqué comme exemple : « Retirer l'exemple » l'enlève", onClick: () => putExample(x.seed) }, body)
    : el("div", { class: "maker-tile soon", "data-maker-example": x.key, "aria-disabled": "true" }, body);
}
