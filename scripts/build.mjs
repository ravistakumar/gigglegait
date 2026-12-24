// Joins the source modules into one HTML file that works offline, and refreshes the agent skill.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GUIDE, EXAMPLE } from "../src/core/prompt.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const ORDER = ["gerald", "sausage", "monday", "noodle", "hop"];
const virtual = { "src/web/examples.js": `export const EXAMPLES = {${ORDER.filter((k) => fs.existsSync(path.join(root, `examples/${k}.json`))).map((k) => `${JSON.stringify(k)}: ${JSON.stringify(JSON.parse(read(`examples/${k}.json`)))}`).join(",\n")}};` };

// Every module becomes a function that returns its exports, so names never clash.
function bundle(entry) {
  const ids = new Map(), out = [];
  const visit = (file) => {
    if (ids.has(file)) return ids.get(file);
    const id = `m${ids.size}`; ids.set(file, id);
    const names = [];
    let code = (virtual[file] ?? read(file)).replace(/^import\s*\{([^}]*)\}\s*from\s*"([^"]+)";?[ \t]*$/gm, (_, list, from) =>
      `const {${list.replace(/\s+as\s+/g, ": ")}} = ${visit(path.posix.join(path.posix.dirname(file), from))};`);
    if (/^import /m.test(code)) throw new Error(`unsupported import in ${file}`);
    code = code.replace(/^export\s+(const|let|class|async function|function\*?)\s+([\w$]+)/gm, (_, kind, name) => { names.push(name); return `${kind} ${name}`; });
    if (/^export\s+let /m.test(virtual[file] ?? read(file))) throw new Error(`"export let" would be frozen at its first value in ${file}`);
    if (/^export /m.test(code) || /^(const|let) [\w$]+ = [^;{(\n]*, [\w$]+ = /m.test(code.split("\n").filter((l) => names.some((n) => l.startsWith(`const ${n} =`))).join("\n"))) throw new Error(`unsupported export in ${file}`);
    out.push(`// ${file}\nconst ${id} = await (async () => {\n${code}\nreturn { ${names.join(", ")} };\n})();`);
    return id;
  };
  visit(entry);
  return out.join("\n");
}

const script = bundle("src/web/app.js").replace(/<\/script/gi, "<\\/script");
const html = read("src/web/index.html").replace("/*STYLE*/", () => read("src/web/style.css")).replace("/*SCRIPT*/", () => script);
const skill = `---
name: gigglegait
description: Design a made-up creature that teaches itself to walk with real physics, shown as a short nature documentary. Use when someone asks for a funny creature, a silly animal, a creature based on a person or pet, a walking or evolution simulation, or a creature race. Measures how far it really gets.
license: MIT
---

# gigglegait

You describe the creature's body as a small JSON recipe. The gigglegait program lets it practise 1,600 times and measures how far it gets. Never claim how a creature walks before the program has told you.

## Steps

1. Write the recipe to a file such as \`creature.json\`, following the guide below.
2. Run \`node <gigglegait folder>/bin/gigglegait.mjs make creature.json\`. The gigglegait folder is two levels above this file. Learning takes a few seconds.
3. If the creature gets nowhere, it says why. Change the body and run it again.
4. Tell the user how far it got and what its walk is called, and give them the HTML page. It opens in any browser, also without internet.

## Recipe guide

${GUIDE}

## Example

\`\`\`json
${EXAMPLE}
\`\`\`
`;
const front = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>gigglegait: describe a creature and watch it teach itself to walk</title>
<meta property="og:title" content="This creature taught itself to walk">
<meta property="og:description" content="Watch it, then make one that beats it. Free, no account, works with any chatbot.">
<meta property="og:type" content="website">
<meta property="og:image" content="https://ravistakumar.github.io/gigglegait/docs/page.png">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace("gigglegait.html" + location.hash)</script>
<a href="gigglegait.html">Open gigglegait</a>
</html>
`;
const files = { "gigglegait.html": html, "index.html": front, "skills/gigglegait/SKILL.md": skill };
let stale = 0;
for (const [f, body] of Object.entries(files)) {
  const old = fs.existsSync(path.join(root, f)) ? read(f) : null;
  if (process.argv.includes("--check")) { if (old !== body) { console.error(`${f} is out of date. Run: npm run build`); stale = 1; } }
  else { fs.writeFileSync(path.join(root, f), body); console.log(`${f}  ${(body.length / 1024).toFixed(0)} KB`); }
}
process.exitCode = stale;
