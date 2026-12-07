import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/compat/router";
import type { NextRouter } from "next/router";

import type { z } from "@blobscan/zod";

import { getISODate } from "~/utils";

function toUrlQuery<T extends Record<string, unknown>>(
  state: T
): { [K in keyof T]: string } {
  const query = {} as { [K in keyof T]: string };

  for (const key in state) {
    const value = state[key];

    if (value === undefined || value === null) continue;

    if (Array.isArray(value)) {
      query[key] = value.join(",");
    } else if (value instanceof Date) {
      query[key] = getISODate(value);
    } else {
      query[key] = String(value);
    }
  }

  return query;
}

type RouterQuery = NextRouter["query"];

/**
 * Reads the query of the router. It divides the query into the segments of
 * the route (for example "page" in /stats/[page]) and the params of the URL,
 * and it parses only the params with the schema. A segment can have the name
 * of a param, for example the "page" param of the pagination.
 */
function readRouterQuery<T extends z.ZodObject>(
  { pathname, query }: Pick<NextRouter, "pathname" | "query">,
  schema: T
) {
  // The names of the dynamic segments: [name], [...name] and [[...name]].
  const segmentNames = new Set(
    [...pathname.matchAll(/\[{1,2}(?:\.\.\.)?([^\]]+)\]{1,2}/g)].map(
      ([, name]) => name
    )
  );
  const segments: RouterQuery = {};
  const params: RouterQuery = {};

  for (const [key, value] of Object.entries(query)) {
    if (segmentNames.has(key)) {
      segments[key] = value;
    } else {
      params[key] = value;
    }
  }

  return { segments, params, parsed: schema.safeParse(params) };
}

export type UpdateStateOptions = {
  /**
   * Replace the current history entry. Use it for a URL change that the user
   * did not ask for, so that the back button does not go to the old URL.
   */
  replace?: boolean;
};

export function useUrlState<T extends z.ZodObject>(
  schema: T
): {
  state: z.infer<T> | null;
  updateState: (
    updates: Partial<z.infer<T>>,
    opts?: UpdateStateOptions
  ) => void;
  isReady: boolean;
} {
  const router = useRouter();
  const [isReady, setIsReady] = useState(false);
  const [state, setState] = useState<z.infer<T> | null>(null);

  useEffect(() => {
    if (!router || !router.isReady) return;

    const { parsed } = readRouterQuery(router, schema);

    if (parsed.success) {
      setState(parsed.data);
      setIsReady(true);
    }
  }, [router, schema]);

  const updateState = useCallback(
    (updates: Partial<z.infer<T>>, { replace }: UpdateStateOptions = {}) => {
      if (!router) {
        return;
      }

      const { segments, params, parsed } = readRouterQuery(router, schema);
      const currentState = parsed.success ? parsed.data : {};

      // Keep the query params that this schema does not know. Other
      // components of the page can own them (e.g. the fee unit of a chart).
      // Do not keep the raw value of a known param: it can be incorrect.
      const unknownParams = Object.fromEntries(
        Object.entries(params).filter(([key]) => !(key in schema.shape))
      );
      const nextState = { ...unknownParams, ...currentState, ...updates };

      // Next.js needs the segments of the route to make the URL. An update
      // cannot change them: the segment replaces an update to a param with
      // the same name. For example, on /stats/[page] an update cannot set the
      // "page" param of the pagination.
      const query = { ...toUrlQuery(nextState), ...segments };

      const url = { pathname: router.pathname, query };

      if (replace) {
        router.replace(url, undefined, { shallow: true });
      } else {
        router.push(url, undefined, { shallow: true });
      }
    },
    [router, schema]
  );

  return {
    state,
    updateState,
    isReady,
  };
}
