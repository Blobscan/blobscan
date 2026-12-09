# The network metrics read the address metrics

The network address metrics (active, new, churned and total senders, receivers and addresses, and active rollups) are columns of the network metrics tables (`hourly_metrics` … `all_time_metrics`). Each network level calculates them from the address metrics table of the same level, because that table has one row for each address and period, so a count of its rows is an exact distinct count. A distinct count cannot be added from the level below, so the network rollup SQL cannot calculate these values with `SUM`.

Thus each network level runs after the address level of the same period: `hourly_metrics_job` runs `address_hourly_metrics` and then `hourly_metrics`, and `daily_metrics`, `weekly_metrics`, `monthly_metrics` and `yearly_metrics` depend on the address asset of their level. Before this decision the two pipelines were independent, and `address_hourly_metrics` followed `hourly_metrics` only for scheduling. Now a failure of an address asset also stops the network metrics of that period.

## Considered options

- **A separate `address_activity_metrics` table**, filled by its own assets. The pipelines stay independent, but the stats API must read and merge a second table for each request.
- **Live queries in the API** on the address tables. No storage, but each timeseries request does a heavier read, and the values are not in the metrics tables for other clients. The values of a time frame in `stats.getAddressActivity` are an exception: the distinct active addresses, and the lowest and the highest number of active days of one address. A sum of the periods counts an address one time for each period, and the stored columns have no value for one address, so the stored columns cannot give these values. The API reads the address rows of the time frame for each request.

We chose the columns because the stats API and its clients read them as all the other metrics, with no merge step.

## Consequences

- `address_hourly_metrics` keeps 30 days of rows, but `hourly_metrics` keeps its rows forever. For an hour older than the retention, the network SQL does not change the address columns: they keep the values of the earlier runs.
- The automation updates `address_daily_metrics` of a day some time after the day ends. Thus an hour also reads the address hourly rows of the day before, and does not wait for that daily row.
- New and total values of a period depend on all the earlier periods. A re-run of an old day does not run the later periods again. A backfill of the network assets corrects them.
