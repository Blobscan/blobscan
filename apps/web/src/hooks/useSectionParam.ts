import { useEffect, useMemo } from "react";

import { z } from "@blobscan/zod";

import { useUrlState } from "./useUrlState";

/**
 * The selected section of a page with section tabs, from a URL param:
 * `section` by default. By default, the default section is not written to
 * the URL. An unknown value, or a section that is not available, selects the
 * default section.
 *
 * `sections` must be a constant: the URL schema is made from it.
 */
export function useSectionParam<T extends string>(
  sections: readonly [T, ...T[]],
  {
    defaultSection,
    available = sections,
    param = "section",
    writeDefault = false,
  }: {
    defaultSection: T;
    /** The sections that the page shows. All the sections by default. */
    available?: readonly T[];
    /** The name of the URL param. */
    param?: "section" | "tab";
    /**
     * Write the default section to the URL. When the URL has no section or
     * an unknown section, the URL gets the default section.
     */
    writeDefault?: boolean;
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
  const isParamMissing = isReady && state?.[param] === undefined;

  // Only a missing or unknown value is changed. A section that is not
  // available yet, for example while the network loads, stays in the URL.
  useEffect(() => {
    if (writeDefault && isParamMissing) {
      updateState(
        { [param]: defaultSection } as Partial<z.infer<typeof schema>>,
        { replace: true }
      );
    }
  }, [writeDefault, isParamMissing, param, defaultSection, updateState]);

  return {
    section,
    setSection: (value: T) =>
      updateState({
        [param]: writeDefault || value !== defaultSection ? value : undefined,
      } as Partial<z.infer<typeof schema>>),
    isReady,
  };
}
