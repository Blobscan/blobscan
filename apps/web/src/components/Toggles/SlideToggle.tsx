import { SlidingLabelToggle } from "./SlidingLabelToggle";

export type SlideToggleVariant = "inline" | "control";

type VariantStyle = {
  button: string;
  labelGrid: string;
  label: string;
  icon: string;
  /** See the waitForSlide prop of SlidingLabelToggle. */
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

/**
 * A SlidingLabelToggle with the style of a variant. A click switches to the
 * other value.
 */
export function SlideToggle<T extends string>({
  options,
  value,
  onChange,
  labels,
  variant = "inline",
}: SlideToggleProps<T>) {
  const styles = VARIANT_STYLES[variant];

  return (
    <SlidingLabelToggle
      options={options}
      value={value}
      labels={labels}
      onChange={onChange}
      getAriaLabel={(nextValue) => `Show values in ${labels[nextValue]}`}
      waitForSlide={styles.waitForSlide}
      className={styles.button}
      labelGridClassName={styles.labelGrid}
      labelClassName={styles.label}
      iconClassName={styles.icon}
    />
  );
}
