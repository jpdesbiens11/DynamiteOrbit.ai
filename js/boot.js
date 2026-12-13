/* DynamiteOrbit.ai — applied before the first paint (classic script in <head>): the theme chosen by the user, so the
   page never flashes in another theme. Kept tiny and dependency-free. */
(function () {
  // the bare address of the public domain opens the showcase page, in French for a browser in French, else in English ; index.html and every « #/… » link open the application
  if (/^(www\.)?dynamiteorbit\.ca$/.test(location.hostname) && location.pathname === "/" && !location.search && !location.hash) { location.replace(/^fr\b/i.test(navigator.language || "") ? "/vitrine.html" : "/vitrine_en.html"); return; }
  var t = "carnet";
  try { t = localStorage.getItem("dw.theme") || t; } catch (e) { /* private window */ }
  if (["carnet", "mecanique", "aero", "spatial"].indexOf(t) < 0) t = "carnet";
  document.documentElement.setAttribute("data-theme", t);
  var z = 100;                                                   // the size of what is shown, in percent (core/theme.js)
  try { z = parseInt(localStorage.getItem("dw.scale") || "100", 10) || 100; } catch (e) { /* private window */ }
  if ([90, 100, 115, 130, 150].indexOf(z) < 0) z = 100;
  document.documentElement.style.setProperty("--ui-scale", String(z / 100));
  var k = 125;                                                   // the ratio of the icons at the top of the window, in percent (core/theme.js)
  try { k = parseInt(localStorage.getItem("dw.iconScale") || "125", 10) || 125; } catch (e) { /* private window */ }
  if ([100, 125, 150, 175].indexOf(k) < 0) k = 125;
  document.documentElement.style.setProperty("--icon-scale", String(k / 100));
  document.documentElement.setAttribute("data-icons", String(k));
  try { performance.setResourceTimingBufferSize(3000); } catch (e) { /* an old browser */ }      // every file the page loads is remembered : an update fetches them anew (core/update_check.js)
})();
