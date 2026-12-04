// Slugs of docs pages that have a real translation on disk, per language.
// stubs.njk generates a "translation in progress" page only for the rest.
import fs from "node:fs";
import path from "node:path";

const docsDir = (lang) => path.join(import.meta.dirname, "..", lang, "docs");

const translated = (lang) => {
  const dir = docsDir(lang);
  const slugs = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(dir, e.name, "index.njk")))
    .map((e) => e.name);
  if (fs.existsSync(path.join(dir, "index.njk"))) slugs.push("");
  return slugs;
};

export default { ru: translated("ru"), cn: translated("cn") };
