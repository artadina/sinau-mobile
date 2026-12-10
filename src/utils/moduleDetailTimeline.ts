import type { Badge } from '../api/history';
import type {
  ModuleDetail,
  ModuleStep,
  TestStatus,
  UnitProgressStatus,
} from '../api/learning';
import type { TestInfo } from '../api/tests';
import { isMilestoneCertificate } from './achievements';
import type { CertificateRecord } from './certificates';
import { clampProgressPercentage } from './moduleProgress';

export type ModuleDetailTabKey = 'materi' | 'forum' | 'unduhan';

export type TimelineStepKind = 'pre_test' | 'unit' | 'post_test';

export type TimelineStepStatus = 'selesai' | 'sedang' | 'belum' | 'terkunci';

export type TimelineStepItem = {
  key: string;
  kind: TimelineStepKind;
  title: string;
  status: TimelineStepStatus;
  locked: boolean;
  lockReason?: string;
  unitId?: number;
  sequenceOrder?: number;
  questionCount?: number;
  estimatedMinutes?: number;
  durationSeconds?: number | null;
  hasReading?: boolean;
  quizQuestionCount?: number;
};

export type ModuleCondition =
  | 'archived'
  | 'completed'
  | 'ready_for_post_test'
  | 'in_progress'
  | 'not_started';

export type PrimaryActionPlan = {
  label: string;
  disabled: boolean;
  target:
    | { kind: 'test'; type: 'pre' | 'post' }
    | { kind: 'unit'; unitId: number }
    | null;
};

export function normalizeStepStatus(
  status?: string | null,
  locked?: boolean
): TimelineStepStatus {
  if (locked) return 'terkunci';
  if (status === 'selesai' || status === 'completed') return 'selesai';
  if (status === 'sedang' || status === 'in_progress') return 'sedang';
  if (status === 'terkunci' || status === 'locked') return 'terkunci';
  return 'belum';
}

export function normalizeTestInfoStatus(
  info?: TestInfo | null,
  fallback?: string
): TimelineStepStatus {
  if (info) {
    if (info.locked || info.status === 'terkunci') return 'terkunci';
    if (info.status === 'selesai') return 'selesai';
    if (info.status === 'sedang_berjalan') return 'sedang';
    return 'belum';
  }
  return normalizeStepStatus(fallback);
}

export function isPreTestCompleted(module: Pick<ModuleDetail, 'pre_test'>): boolean {
  const status = module.pre_test?.status;
  return status === 'selesai' || status === 'completed';
}

export function isPostTestCompleted(
  module: Pick<ModuleDetail, 'post_test'>,
  postTestInfo?: TestInfo | null
): boolean {
  if (postTestInfo) {
    return postTestInfo.status === 'selesai';
  }
  const status = module.post_test?.status as string | undefined;
  return status === 'selesai' || status === 'completed';
}

export function detectStepsOrderMismatch(
  steps?: readonly ModuleStep[],
  units?: readonly ModuleDetail['units'][number][]
): boolean {
  if (!steps || steps.length === 0) return false;
  const firstType = steps[0]?.type;
  const lastType = steps[steps.length - 1]?.type;
  if (firstType && !/pre/i.test(firstType)) return true;
  if (lastType && !/post/i.test(lastType)) return true;
  if (units && units.length > 1) {
    const stepUnitIds = steps
      .filter((step) => /unit/i.test(step.type ?? '') && step.id !== undefined)
      .map((step) => Number(step.id));
    const sortedUnitIds = [...units]
      .sort((a, b) => a.sequence_order - b.sequence_order)
      .map((u) => u.id);
    if (
      stepUnitIds.length === sortedUnitIds.length &&
      stepUnitIds.some((id, idx) => id !== sortedUnitIds[idx])
    ) {
      return true;
    }
  }
  return false;
}

function findUnitStepMeta(
  steps: readonly ModuleStep[] | undefined,
  unitId: number
): ModuleStep | undefined {
  if (!steps) return undefined;
  return steps.find(
    (step) =>
      step.id !== undefined &&
      Number(step.id) === unitId &&
      (!step.type || /unit/i.test(step.type))
  );
}

export function buildOrderedModuleTimeline(params: {
  module: ModuleDetail;
  preTestInfo?: TestInfo | null;
  postTestInfo?: TestInfo | null;
}): TimelineStepItem[] {
  const { module, preTestInfo, postTestInfo } = params;
  const archived = module.status === 'archived';
  const preCompleted = isPreTestCompleted(module);

  const preStatus = normalizeTestInfoStatus(
    preTestInfo,
    module.pre_test?.status
  );
  const preLocked = archived
    ? preStatus !== 'selesai'
    : preStatus === 'terkunci';

  const preStep: TimelineStepItem = {
    key: 'pre-test',
    kind: 'pre_test',
    title: preTestInfo?.title?.trim() || 'Pre-test',
    status: preLocked ? 'terkunci' : preStatus,
    locked: preLocked,
    lockReason: archived && preStatus !== 'selesai'
      ? 'Modul ini sudah tidak aktif.'
      : preTestInfo?.message,
    questionCount: preTestInfo?.question_count,
    estimatedMinutes: preTestInfo?.estimated_minutes,
  };

  const sortedUnits = [...module.units].sort(
    (left, right) => left.sequence_order - right.sequence_order
  );

  const unitSteps: TimelineStepItem[] = sortedUnits.map((unit) => {
    const serverStep = findUnitStepMeta(module.steps, unit.id);
    const baseStatus = normalizeStepStatus(
      unit.status as UnitProgressStatus,
      serverStep?.locked
    );
    const serverLocked = serverStep?.locked === true || !preCompleted;
    const locked = archived ? true : serverLocked;
    const status: TimelineStepStatus = locked ? 'terkunci' : baseStatus;

    let lockReason: string | undefined;
    if (archived) {
      lockReason = 'Modul ini sudah tidak aktif.';
    } else if (!preCompleted) {
      lockReason = 'Selesaikan Pre-test dulu';
    } else if (serverStep?.locked) {
      lockReason = 'Selesaikan unit sebelumnya dulu';
    }

    return {
      key: `unit-${unit.id}`,
      kind: 'unit',
      title: unit.title,
      status,
      locked,
      lockReason,
      unitId: unit.id,
      sequenceOrder: unit.sequence_order,
    };
  });

  const postStatusRaw = normalizeTestInfoStatus(
    postTestInfo,
    module.post_test?.status as TestStatus
  );
  const allUnitsCompleted =
    sortedUnits.length > 0 &&
    sortedUnits.every(
      (unit) => normalizeStepStatus(unit.status) === 'selesai'
    );
  const postLockedByServer =
    postStatusRaw === 'terkunci' || !preCompleted || !allUnitsCompleted;
  const postLocked = archived
    ? postStatusRaw !== 'selesai'
    : postLockedByServer;

  let postLockReason: string | undefined;
  if (archived && postStatusRaw !== 'selesai') {
    postLockReason = 'Modul ini sudah tidak aktif.';
  } else if (postLocked) {
    postLockReason =
      postTestInfo?.message?.trim() || 'Terbuka setelah semua unit selesai';
  }

  const postStep: TimelineStepItem = {
    key: 'post-test',
    kind: 'post_test',
    title: postTestInfo?.title?.trim() || 'Post-test',
    status: postLocked ? 'terkunci' : postStatusRaw,
    locked: postLocked,
    lockReason: postLockReason,
    questionCount: postTestInfo?.question_count,
    estimatedMinutes: postTestInfo?.estimated_minutes,
  };

  return [preStep, ...unitSteps, postStep];
}

export function getModuleCondition(params: {
  module: ModuleDetail;
  preTestInfo?: TestInfo | null;
  postTestInfo?: TestInfo | null;
}): ModuleCondition {
  const { module, postTestInfo } = params;
  if (module.status === 'archived') return 'archived';

  const progress = clampProgressPercentage(module.progress_percentage);
  const preComplete = isPreTestCompleted(module);
  const postComplete = isPostTestCompleted(module, postTestInfo);

  if (progress >= 100 && postComplete) {
    return 'completed';
  }

  const sortedUnits = [...module.units].sort(
    (left, right) => left.sequence_order - right.sequence_order
  );
  const allUnitsComplete =
    sortedUnits.length > 0 &&
    sortedUnits.every((unit) => normalizeStepStatus(unit.status) === 'selesai');

  if (preComplete && allUnitsComplete && !postComplete) {
    return 'ready_for_post_test';
  }

  if (preComplete || progress > 0) {
    return 'in_progress';
  }

  return 'not_started';
}

export function getPrimaryModuleAction(params: {
  module: ModuleDetail;
  timeline: readonly TimelineStepItem[];
  condition: ModuleCondition;
}): PrimaryActionPlan {
  const { module, timeline, condition } = params;

  if (condition === 'archived') {
    return {
      label: 'Modul tidak aktif',
      disabled: true,
      target: null,
    };
  }

  if (condition === 'completed') {
    return {
      label: 'Lihat hasil',
      disabled: false,
      target: { kind: 'test', type: 'post' },
    };
  }

  if (!isPreTestCompleted(module)) {
    const preStep = timeline.find((step) => step.kind === 'pre_test');
    return {
      label:
        preStep?.status === 'sedang'
          ? 'Lanjutkan Pre-test'
          : 'Mulai Pre-test',
      disabled: Boolean(preStep?.locked),
      target: { kind: 'test', type: 'pre' },
    };
  }

  const unitSteps = timeline.filter((step) => step.kind === 'unit');
  const currentUnit =
    unitSteps.find((step) => step.status === 'sedang' && !step.locked) ??
    unitSteps.find((step) => step.status === 'belum' && !step.locked);

  if (currentUnit && currentUnit.unitId !== undefined) {
    const unitOrder = currentUnit.sequenceOrder ?? 1;
    return {
      label: `Lanjutkan Unit ${unitOrder}`,
      disabled: false,
      target: { kind: 'unit', unitId: currentUnit.unitId },
    };
  }

  const postStep = timeline.find((step) => step.kind === 'post_test');
  if (postStep && !postStep.locked) {
    return {
      label:
        postStep.status === 'sedang'
          ? 'Lanjutkan Post-test'
          : 'Mulai Post-test',
      disabled: false,
      target: { kind: 'test', type: 'post' },
    };
  }

  return {
    label: 'Mulai Post-test',
    disabled: true,
    target: null,
  };
}

export function getVisibleModuleTabs(options: {
  hasForumEndpoint: boolean;
  hasDownloadEndpoint: boolean;
}): { key: ModuleDetailTabKey; label: string }[] {
  const tabs: { key: ModuleDetailTabKey; label: string }[] = [
    { key: 'materi', label: 'Materi' },
  ];
  if (options.hasForumEndpoint) {
    tabs.push({ key: 'forum', label: 'Forum' });
  }
  if (options.hasDownloadEndpoint) {
    tabs.push({ key: 'unduhan', label: 'Unduhan' });
  }
  return tabs;
}

export function findModuleBadge(
  badges: readonly Badge[],
  moduleId: number
): Badge | null {
  return badges.find((badge) => badge.module.id === moduleId) ?? null;
}

export function findModuleCertificate(
  certificates: readonly CertificateRecord[],
  moduleTitle: string
): CertificateRecord | null {
  const normalizedTarget = moduleTitle.trim().toLowerCase();
  if (!normalizedTarget) return null;
  return (
    certificates.find((certificate) => {
      if (isMilestoneCertificate(certificate)) return false;
      const modTitle = certificate.module_title?.trim().toLowerCase();
      const title = certificate.title?.trim().toLowerCase();
      return modTitle === normalizedTarget || title === normalizedTarget;
    }) ?? null
  );
}
