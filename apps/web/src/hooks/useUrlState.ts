import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/compat/router";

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

type RouterQuery = Record<string, string | string[] | undefined>;

/**
 * Divides the query of the router into the segments of the route (for
 * example "page" in /stats/[page]) and the params of the URL. A segment can
 * have the name of a param, for example the "page" param of the pagination.
 */
function splitRouteQuery(pathname: string, query: RouterQuery) {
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

  return { segments, params };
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

    const { params } = splitRouteQuery(router.pathname, router.query);
    const result = schema.safeParse(params);

    if (result.success) {
      setState(result.data);
      setIsReady(true);
    }
  }, [router, schema]);

  const updateState = useCallback(
    (updates: Partial<z.infer<T>>, { replace }: UpdateStateOptions = {}) => {
      if (!router) {
        return;
      }

      const { segments, params } = splitRouteQuery(
        router.pathname,
        router.query
      );
      const parsed = schema.safeParse(params);
      const currentState = parsed.success ? parsed.data : {};

      // Keep the query params that this schema does not know. Other
      // components of the page can own them (e.g. the fee unit of a chart).
      // Do not keep the raw value of a known param: it can be incorrect.
      const unknownParams = Object.fromEntries(
        Object.entries(params).filter(([key]) => !(key in schema.shape))
      );
      const nextState = { ...unknownParams, ...currentState, ...updates };

      // Next.js needs the segments of the route to make the URL. An update
      // cannot change them.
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
