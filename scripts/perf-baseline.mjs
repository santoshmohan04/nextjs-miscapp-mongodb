import fs from "node:fs";
import path from "node:path";

const nextDir = path.join(process.cwd(), ".next", "static");

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(full));
    } else {
      files.push({ path: path.relative(nextDir, full), bytes: fs.statSync(full).size });
    }
  }
  return files;
}

if (!fs.existsSync(nextDir)) {
  console.error("Missing .next/static build output. Run `npm run build` first.");
  process.exit(1);
}

const files = walkFiles(nextDir);
const jsFiles = files.filter((f) => f.path.endsWith(".js"));
const cssFiles = files.filter((f) => f.path.endsWith(".css"));
const totalJs = jsFiles.reduce((sum, f) => sum + f.bytes, 0);
const totalCss = cssFiles.reduce((sum, f) => sum + f.bytes, 0);
const topJs = [...jsFiles].sort((a, b) => b.bytes - a.bytes).slice(0, 8);

console.log(`Bundle Baseline (${new Date().toISOString()})`);
console.log(`  JS chunks: ${jsFiles.length} files, ${(totalJs / 1024).toFixed(1)} KB total`);
console.log(`  CSS files: ${cssFiles.length} files, ${(totalCss / 1024).toFixed(1)} KB total`);
console.log("  Largest JS chunks:");
for (const f of topJs) {
  console.log(`    - ${f.path}: ${(f.bytes / 1024).toFixed(1)} KB`);
}
