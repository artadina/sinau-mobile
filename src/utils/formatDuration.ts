export function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes === 0) return `${remainingSeconds} detik`;
  if (remainingSeconds === 0) return `${minutes} menit`;
  return `${minutes} menit ${remainingSeconds} detik`;
}
