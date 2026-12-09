import { t } from "../../trpc-client";
import { get } from "./get";

export const rankingsRouter = t.router({
  get,
});
