// matcha-latte-20261217 — writes the entry text to the output directory.
//
// The entry is a short iced matcha latte recipe in grams. This program
// embeds the text, validates it against the competition gate (UTF-8
// text of 1 to 500 characters, not only whitespace, with the four
// required gram quantities present), then writes it to
// $MAKEFUN_OUTPUT_DIR/entry.txt (default /output) and proves the
// written file is byte-identical via SHA-256.
//
// Node 22 standard library only; no network access. All paths are
// resolved from this module's own URL, never from process.cwd().

import { createHash } from "node:crypto";
import {
  access,
  constants,
  mkdir,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ENTRY_FILENAME = "entry.txt";
const MIN_CHARS = 1;
const MAX_CHARS = 500;

// The recipe text, exactly as it will be written. Ratios: 3 g matcha
// (iced drinks need more than the 2 g hot standard because melting
// ice dilutes), 40 g water at 75-80°C (hotter turns matcha bitter),
// 180 g cold milk, 8 g sweetener, 120 g ice.
const RECIPE = `Iced Matcha Latte (1 glass)
3 g ceremonial matcha
40 g water at 75-80°C
180 g cold milk
8 g honey or simple syrup
120 g ice

1. Sift matcha into a bowl, add water, and whisk fast in a zigzag for 20 seconds until smooth and foamy. Stir in the honey.
2. Fill a glass with ice, then pour in the cold milk.
3. Pour matcha slowly over the ice so it layers green on top. Stir once before drinking.
Tip: use 75-80°C water, never boiling; above 80°C matcha turns bitter.`;

// Gram quantities the recipe must state, one per required ingredient.
const REQUIRED_QUANTITIES = [
  "3 g ceremonial matcha",
  "40 g water",
  "180 g cold milk",
  "8 g honey",
  "120 g ice",
];

// Method phrases the entry is judged on: sifting and whisking the
// matcha, layering it over the milk, and the temperature tip. If an
// edit ever dropped one of these, the program fails loudly instead
// of quietly shipping a weaker recipe.
const REQUIRED_PHRASES = [
  "Sift matcha",
  "whisk fast in a zigzag",
  "layers green on top",
  "75-80°C",
  "never boiling",
];

function fail(message: string): never {
  console.error(`matcha-latte: ${message}`);
  process.exit(1);
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

// Count Unicode code points, which is how the gate's character limit
// reads; String.length would count UTF-16 units instead.
function charCount(text: string): number {
  return [...text].length;
}

function validateRecipe(text: string): void {
  const chars = charCount(text);
  if (chars < MIN_CHARS || chars > MAX_CHARS) {
    fail(`recipe is ${chars} characters; gate allows ${MIN_CHARS}-${MAX_CHARS}`);
  }
  if (text.trim().length === 0) {
    fail("recipe is only whitespace");
  }
  for (const quantity of REQUIRED_QUANTITIES) {
    if (!text.includes(quantity)) {
      fail(`recipe is missing required quantity "${quantity}"`);
    }
  }
  for (const phrase of REQUIRED_PHRASES) {
    if (!text.includes(phrase)) {
      fail(`recipe is missing required method phrase "${phrase}"`);
    }
  }
  // Order matters for a layered drink: the whisking step must come
  // before the layering step, or the instructions read backwards.
  if (text.indexOf("whisk") > text.indexOf("layers")) {
    fail("recipe layers before it whisks; step order is wrong");
  }
  // The text must survive a UTF-8 round trip unchanged, so what the
  // gate decodes is exactly what was validated here.
  const decoded = new TextDecoder("utf-8", { fatal: true }).decode(
    Buffer.from(text, "utf8"),
  );
  if (decoded !== text) {
    fail("recipe does not round-trip through UTF-8");
  }
}

async function main(): Promise<void> {
  const programDir = dirname(fileURLToPath(import.meta.url));
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const outputPath = join(outputDir, ENTRY_FILENAME);

  validateRecipe(RECIPE);
  const bytes = Buffer.from(RECIPE, "utf8");
  const digest = sha256(bytes);

  // Safety guard: the clear-and-write below empties the output
  // directory. If MAKEFUN_OUTPUT_DIR ever pointed at (or above) the
  // directory holding this program, that clear would delete main.ts
  // itself before the write. Refuse to run rather than destroy it.
  const resolvedOutputDir = resolve(outputDir);
  if (
    resolvedOutputDir === programDir ||
    programDir.startsWith(resolvedOutputDir + sep)
  ) {
    fail(
      `output directory ${outputDir} contains this program; ` +
        `refusing to clear it`,
    );
  }

  // Prepare the output directory. The directory itself must survive
  // (the grader may mount it with a read-only parent), so only its
  // contents are removed, never the directory.
  await mkdir(outputDir, { recursive: true });
  try {
    await access(outputDir, constants.W_OK);
  } catch {
    fail(`output directory ${outputDir} is not writable`);
  }
  for (const name of await readdir(outputDir)) {
    await rm(join(outputDir, name), { recursive: true, force: true });
  }

  await writeFile(outputPath, bytes);

  // Read back and verify: the file on disk must be byte-identical to
  // the validated text, with a matching SHA-256.
  const written = await readFile(outputPath);
  if (!written.equals(bytes) || sha256(written) !== digest) {
    fail("written entry.txt does not match the recipe byte-for-byte");
  }
  // Re-run the gate checks on the file as written, not just on the
  // embedded string, so a bad write cannot slip past.
  validateRecipe(written.toString("utf8"));

  const info = await stat(outputPath);
  if (info.size !== bytes.length) {
    fail(`written entry.txt is ${info.size} bytes; expected ${bytes.length}`);
  }
  console.log(
    `matcha-latte: wrote ${outputPath} (${charCount(RECIPE)} characters, ` +
      `${bytes.length} bytes, sha256 ${digest})`,
  );
}

await main();
