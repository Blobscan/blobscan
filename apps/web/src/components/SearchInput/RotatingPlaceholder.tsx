import { useState } from "react";

import styles from "./SearchInput.module.css";

export const SEARCH_PARAMS = [
  "Address",
  "Tx Hash",
  "Blob Versioned Hash",
  "KZG Commitment",
  "KZG Proof",
  "Block Number",
  "Block Hash",
  "Slot",
] as const;

export const SEARCH_LABEL = `Search by ${SEARCH_PARAMS.join(" / ")}`;

/**
 * Shows the search parameters one at a time. Each parameter fades in, stays,
 * and fades out. When the user prefers reduced motion, the full list shows
 * and does not move.
 */
export function RotatingPlaceholder() {
  const [index, setIndex] = useState(0);

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 left-px right-px flex items-center overflow-hidden whitespace-nowrap px-2 text-hint-light dark:text-hint-dark"
    >
      <span className="truncate motion-safe:hidden">{SEARCH_LABEL}</span>
      <span className="truncate motion-reduce:hidden">
        Search by{" "}
        <span
          // The key starts the animation again for each parameter.
          key={index}
          className={styles.placeholderTerm}
          onAnimationEnd={() => setIndex((i) => (i + 1) % SEARCH_PARAMS.length)}
        >
          {SEARCH_PARAMS[index]}
        </span>
      </span>
    </span>
  );
}
