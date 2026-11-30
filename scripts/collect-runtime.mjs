// Copy the full runtime dependency tree of packages Next.js loads from node_modules (not bundled)
// into .runtime/node_modules, so the slim standalone image has everything they require.
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const top = path.join(root, "node_modules");
const out = path.join(root, ".runtime", "node_modules");
const roots = process.argv.slice(2);
const seen = new Set();

function deps(dir) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
    return Object.keys({ ...pkg.dependencies, ...pkg.optionalDependencies });
  } catch {
    return [];
  }
}

function visit(dir) {
  for (const name of deps(dir)) {
    const nested = path.join(dir, "node_modules", name);
    if (fs.existsSync(nested)) {
      visit(nested); // copied along with its parent
      continue;
    }
    const t = path.join(top, name);
    if (fs.existsSync(t) && !seen.has(name)) {
      seen.add(name);
      visit(t);
    }
  }
}

for (const r of roots) {
  if (fs.existsSync(path.join(top, r))) {
    seen.add(r);
    visit(path.join(top, r));
  }
}
fs.rmSync(out, { recursive: true, force: true });
for (const name of seen) {
  fs.cpSync(path.join(top, name), path.join(out, name), { recursive: true, dereference: true });
}
// keep only this machine's ONNX runtime binary (the package ships every OS and CPU)
const bin = path.join(out, "onnxruntime-node", "bin", "napi-v6");
if (fs.existsSync(bin)) {
  for (const os of fs.readdirSync(bin)) {
    if (os !== process.platform) fs.rmSync(path.join(bin, os), { recursive: true, force: true });
    else for (const arch of fs.readdirSync(path.join(bin, os))) if (arch !== process.arch) fs.rmSync(path.join(bin, os, arch), { recursive: true, force: true });
  }
}
console.log(`runtime packages: ${seen.size} → .runtime/node_modules`);
