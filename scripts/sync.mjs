/**
 * Copies the real components of the Meløya app and meloya.no into sources/, together with the files they import.
 * Run it again after changing either project:  npm run sync -- <app folder> <website folder>
 */
import fs from "node:fs";
import path from "node:path";

const [appDir = "../meloyapp", webDir = "../meloyadotno/meloyadotno"] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, "..");
const exts = ["", ".tsx", ".ts", ".js", ".jsx", "/index.tsx", "/index.ts"];
const platform = [".web.tsx", ".web.ts", ".ios.tsx", ".ios.ts", ".android.tsx", ".android.ts"];

const walk = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])) : []);
const isFile = (p) => fs.existsSync(p) && fs.statSync(p).isFile();

/** Personal e-mail addresses become an example address. */
const scrub = (code) => code.replace(/[A-Za-z0-9._%+-]+@(gmail|hotmail|outlook|icloud|live|yahoo|online)\.[a-z]+/g, "post@example.no");

function sync(name, from, roots) {
  const src = path.resolve(root, from);
  const out = path.join(root, "sources", name);
  fs.rmSync(out, { recursive: true, force: true });
  const queue = roots.flatMap((r) => walk(path.join(src, r))).filter((f) => /\.tsx?$/.test(f));
  const seen = new Set();
  const missing = new Set();
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    if (!/\.(tsx?|jsx?|mjs|css)$/.test(file)) continue;
    const code = fs.readFileSync(file, "utf8");
    for (const [, spec] of code.matchAll(/(?:from\s+|import\s*\(\s*|require\s*\(\s*|^import\s+)["']((?:\.|@\/)[^"']*)["']/gm)) {
      const base = spec.startsWith("@/") ? path.join(src, spec.slice(2)) : path.resolve(path.dirname(file), spec);
      const hits = [...exts, ...platform].map((e) => base + e).filter(isFile);
      if (!base.startsWith(src + path.sep)) missing.add(spec);
      else if (hits.length) queue.push(...hits);
      else missing.add(spec);
    }
  }
  for (const file of seen) {
    // Project config and photographs stay out of this public repository; Storybook has stand-ins for them.
    if (/\.(json|jpe?g|heic)$/i.test(file)) continue;
    const to = path.join(out, path.relative(src, file));
    fs.mkdirSync(path.dirname(to), { recursive: true });
    if (/\.(tsx?|jsx?)$/.test(file)) fs.writeFileSync(to, scrub(fs.readFileSync(file, "utf8")));
    else fs.copyFileSync(file, to);
  }
  console.log(`${name}: ${seen.size} files${missing.size ? `, unresolved: ${[...missing].join(", ")}` : ""}`);
}

sync("app", appDir, ["components"]);
sync("web", webDir, ["components", "design-system"]);

// The website's own Tailwind settings, global styles and drawings it shows.
const web = path.resolve(root, webDir);
for (const f of ["tailwind.config.ts", "app/globals.css"]) fs.cpSync(path.join(web, f), path.join(root, "sources/web", f));
for (const f of ["logo/oya.png", "logo/mountain.png", "oyvind-white.svg", "oyvind.svg", "boaticon.png", "info_icon.svg", "map_icon.svg", "reactions", "masks"]) {
  if (fs.existsSync(path.join(web, "public", f))) fs.cpSync(path.join(web, "public", f), path.join(root, "mocks/public", f), { recursive: true });
}

// The reaction faces are likenesses of real people and the boats are photographs, so neither is published: plain drawings take their place.
const standIns = path.join(root, "mocks/stand-ins");
for (const file of [...walk(path.join(root, "sources")), ...walk(path.join(root, "mocks/public"))]) {
  if (!file.endsWith(".png")) continue;
  const name = path.basename(file);
  const boat = { "skarstind.png": "skarstind.png", "fast-boat.png": "skarstind.png", "meloytind.png": "meloytind.png", "ferry.png": "meloytind.png" }[name];
  if (path.basename(path.dirname(file)) === "reactions") fs.copyFileSync(path.join(standIns, "reactions", name), file);
  else if (boat) fs.copyFileSync(path.join(standIns, "boats", boat), file);
}
