import { useEffect, useMemo } from "react";
import { useRouter } from "next/compat/router";

import { z } from "@blobscan/zod";

import { useUrlState } from "./useUrlState";

/**
 * The selected section of a page with section tabs, from a URL param:
 * `section` by default. By default, the default section is not written to
 * the URL. An unknown value, or a section that is not available, selects the
 * default section. An old name of a section selects the section that
 * replaced it, and the URL gets the new name.
 *
 * `sections` and `aliases` must be constants: the URL schema is made from
 * them.
 */
/** Gives the section that replaced an old name, if the value is one. */
function resolveAlias<T extends string>(
  aliases: Readonly<Record<string, T>> | undefined,
  value: unknown
): T | undefined {
  return typeof value === "string" && aliases && Object.hasOwn(aliases, value)
    ? aliases[value]
    : undefined;
}

export function useSectionParam<T extends string>(
  sections: readonly [T, ...T[]],
  {
    defaultSection,
    available = sections,
    param = "section",
    writeDefault = false,
    aliases,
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
    /**
     * The old names of the sections, each with the section that replaced
     * it. They keep the old links to the page correct.
     */
    aliases?: Readonly<Record<string, T>>;
  }
) {
  // Without the catch, an unknown value fails the parse, and the URL state
  // is never ready.
  const schema = useMemo(
    () =>
      z.object({
        [param]: z.preprocess(
          (value) => resolveAlias(aliases, value) ?? value,
          z.enum(sections).optional().catch(undefined)
        ),
      }),
    [sections, param, aliases]
  );
  const { state, updateState, isReady } = useUrlState(schema);
  const router = useRouter();
  const replacement = resolveAlias(aliases, router?.query[param]);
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

  // An old name in the URL is replaced by the name of its section.
  useEffect(() => {
    if (isReady && replacement !== undefined) {
      updateState({ [param]: replacement } as Partial<z.infer<typeof schema>>, {
        replace: true,
      });
    }
  }, [isReady, replacement, param, updateState]);

  return {
    section,
    setSection: (value: T) =>
      updateState({
        [param]: writeDefault || value !== defaultSection ? value : undefined,
      } as Partial<z.infer<typeof schema>>),
    isReady,
  };
}
