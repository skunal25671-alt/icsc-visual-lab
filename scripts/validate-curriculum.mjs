import fs from "node:fs";
import path from "node:path";

const root = path.resolve("public/curriculum");
const pcmSubjects = new Set(["physics", "chemistry", "mathematics"]);
const errors = [];

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (fs.statSync(full).isDirectory()) {
      walk(full);
      continue;
    }
    if (!entry.endsWith(".json") || entry === "index.json") continue;

    let data;
    try {
      data = JSON.parse(fs.readFileSync(full, "utf8"));
    } catch (err) {
      errors.push(`${full}: invalid JSON (${err.message})`);
      continue;
    }

    const rel = path.relative(process.cwd(), full);
    if (![9, 10, 11, 12].includes(data.classLevel)) {
      errors.push(`${rel}: classLevel must be 9, 10, 11, or 12`);
    }
    if (typeof data.subject !== "string" || !data.subject.trim()) {
      errors.push(`${rel}: missing subject`);
    }
    if (typeof data.title !== "string" || !data.title.trim()) {
      errors.push(`${rel}: missing title`);
    }
    if (!Array.isArray(data.sections) || data.sections.length === 0) {
      errors.push(`${rel}: sections must be a non-empty array`);
    }
    if (!Array.isArray(data.mcqs) || data.mcqs.length === 0) {
      errors.push(`${rel}: mcqs must be a non-empty array`);
    } else {
      data.mcqs.forEach((q, idx) => {
        if (!Array.isArray(q.options) || q.options.length < 2) {
          errors.push(`${rel}: mcq[${idx}] needs at least 2 options`);
        }
        if (typeof q.answerIndex !== "number" || q.answerIndex < 0 || q.answerIndex >= (q.options?.length ?? 0)) {
          errors.push(`${rel}: mcq[${idx}] has invalid answerIndex`);
        }
      });
    }

    const subj = String(data.subject ?? "").toLowerCase();
    if (pcmSubjects.has(subj)) {
      if (!data.predictionConfig || typeof data.predictionConfig !== "object") {
        errors.push(`${rel}: PCM chapter must include predictionConfig`);
      }
      if (!Array.isArray(data.formulas) || data.formulas.length === 0) {
        errors.push(`${rel}: PCM chapter must include formulas`);
      }
    } else if (!Array.isArray(data.timelineScenes) || data.timelineScenes.length === 0) {
      errors.push(`${rel}: non-PCM chapter must include timelineScenes`);
    }
  }
}

walk(root);

if (errors.length > 0) {
  console.error("Curriculum validation failed:\n" + errors.join("\n"));
  process.exit(1);
}

console.log("Curriculum validation passed.");
