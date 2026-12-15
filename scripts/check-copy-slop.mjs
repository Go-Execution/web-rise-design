import fs from "node:fs";
import path from "node:path";

const TARGET_DIR = path.resolve(process.cwd(), "src/data");

const BANNED_SLOP_PATTERNS = [
  /\belevate\b/i,
  /\bseamless(?:ly)?\b/i,
  /\bunleash\b/i,
  /\bnext-gen(?:eration)?\b/i,
  /\bcutting-edge\b/i,
  /\brevolutioniz(?:e|ing)\b/i,
  /\bdelve\b/i,
  /\btapestry\b/i,
  /\bleverag(?:e|ing)\b/i,
  /\bsynergy\b/i,
  /\bgame-changer\b/i,
  /\bacme\b/i,
  /\bsmartflow\b/i,
  /\bjohn doe\b/i,
  /\bjane doe\b/i,
];

const EMOJI_REGEX =
  /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}]/u;

function walkFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (/\.(ts|tsx|md)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

let violations = 0;

for (const file of walkFiles(TARGET_DIR)) {
  const content = fs.readFileSync(file, "utf8");
  const rel = path.relative(process.cwd(), file);

  for (const pattern of BANNED_SLOP_PATTERNS) {
    const match = content.match(pattern);
    if (match) {
      console.error(`[ANTI-SLOP] Banned AI cliché "${match[0]}" found in ${rel}`);
      violations++;
    }
  }

  if (EMOJI_REGEX.test(content)) {
    console.error(`[ANTI-EMOJI] Banned emoji character detected in ${rel}`);
    violations++;
  }
}

if (violations > 0) {
  console.error(`\nCopy check failed with ${violations} violation(s).`);
  process.exit(1);
}

console.log("Copy check passed: 0 AI slop clichés and 0 emojis across src/data.");
