import fs from "node:fs";
import path from "node:path";

const root = path.resolve("public/curriculum");
const manifest = { classes: {} };

if (fs.existsSync(root)) {
  for (const classDir of fs.readdirSync(root).sort()) {
    const classPath = path.join(root, classDir);
    if (!fs.statSync(classPath).isDirectory()) continue;
    manifest.classes[classDir] = { subjects: {} };

    for (const subjectDir of fs.readdirSync(classPath).sort()) {
      const subjectPath = path.join(classPath, subjectDir);
      if (!fs.statSync(subjectPath).isDirectory()) continue;
      const chapters = [];

      for (const file of fs.readdirSync(subjectPath).sort()) {
        if (!file.endsWith(".json")) continue;
        const full = path.join(subjectPath, file);
        const data = JSON.parse(fs.readFileSync(full, "utf8"));
        chapters.push({
          id: data.chapterId ?? file.replace(/\.json$/, ""),
          title: data.title ?? file,
          path: `curriculum/${classDir}/${subjectDir}/${file}`,
          mode: data.mode ?? "timeline",
          keywordsCount: Array.isArray(data.keywords) ? data.keywords.length : 0,
        });
      }
      manifest.classes[classDir].subjects[subjectDir] = chapters;
    }
  }
}

fs.mkdirSync(root, { recursive: true });
fs.writeFileSync(path.join(root, "index.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log("Built public/curriculum/index.json");
