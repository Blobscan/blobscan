import type { ButtonHTMLAttributes, MouseEvent, Ref } from "react";
import { forwardRef, useEffect, useRef, useState } from "react";
import { ArrowsRightLeftIcon } from "@heroicons/react/20/solid";
import classNames from "classnames";

// Keep it the same as the duration-300 classes below.
const SLIDE_DURATION_MS = 300;

export type SlidingLabelToggleProps<T extends string> = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onChange" | "value"
> & {
  /**
   * The two values. The label of the first value waits above the pill, and
   * the label of the second value waits below it.
   */
  options: readonly [T, T];
  value: T;
  labels: Record<T, string>;
  onChange: (value: T) => void;
  /**
   * The text that a screen reader says for the button. nextValue is the
   * value that a click selects.
   */
  getAriaLabel: (nextValue: T) => string;
  /**
   * Run onChange after the slide. This is necessary when the parent mounts
   * a new toggle when the value changes (e.g. a new chart).
   */
  waitForSlide?: boolean;
  labelGridClassName?: string;
  labelClassName?: string;
  iconClassName?: string;
};

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function SlidingLabelToggleInner<T extends string>(
  {
    options,
    value,
    labels,
    onChange,
    getAriaLabel,
    waitForSlide = false,
    className,
    labelGridClassName,
    labelClassName,
    iconClassName,
    onClick,
    ...buttonProps
  }: SlidingLabelToggleProps<T>,
  ref: Ref<HTMLButtonElement>
) {
  // The labels move first. Then, if the toggle must wait for the slide,
  // onChange runs after it. A timer is used, not transitionend, because a
  // background tab does not run the transition.
  const [selected, setSelected] = useState(value);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const [firstOption, secondOption] = options;
  const getOtherValue = (v: T) =>
    v === firstOption ? secondOption : firstOption;

  useEffect(() => {
    setSelected(value);
  }, [value]);

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);

    const nextValue = getOtherValue(selected);

    setSelected(nextValue);
    clearTimeout(timeoutRef.current);

    if (!waitForSlide || prefersReducedMotion()) {
      onChange(nextValue);
      return;
    }

    timeoutRef.current = setTimeout(
      () => onChange(nextValue),
      SLIDE_DURATION_MS
    );
  };

  return (
    <button
      type="button"
      ref={ref}
      {...buttonProps}
      onClick={handleClick}
      aria-label={getAriaLabel(getOtherValue(selected))}
      className={classNames(
        "items-center text-sm transition-colors focus-visible:outline-none",
        className
      )}
    >
      {/* Both labels are in one grid cell, so the pill has the width of the
      longest one. The selected label is in place, and the other one waits
      above or below it. */}
      <span className={classNames("grid overflow-hidden", labelGridClassName)}>
        {options.map((option) => (
          <span
            key={option}
            aria-hidden={option !== selected}
            className={classNames(
              "col-start-1 row-start-1 transition-all duration-300 ease-[cubic-bezier(0.4,1.4,0.6,1)] motion-reduce:transition-none",
              labelClassName,
              {
                "translate-y-0 opacity-100": option === selected,
                "-translate-y-full opacity-0":
                  option !== selected && option === firstOption,
                "translate-y-full opacity-0":
                  option !== selected && option === secondOption,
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
          iconClassName,
          { "rotate-180": selected === secondOption }
        )}
      />
    </button>
  );
}

/**
 * A pill that shows the selected one of two values. A click selects the
 * other value. The labels slide, and the arrow icon turns.
 */
export const SlidingLabelToggle = forwardRef(SlidingLabelToggleInner) as <
  T extends string
>(
  props: SlidingLabelToggleProps<T> & { ref?: Ref<HTMLButtonElement> }
) => ReturnType<typeof SlidingLabelToggleInner>;
