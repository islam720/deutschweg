'use strict';
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const srcDir = path.join(root, 'src');
const dataDir = path.join(root, 'data');
const distDir = path.join(root, 'dist');
fs.mkdirSync(distDir, { recursive: true });

const readJson = rel => JSON.parse(fs.readFileSync(path.join(dataDir, rel), 'utf8'));

// 1. Copy static src files to dist/
for (const f of ['index.html', 'style.css', 'language.js', 'wordlab.js', 'course.js', 'resources.js', 'shadow.js', 'goethe.js', 'app.js']) {
  fs.copyFileSync(path.join(srcDir, f), path.join(distDir, f));
}

// 2. Compile chapter-data.js from modular per-chapter JSON files
const chapterIndex = readJson('chapters-index.json');
const chapters = [];
const chapterGlossary = {};
for (const id of chapterIndex) {
  const { chapter, glossary } = readJson(path.join('chapters', id + '.json'));
  chapters.push(chapter);
  if (Array.isArray(glossary) && glossary.length) {
    chapterGlossary[id] = glossary;
  }
}
const placement = readJson('placement.json');
const street = readJson('street.json');
const catalog = readJson('catalog.json');
const curriculumMap = readJson('curriculum-map.json');

const chapterDataJs = [
  "'use strict';",
  `const chapters=${JSON.stringify(chapters)};`,
  `const CHAPTER_GLOSSARY=${JSON.stringify(chapterGlossary)};`,
  `const PLACEMENT=${JSON.stringify(placement)};`,
  `const STREET=${JSON.stringify(street)};`,
  `const SOURCE_CATALOG=${JSON.stringify(catalog)};`,
  `const CURRICULUM_MAP=${JSON.stringify(curriculumMap)};`,
  "const A1_GLOSSAR='';"
].join('\n') + '\n';
fs.writeFileSync(path.join(distDir, 'chapter-data.js'), chapterDataJs);

// 3. Compile german-content.js
const gc = readJson('german-content.json');
fs.writeFileSync(
  path.join(distDir, 'german-content.js'),
  `'use strict';\nconst GERMAN_CONTENT=${JSON.stringify(gc.content)};\nconst STREET_DE=${JSON.stringify(gc.streetDe)};\n`
);

// 4. Compile lessons.js
const lessons = readJson('legacy-a2.json');
fs.writeFileSync(
  path.join(distDir, 'lessons.js'),
  `'use strict';\nconst LESSONS=${JSON.stringify(lessons)};\n`
);

// 5. Compile wordlab-data.js
const wlDb = readJson('wordlab-db.json');
const wordlabDataJs = [
  "'use strict';",
  '// Pedagogical word formation (Stamm/Wortbausteine), not historical etymology.',
  'const WORDLAB_DATA=(()=>{',
  ` const db=Object.assign(Object.create(null),${JSON.stringify(wlDb)});`,
  " const norm=s=>s.trim().replace(/\\s+/g,' ').replace(/^(der|die|das) /,'').replace(/,.*$/,'').replace(/\\s*\\(sich\\)$/,'').replace(/^sich /,'').toLowerCase();",
  ' return {db,norm};',
  '})();'
].join('\n') + '\n';
fs.writeFileSync(path.join(distDir, 'wordlab-data.js'), wordlabDataJs);

// 6. Compile redemittel-data.js
const redem = readJson('redemittel.json');
fs.writeFileSync(
  path.join(distDir, 'redemittel-data.js'),
  `'use strict';\nconst REDEM_PRIOR=${JSON.stringify(redem.prior)};\nconst REDEM_DATA=${JSON.stringify(redem.data)};\n`
);

// 7. Compile shadow-data.js
const shadowTracks = readJson('shadow-tracks.json');
fs.writeFileSync(
  path.join(distDir, 'shadow-data.js'),
  `'use strict';\nconst SHADOW_SOURCE_TRACKS=${JSON.stringify(shadowTracks)};\n`
);

// 8. Compile goethe-data.js
const goetheExams = readJson('goethe-exams.json');
fs.writeFileSync(
  path.join(distDir, 'goethe-data.js'),
  `'use strict';\nconst GOETHE_EXAMS=${JSON.stringify(goetheExams)};\n`
);

// Syntax sanity check on all compiled JS files
for (const f of ['german-content.js', 'language.js', 'lessons.js', 'chapter-data.js', 'wordlab-data.js', 'redemittel-data.js', 'wordlab.js', 'course.js', 'resources.js', 'shadow-data.js', 'shadow.js', 'goethe-data.js', 'goethe.js', 'app.js']) {
  new Function(fs.readFileSync(path.join(distDir, f), 'utf8'));
}
console.log(`Built DeutschWeg dist/ from src/ + data/ (${chapters.length} chapters, ${Object.keys(wlDb).length} WordLab entries).`);
