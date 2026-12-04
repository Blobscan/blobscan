import { useEffect, useRef, useState } from "react";
import { ArrowsRightLeftIcon } from "@heroicons/react/20/solid";
import classNames from "classnames";

// Keep it the same as the duration-300 classes below.
const SLIDE_DURATION_MS = 300;

export type SlideToggleVariant = "inline" | "control";

type VariantStyle = {
  button: string;
  labelGrid: string;
  label: string;
  icon: string;
  /**
   * Run onChange after the slide. This is necessary when the parent mounts
   * a new toggle when the value changes (e.g. a new chart).
   */
  waitForSlide: boolean;
};

const VARIANT_STYLES: Record<SlideToggleVariant, VariantStyle> = {
  inline: {
    button:
      "-mx-1 inline-flex gap-1 rounded-full px-1 py-0.5 text-icon-light hover:text-iconHighlight-light focus-visible:ring-2 focus-visible:ring-accent-light dark:text-icon-dark dark:hover:text-iconHighlight-dark dark:focus-visible:ring-accent-dark",
    labelGrid: "",
    label: "text-center",
    icon: "h-3 w-3",
    waitForSlide: true,
  },
  control: {
    button:
      "group flex h-9 w-full justify-between gap-2 rounded-lg border border-transparent bg-controlBackground-light px-2 text-left shadow-md hover:border focus-visible:border-indigo-500 focus-visible:ring-2 focus-visible:ring-white active:border-controlBorderHighlight-dark dark:bg-controlBackground-dark dark:hover:border-controlBorderHighlight-dark",
    labelGrid: "justify-items-start",
    label: "",
    icon: "h-4 w-4 shrink-0 text-icon-light group-hover:text-iconHighlight-light dark:text-icon-dark dark:group-hover:text-iconHighlight-dark",
    waitForSlide: false,
  },
};

export type SlideToggleProps<T extends string> = {
  /** The two values. The first one waits above the label, the second below. */
  options: readonly [T, T];
  value: T;
  onChange: (value: T) => void;
  /** The text of each value. */
  labels: Record<T, string>;
  /**
   * "inline" is a small pill for a chart header. "control" has the style of
   * the selects of a control bar.
   */
  variant?: SlideToggleVariant;
};

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * A pill that shows the current value of two values. A click switches to the
 * other value.
 */
export function SlideToggle<T extends string>({
  options,
  value,
  onChange,
  labels,
  variant = "inline",
}: SlideToggleProps<T>) {
  // The labels move first. Then, if the variant must wait for the slide,
  // onChange runs after it. A timer is used, not transitionend, because a
  // background tab does not run the transition.
  const [selected, setSelected] = useState(value);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const styles = VARIANT_STYLES[variant];
  const [first, second] = options;
  const getOther = (v: T) => (v === first ? second : first);

  useEffect(() => {
    setSelected(value);
  }, [value]);

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  const handleClick = () => {
    const next = getOther(selected);

    setSelected(next);
    clearTimeout(timeoutRef.current);

    if (!styles.waitForSlide || prefersReducedMotion()) {
      onChange(next);
      return;
    }

    timeoutRef.current = setTimeout(() => onChange(next), SLIDE_DURATION_MS);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`Show values in ${labels[getOther(selected)]}`}
      className={classNames(
        "items-center text-sm transition-colors focus-visible:outline-none",
        styles.button
      )}
    >
      {/* Both labels are in one grid cell, so the pill has the width of the
      longest one. The current label is in place, and the other one waits
      above (first value) or below (second value) it. */}
      <span className={classNames("grid overflow-hidden", styles.labelGrid)}>
        {options.map((option) => (
          <span
            key={option}
            aria-hidden={option !== selected}
            className={classNames(
              "col-start-1 row-start-1 transition-all duration-300 ease-[cubic-bezier(0.4,1.4,0.6,1)] motion-reduce:transition-none",
              styles.label,
              {
                "translate-y-0 opacity-100": option === selected,
                "-translate-y-full opacity-0":
                  option !== selected && option === first,
                "translate-y-full opacity-0":
                  option !== selected && option === second,
              }
            )}
          >
            {labels[option]}
          </span>
        ))}
      </span>
      <ArrowsRightLeftIcon
        aria-hidden
        className={classNames(
          "transition-transform duration-300 motion-reduce:transition-none",
          styles.icon,
          { "rotate-180": selected === second }
        )}
      />
    </button>
  );
}
