import { useMemo } from "react";

import { z } from "@blobscan/zod";

import { useUrlState } from "./useUrlState";

/**
 * The selected section of a page with section tabs, from the `section` URL
 * param. The default section is not written to the URL. An unknown value,
 * or a section that is not available, selects the default section.
 *
 * `sections` must be a constant: the URL schema is made from it.
 */
export function useSectionParam<T extends string>(
  sections: readonly [T, ...T[]],
  {
    defaultSection,
    available = sections,
  }: {
    defaultSection: T;
    /** The sections that the page shows. All the sections by default. */
    available?: readonly T[];
  }
) {
  // Without the catch, an unknown value fails the parse, and the URL state
  // is never ready.
  const schema = useMemo(
    () => z.object({ section: z.enum(sections).optional().catch(undefined) }),
    [sections]
  );
  const { state, updateState, isReady } = useUrlState(schema);
  const requested = state?.section ?? defaultSection;
  const section = available.includes(requested) ? requested : defaultSection;

  return {
    section,
    setSection: (value: T) =>
      updateState({
        section: value !== defaultSection ? value : undefined,
      } as Partial<z.infer<typeof schema>>),
    isReady,
  };
}
