import Lenis from "lenis";
import "./style.css";
import { films, tools, stillUrl, youtubeId, type Film } from "./config";
import type { World } from "./world";

const $ = <T extends Element>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel)!;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Build the film sections from config ------------------------------------- */

const ratio = (film: Film) => (film.ratio === "9:16" ? 9 / 16 : 16 / 9);

// YouTube answers a missing maxres still with a tiny grey placeholder, not an error.
function still(film: Film) {
  const img = new Image();
  img.loading = "lazy";
  img.alt = "";
  img.decoding = "async"; // never hold a frame for a thumbnail
  img.onload = () => {
    if (img.naturalWidth < 200) img.src = img.src.replace("maxresdefault", "hqdefault");
  };
  img.src = stillUrl(film);
  return img;
}

$("#work").append(
  ...films
    .filter((f) => f.featured)
    .map((film, i) => {
      const el = document.createElement("section");
      el.className = `shot work-shot${i % 2 ? "" : " flip"}`;
      el.dataset.shot = "";
      el.innerHTML = `<div class="panel"><div class="copy">
        <p class="part"></p><h2 class="title"><span></span></h2><p class="lede"></p><p class="tags"></p>
        <div class="actions"><button class="button" type="button">Play film</button></div>
      </div></div>`;
      $(".part", el).textContent = film.category;
      $(".title span", el).textContent = film.title;
      $(".lede", el).textContent = film.description;
      $(".tags", el).textContent = film.tags.join(", ");
      const button = $<HTMLButtonElement>("button", el);
      button.setAttribute("aria-label", `Play ${film.title}`);
      button.onclick = () => play(film);
      return el;
    }),
);

const cards = films.map((film) => {
  const li = document.createElement("li");
  li.style.setProperty("--r", String(ratio(film)));
  li.innerHTML = `<button type="button"><span class="still"></span><strong></strong><small></small></button>`;
  $(".still", li).append(still(film));
  $("strong", li).textContent = film.title;
  $("small", li).textContent = film.category;
  const button = $<HTMLButtonElement>("button", li);
  button.setAttribute("aria-label", `Play ${film.title}, ${film.category}`);
  button.onclick = () => play(film);
  return li;
});
$(".grid").append(...cards);

$(".filters").append(
  ...["All", ...new Set(films.map((f) => f.category))].map((name, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.setAttribute("aria-pressed", String(i === 0));
    b.onclick = () => {
      for (const other of $(".filters").children) other.setAttribute("aria-pressed", String(other === b));
      cards.forEach((li, n) => (li.hidden = i > 0 && films[n].category !== name));
      lenis.resize();
    };
    return b;
  }),
);

/* Tools timeline ---------------------------------------------------------- */

const lanes = $<HTMLElement>(".lanes");
lanes.innerHTML = tools
  .map(({ track, clips }) => `<h3>${track}</h3><ul>${clips
    .map((c) => `<li style="--len:${c.length}"><img src="./tools/${c.icon}" alt="" width="48" height="48"><div><strong>${c.name}</strong><small>${c.use}</small></div></li>`)
    .join("")}</ul>`)
  .join("");
const clips = [...lanes.querySelectorAll("li")];

/** The playhead crosses the tracks while the section is pinned; narrow screens slide the tracks under it. */
function updateTools(y: number) {
  const section = $<HTMLElement>("#tools");
  const top = section.getBoundingClientRect().top + y;
  const p = clamp((y - top) / (section.offsetHeight - vh * 1.1));
  const length = lanes.scrollWidth, view = lanes.parentElement!.clientWidth;
  lanes.style.setProperty("--x", `${-p * (length - view)}px`);
  $<HTMLElement>(".playhead").style.transform = `translateX(${p * (view - 2)}px)`;
  for (const li of clips) li.classList.toggle("on", p * length >= li.offsetLeft);
}

/* Player ------------------------------------------------------------------ */

const player = $<HTMLDialogElement>("#player");

function play(film: Film) {
  const id = youtubeId(film.video);
  const frame = document.createElement("iframe");
  frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
  frame.title = film.title;
  frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  $(".frame", player).replaceChildren(frame);
  $<HTMLElement>(".frame", player).style.setProperty("--r", String(ratio(film)));
  $("#player-title").textContent = film.title;
  $<HTMLAnchorElement>("a", player).href = film.video;
  player.showModal();
  lenis.stop();
}
player.onclose = () => {
  $(".frame", player).replaceChildren();
  lenis.start();
};
player.onclick = (e) => {
  if (e.target === player) player.close();
};
$<HTMLButtonElement>("button", player).onclick = () => player.close();

/* Contact details --------------------------------------------------------- */

const copyButton = $<HTMLButtonElement>("#copy-email");
copyButton.onclick = async () => {
  try {
    await navigator.clipboard.writeText("artpriyans@gmail.com");
    copyButton.textContent = "Copied";
  } catch {
    copyButton.textContent = "Copy failed";
  }
  setTimeout(() => (copyButton.textContent = "Copy email"), 2000);
};

const clock = () => {
  const now = new Date().toLocaleTimeString("en-US", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
  $("#clock").textContent = `${now} in `;
};
clock();
setInterval(clock, 30_000);

/* Scroll → camera --------------------------------------------------------- */

const lenis = new Lenis({ lerp: calm ? 1 : 0.09, });
const shots = [...document.querySelectorAll<HTMLElement>("[data-shot]")];
const copies = shots.map((s) => $<HTMLElement>(".copy", s));
const links = [...document.querySelectorAll<HTMLAnchorElement>(".dock a")];
const lit = $<HTMLElement>(".dock .lit");
const groups = links.map((a) => $<HTMLElement>(a.hash));
const leader = $<SVGSVGElement>("#leader");

let tops: number[] = [];
let groupTops: number[] = [];
const stage = $<HTMLCanvasElement>("#stage");
let vh = stage.clientHeight || innerHeight; // the canvas keeps its height when a phone's address bar moves
function measure() {
  vh = stage.clientHeight || innerHeight;
  const top = (el: Element) => el.getBoundingClientRect().top + scrollY;
  const end = document.documentElement.scrollHeight;
  tops = [...shots.map(top), end];
  groupTops = [...groups.map(top), end - vh];
}
new ResizeObserver(measure).observe(document.body);
addEventListener("resize", measure);

/* Direct links: nearby sections scroll, far ones are a straight cut through black. */
const cut = $<HTMLElement>("#cut");
function go(target: HTMLElement) {
  const top = target.getBoundingClientRect().top + scrollY;
  const jump = () => lenis.scrollTo(top, { immediate: true, force: true });
  if (calm) return jump();
  if (Math.abs(top - scrollY) < vh * 1.5) return lenis.scrollTo(top, { duration: 1.1 });
  cut.classList.add("shut");
  setTimeout(() => {
    jump();
    setTimeout(() => cut.classList.remove("shut"), 120); // one beat for the new scene to settle
  }, 250);
}
addEventListener("click", (e) => {
  const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
  if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const target = $<HTMLElement>(link.hash);
  e.preventDefault();
  history.replaceState(null, "", link.hash);
  go(target);
  if (link.classList.contains("skip")) {
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
});

/* Liquid glass: light bends where the bar's edge curves. Only Chromium can bend what is behind
   an element; everywhere else the bar stays frosted. */
const dock = $<HTMLElement>(".dock");
function bendGlass() {
  const w = dock.offsetWidth, h = dock.offsetHeight, rim = h * 0.42, r = h / 2;
  const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const c = canvas.getContext("2d")!;
  const map = c.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const cx = Math.min(Math.max(x + 0.5, r), w - r); // nearest point on the pill's spine
      const dx = x + 0.5 - cx, dy = y + 0.5 - r, d = Math.hypot(dx, dy) || 1;
      const push = clamp((d - (r - rim)) / rim) ** 2;
      map.data.set([128 - (dx / d) * push * 127, 128 - (dy / d) * push * 127, 128, 255], (y * w + x) * 4);
    }
  c.putImageData(map, 0, 0);
  const image = $("#glass feImage");
  image.setAttribute("href", canvas.toDataURL());
  image.setAttribute("width", String(w));
  image.setAttribute("height", String(h));
  dock.classList.add("bends");
}
if ("userAgentData" in navigator) new ResizeObserver(bendGlass).observe(dock);

/** Which shot is pinned, how far through its hold, and how far into the move to the next one. */
function locate(y: number) {
  let i = shots.length - 1;
  while (i > 0 && y < tops[i]) i--;
  const hold = Math.max(1, tops[i + 1] - tops[i] - vh);
  return {
    i,
    hold: clamp((y - tops[i]) / hold),
    move: i === shots.length - 1 ? 0 : clamp((y - tops[i] - hold) / vh),
  };
}

let world: World | undefined;
let opened = calm ? 1 : 0;
let last = performance.now();

function updatePanels(at: ReturnType<typeof locate>) {
  copies.forEach((copy, n) => {
    if (!copy) return;
    const enter = n === 0 ? opened : n <= at.i ? 1 : n === at.i + 1 ? smooth(0.5, 0.98, at.move) : 0;
    const leave = n === at.i ? smooth(0, 0.45, at.move) : n < at.i ? 1 : 0;
    copy.style.setProperty("--in", enter.toFixed(3));
    copy.style.setProperty("--out", leave.toFixed(3));
    copy.style.visibility = enter * (1 - leave) < 0.01 ? "hidden" : "visible";
  });
  links.forEach((a, n) => {
    const p = clamp((lenis.animatedScroll - groupTops[n]) / (groupTops[n + 1] - groupTops[n]));
    const here = lenis.animatedScroll >= groupTops[n] - 2 && (n === links.length - 1 || lenis.animatedScroll < groupTops[n + 1] - 2);
    if (!here) return a.removeAttribute("aria-current");
    a.setAttribute("aria-current", "true");
    lit.style.setProperty("--p", p.toFixed(3));
    lit.style.setProperty("--at", `${a.offsetLeft}px`);
    lit.style.setProperty("--w", `${a.offsetWidth}px`);
  });
}

/** Thin line from the part of the lens being described to its label. */
function updateLeader(at: ReturnType<typeof locate>) {
  const n = at.move > 0.5 ? at.i + 1 : at.i;
  const name = shots[n]?.dataset.anchor;
  const point = name && world?.project(name);
  if (!point) {
    leader.style.opacity = "0";
    return;
  }
  const label = $(".part", shots[n]).getBoundingClientRect();
  const y = label.top + label.height / 2;
  const x = label.right + 12;
  leader.style.opacity = String(n > at.i ? smooth(0.8, 1, at.move) : 1 - smooth(0, 0.2, at.move));
  $("path", leader).setAttribute("d", `M${x} ${y}H${Math.max(x + 16, point.x - Math.abs(point.y - y) * 0.35)}L${point.x} ${point.y}`);
  $("circle", leader).setAttribute("cx", String(point.x));
  $("circle", leader).setAttribute("cy", String(point.y));
}

function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  lenis.raf(now);
  if (opened < 1 && (world || document.body.classList.contains("no-gl"))) opened = Math.min(1, opened + dt / 1.8);
  const at = locate(lenis.animatedScroll);
  updatePanels(at);
  updateTools(lenis.animatedScroll);
  if (!world) return;
  world.render(at.i, at.hold, at.move, smooth(0, 1, opened), dt);
  updateLeader(at);
  $("#readout").textContent = world.readout();
}

/* Boot -------------------------------------------------------------------- */

measure();
requestAnimationFrame(frame);

// A browser builds its code for drawing photos on first use, a visible stall.
// Spend that now, unseen, instead of in the middle of a scroll.
const warm = document.createElement("div");
warm.className = "warm";
for (const film of films.slice(0, 3)) {
  const box = document.createElement("span");
  box.className = "still";
  box.style.setProperty("--r", String(ratio(film)));
  const photo = still(film);
  photo.loading = "eager";
  box.append(photo);
  warm.append(box);
}
document.body.append(warm);
setTimeout(() => warm.remove(), 8000);

(async () => {
  try {
    // The lens engraving is drawn with the page font, so give it a moment to arrive.
    await Promise.race([document.fonts.load("600 40px Archivo"), new Promise((r) => setTimeout(r, 2500))]);
    const { createWorld } = await import("./world");
    world = createWorld($<HTMLCanvasElement>("#stage"), films, calm);
  } catch (err) {
    console.error("3D scene unavailable, showing the plain page", err);
    document.body.classList.add("no-gl");
    measure();
  }
  // Old gallery links (/myworks) and deep links land on the right section.
  const target = /\/myworks\/?$/.test(location.pathname) ? "#films" : location.hash;
  if (target && document.querySelector(target)) lenis.scrollTo(target, { immediate: true, force: true });
})();

addEventListener("pointermove", (e) => {
  world?.point(e.clientX / innerWidth, e.clientY / innerHeight);
  document.body.style.cursor = (e.target as Element).closest?.(".shot") && world?.pick() ? "pointer" : "";
});
addEventListener("click", (e) => {
  if (!(e.target as Element).closest?.(".shot") || (e.target as Element).closest("a, button")) return;
  world?.point(e.clientX / innerWidth, e.clientY / innerHeight);
  const film = world?.pick();
  if (film) play(film);
});

// The analytics endpoints only exist on Vercel.
if (import.meta.env.PROD && !location.hostname.endsWith("github.io")) {
  import("@vercel/analytics").then((m) => m.inject());
  import("@vercel/speed-insights").then((m) => m.injectSpeedInsights());
}

// Visitor counts: Cloudflare Web Analytics, no cookies. These codes are public; each address has its own.
const counter = {
  "rajath-hk.github.io": "f6b1d045cd414f58a66d323e267fc6d0",
  "priyanshu-dandapath.vercel.app": "f01714f44b41446188263d24dc49ff65",
}[location.hostname];
if (counter) {
  const beacon = document.createElement("script");
  beacon.type = "module";
  beacon.src = "https://static.cloudflareinsights.com/beacon.min.js";
  beacon.dataset.cfBeacon = JSON.stringify({ token: counter, spa: false }); // menu jumps are not new page views
  document.body.append(beacon);
}
