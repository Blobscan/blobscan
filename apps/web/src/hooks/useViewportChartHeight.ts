import { useEffect, useState } from "react";

const CHART_OFFSET_VAR = "--chart-offset";
const CHART_PLOT_SELECTOR = "[data-viewport-chart-plot]";

/**
 * Makes the "2xl" chart of a page fill the viewport height that stays free
 * after the other page content. Thus the page content ends at the bottom of
 * the viewport, and the footer is below it.
 *
 * Give the returned ref to the root element of the page content. The hook
 * sets `--chart-offset` on that element: the height of all the content that
 * is not the chart plot. The chart calculates its height from this value in
 * CSS, so the chart height has no effect on the measurement.
 */
export function useViewportChartHeight<T extends HTMLElement>() {
  const [root, setRoot] = useState<T | null>(null);

  useEffect(() => {
    if (!root) {
      return;
    }

    let offset: number | undefined;

    const update = () => {
      const plot = root.querySelector<HTMLElement>(CHART_PLOT_SELECTOR);

      if (!plot) {
        return;
      }

      const main = root.closest("main");
      const mainMarginBottom = main
        ? parseFloat(getComputedStyle(main).marginBottom) || 0
        : 0;
      const rootBottom = root.getBoundingClientRect().bottom + window.scrollY;
      const nextOffset = Math.ceil(
        rootBottom + mainMarginBottom - plot.offsetHeight
      );

      if (nextOffset !== offset) {
        offset = nextOffset;
        root.style.setProperty(CHART_OFFSET_VAR, `${nextOffset}px`);
      }
    };

    update();

    // The offset changes when the page content changes (for example, the
    // cards load or the control bar wraps) and when the content above the
    // page changes (for example, a banner closes). A change above the page
    // changes the height of the main element or of the layout.
    const observer = new ResizeObserver(update);
    const main = root.closest("main");

    observer.observe(root);

    if (main) {
      observer.observe(main);

      if (main.parentElement) {
        observer.observe(main.parentElement);
      }
    }

    return () => {
      observer.disconnect();
      root.style.removeProperty(CHART_OFFSET_VAR);
    };
  }, [root]);

  return setRoot;
}
