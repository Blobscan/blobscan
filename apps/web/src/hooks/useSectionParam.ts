import { useMemo } from "react";

import { z } from "@blobscan/zod";

import { useUrlState } from "./useUrlState";

/**
 * The selected section of a page with section tabs, from a URL param:
 * `section` by default. The default section is not written to the URL. An
 * unknown value, or a section that is not available, selects the default
 * section.
 *
 * `sections` must be a constant: the URL schema is made from it.
 */
export function useSectionParam<T extends string>(
  sections: readonly [T, ...T[]],
  {
    defaultSection,
    available = sections,
    param = "section",
  }: {
    defaultSection: T;
    /** The sections that the page shows. All the sections by default. */
    available?: readonly T[];
    /** The name of the URL param. */
    param?: "section" | "tab";
  }
) {
  // Without the catch, an unknown value fails the parse, and the URL state
  // is never ready.
  const schema = useMemo(
    () => z.object({ [param]: z.enum(sections).optional().catch(undefined) }),
    [sections, param]
  );
  const { state, updateState, isReady } = useUrlState(schema);
  const requested = (state?.[param] as T | undefined) ?? defaultSection;
  const section = available.includes(requested) ? requested : defaultSection;

  return {
    section,
    setSection: (value: T) =>
      updateState({
        [param]: value !== defaultSection ? value : undefined,
      } as Partial<z.infer<typeof schema>>),
    isReady,
  };
}
