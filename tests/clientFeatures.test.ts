import { parseCertificatePair } from '../src/utils/certificates';
import { certificateDownloadErrorMessage } from '../src/utils/certificateDownload';
import { clampProgressPercentage } from '../src/utils/moduleProgress';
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

console.log('Client feature regression checks passed.');
