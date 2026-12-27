import { Tooltip, type TooltipProps } from 'recharts';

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
 * Consistent Recharts tooltip styling layered above chart overlays.
 */
export function ChartTooltip(props: TooltipProps<number, string>) {
  return (
    <Tooltip
      separator=": "
      {...props}
      wrapperStyle={{ ...CHART_TOOLTIP_WRAPPER_STYLE, ...props.wrapperStyle }}
      contentStyle={{ ...CHART_TOOLTIP_CONTENT_STYLE, ...props.contentStyle }}
      labelStyle={{ ...CHART_TOOLTIP_LABEL_STYLE, ...props.labelStyle }}
      itemStyle={{ ...CHART_TOOLTIP_ITEM_STYLE, ...props.itemStyle }}
    />
  );
}
