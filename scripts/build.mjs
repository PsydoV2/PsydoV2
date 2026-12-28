// Draws every image in assets/ for the profile README.
//
//   npm i --no-save opentype.js@1 wawoff2 sharp @fontsource/ysabeau
//   node scripts/build.mjs
//
// Text is converted to outlines, because an SVG inside a README cannot load fonts.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import opentype from "opentype.js";
import sharp from "sharp";
import wawoff2 from "wawoff2";

const require = createRequire(import.meta.url);
const root = new URL("..", import.meta.url);
const shapes = JSON.parse(readFileSync(new URL("scripts/shapes.json", root)));
mkdirSync(new URL("assets", root), { recursive: true });

const LUNA = "#cfe8b4";
const WINE = "#3b0d22";

const PROJECTS = [
  ["lazysentry", "LazySentry", "Security dashboard", "Watches your repos for CVEs, stale packages and leaked secrets.", "#bfa8f7", WINE],
  ["tailgrain", "Tailgrain", "Self-hosted log viewer", "Mount a folder, start one container, search in the browser.", "#f49a63", WINE],
  ["scsconfigstudio", "SCS Config Studio", "Desktop app for ETS2 and ATS", "Tunes the settings the game menu hides.", "#28333c", "#ffc13d"],
  ["outfitstudio", "Outfit Studio", "Desktop app", "An AI puts together outfits from the clothes you already own.", "#efe8da", "#1f5145"],
  ["grimix", "Grimix", "On-device AI captcha", "Pull a face to prove you are human. No frame leaves your device.", "#38277f", "#e4f4d2"],
  ["skribblex", "SkribbleX", "Discord activity", "Drawing and guessing with friends, built from scratch.", "#ffd52e", WINE],
  ["geobingo", "GeoBingo Go", "Multiplayer game", "Teams race outside to photograph a shared bingo board.", "#4549c9", "#e4f4d2"],
  ["arcadearena", "Arcade Arena", "Browser games", "A neon arcade hall with twelve cabinets and high scores.", "#ff94d4", WINE],
  ["calmbreach", "CalmBreach", "Singleplayer shooter", "A relaxed tactical shooter with lo-fi beats, made in Unity.", "#1d5f52", "#e4f4d2"],
  ["bellwork", "Bellwork", "Kettlebell workouts", "Plan a session, press start and follow the animated figure.", "#ff6a2b", "#0d0e10"],
  ["roadbook", "Roadbook Nav", "Offline navigation", "A bare-minimum motorcycle display that needs no signal.", "#d3f24a", WINE],
  ["beerhunter", "BeerHunter", "Location-based app", "Find out which shelf your craft beer is on.", "#f0b647", "#3b0d22"],
  ["apish", "Apish", "Terminal API client", "Build a request, send it, read the response, all in the shell.", "#5b21b6", "#fcd34d"],
];

// ---------------------------------------------------------------- type

const font = async (weight) => {
  const file = require.resolve(`@fontsource/ysabeau/files/ysabeau-latin-${weight}-normal.woff2`);
  const ttf = Buffer.from(await wawoff2.decompress(readFileSync(file)));
  return opentype.parse(ttf.buffer.slice(ttf.byteOffset, ttf.byteOffset + ttf.length));
};
const bold = await font(800);
const medium = await font(600);
const width = (f, s, size, track = 0) => f.getAdvanceWidth(s, size, { letterSpacing: track });
const text = (f, s, x, y, size, track = 0) =>
  `<path d="${f.getPath(s, x, y, size, { letterSpacing: track }).toPathData(1)}"/>`;

function wrap(f, s, size, max) {
  const lines = [""];
  for (const word of s.split(" ")) {
    const next = `${lines.at(-1)} ${word}`.trim();
    if (width(f, next, size) <= max) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  return lines;
}

// ---------------------------------------------------------------- scales

// One wing scale: a round lower edge, and an upper edge cut by the two scales
// lying on top of it, so that the shape tiles without gaps.
const P = 10;
const S = 8;
const B = 7.2;
const h = P / 2;
const SCALE = `M${-h} 0A${h} ${B} 0 0 0 ${h} 0V${B - S}A${h} ${B} 0 0 1 0 ${-S}A${h} ${B} 0 0 1 ${-h} ${B - S}Z`;

// Scales that turn are paths of their own: the box of a <use> ignores its x and
// y, so it could not be hinged at its root.
const n = (v) => +v.toFixed(1);
const scaleAt = (x, y) =>
  `<path d="M${x - h} ${y}a${h} ${B} 0 0 0 ${P} 0v${n(B - S)}a${h} ${B} 0 0 1-${h}-${B}a${h} ${B} 0 0 1-${h} ${B}z"/>`;

/** Shading laid over flat colour; it gives every scale its relief. */
const relief = (dark, rim) => `
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stop-color="#1a0410" stop-opacity="${dark}"/><stop offset=".75" stop-color="#1a0410" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="${rim}"/></linearGradient>
<path id="r" d="${SCALE}" fill="url(#g)"/>
<pattern id="p" width="${P}" height="${S * 2}" patternUnits="userSpaceOnUse">${[
  [0, 0], [P, 0], [h, S], [0, S * 2], [P, S * 2], [h, S * 3], [h, -S],
].map(([x, y]) => `<use href="#r" x="${x}" y="${y}"/>`).join("")}</pattern>`;

let seed = 7;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---------------------------------------------------------------- hero

const W = 1200;
const H = 510;

async function sampler(body) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%"/><g fill="#fff" fill-rule="evenodd">${body}</g></svg>`;
  const { data, info } = await sharp(Buffer.from(svg)).greyscale().blur(1.6).raw().toBuffer({ resolveWithObject: true });
  return (x, y) =>
    data[(Math.min(H - 1, Math.max(0, Math.round(y))) * W + Math.min(W - 1, Math.max(0, Math.round(x)))) * info.channels] > 127;
}

async function hero(ground, ink, shades, dark, rim) {
  seed = 7;
  const inWord = await sampler(shapes.word.map((g) => `<path d="${g.d}" transform="translate(${g.x} ${g.y})"/>`).join(""));
  const wings = [1, -1].map((s) => `<path d="${shapes.wing}" transform="scale(${s} 1)"/>`).join("");
  const inMoth = await sampler(`<g transform="translate(${W / 2} 108) scale(2.55)">${wings}</g>`);

  // on: only in the word, off: only in the moth, stay: in both
  const groups = new Map();
  const add = (key, x, y) => groups.set(key, [...(groups.get(key) ?? []), scaleAt(x, y)]);
  for (let r = 0; r * S < H + S; r++)
    for (let x = r % 2 ? h : 0; x <= W; x += P) {
      const y = r * S;
      const word = inWord(x, y);
      const moth = inMoth(x, y);
      if (!word && !moth) continue;
      const shade = Math.floor(rnd() * shades.length);
      const delay = 1.3 + (Math.abs(x - W / 2) / W) * 2.4 + rnd() * 0.5;
      add(word && moth ? `stay|${shade}|0` : `${word ? "on" : "off"}|${shade}|${(Math.round(delay * 12) / 12).toFixed(2)}`, x, y);
    }
  const scales = [...groups].map(([key, uses]) => {
    const [kind, shade, delay] = key.split("|");
    return `<g class="${kind} c${shade}"${kind === "stay" ? "" : ` style="--d:${delay}s"`}>${uses.join("")}</g>`;
  });

  // a few ground scales in slightly different tones, so the surface is not flat
  const tones = Array.from({ length: 70 }, () => {
    const r = Math.floor(rnd() * 12);
    const x = Math.floor(rnd() * 20) * P + (r % 2 ? h : 0);
    return `<use href="#s" x="${x}" y="${r * S}" fill="${rnd() > 0.5 ? "#fff" : "#000"}" opacity="${(0.02 + rnd() * 0.05).toFixed(2)}"/>`;
  }).join("");

  const role = "Software developer, UI first";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Sebastian Falter, ${role.toLowerCase()}">
<style>
${shades.map((c, i) => `.c${i}{--i:${c}}`).join("")}
.on,.stay{fill:var(--i)}
.off{visibility:hidden}
.on path,.off path{transform-box:fill-box;transform-origin:50% 0}
@keyframes on{0%,49%{fill:#f7d76800}50%{fill:#f7d768}60%,100%{fill:var(--i)}}
@keyframes off{0%{fill:var(--i);visibility:visible}45%{fill:var(--i)}50%{fill:#f28599}62%,100%{fill:#f2859900;visibility:visible}}
@keyframes flip{0%,100%{transform:none}50%{transform:scaleY(.12)}}
.on{animation:on .7s var(--d) both}
.off{animation:off .7s var(--d) backwards}
.on path,.off path{animation:flip .7s var(--d) ease-in-out}
@media (prefers-reduced-motion:reduce){g,path{animation:none!important}}
</style>
<defs>${relief(dark, rim)}
<path id="s" d="${SCALE}"/>
<pattern id="t" width="${P * 20}" height="${S * 12}" patternUnits="userSpaceOnUse">${tones}</pattern>
<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset=".74" stop-color="#fff"/><stop offset=".86" stop-color="#fff" stop-opacity=".25"/></linearGradient>
<mask id="m"><rect width="${W}" height="${H}" fill="url(#f)"/></mask>
<radialGradient id="a" cx=".12" cy="0" r=".7"><stop stop-color="#f7d768" stop-opacity=".28"/><stop offset="1" stop-color="#f7d768" stop-opacity="0"/></radialGradient>
<radialGradient id="b" cx=".95" cy=".9" r=".7"><stop stop-color="#f28599" stop-opacity=".12"/><stop offset="1" stop-color="#f28599" stop-opacity="0"/></radialGradient>
<clipPath id="k"><rect width="${W}" height="${H}" rx="28"/></clipPath></defs>
<g clip-path="url(#k)"><rect width="${W}" height="${H}" fill="${ground}"/><rect width="${W}" height="${H}" fill="url(#a)"/><rect width="${W}" height="${H}" fill="url(#b)"/>
<g mask="url(#m)"><rect width="${W}" height="${H}" fill="url(#t)"/></g>
${scales.join("\n")}
<g mask="url(#m)"><rect width="${W}" height="${H}" fill="url(#p)"/></g>
<g fill="${ink}">${text(bold, "Sebastian Falter", 48, 470, 38)}${text(medium, role, W - 48 - width(medium, role, 38), 470, 38)}</g></g></svg>
`;
}

// ---------------------------------------------------------------- cards, links

function card(title, kind, line, bg, fg) {
  const w = 600;
  const ht = 270;
  const lines = wrap(medium, line, 29, w - 72);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${ht}" role="img" aria-label="${title}: ${line}">
<defs>${relief(0.3, 0.16)}
<linearGradient id="f" x1=".45" y1="1" x2="1" y2="0"><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
<mask id="m"><rect width="${w}" height="${ht}" fill="url(#f)"/></mask><clipPath id="k"><rect width="${w}" height="${ht}" rx="24"/></clipPath></defs>
<g clip-path="url(#k)"><rect width="${w}" height="${ht}" fill="${bg}"/><g mask="url(#m)"><rect width="${w}" height="${ht}" fill="url(#p)"/></g>
<g fill="${fg}">${text(medium, kind, 36, 56, 27)}${text(bold, title, 34, 160, 66, -0.02)}${lines
    .map((l, i) => text(medium, l, 36, 214 + i * 32, 29))
    .join("")}</g></g></svg>
`;
}

/** The empty seat at the end of the grid: an outline only, waiting for a project. */
function blank(title, kind, line, fg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 270" role="img" aria-label="${title}: ${line}">
<rect x="3" y="3" width="594" height="264" rx="22" fill="${fg}" fill-opacity=".06" stroke="${fg}" stroke-opacity=".55" stroke-width="3" stroke-dasharray="14 11" stroke-linecap="round"/>
<g fill="${fg}">${text(medium, kind, 36, 56, 27)}${text(bold, title, 34, 160, 66, -0.02)}${text(medium, line, 36, 214, 29)}</g></svg>
`;
}

function pill(label, bg, fg) {
  const w = Math.round(width(bold, label, 26) + 56);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 0.72}" height="${56 * 0.72}" viewBox="0 0 ${w} 56" role="img" aria-label="${label}"><path d="M10 0H${w - 28}A28 28 0 0 1 ${w - 28} 56H10A10 10 0 0 1 0 46V10A10 10 0 0 1 10 0Z" fill="${bg}"/><g fill="${fg}">${text(bold, label, 24, 37, 26)}</g></svg>
`;
}

const save = (name, svg) => writeFileSync(new URL(`assets/${name}.svg`, root), svg);

save("hero-light", await hero(LUNA, WINE, [WINE, "#45122a", "#330a1d"], 0.2, 0.3));
save("hero-dark", await hero(WINE, LUNA, [LUNA, "#d8eec1", "#c3dfa6"], 0.42, 0.1));
for (const [slug, ...rest] of PROJECTS) save(`project-${slug}`, card(...rest));
save("project-next-light", blank("Coming soon", "Next project", "Still in its cocoon.", WINE));
save("project-next-dark", blank("Coming soon", "Next project", "Still in its cocoon.", LUNA));
for (const [slug, label] of [["web", "sfalter.de"], ["linkedin", "LinkedIn"], ["instagram", "Instagram"]]) {
  save(`link-${slug}-light`, pill(label, WINE, LUNA));
  save(`link-${slug}-dark`, pill(label, LUNA, WINE));
}
