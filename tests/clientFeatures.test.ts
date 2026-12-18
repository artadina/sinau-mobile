import { parseCertificatePair } from '../src/utils/certificates';
import {
  getPostTestCelebrationTier,
  resolvePostTestBadge,
} from '../src/utils/postTestCelebration';
import {
  decodeHtmlEntities,
  hasHtmlTags,
  htmlToPlainText,
  normalizeCompactHtml,
} from '../src/utils/htmlText';
import { certificateDownloadErrorMessage } from '../src/utils/certificateDownload';
import {
  clampProgressPercentage,
  formatModuleCreatorName,
  formatModuleLearnerCount,
} from '../src/utils/moduleProgress';
import {
  MODULE_FILTERS,
  filterModules,
  getModuleFilterEmptyState,
} from '../src/utils/moduleFilter';
import {
  APP_TABS,
  TAB_MIN_FONT_SIZE,
} from '../src/utils/navigationConfig';
import {
  chunkItems,
  isMilestoneCertificate,
  parseMilestoneProgress,
  sortCertificatesNewestFirst,
} from '../src/utils/achievements';
import {
  buildOrderedModuleTimeline,
  detectStepsOrderMismatch,
  findModuleBadge,
  findModuleCertificate,
  getModuleCondition,
  getPrimaryModuleAction,
  getVisibleModuleTabs,
} from '../src/utils/moduleDetailTimeline';
import {
  forumPageHasMore,
  getForumAccessMode,
  canReportForumPost,
  parseForumPage,
} from '../src/utils/forum';
import {
  clampDownloadPercentage,
  parseDownloadedReading,
  parseReadingPdfAvailability,
  readingDownloadErrorMessage,
} from '../src/utils/readingDownload';

function assertEqual<T>(actual: T, expected: T, name: string) {
  if (actual !== expected) {
    throw new Error(`${name}: expected ${String(expected)}, received ${String(actual)}`);
  }
}

assertEqual(clampProgressPercentage(0), 0, 'progress at zero');
assertEqual(clampProgressPercentage(45), 45, 'progress in the middle');
assertEqual(clampProgressPercentage(100), 100, 'progress at one hundred');
assertEqual(clampProgressPercentage(-1), 0, 'progress lower bound');
assertEqual(clampProgressPercentage(120), 100, 'progress upper bound');

assertEqual(parseCertificatePair(null), null, 'null certificate response');
const certificates = parseCertificatePair({
  module: { id: 8, certificate_number: 'SN-8' },
  milestone: null,
});
assertEqual(certificates?.module?.id, 8, 'module certificate response');
assertEqual(certificates?.milestone, null, 'nullable milestone certificate');

assertEqual(
  certificateDownloadErrorMessage({ status: 401 }),
  'Sesi login Anda sudah berakhir. Silakan masuk kembali.',
  'expired session download error'
);
assertEqual(
  certificateDownloadErrorMessage({ status: 0 }),
  'Tidak bisa terhubung. Periksa koneksi internet lalu coba lagi.',
  'network download error'
);
assertEqual(
  certificateDownloadErrorMessage(new Error('ENOSPC: no space left')),
  'Penyimpanan perangkat penuh. Kosongkan ruang lalu coba lagi.',
  'full storage download error'
);

const forumPage = parseForumPage<{
  id: number;
  author: { name: string; is_teacher: boolean };
}>({
  data: [{ id: 21, author: { name: 'Rani', is_teacher: true } }],
  links: { next: null },
  meta: { current_page: 1, last_page: 1, per_page: 15 },
});
assertEqual(forumPage?.data[0].id, 21, 'forum pagination response');
assertEqual(
  forumPage?.data[0].author.is_teacher,
  true,
  'forum teacher author field'
);
assertEqual(
  forumPage ? forumPageHasMore(forumPage, 1) : true,
  false,
  'forum final page'
);
assertEqual(parseForumPage({ data: null }), null, 'invalid forum response');

assertEqual(
  getForumAccessMode({
    preTestComplete: false,
    archived: false,
    serverLocked: false,
  }),
  'locked',
  'forum locked before pre-test'
);
assertEqual(
  getForumAccessMode({
    preTestComplete: true,
    archived: true,
    serverLocked: false,
  }),
  'read-only',
  'archived forum is read-only'
);
assertEqual(
  getForumAccessMode({
    preTestComplete: true,
    archived: false,
    serverLocked: false,
  }),
  'open',
  'forum writable after pre-test'
);
assertEqual(
  canReportForumPost({ id: 1, author: { id: 8 } }, 8),
  false,
  'cannot report own post'
);
assertEqual(
  canReportForumPost({ id: 1, author: { id: 9 } }, 8),
  true,
  'can report another learner post'
);
assertEqual(
  canReportForumPost({ id: 1, author: { name: 'Rani' } }, 8),
  false,
  'unknown post owner is not reportable'
);

assertEqual(
  clampDownloadPercentage(0, 100),
  0,
  'download progress at zero'
);
assertEqual(
  clampDownloadPercentage(45, 100),
  45,
  'download progress in the middle'
);
assertEqual(
  clampDownloadPercentage(110, 100),
  100,
  'download progress upper bound'
);
assertEqual(
  parseReadingPdfAvailability({ available: true, reason: 'Tersedia' })?.available,
  true,
  'reading PDF availability model'
);
assertEqual(
  parseReadingPdfAvailability({ available: false })?.available,
  false,
  'unavailable reading PDF model'
);
assertEqual(
  parseReadingPdfAvailability(undefined),
  null,
  'unknown reading PDF availability'
);
assertEqual(
  parseDownloadedReading('{"uri":"content://local/file.pdf","name":"file.pdf"}')
    ?.uri,
  'content://local/file.pdf',
  'saved reading file metadata'
);
assertEqual(
  parseDownloadedReading('{"uri":12}'),
  null,
  'invalid saved reading metadata'
);
assertEqual(
  readingDownloadErrorMessage({ status: 403 }),
  'Bacaan ini belum bisa diunduh. Pastikan unit tersedia untuk akunmu.',
  'forbidden reading download'
);
assertEqual(
  readingDownloadErrorMessage({ status: 401 }),
  'Sesi login Anda sudah berakhir. Silakan masuk kembali.',
  'expired session reading download'
);
assertEqual(
  readingDownloadErrorMessage({ status: 0 }),
  'Tidak bisa terhubung. Periksa koneksi internet lalu coba lagi.',
  'network reading download'
);
assertEqual(
  readingDownloadErrorMessage(new Error('ENOSPC: no space left')),
  'Penyimpanan perangkat penuh. Kosongkan ruang lalu coba lagi.',
  'full storage reading download'
);

// Modul Saya filter checks
assertEqual(MODULE_FILTERS.length, 3, 'Modul Saya filter chip count');
assertEqual(
  MODULE_FILTERS.map((item) => item.label).join('|'),
  'Semua|Sedang dipelajari|Selesai',
  'Modul Saya filter chip labels without Belum dimulai'
);

const sampleModules = [
  {
    id: 1,
    title: 'Modul Belum Mulai',
    description: 'Belum dipelajari',
    cover: null,
    active_unit_count: 3,
    estimated_duration: 600,
    progress_percentage: 0,
    progress: { completed_steps: 0, total_steps: 5, position_label: 'Belum dimulai' },
  },
  {
    id: 2,
    title: 'Modul Sedang Dipelajari',
    description: 'Berjalan',
    cover: null,
    active_unit_count: 3,
    estimated_duration: 600,
    progress_percentage: 66,
    progress: { completed_steps: 2, total_steps: 3, position_label: 'Unit 2 dari 3' },
  },
  {
    id: 3,
    title: 'Modul Selesai',
    description: 'Tuntas',
    cover: null,
    active_unit_count: 3,
    estimated_duration: 600,
    progress_percentage: 100,
    progress: { completed_steps: 3, total_steps: 3, position_label: '3 Unit tuntas' },
  },
];

assertEqual(
  filterModules(sampleModules, 'all').map((m) => m.id).join(','),
  '1,2,3',
  'Semua filter includes not started, in progress, and completed modules'
);
assertEqual(
  filterModules(sampleModules, 'in_progress').map((m) => m.id).join(','),
  '2',
  'Sedang dipelajari excludes not started and completed modules'
);
assertEqual(
  filterModules(sampleModules, 'completed').map((m) => m.id).join(','),
  '3',
  'Selesai includes only 100% progress modules'
);
assertEqual(
  getModuleFilterEmptyState('in_progress').emptyTitle,
  'Belum ada modul yang sedang dipelajari.',
  'empty state message for Sedang dipelajari'
);

// Bottom navigation 5-tab checks
assertEqual(APP_TABS.length, 5, '5 bottom navigation tabs');
assertEqual(
  APP_TABS.map((tab) => tab.name).join(','),
  'home,modules,history,achievements,profile',
  '5 tab route order'
);
assertEqual(
  APP_TABS.map((tab) => tab.label).join(','),
  'Beranda,Modul,Riwayat,Pencapaian,Profil',
  '5 tab label order'
);
assertEqual(
  TAB_MIN_FONT_SIZE >= 11,
  true,
  'tab label font size is at least 11'
);

// Verify no Progress route or links to Progress screen exist
declare const require: (id: string) => unknown;
declare const process: { cwd: () => string };
type FsModule = {
  readdirSync: (
    dir: string,
    opts: { withFileTypes: true }
  ) => { name: string; isDirectory: () => boolean }[];
  existsSync: (p: string) => boolean;
  readFileSync: (p: string, enc: 'utf8') => string;
};
type PathModule = {
  resolve: (...parts: string[]) => string;
  join: (...parts: string[]) => string;
};
const fs = require('node:fs') as FsModule;
const path = require('node:path') as PathModule;

const srcRoot = path.resolve(process.cwd(), 'src');
function walkTsFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkTsFiles(fullPath));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

const srcFiles = walkTsFiles(srcRoot);
assertEqual(
  fs.existsSync(path.join(srcRoot, 'app', '(app)', '(tabs)', 'progress.tsx')),
  false,
  'progress tab screen must not exist'
);
assertEqual(
  fs.existsSync(path.join(srcRoot, 'app', '(app)', 'progress.tsx')),
  false,
  'progress app screen must not exist'
);
for (const file of srcFiles) {
  const content = fs.readFileSync(file, 'utf8');
  if (
    /['"`](\/\(app\)\/\(tabs\)\/progress|\/progress)['"`]/.test(content) ||
    /name=["']progress["']/.test(content)
  ) {
    throw new Error(`Unexpected Progress route/link found in ${file}`);
  }
  const normalizedPath = file.replace(/\\/g, '/');
  if (!normalizedPath.endsWith('src/theme/colors.ts')) {
    if (/#[0-9a-fA-F]{3,8}\b/.test(content) || /\brgba?\(/.test(content)) {
      throw new Error(`Hardcoded color found outside theme/colors.ts in ${file}`);
    }
  }
}

// Achievements sorting, milestone threshold, and badge grid checks
const sortedCerts = sortCertificatesNewestFirst([
  { id: 1, title: 'Lama', issued_at: '2026-11-18T00:00:00Z', type: 'module' },
  { id: 2, title: 'Terbaru', issued_at: '2026-12-09T00:00:00Z', type: 'milestone' },
  { id: 3, title: 'Menengah', issued_at: '2026-12-02T00:00:00Z', type: 'module' },
]);
assertEqual(
  sortedCerts.map((c) => c.id).join(','),
  '2,3,1',
  'certificates sorted newest first'
);
assertEqual(
  isMilestoneCertificate(sortedCerts[0]),
  true,
  'milestone certificate detection'
);
assertEqual(
  isMilestoneCertificate(sortedCerts[1]),
  false,
  'module certificate detection'
);
assertEqual(
  parseMilestoneProgress(),
  null,
  'milestone card hidden when server/config data unavailable'
);
assertEqual(
  parseMilestoneProgress({ completedModules: 3, targetModules: 3 }),
  null,
  'milestone card hidden once threshold reached'
);
const milestone = parseMilestoneProgress({
  completedModules: 2,
  targetModules: 3,
});
assertEqual(milestone?.percentage, 67, 'milestone percentage from server values');
assertEqual(milestone?.remaining, 1, 'milestone remaining modules');
assertEqual(
  chunkItems([1, 2, 3], 2).map((row) => row.join('-')).join('|'),
  '1-2|3',
  'badge 2-column grid chunking'
);

// Profile screen routes and stat links checks
const profileSource = fs.readFileSync(
  path.join(srcRoot, 'app', '(app)', '(tabs)', 'profile.tsx'),
  'utf8'
);
assertEqual(
  profileSource.includes("pathname: '/(app)/(tabs)/achievements'") &&
    profileSource.includes("tab: 'certificates'") &&
    profileSource.includes("tab: 'badges'"),
  true,
  'profile stats link to Achievements screen'
);
assertEqual(
  profileSource.includes("'/account/information'") &&
    profileSource.includes("'/account/password'") &&
    profileSource.includes("'/account/delete'"),
  true,
  'profile menu uses existing account routes only'
);

// Detail Modul timeline ordering, conditions, locking, primary CTA, tabs, and no-score checks
const scrambledModuleBase = {
  id: 10,
  title: 'Pengelolaan Keuangan UMKM',
  description: 'Belajar arus kas usaha kecil.',
  learning_objectives: 'Mampu mencatat pemasukan dan pengeluaran.',
  progress_percentage: 0,
  progress: { completed_steps: 0, total_steps: 4, position_label: 'Belum dimulai' },
  steps: [
    { id: 99, title: 'Post-test', type: 'post_test', status: 'belum' as const },
    { id: 102, title: 'Unit 2', type: 'unit', status: 'belum' as const },
    { id: 101, title: 'Unit 1', type: 'unit', status: 'belum' as const },
    { id: 98, title: 'Pre-test', type: 'pre_test', status: 'belum' as const },
  ],
  units: [
    { id: 102, title: 'Pengeluaran Harian', sequence_order: 2, status: 'belum' as const },
    { id: 101, title: 'Pemasukan Usaha', sequence_order: 1, status: 'belum' as const },
  ],
};

// Condition 1: Not started (Pre-test open, units & Post-test locked, scrambled steps corrected)
const condNotStartedModule = {
  ...scrambledModuleBase,
  pre_test: { status: 'belum' as const },
  post_test: { status: 'terkunci' as const },
};
assertEqual(
  detectStepsOrderMismatch(condNotStartedModule.steps, condNotStartedModule.units),
  true,
  'detects out-of-order server steps[]'
);
const notStartedTimeline = buildOrderedModuleTimeline({ module: condNotStartedModule });
assertEqual(
  notStartedTimeline.map((s) => `${s.kind}:${s.sequenceOrder ?? ''}`).join(','),
  'pre_test:,unit:1,unit:2,post_test:',
  'forces Pre-test first, units sorted by sequence_order, Post-test last'
);
assertEqual(notStartedTimeline[0].locked, false, 'Pre-test open when not started');
assertEqual(notStartedTimeline[1].locked, true, 'Unit 1 locked before Pre-test');
assertEqual(notStartedTimeline[3].locked, true, 'Post-test locked before Pre-test');
const notStartedCond = getModuleCondition({ module: condNotStartedModule });
assertEqual(notStartedCond, 'not_started', 'not_started condition');
assertEqual(
  getPrimaryModuleAction({
    module: condNotStartedModule,
    timeline: notStartedTimeline,
    condition: notStartedCond,
  }).label,
  'Mulai Pre-test',
  'primary button for not_started'
);

// Condition 2: In progress (Pre-test done, Unit 1 done, Unit 2 active, Unit 3 locked)
const condInProgressModule = {
  ...scrambledModuleBase,
  progress_percentage: 33,
  pre_test: { status: 'selesai' as const },
  post_test: { status: 'terkunci' as const },
  steps: [
    { id: 103, title: 'Unit 3', type: 'unit', status: 'belum' as const, locked: true },
  ],
  units: [
    { id: 101, title: 'Pemasukan Usaha', sequence_order: 1, status: 'selesai' as const },
    { id: 102, title: 'Pengeluaran Harian', sequence_order: 2, status: 'sedang' as const },
    { id: 103, title: 'Laporan Kas', sequence_order: 3, status: 'belum' as const },
  ],
};
const inProgressTimeline = buildOrderedModuleTimeline({ module: condInProgressModule });
assertEqual(inProgressTimeline[1].status, 'selesai', 'Unit 1 completed');
assertEqual(inProgressTimeline[2].status, 'sedang', 'Unit 2 in progress');
assertEqual(inProgressTimeline[3].locked, true, 'Unit 3 respects server lock');
assertEqual(inProgressTimeline[4].locked, true, 'Post-test remains locked');
const inProgressCond = getModuleCondition({ module: condInProgressModule });
assertEqual(inProgressCond, 'in_progress', 'in_progress condition');
assertEqual(
  getPrimaryModuleAction({
    module: condInProgressModule,
    timeline: inProgressTimeline,
    condition: inProgressCond,
  }).label,
  'Lanjutkan Unit 2',
  'primary button continues current unit'
);

// Condition 3: All units done -> Post-test unlocked at bottom
const condPostReadyModule = {
  ...scrambledModuleBase,
  progress_percentage: 100,
  pre_test: { status: 'selesai' as const },
  post_test: { status: 'belum' as const },
  steps: [],
  units: [
    { id: 101, title: 'Pemasukan Usaha', sequence_order: 1, status: 'selesai' as const },
    { id: 102, title: 'Pengeluaran Harian', sequence_order: 2, status: 'selesai' as const },
  ],
};
const postReadyTimeline = buildOrderedModuleTimeline({ module: condPostReadyModule });
assertEqual(postReadyTimeline[3].kind, 'post_test', 'Post-test is last item');
assertEqual(postReadyTimeline[3].locked, false, 'Post-test unlocked when all units complete');
const postReadyCond = getModuleCondition({ module: condPostReadyModule });
assertEqual(postReadyCond, 'ready_for_post_test', 'ready_for_post_test condition');
assertEqual(
  getPrimaryModuleAction({
    module: condPostReadyModule,
    timeline: postReadyTimeline,
    condition: postReadyCond,
  }).label,
  'Mulai Post-test',
  'primary button for ready_for_post_test'
);

// Condition 4: Module completed (100% + post_test selesai)
const condCompletedModule = {
  ...condPostReadyModule,
  post_test: { status: 'selesai' as const },
};
const completedTimeline = buildOrderedModuleTimeline({ module: condCompletedModule });
const completedCond = getModuleCondition({ module: condCompletedModule });
assertEqual(completedCond, 'completed', 'completed condition');
assertEqual(
  getPrimaryModuleAction({
    module: condCompletedModule,
    timeline: completedTimeline,
    condition: completedCond,
  }).label,
  'Lihat hasil',
  'primary button for completed module'
);
assertEqual(
  findModuleBadge(
    [{ id: 7, module: { id: 10, title: 'Pengelolaan Keuangan UMKM' }, earned_at: '2026-12-09T00:00:00Z' }],
    10
  )?.id,
  7,
  'matches module badge'
);
assertEqual(
  findModuleCertificate(
    [
      { id: 9, title: 'Sertifikat Milestone', type: 'milestone' },
      { id: 8, module_title: 'Pengelolaan Keuangan UMKM', type: 'module' },
    ],
    'Pengelolaan Keuangan UMKM'
  )?.id,
  8,
  'matches non-milestone module certificate'
);

// Condition 5: Archived module
const condArchivedModule = {
  ...condInProgressModule,
  status: 'archived',
};
const archivedTimeline = buildOrderedModuleTimeline({ module: condArchivedModule });
assertEqual(archivedTimeline[2].locked, true, 'archived module locks learning steps');
const archivedCond = getModuleCondition({ module: condArchivedModule });
assertEqual(archivedCond, 'archived', 'archived condition');
assertEqual(
  getPrimaryModuleAction({
    module: condArchivedModule,
    timeline: archivedTimeline,
    condition: archivedCond,
  }).disabled,
  true,
  'archived primary button disabled'
);

// Tab visibility when endpoints are unavailable
assertEqual(
  getVisibleModuleTabs({ hasForumEndpoint: false, hasDownloadEndpoint: true })
    .map((t) => t.key)
    .join(','),
  'materi,unduhan',
  'hides Forum tab when forum endpoint unavailable'
);
assertEqual(
  getVisibleModuleTabs({ hasForumEndpoint: true, hasDownloadEndpoint: false })
    .map((t) => t.key)
    .join(','),
  'materi,forum',
  'hides Unduhan tab when download endpoint unavailable'
);

// Ensure Detail Modul screen and timeline never display test scores
const moduleDetailSource = fs.readFileSync(
  path.join(srcRoot, 'app', '(app)', 'modules', '[moduleId].tsx'),
  'utf8'
);
const timelineStepSource = fs.readFileSync(
  path.join(srcRoot, 'components', 'ModuleTimelineStep.tsx'),
  'utf8'
);
assertEqual(
  /pre_score|post_score|score_difference/.test(moduleDetailSource) ||
    /pre_score|post_score|score_difference/.test(timelineStepSource),
  false,
  'Detail Modul does not display test scores'
);
assertEqual(
  moduleDetailSource.includes('HAS_DOWNLOAD_ENDPOINT = false') &&
    !moduleDetailSource.includes('ModuleDownloadsTab'),
  true,
  'Detail Modul hides Unduhan tab and uses scrollable header'
);
assertEqual(
  moduleDetailSource.includes('<ScrollView') &&
    moduleDetailSource.includes('topContent={scrollableTopContent}'),
  true,
  'Detail Modul header scrolls away on both Materi and Forum tabs'
);

// Forum labels, dropdown, Beranda layout, and Unit navigation checks
const moduleForumSource = fs.readFileSync(
  path.join(srcRoot, 'components', 'ModuleForum.tsx'),
  'utf8'
);
assertEqual(
  moduleForumSource.includes('Mulai Percakapan') &&
    !moduleForumSource.includes('Buat topik'),
  true,
  'Forum uses Mulai Percakapan instead of Buat topik'
);
assertEqual(
  moduleForumSource.includes('Tautkan ke unit (opsional)') &&
    moduleForumSource.includes('unitDropdownOpen'),
  true,
  'Forum renders unit link selector as a dropdown'
);

const unitScreenSource = fs.readFileSync(
  path.join(srcRoot, 'app', '(app)', 'units', '[unitId].tsx'),
  'utf8'
);
assertEqual(
  unitScreenSource.includes('MaroonHeaderBanner') &&
    unitScreenSource.includes('<ScrollView') &&
    unitScreenSource.includes('onBack={handleBack}') &&
    unitScreenSource.includes('Kerjakan kuis'),
  true,
  'Unit screen uses scrollable MaroonHeaderBanner with back navigation and bottom action bar'
);

assertEqual(
  !timelineStepSource.includes('Pelajari ulang') &&
    timelineStepSource.includes('{canPress ? ('),
  true,
  'Timeline step omits Pelajari ulang button while keeping completed unit card pressable'
);

const resultItemSource = fs.readFileSync(
  path.join(srcRoot, 'components', 'ResultItem.tsx'),
  'utf8'
);
assertEqual(
  resultItemSource.includes('colors.danger') &&
    resultItemSource.includes('colors.success') &&
    resultItemSource.includes('Pembahasan'),
  true,
  'ResultItem uses red/green status colors and highlighted answer/explanation blocks'
);

const quizScreenSource = fs.readFileSync(
  path.join(srcRoot, 'app', '(app)', 'units', '[unitId]', 'quiz.tsx'),
  'utf8'
);
assertEqual(
  quizScreenSource.includes('Skor kuis unit') &&
    quizScreenSource.includes('borderColor: colors.primary'),
  true,
  'Unit quiz result highlights score card and adds outline to Ulangi kuis button'
);

const homeScreenSource = fs.readFileSync(
  path.join(srcRoot, 'app', '(app)', '(tabs)', 'home.tsx'),
  'utf8'
);
assertEqual(
  homeScreenSource.includes('HomeGreetingHeader') &&
    homeScreenSource.includes('Progres belajar:') &&
    !homeScreenSource.includes('MaroonSheetHeader'),
  true,
  'Beranda uses light greeting header and matches visual layout'
);

const certificateDetailSource = fs.readFileSync(
  path.join(srcRoot, 'app', '(app)', 'certificates', '[certificateId].tsx'),
  'utf8'
);
assertEqual(
  certificateDetailSource.includes('title="Bagikan"') &&
    certificateDetailSource.includes('borderColor: colors.primary'),
  true,
  'Certificate detail Bagikan button has maroon outline'
);

const testScreenSource = fs.readFileSync(
  path.join(srcRoot, 'app', '(app)', 'modules', '[moduleId]', 'tests', '[type].tsx'),
  'utf8'
);
const badgeCelebrationSource = fs.readFileSync(
  path.join(srcRoot, 'components', 'BadgeCelebrationModal.tsx'),
  'utf8'
);
assertEqual(
  testScreenSource.includes('BadgeCelebrationModal') &&
    !testScreenSource.includes('title="Selamat!"') &&
    !badgeCelebrationSource.includes('Selamat!') &&
    badgeCelebrationSource.includes('ConfettiPiece'),
  true,
  'Post-test shows badge celebration modal with confetti instead of Selamat popup'
);
assertEqual(
  testScreenSource.indexOf('Lencana baru diraih') > -1 &&
    testScreenSource.indexOf('Lencana baru diraih') <
      testScreenSource.indexOf('{result.score}%'),
  true,
  'Post-test result places highlighted badge card above highlighted score card'
);

const buttonSource = fs.readFileSync(
  path.join(srcRoot, 'components', 'Button.tsx'),
  'utf8'
);
assertEqual(
  buttonSource.includes("variant === 'secondary'") &&
    buttonSource.includes('colors.primary') &&
    buttonSource.includes('borderWidth'),
  true,
  'Secondary buttons have maroon outline by default'
);

const questionOptionSource = fs.readFileSync(
  path.join(srcRoot, 'components', 'QuestionOption.tsx'),
  'utf8'
);
assertEqual(
  questionOptionSource.includes('accessibilityRole="checkbox"') &&
    questionOptionSource.includes('accessibilityRole="radio"'),
  true,
  'QuestionOption distinguishes checkbox UI from multiple-choice radio UI'
);

const moduleHistorySource = fs.readFileSync(
  path.join(srcRoot, 'app', '(app)', 'history', '[moduleId].tsx'),
  'utf8'
);
assertEqual(
  !moduleHistorySource.includes('Perbandingan skor') &&
    !moduleHistorySource.includes('Progres unit') &&
    moduleHistorySource.includes('Rekap unit') &&
    moduleHistorySource.indexOf('Semua pengerjaan') <
      moduleHistorySource.indexOf('>Selisih<'),
  true,
  'Module history removes Perbandingan skor, puts Selisih after Semua pengerjaan, and uses Rekap unit box'
);

const accountInfoSource = fs.readFileSync(
  path.join(srcRoot, 'app', '(app)', 'account', 'information.tsx'),
  'utf8'
);
assertEqual(
  profileSource.includes('Edit Profile') &&
    !profileSource.includes('Ubah nama') &&
    accountInfoSource.includes('expo-image-picker') &&
    accountInfoSource.includes('updateProfilePhoto'),
  true,
  'Profile uses Edit Profile button and Edit Profile screen supports profile photo upload'
);

assertEqual(
  unitScreenSource.includes('Kerjakan kuis ulang') &&
    quizScreenSource.includes('markUnitQuizCompleted'),
  true,
  'Unit screen switches quiz button to Kerjakan kuis ulang after completion'
);

const loginSource = fs.readFileSync(
  path.join(srcRoot, 'app', '(auth)', 'login.tsx'),
  'utf8'
);
const registerSource = fs.readFileSync(
  path.join(srcRoot, 'app', '(auth)', 'register.tsx'),
  'utf8'
);
assertEqual(
  loginSource.includes("flexDirection: 'row'") &&
    loginSource.includes("alignItems: 'center'") &&
    registerSource.includes("flexDirection: 'row'") &&
    registerSource.includes("alignItems: 'center'"),
  true,
  'Auth screens align inline Daftar and Masuk links in centered flex rows'
);

const readingDownloadComponentSource = fs.readFileSync(
  path.join(srcRoot, 'components', 'UnitReadingDownload.tsx'),
  'utf8'
);
assertEqual(
  accountInfoSource.includes("router.replace('/(app)/(tabs)/profile')") &&
    testScreenSource.includes('getModuleHistory') &&
    readingDownloadComponentSource.includes('available !== false') &&
    readingDownloadErrorMessage({ status: 404 }) ===
      'Bacaan PDF belum tersedia untuk unit ini.',
  true,
  'Edit profile redirects back, completed tests resolve attemptId via history, and PDF download is enabled unless available===false'
);

assertEqual(
  resultItemSource.includes('toKeyArray') &&
    resultItemSource.includes('item.learner_answers ?? item.selected_keys ?? item.learner_answer'),
  true,
  'ResultItem safely normalizes undefined or singular answer keys'
);

const readingContentSource = fs.readFileSync(
  path.join(srcRoot, 'components', 'UnitReadingContent.tsx'),
  'utf8'
);
assertEqual(
  readingContentSource.includes('systemFonts={systemFonts}') &&
    readingContentSource.includes("'PlusJakartaSans_700Bold'") &&
    readingContentSource.includes('markerTextStyle') &&
    readingContentSource.includes('normalizeReadingHtml'),
  true,
  'UnitReadingContent registers custom PlusJakartaSans fonts and normalizes spacing cleanly'
);

const readingPdfFallbackSource = fs.readFileSync(
  path.join(srcRoot, 'utils', 'readingPdfFallback.ts'),
  'utf8'
);
assertEqual(
  readingPdfFallbackSource.includes('shouldFallbackToLocalReadingPdf') &&
    readingPdfFallbackSource.includes('Print.printToFileAsync') &&
    readingPdfFallbackSource.includes('inlinePrivateReadingImages') &&
    readingPdfFallbackSource.includes('normalizeReadingHtml') &&
    !readingPdfFallbackSource.includes('Buffer.from'),
  true,
  'readingPdfFallback generates multi-page local PDFs via expo-print with inlined private images and without Node Buffer'
);

const unitReadingDownloadSource = fs.readFileSync(
  path.join(srcRoot, 'components', 'UnitReadingDownload.tsx'),
  'utf8'
);
assertEqual(
  unitReadingDownloadSource.includes('shouldFallbackToLocalReadingPdf') &&
    unitReadingDownloadSource.includes('generateLocalUnitReadingPdf') &&
    unitReadingDownloadSource.includes('isSizeLimitPdfReason'),
  true,
  'UnitReadingDownload falls back to local PDF generation when server rejects oversized reading material'
);

const unitDetailSource = fs.readFileSync(
  path.join(srcRoot, 'app', '(app)', 'units', '[unitId].tsx'),
  'utf8'
);
assertEqual(
  unitDetailSource.includes('readingHtml={unit.reading_content}') &&
    unitDetailSource.includes('unitTitle={unit.title}'),
  true,
  'Unit detail passes unit reading HTML and metadata to UnitReadingDownload'
);

assertEqual(
  hasHtmlTags('<p>Sebuah merek minuman kopi lokal</p>'),
  true,
  'hasHtmlTags detects HTML tags in question prompts'
);
assertEqual(
  hasHtmlTags('Pertanyaan tanpa tag HTML'),
  false,
  'hasHtmlTags returns false for plain text prompts'
);
assertEqual(
  normalizeCompactHtml('<p>Strategi <strong>brand</strong>&nbsp;lokal</p>'),
  '<span>Strategi <strong>brand</strong>&nbsp;lokal</span>',
  'normalizeCompactHtml unwraps a single paragraph while keeping inline formatting'
);
assertEqual(
  htmlToPlainText('<p>Pilihan &amp; jawaban &quot;utama&quot;<br />Baris 2</p>'),
  'Pilihan & jawaban "utama"\nBaris 2',
  'htmlToPlainText strips tags and decodes HTML entities cleanly'
);
assertEqual(
  decodeHtmlEntities('A &ndash; B &amp; C &#39;D&#39;'),
  "A – B & C 'D'",
  'decodeHtmlEntities decodes named and numeric entities'
);

const htmlTextComponentSource = fs.readFileSync(
  path.join(srcRoot, 'components', 'HtmlText.tsx'),
  'utf8'
);
assertEqual(
  htmlTextComponentSource.includes('RenderHTML') &&
    quizScreenSource.includes('<HtmlText') &&
    testScreenSource.includes('<HtmlText') &&
    resultItemSource.includes('<HtmlText') &&
    questionOptionSource.includes('htmlToPlainText(label)'),
  true,
  'Unit quiz, pre/posttest, options, and results render HTML safely without raw tags'
);

assertEqual(
  formatModuleLearnerCount(24),
  'Diakses 24 learner',
  'formatModuleLearnerCount formats positive integer learner count'
);
assertEqual(
  formatModuleLearnerCount(0),
  'Diakses 0 learner',
  'formatModuleLearnerCount formats zero learner count'
);
assertEqual(
  formatModuleLearnerCount(null),
  null,
  'formatModuleLearnerCount omits null or missing learner counts'
);
assertEqual(
  formatModuleLearnerCount(-3),
  null,
  'formatModuleLearnerCount rejects negative learner counts'
);

const moduleCardSource = fs.readFileSync(
  path.join(srcRoot, 'components', 'ModuleCard.tsx'),
  'utf8'
);
const learningApiSource = fs.readFileSync(
  path.join(srcRoot, 'api', 'learning.ts'),
  'utf8'
);
assertEqual(
  learningApiSource.includes('learner_count?: number | null') &&
    learningApiSource.includes('creator_name?: string | null') &&
    moduleCardSource.includes('formatModuleLearnerCount(module.learner_count)') &&
    moduleCardSource.includes('formatModuleCreatorName(module.creator_name)') &&
    moduleDetailSource.includes('formatModuleLearnerCount(module.learner_count)') &&
    moduleDetailSource.includes('formatModuleCreatorName(module.creator_name)'),
  true,
  'ModuleSummary, ModuleCard, and ModuleDetailScreen surface module learner_count and creator_name'
);

assertEqual(
  formatModuleCreatorName('Ayu Pratama'),
  'Oleh Ayu Pratama',
  'formatModuleCreatorName formats admin creator name cleanly'
);
assertEqual(
  formatModuleCreatorName('  Ayu Pratama (akun dihapus)  '),
  'Oleh Ayu Pratama (akun dihapus)',
  'formatModuleCreatorName preserves soft-deleted admin suffix'
);
assertEqual(
  formatModuleCreatorName('   '),
  null,
  'formatModuleCreatorName ignores blank creator names'
);

assertEqual(
  unitDetailSource.includes(
    'Kerjakan kuis terlebih dahulu agar bisa mengakses unit berikutnya.'
  ) &&
    !unitDetailSource.includes('Belum bisa memuat unit berikutnya.'),
  true,
  'Unit screen prompts learner to finish the quiz first to access the next unit'
);

assertEqual(
  timelineStepSource.includes('stepKindMeta') &&
    timelineStepSource.includes('list.bullet.clipboard.fill') &&
    timelineStepSource.includes('checkmark.seal.fill') &&
    testScreenSource.includes('Pre-test · Evaluasi awal') &&
    testScreenSource.includes('Post-test · Evaluasi akhir'),
  true,
  'Pre-test and post-test steps and entry screens show distinct test icons'
);

assertEqual(
  getPostTestCelebrationTier(49),
  'none',
  'Post-test below passing grade 50 returns none tier'
);
assertEqual(
  getPostTestCelebrationTier(50),
  'pass',
  'Post-test at passing grade 50 returns pass tier'
);
assertEqual(
  getPostTestCelebrationTier(79),
  'pass',
  'Post-test at 79 returns pass tier'
);
assertEqual(
  getPostTestCelebrationTier(80),
  'excellent',
  'Post-test at 80 returns excellent tier'
);
assertEqual(
  getPostTestCelebrationTier(100),
  'excellent',
  'Post-test at 100 returns excellent tier'
);

assertEqual(
  resolvePostTestBadge({
    type: 'post',
    score: 40,
    serverResultBadge: null,
    serverBadges: [],
    moduleId: 8,
    moduleTitle: 'Supply Chain',
  }),
  null,
  'Post-test below passing grade 50 does not award fallback badge'
);

const passBadge = resolvePostTestBadge({
  type: 'post',
  score: 50,
  serverResultBadge: null,
  serverBadges: [],
  moduleId: 8,
  moduleTitle: 'Supply Chain',
});
assertEqual(
  passBadge?.module.title,
  'Supply Chain',
  'Post-test at passing grade 50 resolves module badge'
);

assertEqual(
  badgeCelebrationSource.includes('EXCELLENT_CONFETTI_SPECS') &&
    badgeCelebrationSource.includes('Luar Biasa! Excellent!') &&
    badgeCelebrationSource.includes('Passed! Lulus Post-test') &&
    testScreenSource.includes('getPostTestCelebrationTier') &&
    testScreenSource.includes('resolvePostTestBadge'),
  true,
  'Post-test celebration modal differentiates pass (50+) and festive excellent (80+) tiers'
);

console.log('Client feature regression checks passed.');
