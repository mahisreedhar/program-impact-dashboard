import type { TooltipProps } from 'recharts';

export const CHART_TOOLTIP_CONTENT_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid #e7e5e4',
  borderRadius: '0.5rem',
  boxShadow: '0 4px 12px rgb(28 25 23 / 0.08)',
  padding: '0.5rem 0.75rem',
  fontSize: '0.75rem',
  lineHeight: '1.125rem',
} as const;

export const CHART_TOOLTIP_LABEL_STYLE = {
  color: '#44403c',
  fontSize: '0.75rem',
  fontWeight: 600,
  marginBottom: '0.25rem',
} as const;

export const CHART_TOOLTIP_ITEM_STYLE = {
  fontSize: '0.75rem',
  padding: '0.125rem 0',
} as const;

export const CHART_TOOLTIP_WRAPPER_STYLE = {
  zIndex: 20,
  outline: 'none',
} as const;

/**
 * Shared Recharts `<Tooltip />` props for consistent styling above chart overlays.
 *
 * IMPORTANT: Do NOT wrap Recharts `<Tooltip>` in a custom React component. Recharts inspects
 * direct children of `<BarChart>` / `<PieChart>` by component type and silently ignores
 * custom wrapper components at runtime, breaking hover tooltips.
 * Spread `<Tooltip {...CHART_TOOLTIP_PROPS} />` directly inside the chart.
 */
export const CHART_TOOLTIP_PROPS: TooltipProps<number, string> = {
  separator: ': ',
  wrapperStyle: CHART_TOOLTIP_WRAPPER_STYLE,
  contentStyle: CHART_TOOLTIP_CONTENT_STYLE,
  labelStyle: CHART_TOOLTIP_LABEL_STYLE,
  itemStyle: CHART_TOOLTIP_ITEM_STYLE,
};
