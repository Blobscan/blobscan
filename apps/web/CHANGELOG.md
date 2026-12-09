# @blobscan/web

## 0.71.0

### Minor Changes

- [#1235](https://github.com/Blobscan/blobscan/pull/1235) [`3eb55b0`](https://github.com/Blobscan/blobscan/commit/3eb55b03970283281f4adf287cf1e9cd6c405ed9) Thanks [@PJColombo](https://github.com/PJColombo)! - Made the address analytics sections consistent with the stats sections. A metric card with a bar now has two card spaces. Each chart now has the full width, and the other charts are below it. A granularity selector is next to the time frame selector, and each time frame allows the same granularities as the stats charts by category and rollup. The default time frame is now one year, with weeks. The Fees section has no unit toggle now, and each fee chart has a unit dropdown in its header.

- [#1236](https://github.com/Blobscan/blobscan/pull/1236) [`87ecb36`](https://github.com/Blobscan/blobscan/commit/87ecb36debfccd7776bdb51c74669145544dd299) Thanks [@PJColombo](https://github.com/PJColombo)! - Changed the cards of the Blobs stats: added an `Avg. Blobs` card to the Blobs chart page, with the average number of blobs in one period and a range bar from the lowest to the highest period. The Total Unique Blobs card now has a progress bar that compares the unique blobs with the total blobs.

- [#1225](https://github.com/Blobscan/blobscan/pull/1225) [`972bb41`](https://github.com/Blobscan/blobscan/commit/972bb4181a9540365825223512d37b77e208ce6d) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the unique blobs to the Blobs stats: a `Unique blobs` option in the chart metric selector.

- [#1226](https://github.com/Blobscan/blobscan/pull/1226) [`f9a4a92`](https://github.com/Blobscan/blobscan/commit/f9a4a928207795ac047f13c484c0813459028154) Thanks [@PJColombo](https://github.com/PJColombo)! - Added "Min avg" and "Max avg" markers to the bars of the "Avg. Fee per Tx" and "Avg. Max Blob Gas Fee" cards of the Avg. Fees stats page.

- [#1226](https://github.com/Blobscan/blobscan/pull/1226) [`f9a4a92`](https://github.com/Blobscan/blobscan/commit/f9a4a928207795ac047f13c484c0813459028154) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the "Total Fees by Rollup" card to the Fees stats: a bar with the total fees of the rollups that have 1% or more of the total, of the other rollups together, and of the other blob transactions. The legend is one row that moves to the item of the segment below the pointer.

### Patch Changes

- [#1238](https://github.com/Blobscan/blobscan/pull/1238) [`936275d`](https://github.com/Blobscan/blobscan/commit/936275d7f6720448f5871d8654a2463cdf2143fb) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed the category and rollup filter from the stats chart pages where it does not change the chart: the Blocks pages, the Blob Gas Price page, the Gas Saved page and the Addresses pages, but not the Active Senders page. Also removed it from the Blob Gas Used page, where the breakdown is the same as on the Blobs page. These pages now ignore a filter of the URL.
- Updated dependencies [[`3eb55b0`](https://github.com/Blobscan/blobscan/commit/3eb55b03970283281f4adf287cf1e9cd6c405ed9)]:
  - @blobscan/api@0.50.0

## 0.70.0

### Minor Changes

- [#1227](https://github.com/Blobscan/blobscan/pull/1227) [`a93b8b5`](https://github.com/Blobscan/blobscan/commit/a93b8b57810c3333d3ae5a5152f14e5487191d53) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the Avg. Blobs per Block and the Avg. Blob Txs per Block metric cards and charts to the Blocks tab of the stats page. The blobs average counts all the blocks, with or without blobs. Its range bar goes from 0 to the maximum number of blobs that a block allows. The blob transactions average counts only the blocks that contain blobs. Its range bar goes from 1 to the same maximum. On the detail pages, the two bars have markers for the lowest and the highest averages of one period of the time frame.

  The Blocks chart now shows stacked bars: the blocks that contain blobs and the blocks with no blobs. The Total Blocks card of the tab now shows all the blocks, with a distribution bar of the blocks with blobs and without blobs. When the stats do not have the number of all the blocks, the card shows only the blocks with blobs. The Avg. Blobs per Block chart has a target line: the number of blobs in a block that the protocol targets, which each fork changes. The chart also marks the fork activations of its periods.

### Patch Changes

- [#1232](https://github.com/Blobscan/blobscan/pull/1232) [`822e465`](https://github.com/Blobscan/blobscan/commit/822e4651fe01dd0dd138dc72d2e129f06498660c) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the skeletons of the rankings page. The skeletons of the table rows had no width, so the rows were empty while the rankings loaded. The skeleton of the window dates was higher than its calendar icon.

- [#1228](https://github.com/Blobscan/blobscan/pull/1228) [`4b84081`](https://github.com/Blobscan/blobscan/commit/4b8408160917488396febd4d474d81e8b8fc9dba) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed the description text from the stats detail pages. The help icons of the cards and of the charts give the same information. The text stays in the SEO meta tags.

## 0.69.0

### Minor Changes

- [#1221](https://github.com/Blobscan/blobscan/pull/1221) [`35b145e`](https://github.com/Blobscan/blobscan/commit/35b145ed8e6e5dce9ea52f23f84f3ec00bd4ccfa) Thanks [@PJColombo](https://github.com/PJColombo)! - The chart pages of the stats (`/stat/...`) now show the last year (`365d`) by default and not all the time.

- [#1202](https://github.com/Blobscan/blobscan/pull/1202) [`5d39f33`](https://github.com/Blobscan/blobscan/commit/5d39f33604321c6af3820a26e20b3d37336876de) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the Rankings page (`/rankings`). A category selector shows the rollups or the other senders (the sender addresses with no rollup label). The page shows the entities that use the most blob space in the last 24 hours, 7 days or 30 days: a treemap of the blob space share of the rollups, and rankings by blobs, blob transactions, fees and blob usage size, with the rank movement and a trend line for each row. Each ranking shows the top 10. The navigation bar has a new Analytics menu with Stats and Rankings.

- [#1221](https://github.com/Blobscan/blobscan/pull/1221) [`35b145e`](https://github.com/Blobscan/blobscan/commit/35b145ed8e6e5dce9ea52f23f84f3ec00bd4ccfa) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the 6M (`180d`) time frame to the time frame selector of the chart pages and of the address analytics. It allows the `day` and `week` granularities. The `180d` time frame of `/stats/timeseries` does not allow `granularity=month` now.

- [#1222](https://github.com/Blobscan/blobscan/pull/1222) [`7261e65`](https://github.com/Blobscan/blobscan/commit/7261e65e2892373b0d2a142fbfe134fff3a7357c) Thanks [@PJColombo](https://github.com/PJColombo)! - The chart of the stats detail pages (`/stats/...`) is now 40% higher.

- [#1205](https://github.com/Blobscan/blobscan/pull/1205) [`d7a12bf`](https://github.com/Blobscan/blobscan/commit/d7a12bf184e3c7428a54183e247a707f6b415dde) Thanks [@PJColombo](https://github.com/PJColombo)! - Added a unit selector (ETH, Gwei, wei) to the charts with Ether values. The fee charts have one selector with USD and the Ether units. The chart titles no longer show the unit when a selector or the values show it, for example "(USD)".

- [#1205](https://github.com/Blobscan/blobscan/pull/1205) [`d7a12bf`](https://github.com/Blobscan/blobscan/commit/d7a12bf184e3c7428a54183e247a707f6b415dde) Thanks [@PJColombo](https://github.com/PJColombo)! - Added an Addresses tab to the stats page. It shows the active, new, returning, churned and total senders, receivers and addresses, the active senders by rollup, and the active rollups, with a detail page for each chart. A role selector in the header of the Address Flow and the Total Addresses charts sets the role of these charts and of the cards. The cards have distribution bars for the parts of the active addresses and range bars for the averages of the periods of the chart, the active days and the net growth. The Address Flow chart shows the new and the returning addresses in green and the churned addresses in red. Moved the unique senders and receivers cards and chart from the Transactions tab to the new tab, with the names "New Senders", "New Receivers" and "New Senders and Receivers".

### Patch Changes

- Updated dependencies [[`d7a12bf`](https://github.com/Blobscan/blobscan/commit/d7a12bf184e3c7428a54183e247a707f6b415dde), [`5d39f33`](https://github.com/Blobscan/blobscan/commit/5d39f33604321c6af3820a26e20b3d37336876de), [`5d39f33`](https://github.com/Blobscan/blobscan/commit/5d39f33604321c6af3820a26e20b3d37336876de), [`35b145e`](https://github.com/Blobscan/blobscan/commit/35b145ed8e6e5dce9ea52f23f84f3ec00bd4ccfa)]:
  - @blobscan/api@0.49.0
  - @blobscan/db@0.39.0
  - @blobscan/blob-storage-manager@0.15.9

## 0.68.0

### Minor Changes

- [#1216](https://github.com/Blobscan/blobscan/pull/1216) [`5e10d5d`](https://github.com/Blobscan/blobscan/commit/5e10d5dd013666f82b5b2cd5d5c5c4a71f763dd2) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add Chiado, Gnosis's testnet (chain id 10200), with Gnosis's blob parameters. `NETWORK_NAME=chiado` was accepted by the environment validation, but the chain was not defined, so the API and the web app could not start with it. The web app links Chiado's Blockscout and beacon explorers

### Patch Changes

- Updated dependencies [[`5e10d5d`](https://github.com/Blobscan/blobscan/commit/5e10d5dd013666f82b5b2cd5d5c5c4a71f763dd2)]:
  - @blobscan/chains@0.7.0
  - @blobscan/api@0.48.4

## 0.67.0

### Minor Changes

- [#1209](https://github.com/Blobscan/blobscan/pull/1209) [`731f269`](https://github.com/Blobscan/blobscan/commit/731f2691b6c70b4aea221a37b287f164257d1a86) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Build the blob data URLs of Swarm references from the new `SWARM_STORAGE_GATEWAY_URL` setting instead of a hardcoded public gateway. Unset, no URL is returned for them, so set it to `https://api.gateway.ethswarm.org` to keep the previous URLs

### Patch Changes

- Updated dependencies [[`731f269`](https://github.com/Blobscan/blobscan/commit/731f2691b6c70b4aea221a37b287f164257d1a86)]:
  - @blobscan/db@0.38.0
  - @blobscan/env@0.7.0
  - @blobscan/api@0.48.3
  - @blobscan/blob-storage-manager@0.15.8

## 0.66.0

### Minor Changes

- [#1170](https://github.com/Blobscan/blobscan/pull/1170) [`89b9005`](https://github.com/Blobscan/blobscan/commit/89b90054768a1ac78b68facfc863a812503ec7a8) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the Blob Space Utilization and Blob Usage Size Distribution charts and cards to the stats page, with full-view pages for the charts.

- [#1167](https://github.com/Blobscan/blobscan/pull/1167) [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Show the transactions of a blob in a table, in a card under the blob details.

  - The blob page gets the blob and its first 10 transactions from `getByBlobIdV2`. A blob in more than one transaction shows its transactions in the table (rollup icon, transaction hash, block, age and position), with 10 rows in each page.
  - The card has the cursor pagination of the other tables in its header, and gets the other pages from `getTransactionsByBlobId`. The page is in the URL (`cursor`, `page` and `ps`), as in the other tables, so that a link can open it. Only a blob with more than one page sends a separate `count=true` request for the total.
  - The details show the newest transaction of the blob (block, transaction, timestamp, category and position), also when the blob is in more than one transaction.

- [#1195](https://github.com/Blobscan/blobscan/pull/1195) [`96b67b4`](https://github.com/Blobscan/blobscan/commit/96b67b4e2ddc78cd287fc99ec2e94746a7002e62) Thanks [@PJColombo](https://github.com/PJColombo)! - The stats chart pages now have a breadcrumb title: "Stats › <chart>". "Stats" goes back to the stats page with the tab of the chart selected. The arrow after the chart name opens a menu with all the charts of the same tab, in the order of the tab. The title of the stats page is now "Stats", not "Stats Overview".

- [#1190](https://github.com/Blobscan/blobscan/pull/1190) [`8c82b14`](https://github.com/Blobscan/blobscan/commit/8c82b14b36944e851f7a4c837d261c2455539bfc) Thanks [@PJColombo](https://github.com/PJColombo)! - Merged the category and rollup selects into one searchable combobox. The options show the categories first and then the rollups, and the search finds options in the two groups.

- [#1171](https://github.com/Blobscan/blobscan/pull/1171) [`20aaed7`](https://github.com/Blobscan/blobscan/commit/20aaed74d6fafa17339009ef5e5d0b779c0ee053) Thanks [@PJColombo](https://github.com/PJColombo)! - Added a toggle to the block and transaction pages that changes the USD values between the ETH price at block time and the current ETH price.

- [#1183](https://github.com/Blobscan/blobscan/pull/1183) [`0f66aab`](https://github.com/Blobscan/blobscan/commit/0f66aabc0be28df04989b5f2db4b031c6dbd0ed1) Thanks [@PJColombo](https://github.com/PJColombo)! - Changed the navigation menus and the select options panels to use the popover card look, with neutral hover and focus colors and an accent focus ring on the menu links.

- [#1184](https://github.com/Blobscan/blobscan/pull/1184) [`e7be189`](https://github.com/Blobscan/blobscan/commit/e7be189bec98060c624e84b2afa8ac3873b9864d) Thanks [@PJColombo](https://github.com/PJColombo)! - Changed the select options panel to stay in the window: it opens above the select or aligns to its right edge when there is no space, and it limits its height to the free space.

- [#1203](https://github.com/Blobscan/blobscan/pull/1203) [`9cef354`](https://github.com/Blobscan/blobscan/commit/9cef3547efe02e3777245f03dd89d0e00ec9f27a) Thanks [@PJColombo](https://github.com/PJColombo)! - Changed the stats page tabs and metric cards: the Blob Space tab is removed, its blocks are in a new Blocks tab, its blob space utilization is in the Blob Usage tab and its gas savings are in the Gas tab. A line has a maximum of four metric cards, the cards with a bar are first and share a line, and a card with no data shows N/A. A card abbreviates a number above one billion, for example "3.04B", shows an amount in wei or Gwei in the next larger unit when it is long, and shows the full value in a tooltip. The labels of a bar use the same unit rule.

- [#1186](https://github.com/Blobscan/blobscan/pull/1186) [`34da171`](https://github.com/Blobscan/blobscan/commit/34da1715542888069b03f10168657fbf996a2686) Thanks [@PJColombo](https://github.com/PJColombo)! - Added fee metrics to the Fees section of the stats page. New cards show the total fees with a bar of the execution base fee, the priority fee and the blob fee (the legend shows the amount in ether of each part, and the tooltip shows the USD value and the share), the ETH burned, the average fee per transaction, and the wasted blob fees: the blob fees that paid for unused blob space, with a bar that compares them with all the blob fees. On a detail page, a bar under the average fee per transaction and under the average maximum blob gas fee shows the lowest and the highest averages of one period. The fee cards and the average maximum blob gas fee show the amount in ether, with the USD amount under it. New charts show the fees of each period (execution base, priority and blob fees in stacked bars), the fees by rollup (total, execution or blob fees, with a selector), and the average execution fee and blob fee per transaction. A period with no execution fee data shows no execution fee value. The Fees section has two detail pages: "Fees" shows the total fees by fee type and by rollup, and "Avg. Fees" shows the averages of a transaction. The fee charts show Ether, not Gwei. The "Avg. Fees" page also shows the average cost of a blob, the cost of a KiB of blob data, and the blob fee headroom (the maximum blob fee that senders set, divided by the blob fee that they paid), with a chart of the cost per KiB by rollup and a chart of the headroom. The Fees by Rollup chart can also show the wasted blob fees, with the average wasted blob fee per transaction. A new Tx Fees Saved chart shows the fees that blobs saved by rollup, compared with calldata, and the savings ratio (the calldata cost divided by the blob fees).

- [#1177](https://github.com/Blobscan/blobscan/pull/1177) [`76b6732`](https://github.com/Blobscan/blobscan/commit/76b67326dea6a57a36f088fc05abec130e9714f6) Thanks [@PJColombo](https://github.com/PJColombo)! - Changed the stats page to show its metrics in tabs: Blobs, Blob Usage, Blob Space, Transactions, Gas, Fees and, on mainnet, ETH Price. The selected tab is in `?tab=`, and `/stats` opens with `?tab=blobs`. The overview shows the all-time cards of the network and compact charts, with no filters. Each chart has a "Full View" link to its detail page at `/stats/<chart>`, for example `/stats/total-blob-usage-size`. A detail page has a control bar with the time frame, the granularity, the category and the rollups. It shows the chart and its cards. The cards show the totals of the selected time frame and filters. Cards that the filters do not change have a "Network-wide" badge. The Blobs chart has a selector for the number of blobs and the blob size. The blob usage, blob space, gas price and ETH price cards show their values on bars. The single chart pages moved from `/stat/<name>` to `/stats/<name>`. The old URLs redirect to the new pages.

### Patch Changes

- [#1193](https://github.com/Blobscan/blobscan/pull/1193) [`adfdabe`](https://github.com/Blobscan/blobscan/commit/adfdabeb87f0169aade0991332614cca172027e5) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the `includeCurrentPeriod` parameter to the address timeseries endpoint (`/addresses/{address}/stats/timeseries`). By default, the timeseries now stops at the last closed period, the same as `/stats/timeseries`. To get the current period, set `includeCurrentPeriod=true`. The response then gives the current period in `currentPeriod`, the same as `/stats/timeseries`.

  Breaking: before this change, the address timeseries always included the current period. API clients that need the current period must now send `includeCurrentPeriod=true`.

- [#1166](https://github.com/Blobscan/blobscan/pull/1166) [`593eb09`](https://github.com/Blobscan/blobscan/commit/593eb09b2e8458dcb6b6938abeaad2ee49a4ea1a) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Stopped crawlers from requesting blob position URLs (`?tx=&index=`). `robots.txt` blocks blob URLs that have a query, and blob links with a position use `rel="nofollow"`. The blob page also declares `/blob/<versioned hash>` as its canonical URL.

- [`f679ef7`](https://github.com/Blobscan/blobscan/commit/f679ef74f4be97fd23ee88590970c291b227e52d) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Only fetch blob data from the URLs of the configured storages, with a timeout, a response size limit and checked redirects

- [#1172](https://github.com/Blobscan/blobscan/pull/1172) [`84b4750`](https://github.com/Blobscan/blobscan/commit/84b475035fd569bbacadd7dd5715811a97ab8062) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated Next.js from 16.4.3 to 16.5.0. This version fixes the security advisories that affect Next.js 16.4.4 and earlier (GHSA-f3mh-rxg3-f5g2, GHSA-7qx7-33qx-rqx2, GHSA-pc58-hwjq-p385, GHSA-rhh4-g77r-r9qj, GHSA-vvgp-ww4w-46vf, GHSA-vc7v-qv4w-wrv8, GHSA-mfr8-8qww-v76h).

- [#1196](https://github.com/Blobscan/blobscan/pull/1196) [`6ce7ab2`](https://github.com/Blobscan/blobscan/commit/6ce7ab25a8551950c751004381d4fb97b90e5b2e) Thanks [@PJColombo](https://github.com/PJColombo)! - Allowed the selection of more than one category in the category and rollup filter. With each category selected, the lists show the blobs, blocks and transactions of each category.

- [#1189](https://github.com/Blobscan/blobscan/pull/1189) [`ff4cc66`](https://github.com/Blobscan/blobscan/commit/ff4cc66204f909b55754ec7696c9ddea7053ff03) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the filters of the stats chart pages (`/stats/<chart>`). Apply did not change the URL. On a route with a dynamic segment that has the name of a URL param, an update of the URL removed the segment. The `page` segment of `/stats/[page]` has the same name as the `page` param of the pagination.

- [#1191](https://github.com/Blobscan/blobscan/pull/1191) [`dbba6d5`](https://github.com/Blobscan/blobscan/commit/dbba6d55198a880bd90373b8b30519bfd4a5be3f) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed a crash when you apply the filters on a stats detail page. The route param of the page was named `page`, the same as the pagination param that the filters remove.

- [#1186](https://github.com/Blobscan/blobscan/pull/1186) [`34da171`](https://github.com/Blobscan/blobscan/commit/34da1715542888069b03f10168657fbf996a2686) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the marker labels of the bars of the metric cards near the ends of a bar, for example the lowest and the highest averages of the average blob usage. A label now stays on the bar, and two near labels do not cover each other.

- [#1190](https://github.com/Blobscan/blobscan/pull/1190) [`8c82b14`](https://github.com/Blobscan/blobscan/commit/8c82b14b36944e851f7a4c837d261c2455539bfc) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the rollup and category select search to also find options by their name.

- [#1186](https://github.com/Blobscan/blobscan/pull/1186) [`34da171`](https://github.com/Blobscan/blobscan/commit/34da1715542888069b03f10168657fbf996a2686) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed the unit from the title of the fee charts that have a unit dropdown, because the dropdown shows it.

- [#1170](https://github.com/Blobscan/blobscan/pull/1170) [`89b9005`](https://github.com/Blobscan/blobscan/commit/89b90054768a1ac78b68facfc863a812503ec7a8) Thanks [@PJColombo](https://github.com/PJColombo)! - Registered the ECharts mark line component. Before this change, the charts did not draw their mark lines, for example the network reference line in the Network tab of the address page. The label of that line is now at the start of the line, so it does not cover the chart toolbox.

- [#1170](https://github.com/Blobscan/blobscan/pull/1170) [`89b9005`](https://github.com/Blobscan/blobscan/commit/89b90054768a1ac78b68facfc863a812503ec7a8) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the height of the metric card skeletons, so that a card keeps its height when its value loads.

- [#1175](https://github.com/Blobscan/blobscan/pull/1175) [`dcc23f4`](https://github.com/Blobscan/blobscan/commit/dcc23f44b7c87eff8e2386d321bb96b62c5e0c99) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed nested buttons from the sidebar menu, the expandable table rows and the blob transaction card. `Rotable` now only rotates its content and does not render a button. The click handler is now on the real button. This stops the React `validateDOMNesting` warning on all pages.

- [#1186](https://github.com/Blobscan/blobscan/pull/1186) [`34da171`](https://github.com/Blobscan/blobscan/commit/34da1715542888069b03f10168657fbf996a2686) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed the 0 under the start of the progress bars of the metric cards. A progress bar always starts at 0, so only its total shows under the bar.

- [#1173](https://github.com/Blobscan/blobscan/pull/1173) [`cb82e1a`](https://github.com/Blobscan/blobscan/commit/cb82e1a0783a9e032aca73efedc0287a588cacac) Thanks [@PJColombo](https://github.com/PJColombo)! - Show the release tag in the footer when the build has one. Show the commit only when the build has no release.

- [#1174](https://github.com/Blobscan/blobscan/pull/1174) [`1342fc7`](https://github.com/Blobscan/blobscan/commit/1342fc72ebf194f528237afc0bbafe3ac96d0f81) Thanks [@PJColombo](https://github.com/PJColombo)! - Changed the precision of the USD amounts on the block and transaction pages, and of the blob gas price and blob price in the header. Amounts of $0.01 or more show 2 decimals. Smaller amounts show 2 significant digits. A tooltip shows the full amount.
- Updated dependencies [[`adfdabe`](https://github.com/Blobscan/blobscan/commit/adfdabeb87f0169aade0991332614cca172027e5), [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9), [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9), [`89b9005`](https://github.com/Blobscan/blobscan/commit/89b90054768a1ac78b68facfc863a812503ec7a8), [`89b9005`](https://github.com/Blobscan/blobscan/commit/89b90054768a1ac78b68facfc863a812503ec7a8), [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9), [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9), [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9), [`34da171`](https://github.com/Blobscan/blobscan/commit/34da1715542888069b03f10168657fbf996a2686), [`fb6d0eb`](https://github.com/Blobscan/blobscan/commit/fb6d0eba084994714aa0dc7f0a657b441d4e3de6), [`bc2d646`](https://github.com/Blobscan/blobscan/commit/bc2d64635be79097d2b3ce3ffe40f16453c4ac7f), [`9afe716`](https://github.com/Blobscan/blobscan/commit/9afe716eb484da7b961d4f159787f213bb8fc839), [`78f7345`](https://github.com/Blobscan/blobscan/commit/78f734597411056e0a7e30570df59ddb60025782), [`78f7345`](https://github.com/Blobscan/blobscan/commit/78f734597411056e0a7e30570df59ddb60025782)]:
  - @blobscan/api@0.48.0
  - @blobscan/db@0.37.0
  - @blobscan/eth-format@0.2.0
  - @blobscan/blob-storage-manager@0.15.7

## 0.65.0

### Minor Changes

- [#1143](https://github.com/Blobscan/blobscan/pull/1143) [`1a47029`](https://github.com/Blobscan/blobscan/commit/1a47029397840460352f82ef880e2245e8833efc) Thanks [@PJColombo](https://github.com/PJColombo)! - Added receipt-based transaction fees, execution status, raw input, and an RPC backfill command. Added fee breakdowns, historical USD values, block fee totals, and value-shaped loading skeletons. Updated indexer documentation.

### Patch Changes

- Updated dependencies [[`1a47029`](https://github.com/Blobscan/blobscan/commit/1a47029397840460352f82ef880e2245e8833efc)]:
  - @blobscan/api@0.47.0
  - @blobscan/db@0.36.0
  - @blobscan/blob-storage-manager@0.15.6

## 0.64.1

### Patch Changes

- [#1147](https://github.com/Blobscan/blobscan/pull/1147) [`801c9fe`](https://github.com/Blobscan/blobscan/commit/801c9fe5f86e8cc5cf8d1d18be92257e7c32a17d) Thanks [@PJColombo](https://github.com/PJColombo)! - Cancel the active search request before navigation when the search form is submitted.

- [#1128](https://github.com/Blobscan/blobscan/pull/1128) [`b4012b1`](https://github.com/Blobscan/blobscan/commit/b4012b11477ebd7a2c7fdc73c799232f407b8a58) Thanks [@PJColombo](https://github.com/PJColombo)! - Made the smaller text badge size the default while keeping icons without text at 16 px. Restored header count badge sizes, made their text bold, and fixed the vertical alignment of their loading placeholders.

- [#1153](https://github.com/Blobscan/blobscan/pull/1153) [`ded8f97`](https://github.com/Blobscan/blobscan/commit/ded8f9768a632e4390795281586342208ba642ad) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated blob icons and error-page illustrations with animated characters, detailed backgrounds, and responsive light and dark layouts.

  Updated empty states and search status with the shared blob shape, theme-aware text colors, and smooth fades that respect reduced-motion settings.

- [#1123](https://github.com/Blobscan/blobscan/pull/1123) [`4c22984`](https://github.com/Blobscan/blobscan/commit/4c229847291b2e5c0282f51b3607ba110d8bc92f) Thanks [@PJColombo](https://github.com/PJColombo)! - Added rollup folders with shared metadata, icons, and poster addresses, plus a sync command that generates registry entries, icon imports, and Prisma enum entries. Updated explorer filters, database seed data, and contributor instructions to use the shared definitions.

- [#1124](https://github.com/Blobscan/blobscan/pull/1124) [`9b13412`](https://github.com/Blobscan/blobscan/commit/9b13412526116d454f6e4cb1c1590a6fb82cf31d) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed a brief empty-state display on the blobs, transactions, and blocks pages before loading starts.

- [#1107](https://github.com/Blobscan/blobscan/pull/1107) [`4e0a7b3`](https://github.com/Blobscan/blobscan/commit/4e0a7b32feaf05057824d5d5cf13ded94f77d945) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed excessive header height in the blob transactions table.

- [#1129](https://github.com/Blobscan/blobscan/pull/1129) [`a98a850`](https://github.com/Blobscan/blobscan/commit/a98a85047772e900fcda30b7b920b21e9b3999bb) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed loading skeletons to match the expected fields on details pages and the Optimism decoded fields card.

- [#1125](https://github.com/Blobscan/blobscan/pull/1125) [`0ec61c3`](https://github.com/Blobscan/blobscan/commit/0ec61c3d8c46c0b8825a6e533651d4db45b4c489) Thanks [@PJColombo](https://github.com/PJColombo)! - Reduced badge text, padding, and gaps. Set badge heights by size and reduced count badges and their loading placeholders.

- [#1148](https://github.com/Blobscan/blobscan/pull/1148) [`30a11d8`](https://github.com/Blobscan/blobscan/commit/30a11d898ccc1b1604d1182fd9d490188757bb09) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed compact rollup badge backgrounds in both themes. Kept expanded badges visible above adjacent table columns without changing column widths.

- [#1146](https://github.com/Blobscan/blobscan/pull/1146) [`1700ece`](https://github.com/Blobscan/blobscan/commit/1700ece18685f7056323092a9a646bf665f9c631) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved rollup icon groups with smooth expansion, clearer transaction counts, and a compact overflow list. Kept table columns fixed when groups expand.

- [#1155](https://github.com/Blobscan/blobscan/pull/1155) [`19207e8`](https://github.com/Blobscan/blobscan/commit/19207e8fc380284041e9f5c8ae70fdf14afd8a9c) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated the +n rollup badge to use the shared tooltip. The tooltip shows only hidden rollups and their transaction counts, without a heading.

- [#1144](https://github.com/Blobscan/blobscan/pull/1144) [`aeff8ec`](https://github.com/Blobscan/blobscan/commit/aeff8ec5e44b7f8f3be31fcf596b65ac1fddad06) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved search loading and empty states with an animated blob and smooth panel transitions. Matched their height to a single search result.

- [#1149](https://github.com/Blobscan/blobscan/pull/1149) [`c741245`](https://github.com/Blobscan/blobscan/commit/c741245099eab17d133aa3d15bba56b355e87f2f) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed fee and price table amounts to use at most four decimal places. Added full-value tooltips for amounts with a less-than sign or an ellipsis.

- [#1156](https://github.com/Blobscan/blobscan/pull/1156) [`6d9c1b3`](https://github.com/Blobscan/blobscan/commit/6d9c1b3370c3160b4ce19e0a291a6d255dc6d076) Thanks [@PJColombo](https://github.com/PJColombo)! - Applied equal-width digits to all tables.

- [#1150](https://github.com/Blobscan/blobscan/pull/1150) [`036f071`](https://github.com/Blobscan/blobscan/commit/036f071ffd743aaa5c33a725593e90c635bfd247) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved tooltips with optional headings, outlined arrows, and entry and exit animations. Added reduced-motion support and a stronger shadow in dark mode.

- [#1157](https://github.com/Blobscan/blobscan/pull/1157) [`c6ca6cf`](https://github.com/Blobscan/blobscan/commit/c6ca6cf254f9354338b18f3ebf201cefc6218798) Thanks [@PJColombo](https://github.com/PJColombo)! - Use the default number style in tables and counts. Increase blob usage column widths to prevent cropped values.

- [#1151](https://github.com/Blobscan/blobscan/pull/1151) [`22a4977`](https://github.com/Blobscan/blobscan/commit/22a49771f19b1480739aa5cd7040d36d2af85466) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed rollup icon alignment in block cards. Kept the icons level with the block number without moving the fields below the header.
- Updated dependencies [[`4c22984`](https://github.com/Blobscan/blobscan/commit/4c229847291b2e5c0282f51b3607ba110d8bc92f), [`ab63265`](https://github.com/Blobscan/blobscan/commit/ab6326513ce3c066e8dc81be111753181ffb8579), [`d0d6d60`](https://github.com/Blobscan/blobscan/commit/d0d6d60ebe29184046b9f4827c9a7e21165df567)]:
  - @blobscan/rollups@0.11.0
  - @blobscan/db@0.35.1
  - @blobscan/api@0.46.2

## 0.64.0

### Minor Changes

- [#1105](https://github.com/Blobscan/blobscan/pull/1105) [`89b569a`](https://github.com/Blobscan/blobscan/commit/89b569a1fc6e5831e8b085f90be7d77e8ff7c658) Thanks [@PJColombo](https://github.com/PJColombo)! - Added cursor pagination at `/v1/blocks`, `/v1/blobs`, and `/v1/transactions`. Kept the existing unversioned list routes and tRPC `getAll` procedures compatible. Updated the web lists, including address page transactions, to use the new `getAllByCursor` procedures. Added First, Previous, and Next controls with cursor state in the URL, current and total page numbers, and item count badges that stay visible during page navigation. Replaced counts in parentheses with the shared count badge in detail page headings, search result headings, and Starknet table headings. Reduced count badge sizes relative to their headers and matched the loading skeleton to each badge size. Restricted web page sizes to 10, 25, 50, and 100, with 50 as the default for invalid route values.

  The new v1 routes use the returned `pagination.nextCursor` or `pagination.previousCursor` token through `cursor`. Their page size must be an integer from 1 to 100. The existing routes still accept `p` and keep their previous page-size rules.

  Reject numeric cursor positions above the database integer limit with a client error.

### Patch Changes

- [#1113](https://github.com/Blobscan/blobscan/pull/1113) [`35dd924`](https://github.com/Blobscan/blobscan/commit/35dd9243cb66d535f64af4c73de9b816e19289d8) Thanks [@PJColombo](https://github.com/PJColombo)! - Used the address stats total for the transaction count badge and total pages. Removed the extra transaction count request from the address page.
- Updated dependencies [[`89b569a`](https://github.com/Blobscan/blobscan/commit/89b569a1fc6e5831e8b085f90be7d77e8ff7c658)]:
  - @blobscan/api@0.46.0

## 0.63.0

### Minor Changes

- [#1108](https://github.com/Blobscan/blobscan/pull/1108) [`d4bc12a`](https://github.com/Blobscan/blobscan/commit/d4bc12aebd7f4db81239be5519fa88216068020c) Thanks [@PJColombo](https://github.com/PJColombo)! - Replaced address transaction cards with a paginated, expandable table. Added direction labels, rollup logos, blob usage, and fee columns. Shared the blob table across transaction views.

### Patch Changes

- [#1106](https://github.com/Blobscan/blobscan/pull/1106) [`6be6db6`](https://github.com/Blobscan/blobscan/commit/6be6db6dc8bf1af767e2e357d85873e8b8058a9e) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed ETH price charts, metrics, and USD fee displays from testnets and Gnosis.

- [#1109](https://github.com/Blobscan/blobscan/pull/1109) [`63603fa`](https://github.com/Blobscan/blobscan/commit/63603fad52f48f44247b35cc3e77fbc649d20438) Thanks [@PJColombo](https://github.com/PJColombo)! - Changed category and rollup badges to appear side by side.

- [#1103](https://github.com/Blobscan/blobscan/pull/1103) [`5779749`](https://github.com/Blobscan/blobscan/commit/5779749cf84aa805fc5d7b72f82a3bd85d4db2aa) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated badges to use the same height, borders, and background tints. Replaced the Rollup field with Category on transaction and blob pages, and used a four-square icon for Other.

## 0.62.0

### Minor Changes

- [#1083](https://github.com/Blobscan/blobscan/pull/1083) [`24db0b0`](https://github.com/Blobscan/blobscan/commit/24db0b05a5a84bb7cb970aaedf50bb327a63c0d1) Thanks [@PJColombo](https://github.com/PJColombo)! - Revamp the address page. The header shows the category of the address and its first and last blob transactions. The Transactions tab shows the sent and the received transactions together. The new Analytics tab has six sections: Activity, Transactions, Blobs, Blob Usage, Fees and Network. Each section shows metric cards and charts of the address as sender and as receiver, and a help icon explains each card and chart. The Activity section shows the age, the active days, the longest streak and the longest gap of the address, and a calendar of its daily transactions in the last year.

- [#1102](https://github.com/Blobscan/blobscan/pull/1102) [`fe38f79`](https://github.com/Blobscan/blobscan/commit/fe38f79c57ae3c84ad9dd6cd4213b4e35447ef93) Thanks [@PJColombo](https://github.com/PJColombo)! - Added help icons to charts, metric cards, and transaction and blob detail fields.

- [#1098](https://github.com/Blobscan/blobscan/pull/1098) [`f0a5b5b`](https://github.com/Blobscan/blobscan/commit/f0a5b5b473bbf37d211bb7c79e6bb82af581bd23) Thanks [@PJColombo](https://github.com/PJColombo)! - Added a fade and upward movement when content replaces skeletons. Added sequence delays for lists and tables, with reduced motion support.

### Patch Changes

- [#1101](https://github.com/Blobscan/blobscan/pull/1101) [`f70fcde`](https://github.com/Blobscan/blobscan/commit/f70fcdeb72219158baa0617bf57f61c472951bfc) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed loading placeholders and content reveal effects in address analytics cards and charts. Matched the heatmap placeholders to its daily cells, kept its title visible during loading, and improved chart legend spacing. Changed the longest streak outline to follow the outer edges of the cell group and use yellow in both themes.

- [#1097](https://github.com/Blobscan/blobscan/pull/1097) [`0bd2a38`](https://github.com/Blobscan/blobscan/commit/0bd2a3800af2b12ccd43f93ff047f14562bd8986) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed address analytics cards that stayed hidden or continued to show loading skeletons after an empty result. The cards now show zero when the selected time frame has no data. Empty address charts now show "No Chart Data" and the logo, which is preloaded from a smaller image file.

- [#1100](https://github.com/Blobscan/blobscan/pull/1100) [`5f85a51`](https://github.com/Blobscan/blobscan/commit/5f85a51bbd9b994709cf9773aba12756acfb45bf) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the address tab and section highlights to start at the URL selections when the page loads.

- [#1099](https://github.com/Blobscan/blobscan/pull/1099) [`01554f2`](https://github.com/Blobscan/blobscan/commit/01554f2400fa1f0702f81e15423d637ed5cc1bab) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved the light theme text colors to make content levels easier to distinguish. Used the secondary text color for metric card titles and light theme detail row names.

- [#1096](https://github.com/Blobscan/blobscan/pull/1096) [`eafb321`](https://github.com/Blobscan/blobscan/commit/eafb321849a263d99885114f2e69c9cc5fc1de98) Thanks [@PJColombo](https://github.com/PJColombo)! - Use shared brand colors for rollup charts, badges and selector icons. Make the chart colors lighter in light mode, and use the same palette for the Other category. Update the address activity heatmap and its longest streak outline for light and dark modes.
- Updated dependencies [[`24db0b0`](https://github.com/Blobscan/blobscan/commit/24db0b05a5a84bb7cb970aaedf50bb327a63c0d1), [`24db0b0`](https://github.com/Blobscan/blobscan/commit/24db0b05a5a84bb7cb970aaedf50bb327a63c0d1)]:
  - @blobscan/api@0.45.0
  - @blobscan/db@0.35.0
  - @blobscan/blob-storage-manager@0.15.5
  - @blobscan/rollups@0.10.2

## 0.61.0

### Minor Changes

- [#1082](https://github.com/Blobscan/blobscan/pull/1082) [`a790102`](https://github.com/Blobscan/blobscan/commit/a790102c5e861dca9a574196655ffcc7be89d5ee) Thanks [@PJColombo](https://github.com/PJColombo)! - Added previous/next navigation to the blob details page. The arrows move to the adjacent blob in the same transaction. After the last blob of a transaction, the next arrow moves to the first blob of the next transaction of the same sender. Before the first blob, the previous arrow moves to the last blob of the previous transaction of the sender.

  The new `blob.getAdjacentBlob` procedure returns the previous or the next blob of a blob position, in the format of `blob.getByBlobId`. The page sends it only when the user clicks an arrow, and puts the blob in the cache of the next page.

- [#1091](https://github.com/Blobscan/blobscan/pull/1091) [`c003b64`](https://github.com/Blobscan/blobscan/commit/c003b6413f3d147bb2d952d27d60cf68befba97c) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated the rollup chart tooltips to show only the rollups with a value in the hovered bar, sorted from the largest value to the smallest

### Patch Changes

- [#1093](https://github.com/Blobscan/blobscan/pull/1093) [`bdcb515`](https://github.com/Blobscan/blobscan/commit/bdcb5153db3be848e053763952d4d387147dd244) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the rollup chart tooltips, which changed their width when the user hovered from one rollup to a different rollup of the same bar

- [#1081](https://github.com/Blobscan/blobscan/pull/1081) [`c4ca720`](https://github.com/Blobscan/blobscan/commit/c4ca720b071c2d1b398e5e87ef02a920d1c4158f) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the slow sender transaction navigation queries that filled the database connection pool. One SQL query now gets the previous and next transactions of the sender with the `(from_id, block_timestamp, index)` index. The transaction page starts this request at the same time as the transaction request.

  **Breaking change:** The `tx.getAdjacentsByAddress` procedure has the new name `tx.getSenderAdjacentsByHash`. Its input is now only the transaction `hash`, not `senderAddress`, `blockTimestamp` and `txIndex`. For an unknown hash, it now throws a `NOT_FOUND` error.

- [#1092](https://github.com/Blobscan/blobscan/pull/1092) [`f885151`](https://github.com/Blobscan/blobscan/commit/f885151f21aa1c0ae12b67bb518e1b6f70d8f55c) Thanks [@PJColombo](https://github.com/PJColombo)! - The transaction page now requests the previous or next transaction of the sender only when the user clicks an arrow. The new `tx.getSenderAdjacentTx` procedure returns the full adjacent transaction in the format of `tx.getByHash`, so a click sends only one request. When the sender has no transaction in that direction, the page stays on the same transaction and disables the arrow. If the request fails, the page shows a message next to the arrows.

  **Breaking change:** The `tx.getSenderAdjacentsByHash` procedure has the new name `tx.getSenderAdjacentTx`. Its input is now the transaction `hash`, a `direction` (`"prev"` or `"next"`) and the `expand` of `tx.getByHash`. It returns the adjacent transaction in the format of `tx.getByHash`, or `null` when there is no transaction in that direction. It does not return `{ prevTxHash, nextTxHash }`.

- [#1090](https://github.com/Blobscan/blobscan/pull/1090) [`a3edfae`](https://github.com/Blobscan/blobscan/commit/a3edfaea881d319a100bf32bf45fc89208044286) Thanks [@PJColombo](https://github.com/PJColombo)! - Stopped the indexer lag banner from showing for a short time when a tab comes back from the background
- Updated dependencies [[`a790102`](https://github.com/Blobscan/blobscan/commit/a790102c5e861dca9a574196655ffcc7be89d5ee), [`c4ca720`](https://github.com/Blobscan/blobscan/commit/c4ca720b071c2d1b398e5e87ef02a920d1c4158f), [`f885151`](https://github.com/Blobscan/blobscan/commit/f885151f21aa1c0ae12b67bb518e1b6f70d8f55c)]:
  - @blobscan/api@0.44.0

## 0.60.0

### Minor Changes

- [#1076](https://github.com/Blobscan/blobscan/pull/1076) [`77d1540`](https://github.com/Blobscan/blobscan/commit/77d15406dfc43b5598a93e8efd4f8bd78a26c4b9) Thanks [@PJColombo](https://github.com/PJColombo)! - Make the blob gas price in the top bar a link to the average blob gas price stat page.

- [#1077](https://github.com/Blobscan/blobscan/pull/1077) [`87a63c2`](https://github.com/Blobscan/blobscan/commit/87a63c282bd33a97da0bb7e99ad222fa09d11b13) Thanks [@PJColombo](https://github.com/PJColombo)! - Showed addresses in the EIP-55 checksum format. The copy buttons also copy the checksummed address.

- [#1073](https://github.com/Blobscan/blobscan/pull/1073) [`3cc807d`](https://github.com/Blobscan/blobscan/commit/3cc807d6f760938d9842d4781dc12dab4c9e7452) Thanks [@PJColombo](https://github.com/PJColombo)! - Make the ETH price in the top bar a link to the ETH price stat page.

- [#1078](https://github.com/Blobscan/blobscan/pull/1078) [`4c6d710`](https://github.com/Blobscan/blobscan/commit/4c6d7107e62a738467af716c342d1d0e1300291a) Thanks [@PJColombo](https://github.com/PJColombo)! - Showed a banner on all pages when the indexer is behind the chain. The banner shows how far behind the indexer is, and it goes away when the indexer is in sync again. The banner shows when the indexer is more than 5 minutes behind. The app state now updates each 5 minutes and when the page gets focus again.

  On networks without a chain config, for example devnet, `useChain()` now returns `undefined` and does not throw an error.

- [#1061](https://github.com/Blobscan/blobscan/pull/1061) [`b791ab2`](https://github.com/Blobscan/blobscan/commit/b791ab2d07cec44602d50407756e41bd9fa3af65) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for adi, aztec, robinhood, syndicate and xlayer, and added new blob submitters for abstract, ink, lighter, pegglecoin and taiko

### Patch Changes

- [#1072](https://github.com/Blobscan/blobscan/pull/1072) [`7cdde11`](https://github.com/Blobscan/blobscan/commit/7cdde119a3c8f8cf2a7ee3e00a6269342b9da05d) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed the unused `sort` param that the chart pages added to the URL when you applied the filters.

- [#1070](https://github.com/Blobscan/blobscan/pull/1070) [`81e58ed`](https://github.com/Blobscan/blobscan/commit/81e58ed54718018337c7f6260aabcebfc54b78de) Thanks [@PJColombo](https://github.com/PJColombo)! - Exported the zod model schemas and `transactionAllComputedFieldsSchema` from the `@blobscan/db` index. Changed the imports from `@blobscan/db/prisma/zod`, `@blobscan/db/prisma/extensions` and `@blobscan/rollups/src/RollupRegistry` to the package indexes.

- [#1069](https://github.com/Blobscan/blobscan/pull/1069) [`a4a0ff5`](https://github.com/Blobscan/blobscan/commit/a4a0ff56ddfe0cbe5358b9feac60afab114ce53a) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the position of the fee unit toggle in the chart control bar. On charts without the category and rollup filters, the toggle is now next to the time frame and granularity selectors and not in the middle of the bar.
- Updated dependencies [[`87a63c2`](https://github.com/Blobscan/blobscan/commit/87a63c282bd33a97da0bb7e99ad222fa09d11b13), [`4c6d710`](https://github.com/Blobscan/blobscan/commit/4c6d7107e62a738467af716c342d1d0e1300291a), [`81e58ed`](https://github.com/Blobscan/blobscan/commit/81e58ed54718018337c7f6260aabcebfc54b78de), [`a943787`](https://github.com/Blobscan/blobscan/commit/a943787137d3eb62dc0ab248eb024e9f667be59b), [`b791ab2`](https://github.com/Blobscan/blobscan/commit/b791ab2d07cec44602d50407756e41bd9fa3af65)]:
  - @blobscan/db@0.34.0
  - @blobscan/api@0.43.1
  - @blobscan/chains@0.6.0
  - @blobscan/rollups@0.10.0
  - @blobscan/blob-storage-manager@0.15.4

## 0.59.0

### Minor Changes

- [#1066](https://github.com/Blobscan/blobscan/pull/1066) [`7db40c7`](https://github.com/Blobscan/blobscan/commit/7db40c7ae3ee33b0a0c14ad9283c5878c8b818a0) Thanks [@PJColombo](https://github.com/PJColombo)! - Add a granularity selector to the chart pages: hourly, daily, weekly, monthly and yearly. It is in the filter bar, next to the time frame selector, and it shows only the granularities that the time frame allows. When the new time frame does not allow the selected granularity, the chart uses the default granularity of the time frame.

  The timeseries stats endpoint has a new `granularity` parameter. It also reads the monthly and yearly metrics tables. A granularity that the time frame does not allow gives a `BAD_REQUEST` error. Without the parameter, the endpoint uses the default granularity (in bold).

  | Time frame      | Global                     | With `categories` or `rollups` |
  | --------------- | -------------------------- | ------------------------------ |
  | `1d`            | **hour**                   | **hour**                       |
  | `7d`            | **hour**, day              | hour, **day**                  |
  | `15d`           | hour, **day**              | **day**                        |
  | `30d`           | hour, **day**, week        | **day**, week                  |
  | `90d`           | **day**, week              | day, **week**                  |
  | `180d`          | **day**, week, month       | day, **week**, month           |
  | `365d`          | **day**, week, month       | **week**, month                |
  | `All` (default) | day, **week**, month, year | **week**, month, year          |

  This changes the default periods of three time frames. With `categories` or `rollups`, `7d` now gives daily periods, and `90d` gives weekly periods. Stacked bars with one segment for each rollup are easier to read with fewer periods. Without `categories` and `rollups`, `All` now gives weekly periods, because its number of daily periods increases each day.

  `@blobscan/zod` now exports the time frame and granularity schemas and their types: `timeFrameSchema`, `TimeFrame`, `metricsGranularitySchema` and `MetricsGranularity`. `@blobscan/api` and `@blobscan/web` import them from there. `@blobscan/api` no longer exports the `TimeFrame` type.

### Patch Changes

- [#1065](https://github.com/Blobscan/blobscan/pull/1065) [`a09d248`](https://github.com/Blobscan/blobscan/commit/a09d2481ca0bee040c2b957d0126adcc9ef14291) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the charts that did not resize when the viewport became narrower and overflowed the page.

- [#1068](https://github.com/Blobscan/blobscan/pull/1068) [`a1fa8ec`](https://github.com/Blobscan/blobscan/commit/a1fa8ec437db45d837edb4d8948190a756a49f5a) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the stats metric cards that cut the unit (for example, "Gwei" showed as "G") when the value had many decimals.

- [#1064](https://github.com/Blobscan/blobscan/pull/1064) [`9bec8ee`](https://github.com/Blobscan/blobscan/commit/9bec8ee3a8b4fefef736e5f948c2c7846e7318a3) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the empty USD chart of the average blob base fee on the stats page.
- Updated dependencies [[`7db40c7`](https://github.com/Blobscan/blobscan/commit/7db40c7ae3ee33b0a0c14ad9283c5878c8b818a0)]:
  - @blobscan/api@0.43.0
  - @blobscan/zod@0.2.0
  - @blobscan/blob-decoder@0.2.4
  - @blobscan/blob-storage-manager@0.15.3
  - @blobscan/db@0.33.1
  - @blobscan/env@0.6.1
  - @blobscan/logger@0.1.6
  - @blobscan/open-telemetry@0.0.12

## 0.58.0

### Minor Changes

- [#1062](https://github.com/Blobscan/blobscan/pull/1062) [`e94615f`](https://github.com/Blobscan/blobscan/commit/e94615f794baeea4c6a8bcc4bc62f533d7272764) Thanks [@PJColombo](https://github.com/PJColombo)! - Add a time frame selector to the chart pages: 24H, 7D, 1M, 3M, 1Y and All. It is in the filter bar, and the pages with only global values now show the filter bar too. The chart dates show in UTC, because the periods start at UTC boundaries.

  The timeseries stats endpoint reads the hourly, daily or weekly metrics table for the time frame. The response gives the length of the periods in `granularity`. It does not sample the daily metrics any more. A sampled timeseries showed only one day out of every 3, 4 or 7 days.

  | Time frame                      | Global | With `categories` or `rollups` |
  | ------------------------------- | ------ | ------------------------------ |
  | `1d`, `7d`                      | hour   | hour                           |
  | `15d`, `30d`, `90d`             | day    | day                            |
  | `180d`, `365d`, `All` (default) | day    | week                           |

  This changes the periods of the existing time frames: `1d` and `7d` now give hourly periods, and `180d`, `365d` and `All` give weekly periods when the request has `categories` or `rollups`.

  A gap in a series now keeps a `null` value for a metric that the series does not have (for example, a global-only metric in a rollup series). Before, the gap got a zero, and the response failed the output validation.

- [#1053](https://github.com/Blobscan/blobscan/pull/1053) [`ce102bb`](https://github.com/Blobscan/blobscan/commit/ce102bb755b8578b9bdc1406a13f80063a9bce9f) Thanks [@PJColombo](https://github.com/PJColombo)! - Add the `updated_at` column to the hourly, daily, weekly, monthly and yearly metrics tables. Dagster sets it each time it aggregates a period. The timeseries stats endpoint gives `currentPeriod.updatedAt`, the time of the last update of the current period. The series do not include it as a metric.

  The chart tooltip of the current period shows a red pulse and "Live" next to the date, and the time of the last update below it (for example, "Updated 5 minutes ago"). The metrics docs describe the current period.

  The existing rows get the time of the migration as their update time.

- [#1063](https://github.com/Blobscan/blobscan/pull/1063) [`205aa57`](https://github.com/Blobscan/blobscan/commit/205aa570283a758844a7c01b8964f327423c49b8) Thanks [@PJColombo](https://github.com/PJColombo)! - Moved the USD/Ether toggle of the fee chart pages into the filter bar.

- [#1058](https://github.com/Blobscan/blobscan/pull/1058) [`637e08e`](https://github.com/Blobscan/blobscan/commit/637e08ee6a8c1ffcba91736dcc7b1201ebd0f000) Thanks [@PJColombo](https://github.com/PJColombo)! - Showed the fee metrics and charts in ether on testnets and devnets, and removed the ETH/USD toggle and the USD values there.

### Patch Changes

- [#1060](https://github.com/Blobscan/blobscan/pull/1060) [`8bd9383`](https://github.com/Blobscan/blobscan/commit/8bd93837855f779a901e822bd71cb8911bb69fa8) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the filter bar that kept the category and rollup filters after you cleared them and clicked Apply.

- [#1055](https://github.com/Blobscan/blobscan/pull/1055) [`fab34cb`](https://github.com/Blobscan/blobscan/commit/fab34cb54ba58a24cf8f51e1bb5c7b0f6a592103) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fix HIGH/CRITICAL vulnerabilities reported by Trivy.

  - Dagster: upgrade the locked `certifi`, `cryptography`, `filelock`, `fsspec`, `mako`, `oauthlib`, `pyasn1` and `urllib3`
  - Raise the `follow-redirects` override to 1.16.2

- Updated dependencies [[`e94615f`](https://github.com/Blobscan/blobscan/commit/e94615f794baeea4c6a8bcc4bc62f533d7272764), [`ce102bb`](https://github.com/Blobscan/blobscan/commit/ce102bb755b8578b9bdc1406a13f80063a9bce9f)]:
  - @blobscan/api@0.42.0
  - @blobscan/db@0.33.0
  - @blobscan/blob-storage-manager@0.15.2
  - @blobscan/rollups@0.9.2

## 0.57.0

### Minor Changes

- [#1050](https://github.com/Blobscan/blobscan/pull/1050) [`ae21d79`](https://github.com/Blobscan/blobscan/commit/ae21d79f10a2e4a82d78767f49d2797e9470f120) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the `maxBlobGasPrice` and `minBlobGasPrice` metrics. Dagster calculates them from the blob gas price of the blocks in each period, and the stats endpoints return them in the global dimension. The Avg. Blob Gas Price chart is now the Blob Gas Price chart: it shows the maximum, the average and the minimum, with a band between the maximum and the minimum. Its full-view page moves from `/stat/avg-blob-gas-price` to `/stat/blob-gas-price`, and the old URL redirects to the new one.

  After the deploy, run a backfill of the `hourly_metrics` partitions to calculate these metrics for the old periods. The daily, weekly, monthly and yearly metrics update automatically after the hourly backfill.

- [#1048](https://github.com/Blobscan/blobscan/pull/1048) [`0cb02ec`](https://github.com/Blobscan/blobscan/commit/0cb02ec3290ec5794d19aefc3341a1d55102793e) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the `maxEthPrice`, `minEthPrice` and `avgEthPrice` metrics. Dagster calculates them from the ETH/USD prices for each period, and the stats endpoints return them in the global dimension. The stats page shows them in a new ETH Price chart.

  After the deploy, run a backfill of the `hourly_metrics` partitions to calculate these metrics for the old periods. The daily, weekly, monthly and yearly metrics update automatically after the hourly backfill. Do the same after you load ETH prices that are more than 3 hours old (for example, after an ETH price syncer outage): the hourly catch-up schedule only calculates the last 3 hours again.

- [#1051](https://github.com/Blobscan/blobscan/pull/1051) [`b18c1b1`](https://github.com/Blobscan/blobscan/commit/b18c1b126375ec9d4fb7666ae5a9c11cebd1f9c2) Thanks [@PJColombo](https://github.com/PJColombo)! - The charts that show only global values (Total Blocks, Blob Gas Price, Avg. Blob Base Fee, Total Blob Gas Expenditure Comparison, Total Unique Addresses and ETH Price) now use shades of the primary color. The main series uses the accent color of the theme. The ETH Price and Blob Gas Price charts now have the same hover behavior as the other charts: the hovered series stays and the other series fade. The average has an area. The maximum and the minimum are lines with no area, and they are drawn above the area of the average. The band between the maximum and the minimum is removed.

- [#1049](https://github.com/Blobscan/blobscan/pull/1049) [`bc7c3a1`](https://github.com/Blobscan/blobscan/commit/bc7c3a1c29a29a8e0b77e615fbc2e4e2fcdfbd78) Thanks [@PJColombo](https://github.com/PJColombo)! - Add the USD fee metrics `totalBlobBaseFeeUsd`, `totalBlobAsCalldataFeeUsd` and `totalBlobMaxFeeUsd` to the metrics tables and to the stats endpoints. Also add `totalUsdPricedTransactions`, the count of the transactions that have a USD fee. Dagster converts the fee of each transaction at the ETH/USD price of the minute of its block, as the API does for a transaction, and then adds the results. A transaction with no price for its minute is not included, and a metric is `null` when no transaction in its group has a price.

  The calldata fee metrics (`totalBlobAsCalldataFee`, `avgBlobAsCalldataFee` and `totalBlobAsCalldataFeeUsd`) now use the gas price of the transaction, not the blob gas price, as the API does for a transaction. The old values are too low.

  The stats page shows the Total Blob Fees and Total Tx Fees Saved cards in USD. The Total Blob Base Fees and Avg. Blob Base Fee charts start in USD, and each chart has a toggle next to its Full View link that switches it to ETH. Their detail pages have the same toggle, and the URL keeps the unit (`?unit=usd`). The USD average is the total USD fee divided by `totalUsdPricedTransactions`, so a transaction with no price does not make the average too low. Formatted ETH amounts now show the unit as "Ether", not "ether".

  The new columns are empty after the migration. The price syncer must write one price each minute (`ETH_PRICE_SYNCER_CRON_PATTERN="* * * * *"`). Backfill `eth_usd_price` back to Dencun first, and then backfill the metrics partitions.

### Patch Changes

- [#1046](https://github.com/Blobscan/blobscan/pull/1046) [`f70db34`](https://github.com/Blobscan/blobscan/commit/f70db34239f5d3fcc477ba2c83ba3b46b7bf9f55) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the rollup chart tooltips, which showed "-" for the Total and Rollup values when a series had no value for the day
- Updated dependencies [[`ae21d79`](https://github.com/Blobscan/blobscan/commit/ae21d79f10a2e4a82d78767f49d2797e9470f120), [`0cb02ec`](https://github.com/Blobscan/blobscan/commit/0cb02ec3290ec5794d19aefc3341a1d55102793e), [`bc7c3a1`](https://github.com/Blobscan/blobscan/commit/bc7c3a1c29a29a8e0b77e615fbc2e4e2fcdfbd78)]:
  - @blobscan/api@0.41.0
  - @blobscan/db@0.32.0
  - @blobscan/eth-format@0.1.1
  - @blobscan/blob-storage-manager@0.15.1
  - @blobscan/rollups@0.9.1

## 0.56.0

### Minor Changes

- [#1033](https://github.com/Blobscan/blobscan/pull/1033) [`d3b4a09`](https://github.com/Blobscan/blobscan/commit/d3b4a0936cc14d896bf8b50d4c567603c85e43ac) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the current period to the time series charts. `stats.getTimeseries` (`GET /stats/timeseries`) has a new optional `includeCurrentPeriod` input. When it is `true`, the response includes the current day, which is not complete, and gives its timestamp in `data.currentPeriod`. A line chart shows the current day as a dotted segment with a hollow point. A bar chart shows it as a dashed, lighter bar. The charts refresh it every 5 minutes. Dagster now updates the current daily, weekly, monthly and yearly metrics after each hourly update. A new schedule, which is running by default, updates `all_time_metrics` every 10 minutes

- [#1037](https://github.com/Blobscan/blobscan/pull/1037) [`18bd945`](https://github.com/Blobscan/blobscan/commit/18bd945b22118573de2288c53bd4d08ea4f51376) Thanks [@PJColombo](https://github.com/PJColombo)! - Remove the Swarm stamp job.

  - `SwarmStorage` reads the batch ID from `SWARM_BATCH_ID`. It does not read it from the database.
  - `SWARM_BATCH_ID` is required when `SWARM_STORAGE_ENABLED=true`.
  - Remove the `SWARM_STAMP_CRON_PATTERN` env variable.
  - Remove the `blobStoragesState.getState` procedure and the Swarm fields from the app state.
  - Remove the Swarm blob data expiry indicator from the web app.

### Patch Changes

- [#1040](https://github.com/Blobscan/blobscan/pull/1040) [`db86816`](https://github.com/Blobscan/blobscan/commit/db86816e3da1c329e3c37236078c0faa2cc4ad5f) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fix the `web` and `api` images crashing at start with `Cannot find module 'effect'`: copy the runtime dependencies of the Prisma 6.19 CLI that runs `migrate deploy`

- [#1035](https://github.com/Blobscan/blobscan/pull/1035) [`1a3b53a`](https://github.com/Blobscan/blobscan/commit/1a3b53a63c9feaa66acc7799e7a2b2f3d435d0dc) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Resolve the remaining dependency advisories.

  - Upgrade Next.js, Zod, ECharts, Turborepo, T3 env, Prisma, and Prisma instrumentation
  - Align Prisma Client and `@prisma/instrumentation` on 6.19.3
  - Move Prisma CLI configuration to `prisma.config.ts` so Prisma 6 resolves the existing migrations directory
  - Override Prisma's `deepmerge-ts` dependency with the fixed `8.0.2` release
  - Handle Prisma 6 `Uint8Array` byte fields
  - Replace the unmaintained `zod-prisma` generator with `zod-prisma-types` for native Zod 4 support and update API imports to the generated `*Schema` names
  - Migrate chart typings, env defaults, and generated error snapshots
  - Add regression coverage for env validation in Vitest/CI runs

- [#1035](https://github.com/Blobscan/blobscan/pull/1035) [`1a3b53a`](https://github.com/Blobscan/blobscan/commit/1a3b53a63c9feaa66acc7799e7a2b2f3d435d0dc) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Migrated the API to tRPC 11 and replaced `trpc-openapi` with `trpc-to-openapi`. Updated the web client to tRPC 11 and React Query 5, removed the temporary `trpc-openapi` patch, and aligned binary/seed data with the TypeScript 5.9 buffer types.

- [#1034](https://github.com/Blobscan/blobscan/pull/1034) [`eb91310`](https://github.com/Blobscan/blobscan/commit/eb9131019e73fd48376630b5afab9eed6898b43a) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Update dependencies to remediate security advisories.

  - Upgrade Sentry, OpenTelemetry, Vitest, Next.js, bee-js and storage clients
  - Upgrade `@vercel/ncc` so the REST API bundle supports the new OpenTelemetry packages
  - Adapt the docs Markdoc loader to Next.js 16.3's SWC bundle layers
  - Remove the unused `@upstash/feedback` dependency

- [#1031](https://github.com/Blobscan/blobscan/pull/1031) [`7473c2d`](https://github.com/Blobscan/blobscan/commit/7473c2dd8f643a1f9fca60906c661994aa3dc19e) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Upgrade the runtime to Node.js 24 LTS, tracking the latest 24.x patch release so Node.js security fixes are picked up automatically.
- Updated dependencies [[`1a3b53a`](https://github.com/Blobscan/blobscan/commit/1a3b53a63c9feaa66acc7799e7a2b2f3d435d0dc), [`d3b4a09`](https://github.com/Blobscan/blobscan/commit/d3b4a0936cc14d896bf8b50d4c567603c85e43ac), [`1a3b53a`](https://github.com/Blobscan/blobscan/commit/1a3b53a63c9feaa66acc7799e7a2b2f3d435d0dc), [`18bd945`](https://github.com/Blobscan/blobscan/commit/18bd945b22118573de2288c53bd4d08ea4f51376), [`18fcbaa`](https://github.com/Blobscan/blobscan/commit/18fcbaa15f134143cb39cefa102a96b12d188795), [`eb91310`](https://github.com/Blobscan/blobscan/commit/eb9131019e73fd48376630b5afab9eed6898b43a)]:
  - @blobscan/api@0.40.0
  - @blobscan/blob-storage-manager@0.15.0
  - @blobscan/db@0.31.1
  - @blobscan/env@0.6.0
  - @blobscan/open-telemetry@0.0.11
  - @blobscan/zod@0.1.1
  - @blobscan/blob-decoder@0.2.3

## 0.55.0

### Minor Changes

- [#1028](https://github.com/Blobscan/blobscan/pull/1028) [`b9e38b8`](https://github.com/Blobscan/blobscan/commit/b9e38b8b90cf354ea306f543f7d8f0679a802415) Thanks [@PJColombo](https://github.com/PJColombo)! - Replaced the legacy `daily_stats` and `overall_stats` tables with the metrics tables that Dagster populates. The stats endpoints and the counts now read `daily_metrics` and `all_time_metrics`. Removed the legacy stats syncers, the stats aggregation CLI and the legacy parity check. The stats endpoints use the new metric names (for example, `totalBlobFee` is now `totalBlobBaseFee`), and their values can be `null`

### Patch Changes

- Updated dependencies [[`b9e38b8`](https://github.com/Blobscan/blobscan/commit/b9e38b8b90cf354ea306f543f7d8f0679a802415)]:
  - @blobscan/api@0.39.0
  - @blobscan/db@0.31.0
  - @blobscan/env@0.5.0
  - @blobscan/blob-storage-manager@0.14.0
  - @blobscan/rollups@0.9.0

## 0.54.2

### Patch Changes

- [#1027](https://github.com/Blobscan/blobscan/pull/1027) [`501fc9b`](https://github.com/Blobscan/blobscan/commit/501fc9b820a3390d086cbbfea272faeae007c1e5) Thanks [@PJColombo](https://github.com/PJColombo)! - Fix IPFS blobs that the gateway serves as images.

  - Add `?filename=<cid>.bin` to the IPFS blob URL. The gateway then serves the blob as `application/octet-stream`. Before, the gateway used the first bytes of the blob to find its type, and blobs that start with `00 00 01 00` or `00 00 02 00` were served as `image/x-icon`.
  - The `/api/blob-data` proxy now reads IPFS data as binary for all Content-Types. Before, it returned an error when the gateway sent a type other than `application/octet-stream`.

- Updated dependencies [[`501fc9b`](https://github.com/Blobscan/blobscan/commit/501fc9b820a3390d086cbbfea272faeae007c1e5), [`d5db628`](https://github.com/Blobscan/blobscan/commit/d5db6280a013b4c6b12b7db5f743215487fcadba), [`332f0b9`](https://github.com/Blobscan/blobscan/commit/332f0b9edd8d4195223e24317101b01d479b7f85)]:
  - @blobscan/db@0.30.0
  - @blobscan/api@0.38.0
  - @blobscan/blob-storage-manager@0.13.0
  - @blobscan/rollups@0.8.0

## 0.54.1

### Patch Changes

- [`7aabab6`](https://github.com/Blobscan/blobscan/commit/7aabab66121ef2f95888598f58a6d9cf69241df5) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add optional `IPFS_STORAGE_INTERNAL_GATEWAY_URL` so IPFS-backed blob reads can use an internal gateway address separate from the public `IPFS_STORAGE_GATEWAY_URL` used to build user-facing blob links. Without this, deployments where the public gateway URL points back at the service's own public domain caused every IPFS-backed blob read to round-trip out to the internet and back to fetch its own data.

- Updated dependencies [[`7aabab6`](https://github.com/Blobscan/blobscan/commit/7aabab66121ef2f95888598f58a6d9cf69241df5)]:
  - @blobscan/blob-storage-manager@0.12.1
  - @blobscan/env@0.4.1

## 0.54.0

### Minor Changes

- [#1001](https://github.com/Blobscan/blobscan/pull/1001) [`2865527`](https://github.com/Blobscan/blobscan/commit/286552761a56ca0be2cec5f99114506273a4c733) Thanks [@PJColombo](https://github.com/PJColombo)! - Add a banner announcing the migration to IPFS-based blob storage

- [#998](https://github.com/Blobscan/blobscan/pull/998) [`74b33ba`](https://github.com/Blobscan/blobscan/commit/74b33ba464a10b31127a1f395ff67ee585e2e70a) Thanks [@PJColombo](https://github.com/PJColombo)! - Implement `IpfsStorage.storeBlob` via the blobscan-ipld push endpoint

  `IpfsStorage` can now write blobs (previously read-only): `_storeBlob`
  POSTs the blob plus its beacon/execution context to the blobscan-ipld
  service's `POST /blob` endpoint and persists the returned `data_cid` as the
  reference. To carry the extra fields the endpoint requires (commitment,
  tx hash, blob index, slot, epoch, block number, block hash), a new
  optional `BlobContext` is threaded through `BlobStorage.storeBlob`,
  `BlobStorageManager`, the propagator's `BlobPropagationInput`, and the
  indexer. The context is optional at the storage interface so other
  backends are unaffected; `IpfsStorage` asserts its presence at runtime.
  `finalize` is always sent as `false` since epoch completeness can't be
  known per blob.

  IPFS can now be selected as `PRIMARY_BLOB_STORAGE` (it was previously
  rejected as write-incapable). The write endpoint lives at a different
  base URL than the read gateway, so a new `IPFS_STORAGE_IPLD_URL` env var
  configures it; it's passed to `IpfsStorage` as a dedicated `ipldUrl` and
  is required when IPFS is the primary storage.

  `IpfsStorage`'s health check now targets the blobscan-ipld service's
  `/readyz` endpoint when a write URL (`ipldUrl`) is configured, since that
  service owns the kubo client and the write path; read-only deployments
  (gateway only) still probe the IPFS gateway directly.

### Patch Changes

- Updated dependencies [[`74b33ba`](https://github.com/Blobscan/blobscan/commit/74b33ba464a10b31127a1f395ff67ee585e2e70a)]:
  - @blobscan/blob-storage-manager@0.12.0
  - @blobscan/api@0.37.0
  - @blobscan/db@0.29.0
  - @blobscan/env@0.4.0
  - @blobscan/rollups@0.7.0

## 0.53.0

### Minor Changes

- [#996](https://github.com/Blobscan/blobscan/pull/996) [`2f38f03`](https://github.com/Blobscan/blobscan/commit/2f38f0347a86c330338f9f5cd00100dd09445901) Thanks [@PJColombo](https://github.com/PJColombo)! - Add an `epoch` field to blocks

  Track the consensus-layer epoch for each block. The indexer derives the
  epoch from the block slot (`floor(slot / slotsPerEpoch)`, via the new
  `Chain.getEpochBySlot` helper) and stores it on the block row, the block
  API responses now return it, and the block details page displays it. The
  column is nullable for now so existing rows can be backfilled in a
  follow-up before it's made non-nullable; until then the web falls back to
  deriving the epoch from the slot.

### Patch Changes

- Updated dependencies [[`2f38f03`](https://github.com/Blobscan/blobscan/commit/2f38f0347a86c330338f9f5cd00100dd09445901)]:
  - @blobscan/chains@0.5.0
  - @blobscan/db@0.28.0
  - @blobscan/api@0.36.0
  - @blobscan/blob-storage-manager@0.11.0
  - @blobscan/rollups@0.6.0

## 0.52.0

### Minor Changes

- [#985](https://github.com/Blobscan/blobscan/pull/985) [`8c1375d`](https://github.com/Blobscan/blobscan/commit/8c1375d7230cf4ca47ef4b37237c21d748d84264) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add IPFS storage provider backed by blobscan-ipld

  Add a read-only IpfsStorage backend that retrieves blobs from a
  configurable IPFS gateway. CID references are registered externally
  via a new POST /blobs/ipfs-references endpoint,
  following the same pattern as the existing WeaveVM integration.
  Introduces a dedicated `ipfs` service auth role and
  IPFS_STORAGE_ENABLED / IPFS_STORAGE_GATEWAY_URL / IPFS_STORAGE_API_KEY /
  IPFS_API_KEY env vars.

### Patch Changes

- [#992](https://github.com/Blobscan/blobscan/pull/992) [`4541f90`](https://github.com/Blobscan/blobscan/commit/4541f904031ffbcdde29c6cded0aa173efc65251) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fix IPFS storage badge URL in blob explorer

  The `blobDataStorageReference` computed `url` field was missing a case
  for IPFS, so the IPFS badge in the blob list had no link. Add the
  `IPFS` case returning `${gatewayUrl}/ipfs/${dataCid}` and wire
  `IPFS_STORAGE_GATEWAY_URL` through the prisma clients in the web app
  and REST API server.

- Updated dependencies [[`8c1375d`](https://github.com/Blobscan/blobscan/commit/8c1375d7230cf4ca47ef4b37237c21d748d84264), [`4541f90`](https://github.com/Blobscan/blobscan/commit/4541f904031ffbcdde29c6cded0aa173efc65251)]:
  - @blobscan/blob-storage-manager@0.10.0
  - @blobscan/api@0.35.0
  - @blobscan/db@0.27.0
  - @blobscan/rollups@0.5.0

## 0.51.3

### Patch Changes

- [#988](https://github.com/Blobscan/blobscan/pull/988) [`d4474d5`](https://github.com/Blobscan/blobscan/commit/d4474d521e24982962d384989748cfabf39482db) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed blob data retrieval failing for signed storage URLs. The blob data proxy now URL-encodes the reference URL and derives the file type from the URL pathname, so signed GCS URLs (which carry `X-Goog-*` query parameters) are no longer truncated.

## 0.51.2

### Patch Changes

- [#987](https://github.com/Blobscan/blobscan/pull/987) [`7eb4941`](https://github.com/Blobscan/blobscan/commit/7eb494149a56764148cbca2271c9a05586781564) Thanks [@PJColombo](https://github.com/PJColombo)! - Centralized blob signed URL resolution into a `withBlobSignedUrls` tRPC middleware. Transaction and block endpoints now return signed URLs for blob data storage references (previously only the blob endpoints did), falling back to the plain stored URL when signing is unavailable. Added the `GOOGLE_STORAGE_SIGNED_URLS_ENABLED` env var to the web app.

- Updated dependencies [[`7eb4941`](https://github.com/Blobscan/blobscan/commit/7eb494149a56764148cbca2271c9a05586781564), [`904831c`](https://github.com/Blobscan/blobscan/commit/904831cc5f3507fc1488a16ff952469281654500)]:
  - @blobscan/api@0.34.0
  - @blobscan/blob-storage-manager@0.9.0
  - @blobscan/env@0.3.0

## 0.51.1

### Patch Changes

- [#983](https://github.com/Blobscan/blobscan/pull/983) [`55158a7`](https://github.com/Blobscan/blobscan/commit/55158a78f54b3c707ff1fe5027ca7b2d330ff87f) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - fix: remove giveth banner

## 0.51.0

### Minor Changes

- [#977](https://github.com/Blobscan/blobscan/pull/977) [`068abce`](https://github.com/Blobscan/blobscan/commit/068abced3df3fe9a0f7cce3a8e5df531c7eef3ee) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added TheDAO Security Fund QF Round announcement banner

- [#976](https://github.com/Blobscan/blobscan/pull/976) [`bbf30c0`](https://github.com/Blobscan/blobscan/commit/bbf30c0e4b54e256dbfb16ddd248ac0e64a7a19b) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Improve feedback widget: add emoji validation with error message, success confirmation, loading state, error handling for failed requests, Escape key and click-outside to close, form state reset on close, server-side validation, webhook failure handling, proper 405 responses, and accessibility improvements

- [#973](https://github.com/Blobscan/blobscan/pull/973) [`92efc45`](https://github.com/Blobscan/blobscan/commit/92efc45c39014c8b27ee132d6dcacd0b8e0ba712) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added Open Graph and Twitter Card support

## 0.50.0

### Minor Changes

- [`9c1be11`](https://github.com/Blobscan/blobscan/commit/9c1be111a99c98be3b2b091007abd70bcd121593) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fix style in contact page and add X and farcaster links

- [`9c1be11`](https://github.com/Blobscan/blobscan/commit/9c1be111a99c98be3b2b091007abd70bcd121593) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - update docker tag defaults in .env.example

## 0.49.2

### Patch Changes

- [`df4eb9d`](https://github.com/Blobscan/blobscan/commit/df4eb9dc3e01cfd5671df6c0f3e8ef1047cf8268) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add /contact page with email and Discord links

- [`df4eb9d`](https://github.com/Blobscan/blobscan/commit/df4eb9dc3e01cfd5671df6c0f3e8ef1047cf8268) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add /discord redirect page

- [`df4eb9d`](https://github.com/Blobscan/blobscan/commit/df4eb9dc3e01cfd5671df6c0f3e8ef1047cf8268) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Update copyright year to 2026

## 0.49.1

### Patch Changes

- [#970](https://github.com/Blobscan/blobscan/pull/970) [`7653783`](https://github.com/Blobscan/blobscan/commit/7653783dfc7ff3ae9d85667f6c073ef12d3c95b4) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed pagination navigation not working correctly in data tables

- [#970](https://github.com/Blobscan/blobscan/pull/970) [`7653783`](https://github.com/Blobscan/blobscan/commit/7653783dfc7ff3ae9d85667f6c073ef12d3c95b4) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed inconsistent icon sizes in the navigation menu.

- [#970](https://github.com/Blobscan/blobscan/pull/970) [`7653783`](https://github.com/Blobscan/blobscan/commit/7653783dfc7ff3ae9d85667f6c073ef12d3c95b4) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed a React version mismatch with the Tailwind datepicker component

## 0.49.0

### Minor Changes

- [#960](https://github.com/Blobscan/blobscan/pull/960) [`e6a6c27`](https://github.com/Blobscan/blobscan/commit/e6a6c277d896d479b55fdfd9645392bf2be9cce5) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved and standardized empty state screens across the app

- [#958](https://github.com/Blobscan/blobscan/pull/958) [`ecd8888`](https://github.com/Blobscan/blobscan/commit/ecd88880c5c9055a35316a77b4a05b36e50f548c) Thanks [@PJColombo](https://github.com/PJColombo)! - Added error boundary component and fallback page for unexpected errors

- [#958](https://github.com/Blobscan/blobscan/pull/958) [`ecd8888`](https://github.com/Blobscan/blobscan/commit/ecd88880c5c9055a35316a77b4a05b36e50f548c) Thanks [@PJColombo](https://github.com/PJColombo)! - Revamped 404 page

- [#958](https://github.com/Blobscan/blobscan/pull/958) [`ecd8888`](https://github.com/Blobscan/blobscan/commit/ecd88880c5c9055a35316a77b4a05b36e50f548c) Thanks [@PJColombo](https://github.com/PJColombo)! - Revamped the “search not found” page

- [#958](https://github.com/Blobscan/blobscan/pull/958) [`ecd8888`](https://github.com/Blobscan/blobscan/commit/ecd88880c5c9055a35316a77b4a05b36e50f548c) Thanks [@PJColombo](https://github.com/PJColombo)! - Introduced a global error page that is rendered across all routes when an unexpected error occurs, providing a consistent fallback experience for users

- [#958](https://github.com/Blobscan/blobscan/pull/958) [`ecd8888`](https://github.com/Blobscan/blobscan/commit/ecd88880c5c9055a35316a77b4a05b36e50f548c) Thanks [@PJColombo](https://github.com/PJColombo)! - Revamped the error pages with dedicated screens for specific server errors (404, 422, 500, etc.)

### Patch Changes

- [#961](https://github.com/Blobscan/blobscan/pull/961) [`12b922d`](https://github.com/Blobscan/blobscan/commit/12b922dba0536ce894a11786b6797f20545e1863) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved an issue where the glowing effect was being displayed before the glowing image loaded

- [#965](https://github.com/Blobscan/blobscan/pull/965) [`d8020ab`](https://github.com/Blobscan/blobscan/commit/d8020abc55d5d8056794f0eec36bc2c96587236f) Thanks [@PJColombo](https://github.com/PJColombo)! - Refactored routes utility

- [#964](https://github.com/Blobscan/blobscan/pull/964) [`c5bbe52`](https://github.com/Blobscan/blobscan/commit/c5bbe5273ef6df4d1676cb6c9ae08f031ae2b850) Thanks [@PJColombo](https://github.com/PJColombo)! - Refactored useQueryParams hook

- [#966](https://github.com/Blobscan/blobscan/pull/966) [`75c87c6`](https://github.com/Blobscan/blobscan/commit/75c87c6bdc6fba36f7427b02829efbaf14ce65fa) Thanks [@PJColombo](https://github.com/PJColombo)! - Reduced stats page bundle size by introducing a dedicated control bar component that excludes unused controls (e.g. date picker and other heavy dependencies)

- [#963](https://github.com/Blobscan/blobscan/pull/963) [`c2a2247`](https://github.com/Blobscan/blobscan/commit/c2a2247fd3134979909809310c0daef67813a20b) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolve an issue where chart cards weren't being properly displayed on small devices due to a height problem

- [#966](https://github.com/Blobscan/blobscan/pull/966) [`75c87c6`](https://github.com/Blobscan/blobscan/commit/75c87c6bdc6fba36f7427b02829efbaf14ce65fa) Thanks [@PJColombo](https://github.com/PJColombo)! - Renamed `FilterBar` to `ControlBar` for clearer semantics

- Updated dependencies [[`ecd8888`](https://github.com/Blobscan/blobscan/commit/ecd88880c5c9055a35316a77b4a05b36e50f548c)]:
  - @blobscan/api@0.33.1
  - @blobscan/db@0.26.1

## 0.48.0

### Minor Changes

- [#950](https://github.com/Blobscan/blobscan/pull/950) [`47834ec`](https://github.com/Blobscan/blobscan/commit/47834eca90ac2bb0fb1dae7532aacc9d42e5a6e6) Thanks [@PJColombo](https://github.com/PJColombo)! - Added dataZoom support to charts

- [#950](https://github.com/Blobscan/blobscan/pull/950) [`47834ec`](https://github.com/Blobscan/blobscan/commit/47834eca90ac2bb0fb1dae7532aacc9d42e5a6e6) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated chart legend to automatically scroll and center the selected legend item

- [#950](https://github.com/Blobscan/blobscan/pull/950) [`47834ec`](https://github.com/Blobscan/blobscan/commit/47834eca90ac2bb0fb1dae7532aacc9d42e5a6e6) Thanks [@PJColombo](https://github.com/PJColombo)! - Added a new section query parameter to the Stats page to preserve the selected section

- [#950](https://github.com/Blobscan/blobscan/pull/950) [`47834ec`](https://github.com/Blobscan/blobscan/commit/47834eca90ac2bb0fb1dae7532aacc9d42e5a6e6) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved chart data rendering animation

- [#950](https://github.com/Blobscan/blobscan/pull/950) [`47834ec`](https://github.com/Blobscan/blobscan/commit/47834eca90ac2bb0fb1dae7532aacc9d42e5a6e6) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed “daily” from all chart titles

- [#950](https://github.com/Blobscan/blobscan/pull/950) [`47834ec`](https://github.com/Blobscan/blobscan/commit/47834eca90ac2bb0fb1dae7532aacc9d42e5a6e6) Thanks [@PJColombo](https://github.com/PJColombo)! - Refined chart skeleton loading visuals

- [#950](https://github.com/Blobscan/blobscan/pull/950) [`47834ec`](https://github.com/Blobscan/blobscan/commit/47834eca90ac2bb0fb1dae7532aacc9d42e5a6e6) Thanks [@PJColombo](https://github.com/PJColombo)! - Added a dedicated details page for each stat chart on the General Stats page

- [#950](https://github.com/Blobscan/blobscan/pull/950) [`47834ec`](https://github.com/Blobscan/blobscan/commit/47834eca90ac2bb0fb1dae7532aacc9d42e5a6e6) Thanks [@PJColombo](https://github.com/PJColombo)! - Reduced the default Stats page timeframe from 6 months to 15 days

### Patch Changes

- [#950](https://github.com/Blobscan/blobscan/pull/950) [`47834ec`](https://github.com/Blobscan/blobscan/commit/47834eca90ac2bb0fb1dae7532aacc9d42e5a6e6) Thanks [@PJColombo](https://github.com/PJColombo)! - Extracted trpc timeseries fetching logic into a hook

- [#950](https://github.com/Blobscan/blobscan/pull/950) [`47834ec`](https://github.com/Blobscan/blobscan/commit/47834eca90ac2bb0fb1dae7532aacc9d42e5a6e6) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated charts to rely on ECharts datasets rather than series-based data definitions

- Updated dependencies [[`47834ec`](https://github.com/Blobscan/blobscan/commit/47834eca90ac2bb0fb1dae7532aacc9d42e5a6e6)]:
  - @blobscan/api@0.33.0

## 0.47.0

### Minor Changes

- [#942](https://github.com/Blobscan/blobscan/pull/942) [`2f8b37b`](https://github.com/Blobscan/blobscan/commit/2f8b37bad10da132d741d057fc543c206bfc3e1b) Thanks [@PJColombo](https://github.com/PJColombo)! - Renamed stats query param to metrics

- [#942](https://github.com/Blobscan/blobscan/pull/942) [`2f8b37b`](https://github.com/Blobscan/blobscan/commit/2f8b37bad10da132d741d057fc543c206bfc3e1b) Thanks [@PJColombo](https://github.com/PJColombo)! - Renamed daily stats procedure to timeseries

- [#938](https://github.com/Blobscan/blobscan/pull/938) [`c0187fc`](https://github.com/Blobscan/blobscan/commit/c0187fc2b7b6d663c2e4d0cae6eceefdb292d082) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved range filters by displaying only one at a time and allowing users to switch between them

- [#938](https://github.com/Blobscan/blobscan/pull/938) [`c0187fc`](https://github.com/Blobscan/blobscan/commit/c0187fc2b7b6d663c2e4d0cae6eceefdb292d082) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for date picker shortcuts

- [#942](https://github.com/Blobscan/blobscan/pull/942) [`2f8b37b`](https://github.com/Blobscan/blobscan/commit/2f8b37bad10da132d741d057fc543c206bfc3e1b) Thanks [@PJColombo](https://github.com/PJColombo)! - Reduced daily stats procedure response size

### Patch Changes

- [#938](https://github.com/Blobscan/blobscan/pull/938) [`c0187fc`](https://github.com/Blobscan/blobscan/commit/c0187fc2b7b6d663c2e4d0cae6eceefdb292d082) Thanks [@PJColombo](https://github.com/PJColombo)! - Disabled future dates and dates prior to the blob fork in the date picker

- [#945](https://github.com/Blobscan/blobscan/pull/945) [`40536aa`](https://github.com/Blobscan/blobscan/commit/40536aaf21d8f859fb427becba4dbfbae8a7a4ec) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated the timeseries procedure response by nesting `type` and `name` fields into a new `dimension` object field

- [#938](https://github.com/Blobscan/blobscan/pull/938) [`c0187fc`](https://github.com/Blobscan/blobscan/commit/c0187fc2b7b6d663c2e4d0cae6eceefdb292d082) Thanks [@PJColombo](https://github.com/PJColombo)! - Corrected timestamp toggle tooltip message

- [#938](https://github.com/Blobscan/blobscan/pull/938) [`c0187fc`](https://github.com/Blobscan/blobscan/commit/c0187fc2b7b6d663c2e4d0cae6eceefdb292d082) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated the filters bar to automatically switch the selected category to Rollup when a rollup is chosen

- [#938](https://github.com/Blobscan/blobscan/pull/938) [`c0187fc`](https://github.com/Blobscan/blobscan/commit/c0187fc2b7b6d663c2e4d0cae6eceefdb292d082) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed an issue where checkmark icon wasn't being displayed in listboxes

- [#938](https://github.com/Blobscan/blobscan/pull/938) [`c0187fc`](https://github.com/Blobscan/blobscan/commit/c0187fc2b7b6d663c2e4d0cae6eceefdb292d082) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed an issue where checkmark wasn't being displayed properly for listboxes that contain small size values

- [#938](https://github.com/Blobscan/blobscan/pull/938) [`c0187fc`](https://github.com/Blobscan/blobscan/commit/c0187fc2b7b6d663c2e4d0cae6eceefdb292d082) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved category and rollup filter behavior by automatically resetting the rollup selector when a non-rollup category is selected

- [#938](https://github.com/Blobscan/blobscan/pull/938) [`c0187fc`](https://github.com/Blobscan/blobscan/commit/c0187fc2b7b6d663c2e4d0cae6eceefdb292d082) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed an issue where filters bar wasn't being properly displayed in medium and small screens

- [#938](https://github.com/Blobscan/blobscan/pull/938) [`c0187fc`](https://github.com/Blobscan/blobscan/commit/c0187fc2b7b6d663c2e4d0cae6eceefdb292d082) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed an issue causing unintended vertical scrolling when selecting the rollup filter

- [#945](https://github.com/Blobscan/blobscan/pull/945) [`40536aa`](https://github.com/Blobscan/blobscan/commit/40536aaf21d8f859fb427becba4dbfbae8a7a4ec) Thanks [@PJColombo](https://github.com/PJColombo)! - Restructured the overall stats response. The `category` and `rollup` fields are now grouped under a `dimension` object, distinct from `metrics` and `updatedAt`

- Updated dependencies [[`40536aa`](https://github.com/Blobscan/blobscan/commit/40536aaf21d8f859fb427becba4dbfbae8a7a4ec), [`2f8b37b`](https://github.com/Blobscan/blobscan/commit/2f8b37bad10da132d741d057fc543c206bfc3e1b), [`2f8b37b`](https://github.com/Blobscan/blobscan/commit/2f8b37bad10da132d741d057fc543c206bfc3e1b), [`3032c6c`](https://github.com/Blobscan/blobscan/commit/3032c6cbb210b58cd7eda703210c0b8712711c8f), [`c0187fc`](https://github.com/Blobscan/blobscan/commit/c0187fc2b7b6d663c2e4d0cae6eceefdb292d082), [`c0187fc`](https://github.com/Blobscan/blobscan/commit/c0187fc2b7b6d663c2e4d0cae6eceefdb292d082), [`2f8b37b`](https://github.com/Blobscan/blobscan/commit/2f8b37bad10da132d741d057fc543c206bfc3e1b), [`6617338`](https://github.com/Blobscan/blobscan/commit/66173389e9c61e845d71aa01191d59469cbf039d), [`698d943`](https://github.com/Blobscan/blobscan/commit/698d9438c035a5a9944b01d203e041faaee8231c), [`40536aa`](https://github.com/Blobscan/blobscan/commit/40536aaf21d8f859fb427becba4dbfbae8a7a4ec)]:
  - @blobscan/api@0.32.0
  - @blobscan/rollups@0.4.2
  - @blobscan/dayjs@0.1.1

## 0.46.0

### Minor Changes

- [#936](https://github.com/Blobscan/blobscan/pull/936) [`969256e`](https://github.com/Blobscan/blobscan/commit/969256e10d32ecb093afa846e3de29144d182b5a) Thanks [@PJColombo](https://github.com/PJColombo)! - Replaced the rollup filter dropdown with a searchable combobox to improve rollup discovery and filtering usability.

## 0.45.1

### Patch Changes

- Updated dependencies [[`fea097f`](https://github.com/Blobscan/blobscan/commit/fea097f1ba88dae6639a93f975a19dea7ce16107)]:
  - @blobscan/db@0.26.0
  - @blobscan/api@0.31.2
  - @blobscan/rollups@0.4.1

## 0.45.0

### Minor Changes

- [`01658aa`](https://github.com/Blobscan/blobscan/commit/01658aae1fca42d79e6bde4ea3635351678bdca1) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Update dependencies

### Patch Changes

- Updated dependencies [[`225a37e`](https://github.com/Blobscan/blobscan/commit/225a37e82a2188cf4a98be1120800a131bf91935)]:
  - @blobscan/chains@0.4.1

## 0.44.1

### Patch Changes

- [#926](https://github.com/Blobscan/blobscan/pull/926) [`6a9d7ca`](https://github.com/Blobscan/blobscan/commit/6a9d7caf07c9c50e7cdda4c48d8615e41b308c9b) Thanks [@PJColombo](https://github.com/PJColombo)! - Shown navigation arrow icons on both right and left sides

- Updated dependencies [[`39540a7`](https://github.com/Blobscan/blobscan/commit/39540a73b77909f113b4086c513c93655f91b074)]:
  - @blobscan/db@0.25.1

## 0.44.0

### Minor Changes

- [#924](https://github.com/Blobscan/blobscan/pull/924) [`1e87f0e`](https://github.com/Blobscan/blobscan/commit/1e87f0ec6a9c94adb4fbecea7e6780f1ea1ff4ad) Thanks [@PJColombo](https://github.com/PJColombo)! - Added blob usage metrics (total blob usage size and avg blob usage size)

- [#923](https://github.com/Blobscan/blobscan/pull/923) [`52ed449`](https://github.com/Blobscan/blobscan/commit/52ed449be8721dcf9352a9222cf087be2e6ba6bc) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for codex, flynet, gravity, hpp, katana, lachain, lighter, plume, powerloom, settlus, spire, symbiosis and pegglecoin

### Patch Changes

- [#918](https://github.com/Blobscan/blobscan/pull/918) [`d752744`](https://github.com/Blobscan/blobscan/commit/d752744ac75f65bc53ceb32dc181d11b1f020ef4) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated rollup registry usages

- [#925](https://github.com/Blobscan/blobscan/pull/925) [`b1215ec`](https://github.com/Blobscan/blobscan/commit/b1215eccd80aa518fdfa794e9b8c5772c5b5baf0) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved homepage loading time by reducing the charts unit period to 30d

- [#918](https://github.com/Blobscan/blobscan/pull/918) [`d752744`](https://github.com/Blobscan/blobscan/commit/d752744ac75f65bc53ceb32dc181d11b1f020ef4) Thanks [@PJColombo](https://github.com/PJColombo)! - Refactored rollup styles by centralizing them within a single file

- Updated dependencies [[`d752744`](https://github.com/Blobscan/blobscan/commit/d752744ac75f65bc53ceb32dc181d11b1f020ef4), [`d752744`](https://github.com/Blobscan/blobscan/commit/d752744ac75f65bc53ceb32dc181d11b1f020ef4), [`1e87f0e`](https://github.com/Blobscan/blobscan/commit/1e87f0ec6a9c94adb4fbecea7e6780f1ea1ff4ad), [`52ed449`](https://github.com/Blobscan/blobscan/commit/52ed449be8721dcf9352a9222cf087be2e6ba6bc)]:
  - @blobscan/api@0.31.1
  - @blobscan/rollups@0.4.0
  - @blobscan/db@0.25.0

## 0.43.0

### Minor Changes

- [#913](https://github.com/Blobscan/blobscan/pull/913) [`6a40ea2`](https://github.com/Blobscan/blobscan/commit/6a40ea282f9e55ff54a4e17b8ab19491b79c44b9) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated all network blob params calls

### Patch Changes

- [#915](https://github.com/Blobscan/blobscan/pull/915) [`ee9f18d`](https://github.com/Blobscan/blobscan/commit/ee9f18d7451c9cf58f581aceea6687eba814df33) Thanks [@PJColombo](https://github.com/PJColombo)! - Renamed `network-blob-config` package to `chains

- Updated dependencies [[`6a40ea2`](https://github.com/Blobscan/blobscan/commit/6a40ea282f9e55ff54a4e17b8ab19491b79c44b9), [`6a40ea2`](https://github.com/Blobscan/blobscan/commit/6a40ea282f9e55ff54a4e17b8ab19491b79c44b9), [`ee9f18d`](https://github.com/Blobscan/blobscan/commit/ee9f18d7451c9cf58f581aceea6687eba814df33), [`6a40ea2`](https://github.com/Blobscan/blobscan/commit/6a40ea282f9e55ff54a4e17b8ab19491b79c44b9)]:
  - @blobscan/chains@0.4.0
  - @blobscan/api@0.31.0
  - @blobscan/db@0.24.0
  - @blobscan/rollups@0.3.9

## 0.42.0

### Minor Changes

- [#905](https://github.com/Blobscan/blobscan/pull/905) [`183ff80`](https://github.com/Blobscan/blobscan/commit/183ff805884a17e56d84bf7710a1ccaa122b117c) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added swarmy support

### Patch Changes

- Updated dependencies [[`183ff80`](https://github.com/Blobscan/blobscan/commit/183ff805884a17e56d84bf7710a1ccaa122b117c), [`779fafa`](https://github.com/Blobscan/blobscan/commit/779fafafc590ff2b0e98d72feb3af003095a8cf6), [`96fd3b9`](https://github.com/Blobscan/blobscan/commit/96fd3b9ba660f48b3329ba019abd244fe9d82c9c)]:
  - @blobscan/db@0.23.0
  - @blobscan/api@0.30.2
  - @blobscan/rollups@0.3.8

## 0.41.0

### Minor Changes

- [#902](https://github.com/Blobscan/blobscan/pull/902) [`8c5cfa5`](https://github.com/Blobscan/blobscan/commit/8c5cfa5877ab6556e9e7b09c88958b9922ecd765) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed network name display

- [#902](https://github.com/Blobscan/blobscan/pull/902) [`8c5cfa5`](https://github.com/Blobscan/blobscan/commit/8c5cfa5877ab6556e9e7b09c88958b9922ecd765) Thanks [@PJColombo](https://github.com/PJColombo)! - Displayed eth usd price on non-testnet chains only

### Patch Changes

- Updated dependencies [[`4a98059`](https://github.com/Blobscan/blobscan/commit/4a98059612e27be8faa63c3110d530d8b5fbca3a), [`04dd07c`](https://github.com/Blobscan/blobscan/commit/04dd07cc5fb03a38a0abc98ea4444bcf29b53d98)]:
  - @blobscan/db@0.22.1
  - @blobscan/api@0.30.1

## 0.40.0

### Minor Changes

- [#898](https://github.com/Blobscan/blobscan/pull/898) [`b03b099`](https://github.com/Blobscan/blobscan/commit/b03b09921556f30bb7c0aad6f06215161e7e12a3) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved nav arrow components and displayed them right next to header

### Patch Changes

- [#898](https://github.com/Blobscan/blobscan/pull/898) [`b03b099`](https://github.com/Blobscan/blobscan/commit/b03b09921556f30bb7c0aad6f06215161e7e12a3) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved an issue where block next nav arrow was always disabled

- [#898](https://github.com/Blobscan/blobscan/pull/898) [`b03b099`](https://github.com/Blobscan/blobscan/commit/b03b09921556f30bb7c0aad6f06215161e7e12a3) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved adjacent block navigation by reducing multiple fetches to a single request

- Updated dependencies [[`b03b099`](https://github.com/Blobscan/blobscan/commit/b03b09921556f30bb7c0aad6f06215161e7e12a3), [`606c2c0`](https://github.com/Blobscan/blobscan/commit/606c2c0faa054be1848f89901c25b4f70196f396), [`b03b099`](https://github.com/Blobscan/blobscan/commit/b03b09921556f30bb7c0aad6f06215161e7e12a3)]:
  - @blobscan/api@0.30.0

## 0.39.0

### Minor Changes

- [#895](https://github.com/Blobscan/blobscan/pull/895) [`c497d51`](https://github.com/Blobscan/blobscan/commit/c497d51241512dc5c09f19cba65f0424295e146a) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed blob gas price 24h percentage change indicator

- [#888](https://github.com/Blobscan/blobscan/pull/888) [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b) Thanks [@PJColombo](https://github.com/PJColombo)! - Renamed block response field `blobBaseFees` to `blobGasBaseFee`

### Patch Changes

- Updated dependencies [[`5df65d3`](https://github.com/Blobscan/blobscan/commit/5df65d3387b2e66ef40aa941aebcd2f239405874), [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b), [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b), [`c497d51`](https://github.com/Blobscan/blobscan/commit/c497d51241512dc5c09f19cba65f0424295e146a), [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b), [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b), [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b)]:
  - @blobscan/api@0.29.0
  - @blobscan/db@0.22.0
  - @blobscan/rollups@0.3.7

## 0.38.1

### Patch Changes

- Updated dependencies []:
  - @blobscan/api@0.28.1

## 0.38.0

### Minor Changes

- [#871](https://github.com/Blobscan/blobscan/pull/871) [`dd8b996`](https://github.com/Blobscan/blobscan/commit/dd8b9968e5af5782e7fe8275301c60cb7ad5a8b3) Thanks [@PJColombo](https://github.com/PJColombo)! - Added Blobscan Hoodi instance to network dropdown

### Patch Changes

- Updated dependencies [[`3fe35fe`](https://github.com/Blobscan/blobscan/commit/3fe35fe61eb3d2bae5f37e79b9a3921c7e59ba5a)]:
  - @blobscan/api@0.28.0
  - @blobscan/db@0.21.0
  - @blobscan/rollups@0.3.6

## 0.37.0

### Minor Changes

- [#870](https://github.com/Blobscan/blobscan/pull/870) [`50117fd`](https://github.com/Blobscan/blobscan/commit/50117fdd48f87759f5e62ef353ff303bde218fea) Thanks [@PJColombo](https://github.com/PJColombo)! - Displayed blob usage size for each block's blob on blocks page

- [#870](https://github.com/Blobscan/blobscan/pull/870) [`50117fd`](https://github.com/Blobscan/blobscan/commit/50117fdd48f87759f5e62ef353ff303bde218fea) Thanks [@PJColombo](https://github.com/PJColombo)! - Displayed blob base fees on blocks page

### Patch Changes

- [#868](https://github.com/Blobscan/blobscan/pull/868) [`c36c314`](https://github.com/Blobscan/blobscan/commit/c36c31418e25a37c2ab7063f59ab659705fbdb85) Thanks [@PJColombo](https://github.com/PJColombo)! - Smoothed `SlidableList` animations on home page.

## 0.36.0

### Minor Changes

- [#866](https://github.com/Blobscan/blobscan/pull/866) [`30e8109`](https://github.com/Blobscan/blobscan/commit/30e8109875d6dbf5bf276862eba253e58b81f250) Thanks [@PJColombo](https://github.com/PJColombo)! - Displayed donation address on bottom bar

## 0.35.0

### Minor Changes

- [#861](https://github.com/Blobscan/blobscan/pull/861) [`77437ef`](https://github.com/Blobscan/blobscan/commit/77437ef5b3cfd26dfed0becd7d6f313373f8e4f4) Thanks [@PJColombo](https://github.com/PJColombo)! - Added blob usage size

### Patch Changes

- [#863](https://github.com/Blobscan/blobscan/pull/863) [`6b640f7`](https://github.com/Blobscan/blobscan/commit/6b640f7c5e52eb7686fb8a45d2e1d87992f6e8ac) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed number formatting logic to truncate values instead of rounding when a specific number of decimal places is provided.

- Updated dependencies [[`77437ef`](https://github.com/Blobscan/blobscan/commit/77437ef5b3cfd26dfed0becd7d6f313373f8e4f4)]:
  - @blobscan/api@0.27.0
  - @blobscan/db@0.20.0
  - @blobscan/rollups@0.3.5

## 0.34.0

### Minor Changes

- [#854](https://github.com/Blobscan/blobscan/pull/854) [`93dbcc1`](https://github.com/Blobscan/blobscan/commit/93dbcc1f99da33132c0d8ad7f94fd16d4836c12b) Thanks [@PJColombo](https://github.com/PJColombo)! - Displayed ETH USD price on block and tx pages

- [#854](https://github.com/Blobscan/blobscan/pull/854) [`93dbcc1`](https://github.com/Blobscan/blobscan/commit/93dbcc1f99da33132c0d8ad7f94fd16d4836c12b) Thanks [@PJColombo](https://github.com/PJColombo)! - Displayed excess blob gas field in block details page

- [#855](https://github.com/Blobscan/blobscan/pull/855) [`09894b1`](https://github.com/Blobscan/blobscan/commit/09894b14a2ca326da41dca4eef9644c272169eed) Thanks [@PJColombo](https://github.com/PJColombo)! - Added blob icon to blob price indicator on top bar

- [#859](https://github.com/Blobscan/blobscan/pull/859) [`50d4d9b`](https://github.com/Blobscan/blobscan/commit/50d4d9bb71ca1c8151a8ee37e4ca01e40b1b8733) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed Octant banner

- [#854](https://github.com/Blobscan/blobscan/pull/854) [`93dbcc1`](https://github.com/Blobscan/blobscan/commit/93dbcc1f99da33132c0d8ad7f94fd16d4836c12b) Thanks [@PJColombo](https://github.com/PJColombo)! - Displayed blob gas price in usd and blob gas base fee fields in block details page

### Patch Changes

- [#857](https://github.com/Blobscan/blobscan/pull/857) [`ecfbe3b`](https://github.com/Blobscan/blobscan/commit/ecfbe3bfc9f049be854d0b8062773adef03b6232) Thanks [@PJColombo](https://github.com/PJColombo)! - Aligned block and transaction rows for blobs included in multiple transactions

- [#857](https://github.com/Blobscan/blobscan/pull/857) [`ecfbe3b`](https://github.com/Blobscan/blobscan/commit/ecfbe3bfc9f049be854d0b8062773adef03b6232) Thanks [@PJColombo](https://github.com/PJColombo)! - Added compact rollup badges beside transaction hashes for multi-transaction blobs

- Updated dependencies [[`93dbcc1`](https://github.com/Blobscan/blobscan/commit/93dbcc1f99da33132c0d8ad7f94fd16d4836c12b), [`93dbcc1`](https://github.com/Blobscan/blobscan/commit/93dbcc1f99da33132c0d8ad7f94fd16d4836c12b), [`93dbcc1`](https://github.com/Blobscan/blobscan/commit/93dbcc1f99da33132c0d8ad7f94fd16d4836c12b)]:
  - @blobscan/db@0.19.0
  - @blobscan/api@0.26.0
  - @blobscan/rollups@0.3.4

## 0.33.0

### Minor Changes

- [#852](https://github.com/Blobscan/blobscan/pull/852) [`bd0efa3`](https://github.com/Blobscan/blobscan/commit/bd0efa3d3e3ee46305e45cac552c238d0568b6fa) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved the search input by displaying additional data (blob commitment, blob proof, rollup, timestamp, etc)

### Patch Changes

- Updated dependencies [[`bd0efa3`](https://github.com/Blobscan/blobscan/commit/bd0efa3d3e3ee46305e45cac552c238d0568b6fa)]:
  - @blobscan/api@0.25.0

## 0.32.0

### Minor Changes

- [#850](https://github.com/Blobscan/blobscan/pull/850) [`c074f8a`](https://github.com/Blobscan/blobscan/commit/c074f8ab07397ff300954eda8c0f829ea38495ba) Thanks [@PJColombo](https://github.com/PJColombo)! - Added blockscout links

## 0.31.0

### Minor Changes

- [#847](https://github.com/Blobscan/blobscan/pull/847) [`2a4f612`](https://github.com/Blobscan/blobscan/commit/2a4f612422d1080b1b06276c851622be0a808e85) Thanks [@PJColombo](https://github.com/PJColombo)! - Added display of rollup counts on block cards, block table, and rollup badges to indicate multiple instances of the same rollup.

### Patch Changes

- [#849](https://github.com/Blobscan/blobscan/pull/849) [`d8b5340`](https://github.com/Blobscan/blobscan/commit/d8b53406065211ddda568eb9b20204306e30fcc0) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved an issue where requested blob data from swarm storage URLs wasn't being handled properly

- Updated dependencies [[`d8b5340`](https://github.com/Blobscan/blobscan/commit/d8b53406065211ddda568eb9b20204306e30fcc0)]:
  - @blobscan/api@0.24.2

## 0.30.0

### Minor Changes

- [#842](https://github.com/Blobscan/blobscan/pull/842) [`02ef0a0`](https://github.com/Blobscan/blobscan/commit/02ef0a00401dc5f0d9f591f23ed0187060189431) Thanks [@PJColombo](https://github.com/PJColombo)! - Displayed blob's position in transaction on blob page

- [#839](https://github.com/Blobscan/blobscan/pull/839) [`5c786c5`](https://github.com/Blobscan/blobscan/commit/5c786c5c521a7f44f8bc88d5622fc26f311a2dfb) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated blob page layout to show block number, timestamp, and transaction hash on separate lines

- [#842](https://github.com/Blobscan/blobscan/pull/842) [`02ef0a0`](https://github.com/Blobscan/blobscan/commit/02ef0a00401dc5f0d9f591f23ed0187060189431) Thanks [@PJColombo](https://github.com/PJColombo)! - Displayed blob index in all subtables

- [#843](https://github.com/Blobscan/blobscan/pull/843) [`6a94415`](https://github.com/Blobscan/blobscan/commit/6a94415699195441662f40b62e7cd03ac370412a) Thanks [@PJColombo](https://github.com/PJColombo)! - Added blobs count column to transactions table

- [#842](https://github.com/Blobscan/blobscan/pull/842) [`02ef0a0`](https://github.com/Blobscan/blobscan/commit/02ef0a00401dc5f0d9f591f23ed0187060189431) Thanks [@PJColombo](https://github.com/PJColombo)! - Displayed blob storage badges in subtables

- [#844](https://github.com/Blobscan/blobscan/pull/844) [`d398eab`](https://github.com/Blobscan/blobscan/commit/d398eabfa255a692fb573971c30e12f041c628a5) Thanks [@PJColombo](https://github.com/PJColombo)! - Added a custom icon for blobs and updated the icon for transactions to improve visual clarity.

### Patch Changes

- [#841](https://github.com/Blobscan/blobscan/pull/841) [`434e1b1`](https://github.com/Blobscan/blobscan/commit/434e1b1d9aadb9d1d70102baa627cf4a6c6429a8) Thanks [@PJColombo](https://github.com/PJColombo)! - Inlined blob gas target when compact is enabled

- [#840](https://github.com/Blobscan/blobscan/pull/840) [`6d37aad`](https://github.com/Blobscan/blobscan/commit/6d37aad3d6cdd853eee26d30d8310789c3c0d70f) Thanks [@PJColombo](https://github.com/PJColombo)! - Aligned status badge styling with other badges

- Updated dependencies [[`02ef0a0`](https://github.com/Blobscan/blobscan/commit/02ef0a00401dc5f0d9f591f23ed0187060189431), [`5c786c5`](https://github.com/Blobscan/blobscan/commit/5c786c5c521a7f44f8bc88d5622fc26f311a2dfb)]:
  - @blobscan/api@0.24.1

## 0.29.0

### Minor Changes

- [#834](https://github.com/Blobscan/blobscan/pull/834) [`0f60c60`](https://github.com/Blobscan/blobscan/commit/0f60c60b8833917815620ff2e428add19c7af5c9) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated Octant banner message to reflect the start of the current funding round

## 0.28.0

### Minor Changes

- [#831](https://github.com/Blobscan/blobscan/pull/831) [`a0e25c0`](https://github.com/Blobscan/blobscan/commit/a0e25c0a1d51d382b6083bd6476e7923a9931c1e) Thanks [@PJColombo](https://github.com/PJColombo)! - Added separate router entrypoints for Web and REST API apps

### Patch Changes

- Updated dependencies [[`a0e25c0`](https://github.com/Blobscan/blobscan/commit/a0e25c0a1d51d382b6083bd6476e7923a9931c1e), [`095564d`](https://github.com/Blobscan/blobscan/commit/095564d18b1200243ea272df1be55c4567978834), [`a550799`](https://github.com/Blobscan/blobscan/commit/a550799462d4d657ef6e1f50155c3efe55e39759), [`52b89d6`](https://github.com/Blobscan/blobscan/commit/52b89d6a90200eea5647c49bb5fba8c0b0ff1529), [`a0e25c0`](https://github.com/Blobscan/blobscan/commit/a0e25c0a1d51d382b6083bd6476e7923a9931c1e), [`a0e25c0`](https://github.com/Blobscan/blobscan/commit/a0e25c0a1d51d382b6083bd6476e7923a9931c1e)]:
  - @blobscan/api@0.24.0
  - @blobscan/chains@0.3.0
  - @blobscan/env@0.2.0
  - @blobscan/db@0.18.1
  - @blobscan/open-telemetry@0.0.10
  - @blobscan/blob-decoder@0.2.2

## 0.27.0

### Minor Changes

- [#810](https://github.com/Blobscan/blobscan/pull/810) [`500d6a4`](https://github.com/Blobscan/blobscan/commit/500d6a4307aa928644ea1ab4ee3da0f05d4a1e4b) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed blob gas price display on the block page to match the format used across the rest of the web app (showing both Ether and Gwei).

### Patch Changes

- [#818](https://github.com/Blobscan/blobscan/pull/818) [`046151d`](https://github.com/Blobscan/blobscan/commit/046151dd220ed5ab781c514466cb8fe04474545e) Thanks [@PJColombo](https://github.com/PJColombo)! - Added Octant Epoch 8 banner

- [#804](https://github.com/Blobscan/blobscan/pull/804) [`926bd56`](https://github.com/Blobscan/blobscan/commit/926bd56a3b3bfd2deec6402a6f22b183623a8cbe) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Checked blob data URI extension (`.txt` or `.bin`) and parsed the content accordingly

- [#815](https://github.com/Blobscan/blobscan/pull/815) [`ecfd54b`](https://github.com/Blobscan/blobscan/commit/ecfd54bebeb5f16c24a68e207c6ffaa1be65eb33) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved an issue where the blob data response body for `.bin` blob data files wasn't being read properly due to missing extension-based handling

## 0.26.0

### Minor Changes

- [#781](https://github.com/Blobscan/blobscan/pull/781) [`3564e6e`](https://github.com/Blobscan/blobscan/commit/3564e6e79bc187b6bcb8cf99d901dfd9b233afb2) Thanks [@PJColombo](https://github.com/PJColombo)! - Added rollup filter dropdown to allow filtering stats and metrics by specific rollups

- [#805](https://github.com/Blobscan/blobscan/pull/805) [`02b9da9`](https://github.com/Blobscan/blobscan/commit/02b9da90811e7de0867ebdff5c3313521296f6e5) Thanks [@PJColombo](https://github.com/PJColombo)! - Made overall stats scrollbar always visible

- [#685](https://github.com/Blobscan/blobscan/pull/685) [`46a9699`](https://github.com/Blobscan/blobscan/commit/46a96994f5fd01ff1cf109f2c561203bfb475f50) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added blob price to top bar

- [#685](https://github.com/Blobscan/blobscan/pull/685) [`46a9699`](https://github.com/Blobscan/blobscan/commit/46a96994f5fd01ff1cf109f2c561203bfb475f50) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added eth price to top bar

- [#781](https://github.com/Blobscan/blobscan/pull/781) [`3564e6e`](https://github.com/Blobscan/blobscan/commit/3564e6e79bc187b6bcb8cf99d901dfd9b233afb2) Thanks [@PJColombo](https://github.com/PJColombo)! - Enhanced stats page to display rollup-specific stats and metrics

- [#781](https://github.com/Blobscan/blobscan/pull/781) [`3564e6e`](https://github.com/Blobscan/blobscan/commit/3564e6e79bc187b6bcb8cf99d901dfd9b233afb2) Thanks [@PJColombo](https://github.com/PJColombo)! - Added legend to chart to enable toggling visibility of individual series

### Patch Changes

- Updated dependencies [[`783216a`](https://github.com/Blobscan/blobscan/commit/783216ad98c611c84642fa776a9ea35db3d97d5e), [`783216a`](https://github.com/Blobscan/blobscan/commit/783216ad98c611c84642fa776a9ea35db3d97d5e), [`3564e6e`](https://github.com/Blobscan/blobscan/commit/3564e6e79bc187b6bcb8cf99d901dfd9b233afb2), [`46a9699`](https://github.com/Blobscan/blobscan/commit/46a96994f5fd01ff1cf109f2c561203bfb475f50), [`46a9699`](https://github.com/Blobscan/blobscan/commit/46a96994f5fd01ff1cf109f2c561203bfb475f50), [`9a78399`](https://github.com/Blobscan/blobscan/commit/9a783998bac9c6e9f929a89f0e685b8745edd3ac), [`3564e6e`](https://github.com/Blobscan/blobscan/commit/3564e6e79bc187b6bcb8cf99d901dfd9b233afb2), [`052da7e`](https://github.com/Blobscan/blobscan/commit/052da7e93a3c3289ec67097b8f8bc34315d84b2e)]:
  - @blobscan/api@0.23.0
  - @blobscan/chains@0.2.0
  - @blobscan/db@0.18.0
  - @blobscan/rollups@0.3.3

## 0.25.1

### Patch Changes

- Updated dependencies [[`969ab8f`](https://github.com/Blobscan/blobscan/commit/969ab8f757b77698ebd855425541ef209295d3c8)]:
  - @blobscan/api@0.22.0

## 0.25.0

### Minor Changes

- [#784](https://github.com/Blobscan/blobscan/pull/784) [`72efde6`](https://github.com/Blobscan/blobscan/commit/72efde6f73e817c2f38e1813f3615e581dc67689) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated WeaveVM icon and renamed to Load Network

## 0.24.0

### Minor Changes

- [#762](https://github.com/Blobscan/blobscan/pull/762) [`c4a2693`](https://github.com/Blobscan/blobscan/commit/c4a26939cd270c3f9bc5c57d37a01f83f59981fc) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added API key authentication to the `getBlobDataByBlobId` procedure

- [#762](https://github.com/Blobscan/blobscan/pull/762) [`c4a2693`](https://github.com/Blobscan/blobscan/commit/c4a26939cd270c3f9bc5c57d37a01f83f59981fc) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Implemented blob data retrieval from storage URLs with proper handling of errors and missing data scenarios.

### Patch Changes

- [#768](https://github.com/Blobscan/blobscan/pull/768) [`7df3e2d`](https://github.com/Blobscan/blobscan/commit/7df3e2d6ab1bb392e67b79c1e484caa794ab7a6a) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Updated the rate limit logic to use ioredis instead of Vercel/KV

- Updated dependencies [[`c4a2693`](https://github.com/Blobscan/blobscan/commit/c4a26939cd270c3f9bc5c57d37a01f83f59981fc), [`c4a2693`](https://github.com/Blobscan/blobscan/commit/c4a26939cd270c3f9bc5c57d37a01f83f59981fc), [`186aa87`](https://github.com/Blobscan/blobscan/commit/186aa873c0970d9717cb04db1a6ad4adeb1faf92), [`c4a2693`](https://github.com/Blobscan/blobscan/commit/c4a26939cd270c3f9bc5c57d37a01f83f59981fc), [`186aa87`](https://github.com/Blobscan/blobscan/commit/186aa873c0970d9717cb04db1a6ad4adeb1faf92), [`c4a2693`](https://github.com/Blobscan/blobscan/commit/c4a26939cd270c3f9bc5c57d37a01f83f59981fc), [`186aa87`](https://github.com/Blobscan/blobscan/commit/186aa873c0970d9717cb04db1a6ad4adeb1faf92), [`186aa87`](https://github.com/Blobscan/blobscan/commit/186aa873c0970d9717cb04db1a6ad4adeb1faf92)]:
  - @blobscan/api@0.21.0
  - @blobscan/db@0.17.0
  - @blobscan/rollups@0.3.2

## 0.23.1

### Patch Changes

- [`cbfcfca`](https://github.com/Blobscan/blobscan/commit/cbfcfcafe777a51ebe516f41cb15feb9be12772a) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Require NodeJS 22

## 0.23.0

### Minor Changes

- [#732](https://github.com/Blobscan/blobscan/pull/732) [`b6217e8`](https://github.com/Blobscan/blobscan/commit/b6217e810f77d105df356b866d5df432a96d88ab) Thanks [@xFJA](https://github.com/xFJA)! - Updated Home page charts: increase to 30 days the 'Blob Gas Price Expenditure' chart and replace Daily Transactions chart by 'Blobs per rollup'

### Patch Changes

- Updated dependencies [[`b6217e8`](https://github.com/Blobscan/blobscan/commit/b6217e810f77d105df356b866d5df432a96d88ab), [`29b205a`](https://github.com/Blobscan/blobscan/commit/29b205a0e096a7cf42f26554c2f4818c94303295)]:
  - @blobscan/api@0.20.0
  - @blobscan/db@0.16.0
  - @blobscan/rollups@0.3.1

## 0.22.0

### Minor Changes

- [#730](https://github.com/Blobscan/blobscan/pull/730) [`8e4633e`](https://github.com/Blobscan/blobscan/commit/8e4633eee4c0b736819d56ef6dc701d3df42d04d) Thanks [@PJColombo](https://github.com/PJColombo)! - Added following rollups: abstract, aevo, ancient8, arenaz, bob, debankchain, ethernity, fraxtal, fuel, hashkey, hemi, hypr, infinaeon, ink, karak, kinto, lambda, lisk, manta, mantle, metamail, metis, mint, morph, nal, nanonnetwork, opbnb, optopia, orderly, pandasea, parallel, phala, polynomial, r0ar, race, rari, shape, snaxchain, soneium, superlumio, superseed, swanchain, swellchain, unichain, world, xga, zeronetwork and zircuit

- [#739](https://github.com/Blobscan/blobscan/pull/739) [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf) Thanks [@PJColombo](https://github.com/PJColombo)! - Reallocated the `rollup` field from the `Transaction` model to the `Address` model

### Patch Changes

- Updated dependencies [[`8e4633e`](https://github.com/Blobscan/blobscan/commit/8e4633eee4c0b736819d56ef6dc701d3df42d04d), [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf), [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf), [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf), [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf)]:
  - @blobscan/rollups@0.3.0
  - @blobscan/api@0.19.0
  - @blobscan/db@0.15.0

## 0.21.0

### Minor Changes

- [#719](https://github.com/Blobscan/blobscan/pull/719) [`9b403be`](https://github.com/Blobscan/blobscan/commit/9b403be258b2daa8b2b415180c1a2a415375ab63) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for calculating the blob gas target using Pectra update params

## 0.20.1

### Patch Changes

- [#724](https://github.com/Blobscan/blobscan/pull/724) [`baecae5`](https://github.com/Blobscan/blobscan/commit/baecae5f7bb30a1c3845fd241eaa25ecc83b4abc) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed skeleton display from navigation items component if the env vars are not set

- Updated dependencies [[`1ab2c7f`](https://github.com/Blobscan/blobscan/commit/1ab2c7fddce9883b81387bce0e11ac8104c7d983)]:
  - @blobscan/api@0.18.1

## 0.20.0

### Minor Changes

- [#678](https://github.com/Blobscan/blobscan/pull/678) [`22ae59a`](https://github.com/Blobscan/blobscan/commit/22ae59a36fe8a35c0055b053bb288e7f071132a2) Thanks [@xFJA](https://github.com/xFJA)! - Get environment variables from API endpoint.

### Patch Changes

- [#658](https://github.com/Blobscan/blobscan/pull/658) [`95f8043`](https://github.com/Blobscan/blobscan/commit/95f8043f253e83d37e224ccfd63f4c61088af4c2) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Improved Optimism tx decoded fields card

- Updated dependencies [[`9f88066`](https://github.com/Blobscan/blobscan/commit/9f88066f7445d3bfddc9088fe7078a9d53d9828e), [`242af90`](https://github.com/Blobscan/blobscan/commit/242af90b145ec95277172dc1a74ebb222231e58a), [`b90971b`](https://github.com/Blobscan/blobscan/commit/b90971b1415e32c23c530feff1fc2dd1560d377d), [`95f8043`](https://github.com/Blobscan/blobscan/commit/95f8043f253e83d37e224ccfd63f4c61088af4c2), [`27cddc4`](https://github.com/Blobscan/blobscan/commit/27cddc45aeb593d1dd9a1c693d5bfe69b6569f9a)]:
  - @blobscan/api@0.18.0
  - @blobscan/db@0.14.0
  - @blobscan/rollups@0.2.3

## 0.19.0

### Minor Changes

- [#681](https://github.com/Blobscan/blobscan/pull/681) [`e1421f6`](https://github.com/Blobscan/blobscan/commit/e1421f64443ee6c9395bdc43e0cd29e7fc81e256) Thanks [@PJColombo](https://github.com/PJColombo)! - Added Weavevm blob storage support

- [#665](https://github.com/Blobscan/blobscan/pull/665) [`a0f594f`](https://github.com/Blobscan/blobscan/commit/a0f594fb31aa6c811b03c5d07c725d8bdc391813) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added a help tooltip to each field in the block details page

- [#664](https://github.com/Blobscan/blobscan/pull/664) [`bdda00f`](https://github.com/Blobscan/blobscan/commit/bdda00f7513328cb9fa6601c9007baf14af242dc) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Allowed to toggle the timestamp column between relative time and date-time format in blobs, blocks and txs pages.

### Patch Changes

- Updated dependencies [[`e4dbe7a`](https://github.com/Blobscan/blobscan/commit/e4dbe7aa80b8bb885942cebb122c00e503db8202), [`e1421f6`](https://github.com/Blobscan/blobscan/commit/e1421f64443ee6c9395bdc43e0cd29e7fc81e256), [`6a06872`](https://github.com/Blobscan/blobscan/commit/6a06872d13de893f821200b3541567b413916c9a), [`e4dbe7a`](https://github.com/Blobscan/blobscan/commit/e4dbe7aa80b8bb885942cebb122c00e503db8202)]:
  - @blobscan/db@0.13.0
  - @blobscan/api@0.17.0
  - @blobscan/env@0.1.0
  - @blobscan/rollups@0.2.2
  - @blobscan/open-telemetry@0.0.9
  - @blobscan/blob-decoder@0.2.1

## 0.18.0

### Minor Changes

- [#623](https://github.com/Blobscan/blobscan/pull/623) [`025484b`](https://github.com/Blobscan/blobscan/commit/025484be6b12344cfa5a40cda963827aa60cb1e3) Thanks [@xFJA](https://github.com/xFJA)! - Added category column to blob, block and transaction tables.

- [#661](https://github.com/Blobscan/blobscan/pull/661) [`9bceee3`](https://github.com/Blobscan/blobscan/commit/9bceee3d9b22d68c3c97bd380d5771c8a2763189) Thanks [@xFJA](https://github.com/xFJA)! - Improved the block row rollup icons column by removing duplicated icons.

- [#622](https://github.com/Blobscan/blobscan/pull/622) [`d714683`](https://github.com/Blobscan/blobscan/commit/d71468364da0bbadc7b9c8b74071ebb4b810c252) Thanks [@xFJA](https://github.com/xFJA)! - Added copyable behavior to hashes and addresses in blob, block and transaction tables.

- [#637](https://github.com/Blobscan/blobscan/pull/637) [`ca30a0f`](https://github.com/Blobscan/blobscan/commit/ca30a0f03c11dfc0c4a25d18fdde2365458b17ca) Thanks [@xFJA](https://github.com/xFJA)! - Added 'Category' filter for blobs, blocks and transactions.

### Patch Changes

- [#644](https://github.com/Blobscan/blobscan/pull/644) [`cc62af6`](https://github.com/Blobscan/blobscan/commit/cc62af6bcd59917136c27ce02d2d659c43d42f5e) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed an issue where the Rollup filter was not being set correctly from query parameters

- [#662](https://github.com/Blobscan/blobscan/pull/662) [`0057df3`](https://github.com/Blobscan/blobscan/commit/0057df33b19b0cdf980393fa22a8227adf3a798f) Thanks [@xFJA](https://github.com/xFJA)! - Fixed misalignment for charts in home page.

- [#657](https://github.com/Blobscan/blobscan/pull/657) [`9599958`](https://github.com/Blobscan/blobscan/commit/9599958f518beca46bd906f29352538328482aa2) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Fixed an issue on the blob details page where the 'Show More' and 'Show Less' labels were displayed incorrectly

- [#656](https://github.com/Blobscan/blobscan/pull/656) [`759fc95`](https://github.com/Blobscan/blobscan/commit/759fc951c9397f9139a9941d1920b6d8716a8c09) Thanks [@xFJA](https://github.com/xFJA)! - Fixed Ether display overflow in Transaction details card for small screens.

- [#631](https://github.com/Blobscan/blobscan/pull/631) [`d5ef1bc`](https://github.com/Blobscan/blobscan/commit/d5ef1bc91100131d5179ad0786a2a8c743ef03d9) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added a link to the L1 origin block if the full hash is found using the optimism decoded fields.

- [#632](https://github.com/Blobscan/blobscan/pull/632) [`b89af3a`](https://github.com/Blobscan/blobscan/commit/b89af3a52e07e1fe5786abed93b702ba6d1ac997) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Improved the home lists spacing

- Updated dependencies [[`0922d8b`](https://github.com/Blobscan/blobscan/commit/0922d8ba3af90b9d798db5a3e83d3b2203c00af5), [`025484b`](https://github.com/Blobscan/blobscan/commit/025484be6b12344cfa5a40cda963827aa60cb1e3), [`c88e11f`](https://github.com/Blobscan/blobscan/commit/c88e11f223df7543ae28c0d7e998c8e20c5690ea), [`0922d8b`](https://github.com/Blobscan/blobscan/commit/0922d8ba3af90b9d798db5a3e83d3b2203c00af5), [`0922d8b`](https://github.com/Blobscan/blobscan/commit/0922d8ba3af90b9d798db5a3e83d3b2203c00af5), [`c88e11f`](https://github.com/Blobscan/blobscan/commit/c88e11f223df7543ae28c0d7e998c8e20c5690ea), [`ca30a0f`](https://github.com/Blobscan/blobscan/commit/ca30a0f03c11dfc0c4a25d18fdde2365458b17ca), [`ca30a0f`](https://github.com/Blobscan/blobscan/commit/ca30a0f03c11dfc0c4a25d18fdde2365458b17ca)]:
  - @blobscan/db@0.12.0
  - @blobscan/api@0.16.0
  - @blobscan/rollups@0.2.1

## 0.17.0

### Minor Changes

- [#602](https://github.com/Blobscan/blobscan/pull/602) [`5272928`](https://github.com/Blobscan/blobscan/commit/52729282f0feefbb6cf268da73930c4f60462f21) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Enhanced feedback modal by allowing users to report issues on Github

### Patch Changes

- [#608](https://github.com/Blobscan/blobscan/pull/608) [`4226258`](https://github.com/Blobscan/blobscan/commit/422625886481de3ca737b6edfe0afb5fe4fe1427) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Improved decoding display for Optimism blobs; removed truncated Parent L2 block hash link, fixed L1 origin block redirection, and corrected timestamp.

- [#598](https://github.com/Blobscan/blobscan/pull/598) [`05bdc1d`](https://github.com/Blobscan/blobscan/commit/05bdc1d0645bf510df211eb8c0d2bda63ffd1c76) Thanks [@PJColombo](https://github.com/PJColombo)! - Standardized y-axis units and displayed full amounts on tooltips on charts

- [#627](https://github.com/Blobscan/blobscan/pull/627) [`f21f6fc`](https://github.com/Blobscan/blobscan/commit/f21f6fcb752f6ce5f25339b426e1dcbb29d9d280) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Fixed an issue where the search result wasn't being displayed properly

- [#598](https://github.com/Blobscan/blobscan/pull/598) [`05bdc1d`](https://github.com/Blobscan/blobscan/commit/05bdc1d0645bf510df211eb8c0d2bda63ffd1c76) Thanks [@PJColombo](https://github.com/PJColombo)! - Displayed full amounts on chart tooltips

- Updated dependencies [[`05bdc1d`](https://github.com/Blobscan/blobscan/commit/05bdc1d0645bf510df211eb8c0d2bda63ffd1c76)]:
  - @blobscan/eth-format@0.1.0

## 0.16.0

### Minor Changes

- [#592](https://github.com/Blobscan/blobscan/pull/592) [`76bd799`](https://github.com/Blobscan/blobscan/commit/76bd7990ea36b2826924cdbec6ddc660e96b1a17) Thanks [@xFJA](https://github.com/xFJA)! - Added multiple options to RollupFilter

### Patch Changes

- [#625](https://github.com/Blobscan/blobscan/pull/625) [`f93f96f`](https://github.com/Blobscan/blobscan/commit/f93f96fe023567f2354ce106454d8614da86ed43) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed Gitcoin Round 22 banner

- [#592](https://github.com/Blobscan/blobscan/pull/592) [`76bd799`](https://github.com/Blobscan/blobscan/commit/76bd7990ea36b2826924cdbec6ddc660e96b1a17) Thanks [@xFJA](https://github.com/xFJA)! - Added missing rollups icons and improved RollupBadges' styles

- Updated dependencies [[`76bd799`](https://github.com/Blobscan/blobscan/commit/76bd7990ea36b2826924cdbec6ddc660e96b1a17)]:
  - @blobscan/api@0.15.0

## 0.15.0

### Minor Changes

- [#529](https://github.com/Blobscan/blobscan/pull/529) [`78468dd`](https://github.com/Blobscan/blobscan/commit/78468ddcb6b30b889dfcd8cf87f8770202143efc) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Displayed Optimism decoded blob data

### Patch Changes

- [#606](https://github.com/Blobscan/blobscan/pull/606) [`ba1d783`](https://github.com/Blobscan/blobscan/commit/ba1d78376100a65389cc4a9eac9e399ff2f3627d) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed "transaction" from decoded fields header

- [#612](https://github.com/Blobscan/blobscan/pull/612) [`4b75e4a`](https://github.com/Blobscan/blobscan/commit/4b75e4a254a693ff6aabbdce69d0c48fb348b0d4) Thanks [@PJColombo](https://github.com/PJColombo)! - Added Gitcoin Round 22 banner

- [#606](https://github.com/Blobscan/blobscan/pull/606) [`ba1d783`](https://github.com/Blobscan/blobscan/commit/ba1d78376100a65389cc4a9eac9e399ff2f3627d) Thanks [@PJColombo](https://github.com/PJColombo)! - Hid decoded fields section when there is no decoded data available

- [#599](https://github.com/Blobscan/blobscan/pull/599) [`9dd0f3f`](https://github.com/Blobscan/blobscan/commit/9dd0f3f2c648899c71fc37b5271e313f778f994d) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fixed an issue where the app version info in the footer was not displayed correctly, and ensured the link directs users to the correct release page

- [#582](https://github.com/Blobscan/blobscan/pull/582) [`7f55095`](https://github.com/Blobscan/blobscan/commit/7f550957a0e1fc8c3c1033e836628b372f9ecac0) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added a new label "reorg" to the reorged slots/blocks search results

- Updated dependencies [[`c3cfd46`](https://github.com/Blobscan/blobscan/commit/c3cfd46cfe65c35ef2bfa0464951cdd78c1a51b8), [`78468dd`](https://github.com/Blobscan/blobscan/commit/78468ddcb6b30b889dfcd8cf87f8770202143efc), [`dd75d56`](https://github.com/Blobscan/blobscan/commit/dd75d56d8ce2ef881c55ac843d9e9937939d671b), [`78468dd`](https://github.com/Blobscan/blobscan/commit/78468ddcb6b30b889dfcd8cf87f8770202143efc)]:
  - @blobscan/rollups@0.2.0
  - @blobscan/api@0.14.0
  - @blobscan/db@0.11.0

## 0.14.0

### Minor Changes

- [#537](https://github.com/Blobscan/blobscan/pull/537) [`a6795aa`](https://github.com/Blobscan/blobscan/commit/a6795aadc2590fc05b95f7a908d1990be4b09670) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated StarkNet’s Majin blob decoder to the latest version and adjusted the decoded blob UI to reflect the recent changes.

- [#497](https://github.com/Blobscan/blobscan/pull/497) [`a59d7cd`](https://github.com/Blobscan/blobscan/commit/a59d7cd4564cf10b28ed60a0a9a2de3e41b0501a) Thanks [@xFJA](https://github.com/xFJA)! - Added Timestamp filter to PaginatedTable filter panel

- [#456](https://github.com/Blobscan/blobscan/pull/456) [`fbace2f`](https://github.com/Blobscan/blobscan/commit/fbace2f0c9f2dee4787b653511cc7ff8e0fd5026) Thanks [@xFJA](https://github.com/xFJA)! - Replaced list of BlobCards by new PaginatedTable on the blobs view

- [#486](https://github.com/Blobscan/blobscan/pull/486) [`be191ba`](https://github.com/Blobscan/blobscan/commit/be191ba86e1c5759e84da0ba01d04ab47e7b609a) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Improved button component props, variants and sizing logic

- [#496](https://github.com/Blobscan/blobscan/pull/496) [`16870e4`](https://github.com/Blobscan/blobscan/commit/16870e45df3d633e1dfae125704d7a33868c733f) Thanks [@xFJA](https://github.com/xFJA)! - Enhanced dropdowns with clearable option support

- [#553](https://github.com/Blobscan/blobscan/pull/553) [`c57d7fe`](https://github.com/Blobscan/blobscan/commit/c57d7fe2c7f01ba0cf24c199bbedbe3515a89872) Thanks [@xFJA](https://github.com/xFJA)! - Moved less important items from ExplorerDetails to footer

- [#470](https://github.com/Blobscan/blobscan/pull/470) [`4bc7884`](https://github.com/Blobscan/blobscan/commit/4bc78848b57d2c2cfe6053a34ec2bc3e85cacfcf) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added blob gas price to the ExplorerDetails component

- [#525](https://github.com/Blobscan/blobscan/pull/525) [`9ba363e`](https://github.com/Blobscan/blobscan/commit/9ba363e5fc278bfa7c2daf70f241e31f2400d694) Thanks [@xFJA](https://github.com/xFJA)! - Added slot range filter to blocks view

- [#457](https://github.com/Blobscan/blobscan/pull/457) [`88c94df`](https://github.com/Blobscan/blobscan/commit/88c94df96f784063cea56e3d5f3a052d17a9ad20) Thanks [@xFJA](https://github.com/xFJA)! - Replaced list of BlockCards by new PaginatedTable on the blocks view

- [#522](https://github.com/Blobscan/blobscan/pull/522) [`9c56d5b`](https://github.com/Blobscan/blobscan/commit/9c56d5b9572b1b963ae38747fa7235da3ccd42df) Thanks [@xFJA](https://github.com/xFJA)! - Added BlockNumber filter to PaginatedTable filter panel

- [#469](https://github.com/Blobscan/blobscan/pull/469) [`e8bb0e5`](https://github.com/Blobscan/blobscan/commit/e8bb0e59a67e28fca16985e532b3e29412e56b45) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added a sidebar navigation menu for smaller screens

- [#543](https://github.com/Blobscan/blobscan/pull/543) [`958c234`](https://github.com/Blobscan/blobscan/commit/958c23464397657c4d2e5613fa80eb6c095340da) Thanks [@xFJA](https://github.com/xFJA)! - Added sort input in the Filters

- [#496](https://github.com/Blobscan/blobscan/pull/496) [`16870e4`](https://github.com/Blobscan/blobscan/commit/16870e45df3d633e1dfae125704d7a33868c733f) Thanks [@xFJA](https://github.com/xFJA)! - Added rollup filter to blobs, blocks and transactions views

- [#493](https://github.com/Blobscan/blobscan/pull/493) [`43f626b`](https://github.com/Blobscan/blobscan/commit/43f626b0f764ecc475072190da362a15791c01de) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Corrected formatWei precision for large decimal values

- [#479](https://github.com/Blobscan/blobscan/pull/479) [`2ded4f9`](https://github.com/Blobscan/blobscan/commit/2ded4f99259b2d46ebc6b0d66f50bdd1b1275559) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added navigation arrow buttons to navigate to previous and next block

- [#458](https://github.com/Blobscan/blobscan/pull/458) [`ff075a9`](https://github.com/Blobscan/blobscan/commit/ff075a9f558ee018b54666b7a24ae91931a84eca) Thanks [@xFJA](https://github.com/xFJA)! - Replaced list of TransactionCards by new PaginatedTable on the transactions view

- [#464](https://github.com/Blobscan/blobscan/pull/464) [`dbe414b`](https://github.com/Blobscan/blobscan/commit/dbe414bd8bbe201eb50f614a6c1dbcb6e6abdab2) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added a loading spinner and a not-found window to the SearchInput component

- [#478](https://github.com/Blobscan/blobscan/pull/478) [`85afe5b`](https://github.com/Blobscan/blobscan/commit/85afe5b36a3222428d78b7fa5f38019174aea258) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added CopyToClipboard component

### Patch Changes

- [#527](https://github.com/Blobscan/blobscan/pull/527) [`c9a6ada`](https://github.com/Blobscan/blobscan/commit/c9a6ada1c1bac79f43a2f183baf2d936113e1199) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Updated `DailyAvgBlobFeeChart` and `DailyAvgBlobGasPriceChart` to use the best unit for values

- [#581](https://github.com/Blobscan/blobscan/pull/581) [`bd8a4cb`](https://github.com/Blobscan/blobscan/commit/bd8a4cbb0840780b95c48fbdcaa68c711242558d) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved performance on Blobs, Blocks and Txs pages by fetching the total amount of items only once and not on every request

- [#575](https://github.com/Blobscan/blobscan/pull/575) [`53acaf1`](https://github.com/Blobscan/blobscan/commit/53acaf11b3e9f3525b6038bb4f7a41e5640f4b4a) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Fixed an issue where the chart tooltip displayed zero for very low values. It now shows the most appropriate unit for each value.

- [#563](https://github.com/Blobscan/blobscan/pull/563) [`76d8cf9`](https://github.com/Blobscan/blobscan/commit/76d8cf9213f8af1af3d4341fc3a4ea8c0854a03a) Thanks [@xFJA](https://github.com/xFJA)! - Fixed top explorer details not horizontally aligned in small screens.

- [#534](https://github.com/Blobscan/blobscan/pull/534) [`d829a51`](https://github.com/Blobscan/blobscan/commit/d829a519d022c0179f21d1b0cc56b77c1c451a25) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed an issue where pagination buttons failed to redirect upon click.

- [#503](https://github.com/Blobscan/blobscan/pull/503) [`d0b07e1`](https://github.com/Blobscan/blobscan/commit/d0b07e1fda620b83bd7805a1792a697b92becfd6) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Enhanced Swarm data expiry formatting

- [#568](https://github.com/Blobscan/blobscan/pull/568) [`cd6176b`](https://github.com/Blobscan/blobscan/commit/cd6176b79627c57288a708aec5948ecc24ebd25f) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Fixed the issue where the "Show more" message was displayed incorrectly when the blob data container was opened and closed. The message now properly toggles between "Show more" when the container is closed and "Show less" when the container is open.

- [#504](https://github.com/Blobscan/blobscan/pull/504) [`7de9681`](https://github.com/Blobscan/blobscan/commit/7de9681e33e71519db68184f740ffb1eb19a78db) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Updated latest blob gas price metric to display the most suitable unit, replacing the previously fixed `Gwei` format

- [#446](https://github.com/Blobscan/blobscan/pull/446) [`c6dba39`](https://github.com/Blobscan/blobscan/commit/c6dba39665ce1df135d1f4b6ae2a324a936370b3) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated blob storage badges to use blob data reference url

- [#515](https://github.com/Blobscan/blobscan/pull/515) [`b23e7d7`](https://github.com/Blobscan/blobscan/commit/b23e7d7b5aa538269863e9df32d2c10d7ddb396b) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Updates the convertWei function to handle decimal values

- [#544](https://github.com/Blobscan/blobscan/pull/544) [`1bbf650`](https://github.com/Blobscan/blobscan/commit/1bbf650f1c987fb706862fa99329302c9cd25cfd) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added a page with all the stats from the blobs, blocks and transactions

- [#491](https://github.com/Blobscan/blobscan/pull/491) [`a36786f`](https://github.com/Blobscan/blobscan/commit/a36786f924e6bab125ee6d567dea3230a453f049) Thanks [@xFJA](https://github.com/xFJA)! - Refactored Dropdown options using a new type to allow add new elements to the Option display

- [#561](https://github.com/Blobscan/blobscan/pull/561) [`9b6847f`](https://github.com/Blobscan/blobscan/commit/9b6847f333f31b8f417c88137eb3ef9b36633e3c) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Fixed the transaction hash overlap in the blob page

- [#564](https://github.com/Blobscan/blobscan/pull/564) [`79b4f58`](https://github.com/Blobscan/blobscan/commit/79b4f58f887c40b1f5d444b6ffe93189900a5a8f) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Fixed copyable values overflow viewport on small screens

- [#488](https://github.com/Blobscan/blobscan/pull/488) [`7e49c8b`](https://github.com/Blobscan/blobscan/commit/7e49c8be8d6e2fc3df5bbd054f39f7c7df12dc8a) Thanks [@xFJA](https://github.com/xFJA)! - Fixed 'Displayed Items' dropdown in PaginedTable

- [#496](https://github.com/Blobscan/blobscan/pull/496) [`16870e4`](https://github.com/Blobscan/blobscan/commit/16870e45df3d633e1dfae125704d7a33868c733f) Thanks [@xFJA](https://github.com/xFJA)! - Added support for clearing dropdown

- [#531](https://github.com/Blobscan/blobscan/pull/531) [`308db72`](https://github.com/Blobscan/blobscan/commit/308db72ec9651cd81fd3f9df1a445eeabdcf88b2) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added finalized status field to block, tx and blob views

- [#566](https://github.com/Blobscan/blobscan/pull/566) [`e6d78aa`](https://github.com/Blobscan/blobscan/commit/e6d78aaba3ec1ea3f7400a9ed5e8d3b1099e6878) Thanks [@xFJA](https://github.com/xFJA)! - Fixed overflow style and responsiveness issues in Filters.

- [#552](https://github.com/Blobscan/blobscan/pull/552) [`253f293`](https://github.com/Blobscan/blobscan/commit/253f2937de2e0f35fc3f06b7616c31cdc040a7c3) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added navigation arrows to the transaction page

- [#506](https://github.com/Blobscan/blobscan/pull/506) [`04ae214`](https://github.com/Blobscan/blobscan/commit/04ae214f635b2b3e90e9d98873316362bb9d2255) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Fixed inconsistent column spacing on the homepage

- [#507](https://github.com/Blobscan/blobscan/pull/507) [`7cd9a73`](https://github.com/Blobscan/blobscan/commit/7cd9a73a1ee279d2840ae8d8e536578b81b11026) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added additional logic to the `Tooltip` component to prevent overflow.

- [#509](https://github.com/Blobscan/blobscan/pull/509) [`399c98c`](https://github.com/Blobscan/blobscan/commit/399c98c162a36f59a9e79558fb934c65de15144b) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Resolved homepage metrics display overflow issue

- Updated dependencies [[`7240bba`](https://github.com/Blobscan/blobscan/commit/7240bba44dfa65d208cd027d723d9fb7a2f988f7), [`04565b2`](https://github.com/Blobscan/blobscan/commit/04565b28b4dd27dae6800f059959cc7d0d3e1026), [`c6dba39`](https://github.com/Blobscan/blobscan/commit/c6dba39665ce1df135d1f4b6ae2a324a936370b3), [`dc3afe7`](https://github.com/Blobscan/blobscan/commit/dc3afe795cebba83d7637f4c2866aafbcf009309), [`16870e4`](https://github.com/Blobscan/blobscan/commit/16870e45df3d633e1dfae125704d7a33868c733f), [`a6795aa`](https://github.com/Blobscan/blobscan/commit/a6795aadc2590fc05b95f7a908d1990be4b09670), [`04565b2`](https://github.com/Blobscan/blobscan/commit/04565b28b4dd27dae6800f059959cc7d0d3e1026), [`4bc7884`](https://github.com/Blobscan/blobscan/commit/4bc78848b57d2c2cfe6053a34ec2bc3e85cacfcf), [`04565b2`](https://github.com/Blobscan/blobscan/commit/04565b28b4dd27dae6800f059959cc7d0d3e1026), [`16870e4`](https://github.com/Blobscan/blobscan/commit/16870e45df3d633e1dfae125704d7a33868c733f), [`16870e4`](https://github.com/Blobscan/blobscan/commit/16870e45df3d633e1dfae125704d7a33868c733f), [`bbf5111`](https://github.com/Blobscan/blobscan/commit/bbf5111afe84d70ada171de191f7095d2af518da), [`16870e4`](https://github.com/Blobscan/blobscan/commit/16870e45df3d633e1dfae125704d7a33868c733f), [`6eb69e8`](https://github.com/Blobscan/blobscan/commit/6eb69e8c6ba1450519b13c12255749fd36c62bee), [`a84b544`](https://github.com/Blobscan/blobscan/commit/a84b5443b32e5a5cea76cedb2ba50c11742f24a7), [`bd8a4cb`](https://github.com/Blobscan/blobscan/commit/bd8a4cbb0840780b95c48fbdcaa68c711242558d), [`03fb6b0`](https://github.com/Blobscan/blobscan/commit/03fb6b0d3291a85e80cbdab6cb497b782b17e7e8), [`3507a88`](https://github.com/Blobscan/blobscan/commit/3507a88edc5a9648664fba59f78481ecdc4ca77b), [`6eb69e8`](https://github.com/Blobscan/blobscan/commit/6eb69e8c6ba1450519b13c12255749fd36c62bee)]:
  - @blobscan/api@0.13.0
  - @blobscan/db@0.10.0
  - @blobscan/rollups@0.1.0
  - @blobscan/blob-decoder@0.2.0
  - @blobscan/dayjs@0.1.0

## 0.13.1

### Patch Changes

- Updated dependencies [[`8d27043`](https://github.com/Blobscan/blobscan/commit/8d27043ea464c34cfeef29ae996fca0ee6d2c1ab), [`634274b`](https://github.com/Blobscan/blobscan/commit/634274bd0940f081d8faa54fd68a892e450ae7ad)]:
  - @blobscan/api@0.12.0

## 0.13.0

### Minor Changes

- [#439](https://github.com/Blobscan/blobscan/pull/439) [`28a9642`](https://github.com/Blobscan/blobscan/commit/28a96423215afdfeb89850d2ebcb17180f3ff7c4) Thanks [@PJColombo](https://github.com/PJColombo)! - Displayed transaction index on transaction details page

### Patch Changes

- [#441](https://github.com/Blobscan/blobscan/pull/441) [`f86465f`](https://github.com/Blobscan/blobscan/commit/f86465f88fb46150b5fbf7623a9d7242c06490c2) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed an issue where blob transaction card wasn't displaying block timestamp correctly

- Updated dependencies [[`f86465f`](https://github.com/Blobscan/blobscan/commit/f86465f88fb46150b5fbf7623a9d7242c06490c2), [`28a9642`](https://github.com/Blobscan/blobscan/commit/28a96423215afdfeb89850d2ebcb17180f3ff7c4)]:
  - @blobscan/api@0.11.0

## 0.12.0

### Minor Changes

- [#415](https://github.com/Blobscan/blobscan/pull/415) [`49455b8`](https://github.com/Blobscan/blobscan/commit/49455b86282dac56692085751e28494773e274ae) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Dropped average blob size stat

### Patch Changes

- [#412](https://github.com/Blobscan/blobscan/pull/412) [`253e5c4`](https://github.com/Blobscan/blobscan/commit/253e5c480f988993730b30197444a63c39fc9735) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Replaced local environment variables with the `@blobscan/env` package

- [#414](https://github.com/Blobscan/blobscan/pull/414) [`dcbd95f`](https://github.com/Blobscan/blobscan/commit/dcbd95f08d25d14a005ad4093374e96a8291a314) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Hidden swarm data expiration metric when swarm is not set

- Updated dependencies [[`a00fdbb`](https://github.com/Blobscan/blobscan/commit/a00fdbb08a5d17a07e7a4f759572fd598ccf7ce7), [`253e5c4`](https://github.com/Blobscan/blobscan/commit/253e5c480f988993730b30197444a63c39fc9735), [`49455b8`](https://github.com/Blobscan/blobscan/commit/49455b86282dac56692085751e28494773e274ae), [`89d80a8`](https://github.com/Blobscan/blobscan/commit/89d80a83257659074c6e3da2e4dfb0f87842a5b8), [`e2bc7cc`](https://github.com/Blobscan/blobscan/commit/e2bc7ccb0cedf74fd1811f6ba76f672d67218e84), [`097f5d5`](https://github.com/Blobscan/blobscan/commit/097f5d5be60a2bfb82faf8731e1901144abf125a)]:
  - @blobscan/api@0.10.0
  - @blobscan/open-telemetry@0.0.8
  - @blobscan/blob-decoder@0.1.1

## 0.11.0

### Minor Changes

- [#409](https://github.com/Blobscan/blobscan/pull/409) [`4ff5c4d`](https://github.com/Blobscan/blobscan/commit/4ff5c4d720463fd607a32fe35466a3e0dad045f9) Thanks [@0xGabi](https://github.com/0xGabi)! - Added support for Taiko, Blast, and Optopia rollups

### Patch Changes

- Updated dependencies [[`274e838`](https://github.com/Blobscan/blobscan/commit/274e838c71e7364068cc4c156e2f310cb58122ee), [`274e838`](https://github.com/Blobscan/blobscan/commit/274e838c71e7364068cc4c156e2f310cb58122ee)]:
  - @blobscan/api@0.9.2

## 0.10.0

### Minor Changes

- [#370](https://github.com/Blobscan/blobscan/pull/370) [`f89531c`](https://github.com/Blobscan/blobscan/commit/f89531cae5751f184e6cc5a89261d72f1a64dfb9) Thanks [@PJColombo](https://github.com/PJColombo)! - Added starknet decoded blob view

- [#370](https://github.com/Blobscan/blobscan/pull/370) [`f3cac78`](https://github.com/Blobscan/blobscan/commit/f3cac784beb47f7638715b88b78408b9555f36ce) Thanks [@PJColombo](https://github.com/PJColombo)! - Added rollup tag to blob details page

- [#404](https://github.com/Blobscan/blobscan/pull/404) [`35723aa`](https://github.com/Blobscan/blobscan/commit/35723aad13746ee6e50a22f2abd4200a3c8cadb5) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed Blossom Labs footer text

### Patch Changes

- [#370](https://github.com/Blobscan/blobscan/pull/370) [`aa1b3cd`](https://github.com/Blobscan/blobscan/commit/aa1b3cd2510de52665192da6f22dceac13edab84) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed dropdown list

- [#370](https://github.com/Blobscan/blobscan/pull/370) [`874c8f0`](https://github.com/Blobscan/blobscan/commit/874c8f0702b3b82f0bc3d4737503a941d8120fcd) Thanks [@PJColombo](https://github.com/PJColombo)! - Handled blob decoding errors

- Updated dependencies [[`874c8f0`](https://github.com/Blobscan/blobscan/commit/874c8f0702b3b82f0bc3d4737503a941d8120fcd), [`9d865cd`](https://github.com/Blobscan/blobscan/commit/9d865cdddc88c472f0b0e177b4705288d1f57791)]:
  - @blobscan/blob-decoder@0.1.0

## 0.9.3

### Patch Changes

- Updated dependencies [[`9d2e6ac`](https://github.com/Blobscan/blobscan/commit/9d2e6aca545a3dde9be5742afbe71b12d675420c)]:
  - @blobscan/api@0.9.0

## 0.9.2

### Patch Changes

- [#387](https://github.com/Blobscan/blobscan/pull/387) [`7e12a3e`](https://github.com/Blobscan/blobscan/commit/7e12a3e3b17c59750bdcd0fcede4bc67c9b23211) Thanks [@0xGabi](https://github.com/0xGabi)! - Added new rollups badges and icons

- Updated dependencies [[`737272d`](https://github.com/Blobscan/blobscan/commit/737272d6312bd478b1662133b875b50457694f10), [`ffbb8e6`](https://github.com/Blobscan/blobscan/commit/ffbb8e6074878e30c9aa5ac8e774dbbb8060fb96), [`57723f3`](https://github.com/Blobscan/blobscan/commit/57723f351f4a63a5b86558e447ee5d6fe2f947c8), [`1cce838`](https://github.com/Blobscan/blobscan/commit/1cce8387e28488946b83c5a8a36a2e0db1d595c9), [`d7a760d`](https://github.com/Blobscan/blobscan/commit/d7a760da302ce01f1f6f1072d98a10cc100dc1f5)]:
  - @blobscan/api@0.8.1
  - @blobscan/open-telemetry@0.0.7

## 0.9.1

### Patch Changes

- [`6cddc5f`](https://github.com/Blobscan/blobscan/commit/6cddc5f17bc23f086b35218a105cd3649ab0415e) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed issue related to not display blobs when displaying a non-compacted blob transaction card

## 0.9.0

### Minor Changes

- [#374](https://github.com/Blobscan/blobscan/pull/374) [`4b5be80`](https://github.com/Blobscan/blobscan/commit/4b5be80e46f1290d136cbfbc3ed2f117f195c84f) Thanks [@PJColombo](https://github.com/PJColombo)! - Displayed web app's version instead of last commit

- [#374](https://github.com/Blobscan/blobscan/pull/374) [`04d6061`](https://github.com/Blobscan/blobscan/commit/04d60618542bb66fc64645829c191f2379bbd2ab) Thanks [@PJColombo](https://github.com/PJColombo)! - Added rollup and blob storage icons to blob card

- [#374](https://github.com/Blobscan/blobscan/pull/374) [`bc2572f`](https://github.com/Blobscan/blobscan/commit/bc2572f4a020dd5c374c96d9998212017ca4dd98) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for automatically choosing the most suitable target unit on ether unit displays

- [#374](https://github.com/Blobscan/blobscan/pull/374) [`e7c7bbe`](https://github.com/Blobscan/blobscan/commit/e7c7bbe3d126affba027a71008883a1e2d640f78) Thanks [@PJColombo](https://github.com/PJColombo)! - Added sliding items animation to latest blobs, blocks and transactions section in homepage

- [#374](https://github.com/Blobscan/blobscan/pull/374) [`7d50130`](https://github.com/Blobscan/blobscan/commit/7d5013079ccc8d6e0f6cccd39faf60186853e532) Thanks [@PJColombo](https://github.com/PJColombo)! - Added animation to loading chart skeleton

### Patch Changes

- [#374](https://github.com/Blobscan/blobscan/pull/374) [`3e83465`](https://github.com/Blobscan/blobscan/commit/3e8346573a164db081e80173048549e3f5ff44f1) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed blob transaction card skeletons

- [#374](https://github.com/Blobscan/blobscan/pull/374) [`d5c1388`](https://github.com/Blobscan/blobscan/commit/d5c1388e86b13cc4b6fb9ac28500b1cd4d409da8) Thanks [@PJColombo](https://github.com/PJColombo)! - Unified card headers stylings

- [#374](https://github.com/Blobscan/blobscan/pull/374) [`08679e1`](https://github.com/Blobscan/blobscan/commit/08679e193596b239c24fcf61eda9ee0b72580d57) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved Blobscan logo layout shift issue

- [#371](https://github.com/Blobscan/blobscan/pull/371) [`277e1a8`](https://github.com/Blobscan/blobscan/commit/277e1a812dfdffe8a9fbe9bc262a5058e1418464) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed top bar details item's layout

- [#374](https://github.com/Blobscan/blobscan/pull/374) [`9140be4`](https://github.com/Blobscan/blobscan/commit/9140be48889c7afef774ab6ed87e06c03a806992) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed app layout margins

- [#374](https://github.com/Blobscan/blobscan/pull/374) [`019c3cc`](https://github.com/Blobscan/blobscan/commit/019c3cc767021e9241b312346ac6ec52d63dec35) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed search button extended size on Safari and Firefox issue

- [#374](https://github.com/Blobscan/blobscan/pull/374) [`45ad566`](https://github.com/Blobscan/blobscan/commit/45ad56641dc1fca4978ac2a4ba898adb0fa80ad3) Thanks [@PJColombo](https://github.com/PJColombo)! - Grouped top bar's navigation menu items together

- [#374](https://github.com/Blobscan/blobscan/pull/374) [`b19fa45`](https://github.com/Blobscan/blobscan/commit/b19fa45b1582feeca7e08a63815a59923e8ef021) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed chart tooltip display

- [#374](https://github.com/Blobscan/blobscan/pull/374) [`3c6dc91`](https://github.com/Blobscan/blobscan/commit/3c6dc919c97ed7e48e4afe5ea26f6f5c6f317cb0) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved block and transaction cards

- [#374](https://github.com/Blobscan/blobscan/pull/374) [`76b83e9`](https://github.com/Blobscan/blobscan/commit/76b83e934ee0686875887a161d7f119f139c7d8d) Thanks [@PJColombo](https://github.com/PJColombo)! - Adjust light theme colors in blob gas comparison chart

## 0.8.0

### Minor Changes

- [#358](https://github.com/Blobscan/blobscan/pull/358) [`d8551d2`](https://github.com/Blobscan/blobscan/commit/d8551d2eeea50fde3c6fbc4f4773c59be89a44a8) Thanks [@PJColombo](https://github.com/PJColombo)! - Added file system blob storage

### Patch Changes

- [#367](https://github.com/Blobscan/blobscan/pull/367) [`d185c88`](https://github.com/Blobscan/blobscan/commit/d185c88ac2d757ab621e88797f5a8bf644b99072) Thanks [@PJColombo](https://github.com/PJColombo)! - Set up sentry

- Updated dependencies [[`d8551d2`](https://github.com/Blobscan/blobscan/commit/d8551d2eeea50fde3c6fbc4f4773c59be89a44a8)]:
  - @blobscan/api@0.8.0

## 0.7.0

### Minor Changes

- [#362](https://github.com/Blobscan/blobscan/pull/362) [`4ebf184`](https://github.com/Blobscan/blobscan/commit/4ebf184cbb928a510a0ec201869a9413787a0036) Thanks [@0xGabi](https://github.com/0xGabi)! - Create blob storage state model

- [#345](https://github.com/Blobscan/blobscan/pull/345) [`42ba940`](https://github.com/Blobscan/blobscan/commit/42ba940c15e56e19403755a3218374051540e114) Thanks [@PJColombo](https://github.com/PJColombo)! - Displayed blob as calldata gas fee on transaction page

### Patch Changes

- [#343](https://github.com/Blobscan/blobscan/pull/343) [`206612c`](https://github.com/Blobscan/blobscan/commit/206612c839226972dcac39903e2f327a3207c456) Thanks [@PJColombo](https://github.com/PJColombo)! - Added address filter search query

- [#343](https://github.com/Blobscan/blobscan/pull/343) [`3db8d0e`](https://github.com/Blobscan/blobscan/commit/3db8d0e0526291179b179731a38d3d82767e104c) Thanks [@PJColombo](https://github.com/PJColombo)! - Modified API procedure calls to work with the newly supported search queries introduced in the latest version of `@blobscan/api`

- Updated dependencies [[`206612c`](https://github.com/Blobscan/blobscan/commit/206612c839226972dcac39903e2f327a3207c456), [`7bd5980`](https://github.com/Blobscan/blobscan/commit/7bd59806fe299de53c3476103a54f7c528eb3089), [`3828885`](https://github.com/Blobscan/blobscan/commit/38288856af47de5573b64feeb82c7c9e05b91339), [`4ebf184`](https://github.com/Blobscan/blobscan/commit/4ebf184cbb928a510a0ec201869a9413787a0036), [`b2d1e16`](https://github.com/Blobscan/blobscan/commit/b2d1e16456321c9ab5420114e93173cdaf27d938), [`aeaae7f`](https://github.com/Blobscan/blobscan/commit/aeaae7fdfe1dc800955643fe651cd264a6676b6c), [`7bd5980`](https://github.com/Blobscan/blobscan/commit/7bd59806fe299de53c3476103a54f7c528eb3089)]:
  - @blobscan/api@0.7.0

## 0.6.0

### Minor Changes

- [#355](https://github.com/Blobscan/blobscan/pull/355) [`37539a6`](https://github.com/Blobscan/blobscan/commit/37539a6881e1cffe2cd3e7ef6f1686e6d6f39bd7) Thanks [@0xGabi](https://github.com/0xGabi)! - Added swarm data expiration time to header

### Patch Changes

- Updated dependencies [[`37539a6`](https://github.com/Blobscan/blobscan/commit/37539a6881e1cffe2cd3e7ef6f1686e6d6f39bd7)]:
  - @blobscan/api@0.6.0

## 0.5.2

### Patch Changes

- [#349](https://github.com/Blobscan/blobscan/pull/349) [`f138c01`](https://github.com/Blobscan/blobscan/commit/f138c01d1d656396cc6a48ee79700cd21bc9703f) Thanks [@0xGabi](https://github.com/0xGabi)! - Added support for paradex rollup and applied db migrations

- Updated dependencies [[`f138c01`](https://github.com/Blobscan/blobscan/commit/f138c01d1d656396cc6a48ee79700cd21bc9703f)]:
  - @blobscan/api@0.5.3

## 0.5.1

### Patch Changes

- [#347](https://github.com/Blobscan/blobscan/pull/347) [`24846f7`](https://github.com/Blobscan/blobscan/commit/24846f7ce2875ceabd7751f2e9359131e5820933) Thanks [@julien-marchand](https://github.com/julien-marchand)! - Added support for Linea Rollup

- Updated dependencies [[`24846f7`](https://github.com/Blobscan/blobscan/commit/24846f7ce2875ceabd7751f2e9359131e5820933)]:
  - @blobscan/api@0.5.2

## 0.5.0

### Minor Changes

- [#342](https://github.com/Blobscan/blobscan/pull/342) [`3eae290`](https://github.com/Blobscan/blobscan/commit/3eae290014be20c64d56b72feb9c41dbad056684) Thanks [@0xGabi](https://github.com/0xGabi)! - Added new hamburger mobile menu

## 0.4.1

### Patch Changes

- [#329](https://github.com/Blobscan/blobscan/pull/329) [`1c604e1`](https://github.com/Blobscan/blobscan/commit/1c604e101bc54d17a03b90007bae843492124f14) Thanks [@PJColombo](https://github.com/PJColombo)! - Added highlight effect to blob storage badges

- [#341](https://github.com/Blobscan/blobscan/pull/341) [`d27f283`](https://github.com/Blobscan/blobscan/commit/d27f283eef7547b8a86d023b7c6ff147bd3279da) Thanks [@0xGabi](https://github.com/0xGabi)! - Resolved small issues on the UI

- Updated dependencies []:
  - @blobscan/api@0.5.1
  - @blobscan/open-telemetry@0.0.6

## 0.4.0

### Minor Changes

- [#325](https://github.com/Blobscan/blobscan/pull/325) [`a86de7e`](https://github.com/Blobscan/blobscan/commit/a86de7e6a242a7fda0b59a4f214a74a6fdf20167) Thanks [@mirshko](https://github.com/mirshko)! - Added support for mode and zora rollups

### Patch Changes

- Updated dependencies [[`a86de7e`](https://github.com/Blobscan/blobscan/commit/a86de7e6a242a7fda0b59a4f214a74a6fdf20167)]:
  - @blobscan/api@0.5.0

## 0.3.4

### Patch Changes

- [#321](https://github.com/Blobscan/blobscan/pull/321) [`a730a33`](https://github.com/Blobscan/blobscan/commit/a730a3322c6dfa33eb63a3f754264cb1a1f066ca) Thanks [@0xGabi](https://github.com/0xGabi)! - Added link to blob data stored on storages

## 0.3.3

### Patch Changes

- [#319](https://github.com/Blobscan/blobscan/pull/319) [`7382165`](https://github.com/Blobscan/blobscan/commit/7382165b7b66bad49e0402a8037d765be05d7158) Thanks [@0xGabi](https://github.com/0xGabi)! - Enhanced dark mode badges

## 0.3.2

### Patch Changes

- [#317](https://github.com/Blobscan/blobscan/pull/317) [`4e50b54`](https://github.com/Blobscan/blobscan/commit/4e50b545d0448bffbdb0a58f5b894909a65ace01) Thanks [@0xGabi](https://github.com/0xGabi)! - Added gap between storage badges

## 0.3.1

### Patch Changes

- Updated dependencies []:
  - @blobscan/api@0.4.2
  - @blobscan/open-telemetry@0.0.5

## 0.3.0

### Minor Changes

- [#304](https://github.com/Blobscan/blobscan/pull/304) [`a0afd63`](https://github.com/Blobscan/blobscan/commit/a0afd638d13cd273739c7e40029db8de31794756) Thanks [@PJColombo](https://github.com/PJColombo)! - Added blob storage tags to blob details view

### Patch Changes

- [#281](https://github.com/Blobscan/blobscan/pull/281) [`6195838`](https://github.com/Blobscan/blobscan/commit/61958389e1c0fba277800c7e10d0c5e17c9c417d) Thanks [@0xGabi](https://github.com/0xGabi)! - Added rollup badges

- [#308](https://github.com/Blobscan/blobscan/pull/308) [`62ad85c`](https://github.com/Blobscan/blobscan/commit/62ad85c74214e807d9d58a310801dee96befd93c) Thanks [@0xGabi](https://github.com/0xGabi)! - Added support for zkSync rollup

- Updated dependencies [[`62ad85c`](https://github.com/Blobscan/blobscan/commit/62ad85c74214e807d9d58a310801dee96befd93c)]:
  - @blobscan/api@0.4.1

## 0.2.2

### Patch Changes

- [#300](https://github.com/Blobscan/blobscan/pull/300) [`20282a5`](https://github.com/Blobscan/blobscan/commit/20282a53da94adbef9ce184698a112dff847e92c) Thanks [@0xGabi](https://github.com/0xGabi)! - Updated next public env

## 0.2.1

### Patch Changes

- [#298](https://github.com/Blobscan/blobscan/pull/298) [`3c09b5b`](https://github.com/Blobscan/blobscan/commit/3c09b5bf8ea854f30a6675b022a87b1a04960bf6) Thanks [@0xGabi](https://github.com/0xGabi)! - Deprecated goerli network

- Updated dependencies [[`39fb917`](https://github.com/Blobscan/blobscan/commit/39fb917444f2751ddbd1f571fdcd6f66919c078d)]:
  - @blobscan/api@0.4.0
  - @blobscan/open-telemetry@0.0.4

## 0.2.0

### Minor Changes

- [#284](https://github.com/Blobscan/blobscan/pull/284) [`6949b30`](https://github.com/Blobscan/blobscan/commit/6949b3060c42616dd098484ca0d9d67c140cf2a2) Thanks [@0xGabi](https://github.com/0xGabi)! - Enhanced navigation from the blob details page, enabling direct links back to associated transactions and blocks

### Patch Changes

- [#295](https://github.com/Blobscan/blobscan/pull/295) [`b307c59`](https://github.com/Blobscan/blobscan/commit/b307c59cace1858634b0bf54099338429c69ce63) Thanks [@0xGabi](https://github.com/0xGabi)! - Split getByBlockId schema to handle openapi parse restrictions

- Updated dependencies [[`14c0ed0`](https://github.com/Blobscan/blobscan/commit/14c0ed06ad543239138fc5c14f753a1cf2175032), [`1f40a4b`](https://github.com/Blobscan/blobscan/commit/1f40a4b7dbe73a947c3325588069bbbd50b334da), [`56ebc7d`](https://github.com/Blobscan/blobscan/commit/56ebc7d0fa44ef5abdea4df4ab31fe697bcfde21), [`b307c59`](https://github.com/Blobscan/blobscan/commit/b307c59cace1858634b0bf54099338429c69ce63), [`3a9c304`](https://github.com/Blobscan/blobscan/commit/3a9c3045b35dd3efef29caa75b87cbf5549f7ee2)]:
  - @blobscan/api@0.3.0

## 0.1.2

### Patch Changes

- Updated dependencies []:
  - @blobscan/api@0.2.1
  - @blobscan/open-telemetry@0.0.3

## 0.1.1

### Patch Changes

- Updated dependencies [[`e4bced8`](https://github.com/Blobscan/blobscan/commit/e4bced8334239c71f59f04c0a487e2a71bca7369)]:
  - @blobscan/api@0.2.0

## 0.1.0

### Minor Changes

- [#259](https://github.com/Blobscan/blobscan/pull/259) [`02f5bb8`](https://github.com/Blobscan/blobscan/commit/02f5bb867ed991438950bce83fd0a41c56580679) Thanks [@0xGabi](https://github.com/0xGabi)! - Added support for new blob field (kzg proof)

- [#235](https://github.com/Blobscan/blobscan/pull/235) [`71887f8`](https://github.com/Blobscan/blobscan/commit/71887f8dc09b45b0cb0748c0d6e8ddce2662f34d) Thanks [@PJColombo](https://github.com/PJColombo)! - - Add Support For Block Reorganizations:

  - Prisma:
    - Create `TransactionFork` model.
    - Utilize the block's hash as a foreign key instead of the block number.
  - API:

    - Introduce an indexer's TRPC procedure/endpoint to manage reorganizations.
    - Enable retrieval of either normal or reorganized blocks in block getter procedures.

  - Update Blockchain Synced State by Monitoring Lower and Upper Synced Slots:

    - Prisma:
      - Add `last_lower_synced_slot` and `last_upper_synced_slot` fields to `BlockchainSyncState` model.
    - API:
      - Move the blockchain synced state updater procedure from the indexer's router to its dedicated router.
      - Overhaul blockchain synced state procedures for updating and retrieving the entire entity, rather than making granular updates.

  - Make the Last Finalized Block Optional.

- [#254](https://github.com/Blobscan/blobscan/pull/254) [`cc1b68c`](https://github.com/Blobscan/blobscan/commit/cc1b68c190a6ccd000b823e52253bebe3af8e243) Thanks [@0xGabi](https://github.com/0xGabi)! - Added the following API changes:

  - Allowed to retrieve blocks by id (hash, slot, number)
  - Allowed to retrieve blobs by id (hash, commitment)
  - Added new procedure to retrieve full entities for blocks and transactions
  - Added support for OpenAPI retrieval procedures for blobs, transactions, and blocks
  - Allowed to configure OpenAPI document baseUrl

### Patch Changes

- [#258](https://github.com/Blobscan/blobscan/pull/258) [`8c49f05`](https://github.com/Blobscan/blobscan/commit/8c49f059ab3c22e61fcd464e00bba659e1354b41) Thanks [@0xGabi](https://github.com/0xGabi)! - Resolved timestamp normalization issue

- [#247](https://github.com/Blobscan/blobscan/pull/247) [`2fb02b0`](https://github.com/Blobscan/blobscan/commit/2fb02b0268e1fcafc10abefb079d822845392d73) Thanks [@0xGabi](https://github.com/0xGabi)! - Set up changeset

- Updated dependencies [[`02f5bb8`](https://github.com/Blobscan/blobscan/commit/02f5bb867ed991438950bce83fd0a41c56580679), [`71887f8`](https://github.com/Blobscan/blobscan/commit/71887f8dc09b45b0cb0748c0d6e8ddce2662f34d), [`2fb02b0`](https://github.com/Blobscan/blobscan/commit/2fb02b0268e1fcafc10abefb079d822845392d73), [`cc1b68c`](https://github.com/Blobscan/blobscan/commit/cc1b68c190a6ccd000b823e52253bebe3af8e243), [`534545c`](https://github.com/Blobscan/blobscan/commit/534545c321e716d24f2d73d89660271610189a8a)]:
  - @blobscan/api@0.1.0
  - @blobscan/open-telemetry@0.0.2
  - @blobscan/dayjs@0.0.2
