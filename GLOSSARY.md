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
