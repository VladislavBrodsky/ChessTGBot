import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const designDir = path.resolve(root, "../design-system/website");
const tokensPath = path.join(designDir, "tokens.json");
const outputPath = path.join(designDir, "tokens.generated.css");

const raw = JSON.parse(await fs.readFile(tokensPath, "utf8"));

const lines = [
  "/* GENERATED FROM design-system/website/tokens.json — DO NOT HAND-EDIT.",
  "   Run `npm run tokens` inside website/ after modifying tokens.json. */",
  ":root {",
];

for (const [name, entry] of Object.entries(raw.color)) {
  lines.push(`  --ds-color-${name}: ${entry.$value};`);
}
for (const [name, entry] of Object.entries(raw.radius)) {
  lines.push(`  --ds-radius-${name}: ${entry.$value};`);
}
for (const [name, entry] of Object.entries(raw.control)) {
  lines.push(`  --ds-control-${name}: ${entry.$value};`);
}
for (const [name, entry] of Object.entries(raw.motion)) {
  lines.push(`  --ds-${name}: ${entry.$value};`);
}
for (const [name, entry] of Object.entries(raw.typography)) {
  const v = entry.$value;
  lines.push(`  --ds-type-${name}-size: ${v.fontSize};`);
  lines.push(`  --ds-type-${name}-leading: ${v.lineHeight};`);
  lines.push(`  --ds-type-${name}-weight: ${v.fontWeight};`);
  lines.push(`  --ds-type-${name}-tracking: ${v.letterSpacing};`);
}

lines.push("}", "");
const generated = lines.join("\n");

if (process.argv.includes("--check")) {
  let existing = "";
  try {
    existing = await fs.readFile(outputPath, "utf8");
  } catch {
    console.error("Missing design-system/website/tokens.generated.css — run `npm run tokens`");
    process.exit(1);
  }
  if (existing !== generated) {
    console.error("design-system/website/tokens.generated.css is out of date with tokens.json — run `npm run tokens`");
    process.exit(1);
  }
  console.log("Website tokens.generated.css matches tokens.json");
} else {
  await fs.writeFile(outputPath, generated, "utf8");
  console.log(`Generated ${path.relative(root, outputPath)} (${lines.length} lines)`);
}
