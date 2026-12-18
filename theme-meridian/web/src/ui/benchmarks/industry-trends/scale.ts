export const CHART_HEIGHT = 220;
export const CHART_PADDING = { top: 28, right: 28, bottom: 32, left: 28 };

const MIN_LABEL_WIDTH = 52;

export const createScale = (width: number, count: number, values: number[]) => {
  const { top, right, bottom, left } = CHART_PADDING;
  const low = Math.min(...values);
  const spread = Math.max(...values) - low || 1;
  const step = (width - left - right) / Math.max(count - 1, 1);

  return {
    x: (index: number) => left + index * step,
    y: (value: number) =>
      CHART_HEIGHT -
      bottom -
      16 -
      ((value - low) / spread) * (CHART_HEIGHT - top - bottom - 16),
    nearestIndex: (position: number) =>
      Math.min(count - 1, Math.max(0, Math.round((position - left) / step))),
    /** Counted from the newest quarter, so that one always keeps its label. */
    showsLabel: (index: number) =>
      (count - 1 - index) % Math.ceil(MIN_LABEL_WIDTH / step) === 0,
  };
};

export const nextIndex = (
  key: string,
  current: number | null,
  count: number,
): number | null | undefined => {
  const last = count - 1;

  switch (key) {
    case "ArrowLeft":
      return Math.max(0, (current ?? last) - 1);
    case "ArrowRight":
      return Math.min(last, (current ?? last) + 1);
    case "Home":
      return 0;
    case "End":
      return last;
    case "Escape":
      return null;
    default:
      return undefined;
  }
};
