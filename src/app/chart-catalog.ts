import type { Chart } from '../domain/chart.js';
import { loadChart } from '../infra/chart-repo.js';

export interface ChartAsset {
  path: string;
  json: string;
}

export interface ChartOption {
  path: string;
  label: string;
  chart: Chart;
}

export interface ChartCatalogResult {
  options: ChartOption[];
  errors: string[];
}

function basename(path: string): string {
  const parts = path.split('/');
  const tail = parts[parts.length - 1];
  return tail ?? path;
}

export function pickInitialChartPath(paths: string[]): string | undefined {
  if (paths.length === 0) {
    return undefined;
  }

  const sorted = [...paths].sort((a, b) => a.localeCompare(b));
  const preferred = sorted.find((path) => basename(path) === 'default.json');
  return preferred ?? sorted[0];
}

export function buildChartOptions(assets: ChartAsset[]): ChartCatalogResult {
  const optionsRaw: Array<{ path: string; filename: string; title: string; chart: Chart }> = [];
  const errors: string[] = [];

  for (const asset of [...assets].sort((a, b) => a.path.localeCompare(b.path))) {
    try {
      const chart = loadChart(asset.json);
      optionsRaw.push({
        path: asset.path,
        filename: basename(asset.path),
        title: chart.title,
        chart
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(`${asset.path}: ${message}`);
    }
  }

  const titleCount = new Map<string, number>();
  for (const option of optionsRaw) {
    titleCount.set(option.title, (titleCount.get(option.title) ?? 0) + 1);
  }

  const options = optionsRaw.map((option) => ({
    path: option.path,
    label: (titleCount.get(option.title) ?? 0) > 1 ? `${option.title} (${option.filename})` : option.title,
    chart: option.chart
  }));

  return {
    options,
    errors
  };
}

export type ChartRawLoader = () => Promise<string>;

export async function loadChartAssets(loaders: Record<string, ChartRawLoader>): Promise<ChartAsset[]> {
  const entries = await Promise.all(
    Object.entries(loaders).map(async ([path, load]) => ({
      path,
      json: await load()
    }))
  );

  return entries.sort((a, b) => a.path.localeCompare(b.path));
}

export function toPublicChartPath(path: string): string {
  if (path.startsWith('../charts/')) {
    return `/charts/${path.slice('../charts/'.length)}`;
  }
  if (path.startsWith('/charts/')) {
    return path;
  }
  return path;
}
