export function portalMobileRowSizes(count: number): number[] {
  const gameCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  if (gameCount === 0) return [];

  const rowCount = Math.ceil(gameCount / 3);
  const baseRowSize = Math.floor(gameCount / rowCount);
  const largerRowCount = gameCount % rowCount;

  return Array.from({ length: rowCount }, (_, index) =>
    baseRowSize + Number(index >= rowCount - largerRowCount),
  );
}
