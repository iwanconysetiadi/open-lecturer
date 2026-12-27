const fs = require('node:fs');
const path = require('node:path');

const site = path.resolve(__dirname, '..');
// The core repository is checked out beside the app; point CORE_DIR at it when building elsewhere.
const core = path.resolve(process.env.CORE_DIR || path.join(site, '../../core'));
const source = path.join(core, 'crates/open-lecturer-app/assets/builtin-assistants');
const catalog = JSON.parse(fs.readFileSync(path.join(source, 'assistants.json'), 'utf8')).assistants;
// Both locales are authored here; names and avatar paths come from the canonical inventory.
const descriptions = {
  'open-lecturer-assistant': [
    4,
    "I'll help you bring the right minds together and keep your next steps clear.",
    'Aku bantu mengumpulkan tim yang tepat dan merapikan langkah berikutnya.',
  ],
  'academic-paper': [
    1,
    "I'll help your ideas find their words, from a first draft to a thoughtful revision.",
    'Aku bantu menuangkan idemu, dari draf pertama sampai revisi yang matang.',
  ],
  'literature-review': [
    1,
    "I'll help you connect the papers, spot the patterns, and find your next question.",
    'Aku bantu merangkai paper, menemukan pola, dan menyiapkan pertanyaan berikutnya.',
  ],
  'research-reader': [
    1,
    "I'll read alongside you and help trace the story back to the evidence.",
    'Aku temani membaca dan membantu menelusuri setiap cerita ke buktinya.',
  ],
  'zotero-references': [
    1,
    "I'll help keep your Zotero papers, citations, and BibTeX happily in order.",
    'Aku bantu merapikan paper Zotero, sitasi, dan BibTeX agar mudah ditemukan lagi.',
  ],
  'latex-author': [
    1,
    "I'll help your equations, chapters, and slides feel at home in LaTeX.",
    'Aku bantu merapikan persamaan, bab, dan slide dalam LaTeX.',
  ],
  'scientific-plotting': [
    3,
    "I'll help your data tell a clear visual story, with Python you can reuse.",
    'Aku bantu mengubah data menjadi cerita visual, dengan Python yang bisa dipakai lagi.',
  ],
  'statistical-analysis': [
    3,
    "I'll help you make sense of the numbers, with assumptions and uncertainty in view.",
    'Aku bantu memahami angka sambil menjaga asumsi dan ketidakpastian tetap terlihat.',
  ],
  'research-methodology': [
    1,
    "I'll help turn a good question into a study you can explain and defend.",
    'Aku bantu mengembangkan pertanyaan menjadi studi yang bisa dijelaskan dan dipertanggungjawabkan.',
  ],
  'reviewer-response': [
    1,
    "I'll help you untangle reviewer comments and tackle revisions, one point at a time.",
    'Aku bantu mengurai komentar reviewer dan menyelesaikan revisi, satu poin demi satu.',
  ],
  'beautiful-mermaid': [
    3,
    "I'll help give your ideas a shape, with diagrams that make the connections clear.",
    'Aku bantu memberi bentuk pada ide lewat diagram yang memperjelas hubungan.',
  ],
  'word-creator': [
    2,
    "I'll help turn a big topic into friendly notes, clear explanations, and worked examples.",
    'Aku bantu mengubah topik besar menjadi catatan, penjelasan, dan contoh yang mudah diikuti.',
  ],
  'ppt-creator': [
    2,
    "I'll help your next lecture flow, one clear slide and teaching moment at a time.",
    'Aku bantu menyusun alur kuliah lewat slide yang jelas dan momen belajar yang bermakna.',
  ],
  'morph-ppt': [
    1,
    "I'll help your research take the stage, with a clear story and thoughtful Q&A preparation.",
    'Aku bantu menyiapkan cerita riset untuk presentasi, lengkap dengan latihan tanya jawab.',
  ],
  'word-form-creator': [
    2,
    "I'll help turn learning goals into thoughtful questions, fair rubrics, and useful feedback.",
    'Aku bantu mengubah tujuan belajar menjadi soal, rubrik yang adil, dan umpan balik yang berguna.',
  ],
  'lab-manual': [
    2,
    "I'll help get your lab session ready, with clear steps, worksheets, and practical checks.",
    'Aku bantu menyiapkan praktikum lewat langkah yang jelas, lembar kerja, dan pemeriksaan penting.',
  ],
  'learning-design': [
    2,
    "I'll help connect what students should learn with what they actually do in class.",
    'Aku bantu menghubungkan tujuan belajar dengan kegiatan yang dilakukan mahasiswa di kelas.',
  ],
  'excel-creator': [
    3,
    "I'll help you get to know your data, tidy the messy bits, and keep every step clear.",
    'Aku bantu mengenali datamu, merapikan bagian yang berantakan, dan mencatat tiap langkahnya.',
  ],
  'dashboard-creator': [
    3,
    "I'll help bring the important numbers into one calm, useful view.",
    'Aku bantu menyatukan angka penting dalam tampilan yang tenang dan mudah dipahami.',
  ],
  'planning-with-files': [
    1,
    "I'll help give your research idea a little direction, with milestones you can work toward.",
    'Aku bantu memberi arah pada ide riset lewat tahapan yang bisa dikerjakan satu per satu.',
  ],
};
// The role is the canonical description headline, e.g. "Academic Writing: ...".
const roleFromDescription = (assistant) => {
  const headline = (value) => {
    const text = String(value ?? '').trim();
    const index = text.indexOf(':');
    return (index === -1 ? text : text.slice(0, index)).trim();
  };
  return {
    en: headline(assistant.description_i18n?.['en-US'] ?? assistant.description),
    id: headline(assistant.description_i18n?.['id-ID'] ?? assistant.description),
  };
};
const cardDetails = {
  'open-lecturer-assistant': {
    whenToUse: {
      en: 'A task needs a plan or several specialists.',
      id: 'Tugas membutuhkan rencana atau beberapa spesialis.',
    },
  },
  'academic-paper': {
    whenToUse: {
      en: 'You are drafting or revising a paper, thesis, or report.',
      id: 'Saat menyusun atau merevisi paper, tesis, atau laporan.',
    },
  },
  'literature-review': {
    whenToUse: {
      en: 'You need to connect papers, themes, and research gaps.',
      id: 'Saat perlu menghubungkan paper, tema, dan celah riset.',
    },
  },
  'research-reader': {
    whenToUse: {
      en: 'You want to understand a paper and check its evidence.',
      id: 'Saat ingin memahami paper dan memeriksa buktinya.',
    },
  },
  'zotero-references': {
    whenToUse: {
      en: 'You need to find, check, or organize Zotero references.',
      id: 'Saat mencari, memeriksa, atau merapikan referensi Zotero.',
    },
  },
  'latex-author': {
    whenToUse: {
      en: 'Your document needs equations, structured chapters, or Beamer slides.',
      id: 'Saat dokumen membutuhkan persamaan, bab terstruktur, atau slide Beamer.',
    },
  },
  'scientific-plotting': {
    whenToUse: {
      en: 'You need readable figures and reusable plotting code.',
      id: 'Saat membutuhkan grafik yang jelas dan kode plotting yang bisa dipakai lagi.',
    },
  },
  'statistical-analysis': {
    whenToUse: {
      en: 'You need to choose an analysis or interpret uncertainty.',
      id: 'Saat memilih analisis atau menafsirkan ketidakpastian.',
    },
  },
  'research-methodology': {
    whenToUse: {
      en: 'You are turning a research question into a defensible study.',
      id: 'Saat mengembangkan pertanyaan riset menjadi studi yang dapat dipertanggungjawabkan.',
    },
  },
  'reviewer-response': {
    whenToUse: {
      en: 'Reviewer comments need a clear response and traceable revisions.',
      id: 'Saat komentar reviewer membutuhkan tanggapan jelas dan revisi yang terlacak.',
    },
  },
  'beautiful-mermaid': {
    whenToUse: {
      en: 'A concept, process, or system is easier to explain visually.',
      id: 'Saat konsep, proses, atau sistem lebih mudah dijelaskan secara visual.',
    },
  },
  'word-creator': {
    whenToUse: {
      en: 'A lecture needs structured notes and worked examples.',
      id: 'Saat kuliah membutuhkan catatan terstruktur dan contoh perhitungan.',
    },
  },
  'ppt-creator': {
    whenToUse: {
      en: 'Your lecture needs a clear sequence, visuals, and speaker notes.',
      id: 'Saat kuliah membutuhkan alur, visual, dan catatan pembicara yang jelas.',
    },
  },
  'morph-ppt': {
    whenToUse: {
      en: 'You are preparing a research talk, defense, or scientific discussion.',
      id: 'Saat menyiapkan presentasi riset, sidang, atau diskusi ilmiah.',
    },
  },
  'word-form-creator': {
    whenToUse: {
      en: 'You need questions, rubrics, and feedback aligned to learning goals.',
      id: 'Saat membutuhkan soal, rubrik, dan umpan balik sesuai tujuan belajar.',
    },
  },
  'lab-manual': {
    whenToUse: {
      en: 'A practical session needs instructions, worksheets, and checkpoints.',
      id: 'Saat praktikum membutuhkan petunjuk, lembar kerja, dan pemeriksaan.',
    },
  },
  'learning-design': {
    whenToUse: {
      en: 'You are planning a course and aligning activities with outcomes.',
      id: 'Saat merencanakan kuliah dan menyelaraskan kegiatan dengan capaian belajar.',
    },
  },
  'excel-creator': {
    whenToUse: {
      en: 'A dataset needs an overview, a data dictionary, or cleaning steps.',
      id: 'Saat dataset membutuhkan ikhtisar, kamus data, atau langkah pembersihan.',
    },
  },
  'dashboard-creator': {
    whenToUse: {
      en: 'You need an overview of research data or project indicators.',
      id: 'Saat membutuhkan ikhtisar data riset atau indikator proyek.',
    },
  },
  'planning-with-files': {
    whenToUse: {
      en: 'A research idea needs scope, milestones, and a practical roadmap.',
      id: 'Saat ide riset membutuhkan lingkup, tahapan, dan peta jalan.',
    },
  },
};
// Skills every assistant carries; shown only when an assistant has too few of its own.
const SHARED_SKILLS = new Set(['open-lecturer-config', 'open-lecturer-troubleshooting', 'project-retrospective']);
const WORDS = { officecli: 'OfficeCLI', pdf: 'PDF', ppt: 'PPT', pptx: 'PPTX', docx: 'DOCX', xlsx: 'XLSX', grade: 'GRADE', q1: 'Q1' };
const skillTitle = (name) =>
  name
    .split('-')
    .map((word) => WORDS[word] ?? word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
const cardSkills = (assistant) => {
  const own = assistant.enabled_skills.filter((name) => !SHARED_SKILLS.has(name) && !name.startsWith('officecli'));
  return (own.length >= 3 ? own : assistant.enabled_skills).slice(0, 6).map(skillTitle);
};
const groupNames = { 1: 'research', 2: 'teaching', 3: 'data', 4: 'coordination' };
if (catalog.length !== Object.keys(descriptions).length)
  throw new Error('Review the website summaries: canonical assistant inventory changed.');
const assistants = catalog
  .map((assistant) => {
    const record = descriptions[assistant.id];
    if (!record) throw new Error('Missing bilingual summary: ' + assistant.id);
    const [group, en, id] = record;
    const role = roleFromDescription(assistant);
    if (!role.en || !role.id) throw new Error('Missing bilingual role: ' + assistant.id);
    const relative = `assistants/${groupNames[group]}/${assistant.id}.webp`;
    const destination = path.join(site, 'assets-src', relative);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(source, assistant.avatar), destination);
    return {
      id: assistant.id,
      name: assistant.name,
      group,
      avatar: './' + relative.replace(/\.webp$/, ''),
      role,
      summary: { en, id },
      ...cardDetails[assistant.id],
      exampleSkills: cardSkills(assistant),
    };
  })
  .sort((a, b) => (a.name === 'Nora' ? -1 : b.name === 'Nora' ? 1 : a.name.localeCompare(b.name)));
fs.mkdirSync(path.join(site, 'src/sections'), { recursive: true });
fs.writeFileSync(
  path.join(site, 'src/sections/assistantData.ts'),
  '// Generated by scripts/prepare-assistants.cjs from the canonical built-in inventory.\nexport const ASSISTANTS = ' +
    JSON.stringify(assistants, null, 2) +
    ' as const;\n'
);
console.log(`Prepared ${assistants.length} official assistants and bilingual summaries.`);
