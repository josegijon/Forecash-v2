/**
 * The cushion's legend key: signal-yellow dashes on a hall-700 hairline,
 * like the line on the chart. The hairline carries the contrast the yellow
 * alone does not have on hall-50.
 */
export const CushionSwatch = () => (
    <svg aria-hidden width="20" height="4" viewBox="0 0 20 4" className="shrink-0">
        <line x1="0" y1="2" x2="20" y2="2" stroke="var(--color-hall-700)" strokeWidth="1" />
        <line x1="0" y1="2" x2="20" y2="2" stroke="var(--color-signal)" strokeWidth="2.5" strokeDasharray="6 4" />
    </svg>
);
