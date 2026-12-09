# Glossary

The domain terms of Blobscan. For the decisions, see `docs/adr/`.

## Blocks

- **Chain block**: a block of the chain, with or without blobs. A slot with
  no block (a missed slot) is not a block. The metrics tables store the
  number of chain blocks of a period as `totalChainBlocks`. It is the
  divisor of a per-block value, for example the blob gas limit of a block:
  `totalBlobGasLimit / totalChainBlocks`.
- **Block with blobs**: a block with one or more blob transactions. The
  metrics tables store the number of these blocks as `totalBlocks`. Do not
  use it as the divisor of a per-block limit or target.

## Blob parameters

- **Blob parameters**: the protocol values that control the blob space and
  the blob gas price of a block: the minimum blob base fee, the blob base fee
  update fraction, the target and the maximum blobs per block, and the gas and
  the size of a blob. Each fork has default blob parameters, which are those
  of Ethereum mainnet (`packages/chains/src/forks.ts`).
- **Derived blob parameters**: the blob parameters that are calculated from
  others: the blob gas limit (`gasPerBlob × maxBlobsPerBlock`) and the target
  blob gas per block (`gasPerBlob × targetBlobsPerBlock`).
- **Blob parameter overrides**: the blob parameters of a chain that are
  different from the fork defaults. They apply to all the forks of the chain.
  Gnosis has overrides: a 1 gwei minimum blob base fee, an update fraction of
  1,112,826, and 1 target and 2 maximum blobs per block.

## Blobs

The metrics identify a blob by its versioned hash.

- **Unique blob**: a blob whose versioned hash first appears in the period.
  Each versioned hash counts one time, in its first period. The metrics
  tables store the number of these blobs as `totalUniqueBlobs`. A blob that
  first appears in transactions of two categories or rollups is a unique blob
  in each of them, so the sum of their rows can be larger than the value of
  the network.
- **Duplicated blob**: a blob whose versioned hash appeared before, in the
  same period or in an earlier one. The duplicated blobs of a period are its
  total blobs minus its unique blobs. The API does not return this value: the
  web app calculates it (`totalDuplicatedBlobs`).

## Fees

All the fee metrics include only blob transactions (type 3), because Blobscan
indexes only these transactions.

- **Blob fee**: the fee for the blob gas of a transaction:
  `blobGasUsed × blobGasPrice`. The protocol burns it. The metrics tables
  store it as `totalBlobBaseFee`.
- **Execution base fee**: the base fee part of the execution fee:
  `gasUsed × baseFeePerGas`. The protocol burns it.
- **Priority fee**: the part of the execution fee that goes to the block
  proposer: `gasUsed × (effectiveGasPrice − baseFeePerGas)`.
- **Execution fee**: execution base fee + priority fee, that is
  `gasUsed × effectiveGasPrice`.
- **Total fee**: blob fee + execution base fee + priority fee. The metrics
  tables do not store it. Clients add the three parts.
- **ETH burned**: blob fee + execution base fee.
- **Execution fee data**: the values that the execution fees need: the gas
  used and the effective gas price of the transaction, and the base fee per
  gas of its block. The indexer or the transaction backfill writes them. They
  are NULL in older rows until the backfill runs.
- **Wasted blob fee**: the part of the blob fee that paid for unused blob
  space: `blob fee × (blob size − blob usage size) ÷ blob size`. Each blob
  costs the same, whether it is full or not.
- **Tx fees saved**: the estimated cost to send the blob data as calldata,
  minus the blob fee. It is less than zero when the blobs cost more than
  calldata.
- **Savings ratio**: the estimated calldata cost divided by the blob fee: how
  many times less the blobs cost.
- **Blob cost per KiB**: the blob fee divided by the KiB of blob data. The
  data is the blob usage size, so the unused blob space is not in it.
- **Blob fee headroom**: the maximum blob fee that the senders set
  (`maxFeePerBlobGas × blobGasUsed`) divided by the blob fee that they paid.

`calculateTransactionFees()` in `packages/db/prisma/transaction-fees.ts`
calculates these fees for one transaction.

## Addresses

The address terms count only canonical blob transactions. A transaction in a
forked block is not counted.

- **Sender**: the `from` address of a blob transaction.
- **Receiver**: the `to` address of a blob transaction.
- **Self-send**: a blob transaction whose sender is also its receiver.
- **Self-sender**: an address whose received transactions are all
  self-sends. It is a sender only.
- **Active sender**: an address that sent at least one blob transaction in a
  period.
- **Active receiver**: an address that received at least one blob
  transaction that is not a self-send in a period. A self-sender is not an
  active receiver.
- **Active address**: an address that is an active sender, an active
  receiver, or both, in a period. Each address counts one time.
  _Avoid_: unique address
- **Unique active addresses**: the addresses that are active in at least one
  period of a time frame. Each address counts one time for the full time
  frame, so the value is not the sum of the active addresses of the periods.
  For addresses, use "unique" only in this term (`uniqueActive` in the API),
  and in the legacy `total_unique_*` names. It also applies to one role.
- **First seen**: the time of the first blob transaction of an address, as
  sender or receiver.
- **New address**: an active address whose first seen is in the period.
  _Avoid_: unique address
- **New sender**: an address whose first sent blob transaction is in the
  period.
  _Avoid_: unique sender
- **New receiver**: an address whose first received blob transaction that is
  not a self-send is in the period. A self-sender is never a new receiver.
  _Avoid_: unique receiver
- **Active days**: the number of UTC days on which an address is active.
- **Active rollup**: a rollup with at least one active sender in a period.
  The rollup of a sender is `address.rollup`.
- **Returning address**: an active address that is not a new address.
- **Churned address**: an address that was active in the previous period and
  is not active in this period. It is used only for periods of one day or
  longer.
- **Net growth**: the new addresses of a period minus its churned addresses.
  The value can be negative. A period with no churned value has no net
  growth.
- **Address flow**: the new, the returning and the churned addresses of a
  period, together with its net growth.
- **Total addresses**: all the addresses whose first seen is before the end
  of the period.
  _Avoid_: cumulative addresses, unique addresses

Returning, churned, net growth, address flow and total also apply to one
role. For example, a churned sender was an active sender in the previous
period and is not an active sender in this period. An address can be a new sender and a new receiver in
different periods, but it is a new address one time only.

## Rankings

- **Ranking**: an ordered list of entities of one type, by one metric, in one
  rolling window. Do not use "leaderboard" or "top statistic".
- **Ranked entity**: the type of thing that a ranking orders. It is a rollup
  or a sender address. A sender address ranking can have only the senders
  with no rollup label. These are the category "Other" on the Rankings
  page.
- **Rank movement**: the change of position of a ranked entity between the
  previous rolling window and the current one of the same length.
- **Blob space share**: the part of all the blob gas used in a time window
  that one ranked entity used. The activity of the senders with no rollup
  label is in the total.
- **Rolling window**: a time window of a fixed length that ends at the
  present time, for example the last 24 hours. It has the closed periods
  (hours or UTC days) of its length, and the current period.

For the design of the Rankings page, see `docs/specs/rankings.md`.
