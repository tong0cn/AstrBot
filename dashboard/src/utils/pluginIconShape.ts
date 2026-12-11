import { systemConfigApi } from '@/api/v1';

/**
 * Plugin icon shapes are persisted in the system configuration
 * (`dashboard.plugin_icon_shape`) and applied through one shared CSS variable.
 * The radius is a percentage of the icon box, so a single value keeps the same
 * proportions on the 18 px sidebar icons and on the 64-76 px plugin cards.
 * Those icons are always square; on a non-square box a percentage radius turns
 * into elliptical corners instead of a uniform one.
 */
export const PLUGIN_ICON_SHAPES = ['rounded', 'square', 'circle', 'custom'] as const;
export type PluginIconShape = (typeof PLUGIN_ICON_SHAPES)[number];

export const DEFAULT_PLUGIN_ICON_SHAPE: PluginIconShape = 'rounded';
/** 10 px on the 64 px extension logo: the rounding the card always had. */
export const ROUNDED_PLUGIN_ICON_RADIUS_PERCENT = (10 / 64) * 100;
export const DEFAULT_PLUGIN_ICON_RADIUS_PERCENT = 16;

const PLUGIN_ICON_RADIUS_VAR = '--astrbot-plugin-icon-radius';

export function normalizePluginIconShape(value: unknown): PluginIconShape {
  return PLUGIN_ICON_SHAPES.includes(value as PluginIconShape)
    ? (value as PluginIconShape)
    : DEFAULT_PLUGIN_ICON_SHAPE;
}

/**
 * Whole, non-negative percentages only. There is no upper bound: 50% already
 * draws a circle, and the browser caps anything larger.
 */
export function normalizePluginIconRadiusPercent(value: unknown): number {
  if (value === null || value === undefined || value === '') {
    return DEFAULT_PLUGIN_ICON_RADIUS_PERCENT;
  }
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return DEFAULT_PLUGIN_ICON_RADIUS_PERCENT;
  }
  return Math.max(0, Math.round(numeric));
}

/** CSS radius for a shape, as a percentage of the square icon box. */
export function resolvePluginIconRadius(shape: unknown, radiusPercent?: unknown): string {
  switch (normalizePluginIconShape(shape)) {
    case 'square':
      return '0%';
    case 'circle':
      return '50%';
    case 'custom':
      return `${normalizePluginIconRadiusPercent(radiusPercent)}%`;
    default:
      return `${ROUNDED_PLUGIN_ICON_RADIUS_PERCENT}%`;
  }
}

export function applyPluginIconShape(shape: unknown, radiusPercent?: unknown): void {
  if (typeof document === 'undefined') return;
  document.documentElement.style.setProperty(
    PLUGIN_ICON_RADIUS_VAR,
    resolvePluginIconRadius(shape, radiusPercent),
  );
}

type IconShapeConfig = {
  dashboard?: {
    plugin_icon_shape?: unknown;
    plugin_icon_radius?: unknown;
  } | null;
} | null;

/** Adopt the values of a system config payload. */
export function syncPluginIconShapeFromConfig(config: unknown): void {
  const dashboard = (config as IconShapeConfig)?.dashboard;
  applyPluginIconShape(dashboard?.plugin_icon_shape, dashboard?.plugin_icon_radius);
}

let iconShapeRequest: Promise<void> | null = null;

/**
 * Load the saved shape once per page load. The sidebar and the plugin pages
 * render icons before anyone opens the settings page, so the app shell asks for
 * the system configuration on mount; a failure (e.g. a missing config scope)
 * keeps the CSS default instead of blocking the page.
 */
export function loadPluginIconShape(): Promise<void> {
  if (!iconShapeRequest) {
    iconShapeRequest = (async () => {
      try {
        const res = await systemConfigApi.get();
        if (res.data?.status === 'ok') {
          syncPluginIconShapeFromConfig(res.data.data?.config);
        }
      } catch {
        // Fall back to the default shape declared next to the CSS variable.
      }
    })();
  }
  return iconShapeRequest;
}
