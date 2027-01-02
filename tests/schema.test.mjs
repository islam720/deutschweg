import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const readJson = (rel) => JSON.parse(read(rel));

test('build source structure: src/, data/chapters/, and build.cjs exist', () => {
  assert.ok(fs.existsSync(path.join(root, 'build.cjs')));
  for (const f of ['index.html', 'style.css', 'language.js', 'wordlab.js', 'course.js', 'resources.js', 'shadow.js', 'goethe.js', 'app.js']) {
    assert.ok(fs.existsSync(path.join(root, 'src', f)), `missing src/${f}`);
    assert.ok(fs.existsSync(path.join(root, 'dist', f)), `missing dist/${f}`);
  }
  const index = readJson('data/chapters-index.json');
  assert.equal(index.length, 49);
  for (const id of index) {
    assert.ok(fs.existsSync(path.join(root, 'data/chapters', `${id}.json`)), `missing chapter JSON ${id}`);
  }
});

test('A0 and A1 curriculum completeness: all 3/3 A0 and 12/12 A1 chapters are rich and A1-9 meets depth thresholds', () => {
  const index = readJson('data/chapters-index.json');
  const a0Ids = index.filter((id) => id.startsWith('A0-'));
  assert.equal(a0Ids.length, 3);
  for (const id of a0Ids) {
    const entry = readJson(`data/chapters/${id}.json`);
    assert.equal(entry.chapter.rich, true, `${id} should be rich`);
    assert.ok(Array.isArray(entry.glossary) && entry.glossary.length >= 50, `${id} should have >=50 words`);
    assert.ok(entry.chapter.quiz.length >= 15, `${id} should have >=15 quiz qs`);
    for (const q of entry.chapter.quiz) {
      assert.ok(q.options.includes(q.correct), `Option mismatch in ${id}: ${q.stem}`);
      assert.ok(q.whyDe && q.why, `Missing bilingual explanation in ${id}: ${q.stem}`);
    }
  }

  const a1Ids = index.filter((id) => id.startsWith('A1-'));
  assert.equal(a1Ids.length, 12);
  for (const id of a1Ids) {
    const entry = readJson(`data/chapters/${id}.json`);
    assert.equal(entry.chapter.rich, true, `${id} should be rich`);
    assert.ok(Array.isArray(entry.glossary) && entry.glossary.length >= 100, `${id} should have rich glossary`);
  }

  const a2Ids = index.filter((id) => id.startsWith('A2-'));
  assert.equal(a2Ids.length, 12);
  for (const id of a2Ids) {
    const entry = readJson(`data/chapters/${id}.json`);
    assert.equal(entry.chapter.rich, true, `${id} should be rich`);
    assert.ok(Array.isArray(entry.glossary) && entry.glossary.length >= 110, `${id} should have >=110 words`);
    assert.ok(entry.chapter.quiz.length >= 25, `${id} should have >=25 quiz qs`);
    assert.ok(entry.chapter.verbTable.length >= 25, `${id} should have >=25 verbs`);
    for (const q of entry.chapter.quiz) {
      assert.ok(q.options.includes(q.correct), `Option mismatch in ${id}: ${q.stem}`);
      assert.ok(q.whyDe && q.why, `Missing bilingual explanation in ${id}: ${q.stem}`);
    }
  }

  const a19 = readJson('data/chapters/A1-9.json');
  assert.equal(a19.chapter.id, 'A1-9');
  assert.equal(a19.chapter.title, 'Meine Wohnung');
  assert.ok(a19.glossary.length >= 150, `A1-9 glossary expected >=150, got ${a19.glossary.length}`);
  assert.ok(a19.chapter.grammarSections.length >= 7);
  assert.ok(a19.chapter.verbTable.length >= 25);
  assert.ok(a19.chapter.quiz.length >= 30);
  assert.ok(a19.chapter.reading?.questions?.length >= 5);
  assert.equal(a19.chapter.extraReading.length, 2);
  assert.ok(a19.chapter.listenQuestions.length >= 5);
  assert.equal(a19.chapter.extraListening.length, 2);
  assert.equal(a19.chapter.extraWriting.length, 3);
  assert.equal(a19.chapter.extraSpeaking.length, 2);

  // Every A1-9 MCQ option includes correct answer and has German + Arabic feedback
  const allQs = [
    ...a19.chapter.quiz,
    ...a19.chapter.reading.questions,
    ...a19.chapter.extraReading.flatMap((x) => x.questions),
    ...a19.chapter.listenQuestions,
    ...a19.chapter.extraListening.flatMap((x) => x.questions)
  ];
  for (const q of allQs) {
    assert.ok(q.options.includes(q.correct), `Option mismatch in A1-9: ${q.stem}`);
    assert.ok(typeof q.whyDe === 'string' && q.whyDe.length > 8, `Missing whyDe in A1-9: ${q.stem}`);
    assert.ok(typeof q.why === 'string' && q.why.length > 5, `Missing Arabic why in A1-9: ${q.stem}`);
  }
});

test('no leftover dot/ChatGPT strings, doubled headers, or audited typos in compiled dist/', () => {
  const distFiles = ['index.html', 'app.js', 'course.js', 'wordlab.js', 'resources.js', 'shadow.js'];
  const combined = distFiles.map((f) => read(`dist/${f}`)).join('\n');
  const forbidden = [
    'Chat mit dot',
    'an dot.',
    'ChatGPT',
    'Wortart / Wortart',
    'Formen / Formen',
    'Wortfamilie · Wortfamilie',
    'Regel · Regel',
    'Beispiele · Beispiele',
    'Schritt für Schritt · Schritt für Schritt',
    'keine privaten eigene Hörtexte',
    'undB1',
    'und10–12',
    'Hörtextes',
    'vollständiger Glossar',
    'erweiterter Glossar',
    'YouTube. hinzu',
    'Setze A undB',
    'class=panel tableWrap'
  ];
  for (const bad of forbidden) {
    assert.ok(!combined.includes(bad), `Forbidden text still present in dist/: ${bad}`);
  }
});

test('critical UI fixes, placement review, progress backup/import, batch audio, and M5 pronunciation check are present in dist/', () => {
  const indexHtml = read('dist/index.html');
  const appJs = read('dist/app.js');
  const courseJs = read('dist/course.js');
  const shadowJs = read('dist/shadow.js');
  const wordlabJs = read('dist/wordlab.js');

  assert.ok(indexHtml.includes('rel="icon"'), 'inline SVG favicon missing');
  assert.ok(appJs.includes('class="panel tableWrap"'), 'quoted panel tableWrap missing in Verben view');
  assert.ok(appJs.includes('progressImportFile'), 'progress JSON import missing');
  assert.ok(appJs.includes('deutschweg-progress-v3'), 'versioned progress export missing');
  assert.ok(appJs.includes("aria-current"), 'sidebar aria-current missing');
  assert.ok(courseJs.includes('Lösungen &amp; Begründungen im Überblick'), 'placement 24-question review missing');
  assert.ok(courseJs.includes('statgrid fourCols'), '4-col placement grid missing');
  assert.ok(shadowJs.includes('shBatchFiles') && shadowJs.includes('data-sh-batch-import'), 'batch local audio import missing');
  assert.ok(shadowJs.includes('shPronounceBox') && shadowJs.includes('compareSpeech') && shadowJs.includes('data-sh-check'), 'M5 shadowing pronunciation check missing in dist/shadow.js');
  assert.ok(wordlabJs.includes('fmtRelated'), 'Wortfamilie Arabic toggle helper missing');
  const styleCss = read('dist/style.css');
  assert.ok(styleCss.includes('--g-m:#1D4ED8') && styleCss.includes('--g-f:#BE123C') && styleCss.includes('--g-n:#047857') && styleCss.includes('--g-pl:#B45309'), 'Gender color CSS tokens missing');
  assert.ok(styleCss.includes('.shPronounce') && styleCss.includes('.prOk') && styleCss.includes('.prMiss'), 'M5 pronunciation check CSS classes missing');
  assert.ok(wordlabJs.includes('genderLegend') && wordlabJs.includes('data-gender-mask') && courseJs.includes('data-word-gender') && appJs.includes('WordLab.renderWord'), 'Gender color-coding integration missing');
  assert.ok(indexHtml.includes('id=themeToggle') && indexHtml.includes('class=mobileBar') && indexHtml.includes('class=navIc') && indexHtml.includes('IBM+Plex+Sans+Arabic') && indexHtml.includes('Plus+Jakarta+Sans'), 'UI Milestone 2/4 HTML elements missing');
  assert.ok(styleCss.includes('--paper:#F4F9F7') && styleCss.includes('--accent:#0F766E') && styleCss.includes('dwCardFlip') && styleCss.includes('html[data-theme=dark]') && styleCss.includes('.mobileBar') && appJs.includes('deutschweg-theme'), 'Black Forest Teal / UI Milestone 4 CSS/JS missing');
});

test('M5 Shadow.compareSpeech evaluates German word matching accurately', async () => {
  const vm = await import('node:vm');
  const ctx = {
    window: {},
    document: { addEventListener() {}, querySelectorAll: () => [], querySelector: () => null },
    state: {},
    SHADOW_TRACKS: [],
    COURSE: { chapters: [] },
    esc: (s) => String(s),
    $: () => null
  };
  vm.createContext(ctx);
  const Shadow = vm.runInContext(read('dist/shadow.js') + '\nShadow;', ctx);
  assert.equal(typeof Shadow.compareSpeech, 'function');

  const full = Shadow.compareSpeech('Arzt: Könnten Sie bitte pünktlich kommen?', 'könnten sie bitte pünktlich kommen');
  assert.equal(full.score, 100);
  assert.equal(full.matched, 5);
  assert.equal(full.total, 5);
  assert.ok(full.tokens.every((t) => t.ok === true));

  const partial = Shadow.compareSpeech('Ich freue mich sehr auf morgen!', 'ich freue mich auf');
  assert.equal(partial.matched, 4);
  assert.equal(partial.total, 6);
  assert.equal(partial.score, 67);
  assert.equal(partial.tokens.filter((t) => t.ok === false).length, 2);

  const empty = Shadow.compareSpeech('Guten Tag!', '');
  assert.equal(empty.score, 0);
  assert.equal(empty.matched, 0);
});

test('v8 P1–P3: official Spektrum/Aspekte curriculum map, 24 placement explanations, 3-state badges, rubrics, audio separation & simplified mobile header', () => {
  const cm = readJson('data/curriculum-map.json');
  assert.equal(cm.A2.chapters.length, 12);
  assert.equal(cm.A2.chapters[1].title, 'Ausflugsziele');
  assert.equal(cm.A2.chapters[2].title, 'Essen mit Genuss');
  assert.equal(cm.B1.chapters.length, 12);
  assert.equal(cm.B2.chapters.length, 10);

  const placement = readJson('data/placement.json');
  const allPl = placement.flatMap(g => g.qs);
  assert.equal(allPl.length, 24);
  for (const q of allPl) {
    assert.ok(q.whyDe && q.whyDe.length > 10, `Missing whyDe on placement Q: ${q.stem}`);
    assert.ok(q.why && q.why.length > 5, `Missing Arabic why on placement Q: ${q.stem}`);
  }

  const courseJs = read('dist/course.js');
  const shadowJs = read('dist/shadow.js');
  const indexHtml = read('dist/index.html');
  assert.ok(courseJs.includes('CURRICULUM_MAP') && courseJs.includes('stateStrip') && courseJs.includes('rubricBox') && courseJs.includes('dailyPlan') && courseJs.includes('moreTools'), 'v8 course.js P1–P3 features missing');
  assert.ok(courseJs.includes('Lösungen &amp; Begründungen im Überblick') && courseJs.includes('Grenzen des Tests'), 'v8 placement disclaimer/review missing');
  assert.ok(shadowJs.includes('shSourcePills') && shadowJs.includes('Natürliches Audio') && shadowJs.includes('Datenschutz &amp; Grenzen'), 'v8 shadow.js audio separation & privacy disclosure missing');
  assert.ok(indexHtml.includes('arHelpToggleMobile') && indexHtml.includes('themeToggleMobile') && indexHtml.includes('navPrefs'), 'v8 mobile header drawer controls missing');
});

test('M6 Goethe-Prüfung Simulator + 49-chapter expansion + B1-1 & B1-2 rich chapters', () => {
  const index = readJson('data/chapters-index.json');
  assert.equal(index.filter(id => id.startsWith('B1-')).length, 12);
  assert.equal(index.filter(id => id.startsWith('B2-')).length, 10);

  for (const id of ['B1-1', 'B1-2']) {
    const entry = readJson(`data/chapters/${id}.json`);
    assert.equal(entry.chapter.rich, true, `${id} should be rich`);
    assert.ok(Array.isArray(entry.glossary) && entry.glossary.length >= 110, `${id} should have >=110 words`);
    assert.ok(entry.chapter.grammarSections.length >= 6, `${id} should have >=6 grammar sections`);
    assert.ok(entry.chapter.verbTable.length >= 25, `${id} should have >=25 verbs`);
    assert.ok(entry.chapter.quiz.length >= 25, `${id} should have >=25 quiz qs`);
    assert.equal(entry.chapter.extraReading.length, 2, `${id} should have 3 reading texts total`);
    assert.equal(entry.chapter.extraListening.length, 2, `${id} should have 3 listening texts total`);
    for (const q of entry.chapter.quiz) {
      assert.ok(q.options.includes(q.correct), `Option mismatch in ${id}: ${q.stem}`);
      assert.ok(q.whyDe && q.why, `Missing bilingual rationale in ${id}: ${q.stem}`);
    }
  }

  const goethe = readJson('data/goethe-exams.json');
  for (const lv of ['A2', 'B1']) {
    assert.ok(goethe[lv], `Missing Goethe exam set ${lv}`);
    assert.equal(goethe[lv].modules.lesen.parts.length, 4);
    assert.equal(goethe[lv].modules.hoeren.parts.length, 4);
    assert.equal(goethe[lv].modules.schreiben.tasks.length, 2);
    assert.equal(goethe[lv].modules.sprechen.tasks.length, 3);
  }
  const indexHtml = read('dist/index.html');
  const goetheJs = read('dist/goethe.js');
  assert.ok(indexHtml.includes('data-view=goethe') && indexHtml.includes('goethe-data.js') && indexHtml.includes('goethe.js'), 'M6 Goethe simulator scripts/nav missing');
  assert.ok(goetheJs.includes('goetheClock') && goetheJs.includes('Bewertungskriterien') && goetheJs.includes('Redemittel'), 'M6 Goethe simulator UI missing');
});

test('public privacy & copyright hygiene: no Google Drive URLs or bundled textbook audio in dist/', () => {
  for (const f of fs.readdirSync(path.join(root, 'dist'))) {
    const content = read(`dist/${f}`);
    assert.ok(!content.includes('drive.google.com/file'), `Private Drive file link found in dist/${f}`);
    assert.ok(!content.includes('shadow-audio/'), `Bundled textbook audio reference found in dist/${f}`);
  }
});
