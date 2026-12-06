import type { OpenApiMeta } from "trpc-to-openapi";

/**
 * The path prefix of the beta REST routes. These routes can still change.
 */
export const BETA_PATH_PREFIX = "/v2";

/**
 * Makes the OpenAPI metadata of a beta GET route. The function adds the
 * `BETA_PATH_PREFIX` to `path` and gives the route the `beta` tag. The tag
 * puts all the beta routes together in the OpenAPI document.
 *
 * @param path The path after the prefix, for example `/blobs/{id}`.
 */
export function betaOpenApiMeta(path: `/${string}`, summary: string) {
  return {
    openapi: {
      method: "GET",
      path: `${BETA_PATH_PREFIX}${path}`,
      tags: ["beta"],
      summary,
    },
  } satisfies OpenApiMeta;
}
