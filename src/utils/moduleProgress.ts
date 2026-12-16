export function clampProgressPercentage(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function formatModuleLearnerCount(count?: number | null): string | null {
  if (typeof count !== 'number' || !Number.isFinite(count) || count < 0) {
    return null;
  }
  const whole = Math.floor(count);
  return `Diakses ${whole.toLocaleString('id-ID')} learner`;
}

export function formatModuleCreatorName(
  creatorName?: string | null
): string | null {
  if (typeof creatorName !== 'string') return null;
  const trimmed = creatorName.trim();
  if (!trimmed) return null;
  return `Oleh ${trimmed}`;
}
