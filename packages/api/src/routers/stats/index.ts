import { t } from "../../trpc-client";
import { getAddressActivity } from "./getAddressActivity";
import { getOverall } from "./getOverall";
import { getTimeseries } from "./getTimeseries";

export const statsRouter = t.router({
  getTimeseries,
  getOverall,
  getAddressActivity,
});
