# Glossary

The domain terms of Blobscan. For the decisions, see `docs/adr/`.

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

`calculateTransactionFees()` in `packages/db/prisma/transaction-fees.ts`
calculates these fees for one transaction.
