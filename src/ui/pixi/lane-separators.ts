export const EMPHASIZED_LANE_SEPARATOR_COLUMNS = [1, 4, 6, 9] as const;

export function isEmphasizedLaneSeparator(column: number): boolean {
  return EMPHASIZED_LANE_SEPARATOR_COLUMNS.includes(column as (typeof EMPHASIZED_LANE_SEPARATOR_COLUMNS)[number]);
}
