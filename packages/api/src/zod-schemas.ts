import {
  blockAllComputedFieldsSchema,
  transactionAllComputedFieldsSchema,
  AddressSchema,
  BlobDataStorageReferenceSchema,
  BlobSchema,
  BlobsOnTransactionsSchema,
  BlockSchema,
  DailyMetricsSchema,
  TransactionSchema,
} from "@blobscan/db";
import type { Category, Rollup } from "@blobscan/db/prisma/enums";
import {
  blobStorageSchema,
  dbCategorySchema,
  hexSchema,
  lowercaseToUppercaseDBCategorySchema,
  lowercaseToUpercaseDBRollupSchema,
  optimismDecodedFieldsSchema,
  dbRollupSchema,
} from "@blobscan/db/prisma/zod-utils";
import { logLevelEnum } from "@blobscan/logger";
import { booleanSchema, z } from "@blobscan/zod";

// Do not use z.boolean() here. The OpenAPI adapter changes a z.boolean() query
// value with Boolean(), and "false" then becomes true.
export const includeCurrentPeriodSchema = booleanSchema.optional();

export const dimensionSchema = z
  .object({
    type: z.literal("global"),
  })
  .or(
    z.object({
      type: z.literal("category"),
      name: dbCategorySchema,
    })
  )
  .or(
    z.object({
      type: z.literal("rollup"),
      name: dbRollupSchema,
    })
  );

export type Dimension = z.output<typeof dimensionSchema>;

export function getDimension(
  category: Category | null,
  rollup?: Rollup | null
): Dimension {
  if (rollup) {
    return {
      type: "rollup",
      name: rollup,
    };
  }

  if (category) {
    return {
      type: "category",
      name: category,
    };
  }

  return {
    type: "global",
  };
}

// The block range of a metrics row. The API does not show it yet. A block
// range is not a metric, so it must not be in the timeseries metrics.
export const omitMetricsBlockRange = {
  firstBlockNumber: true,
  lastBlockNumber: true,
  firstSlot: true,
  lastSlot: true,
  firstEpoch: true,
  lastEpoch: true,
  firstBlockTimestamp: true,
  lastBlockTimestamp: true,
} as const;

// The descriptions of the address activity metrics in the OpenAPI document
// (see docs/specs/network-address-metrics.md). Only canonical transactions
// count. A receiver is an address that received a transaction that is not a
// self-send.
const ADDRESS_ACTIVITY_DESCRIPTIONS = {
  totalUniqueSenders:
    "The new senders: the addresses that sent their first blob transaction in the period. Only canonical transactions count.",
  totalUniqueReceivers:
    "The new receivers: the addresses that received their first blob transaction in the period. Only canonical transactions count, and a self-sender is not a receiver. Global series only.",
  totalActiveSenders:
    "The addresses that sent a blob transaction in the period.",
  totalActiveReceivers:
    "The addresses that received a blob transaction in the period. Global series only.",
  totalActiveAddresses:
    "The addresses that sent or received a blob transaction in the period. An address counts one time. Global series only.",
  totalNewAddresses:
    "The addresses with their first blob transaction, in either role, in the period. A category or rollup series counts only the new addresses that sent in the period.",
  totalChurnedSenders:
    "The senders of the period before that did not send in the period. Null for hours, for the current period and for all-time values. Global series only.",
  totalChurnedReceivers:
    "The receivers of the period before that did not receive in the period. Null for hours, for the current period and for all-time values. Global series only.",
  totalChurnedAddresses:
    "The active addresses of the period before that are not active in the period. Null for hours, for the current period and for all-time values. Global series only.",
  totalSenders:
    "All the senders until the end of the period. Global series only.",
  totalReceivers:
    "All the receivers until the end of the period. Global series only.",
  totalAddresses:
    "All the addresses until the end of the period. Global series only.",
  totalActiveRollups:
    "The rollups with at least one active sender in the period. Global series only.",
} as const;

type AddressActivityMetric = keyof typeof ADDRESS_ACTIVITY_DESCRIPTIONS;

/**
 * Adds the descriptions of the address activity metrics to a metrics schema.
 */
export function describeAddressActivity<
  T extends z.ZodObject<Record<AddressActivityMetric, z.ZodTypeAny>>
>(schema: T): T {
  return schema.extend(
    Object.fromEntries(
      Object.entries(ADDRESS_ACTIVITY_DESCRIPTIONS).map(
        ([metric, description]) => [
          metric,
          schema.shape[metric as AddressActivityMetric].describe(description),
        ]
      )
    )
  ) as unknown as T;
}

export const timeseriesMetricsSchema = describeAddressActivity(
  DailyMetricsSchema.omit({
    id: true,
    periodStart: true,
    category: true,
    rollup: true,
    updatedAt: true,
    ...omitMetricsBlockRange,
  })
);

export const toLogLevelSchema = z.string().transform((value, ctx) => {
  const result = logLevelEnum.safeParse(value);
  if (!result.success) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      params: {
        value,
      },
      message: "Log level provided is invalid",
    });

    return z.NEVER;
  }

  return result.data;
});

export const toBigIntSchema = z.string().transform((value) => BigInt(value));

export function arrayOptionalizeShape<T extends z.ZodRawShape>(
  shape: T
): {
  [K in keyof T]: z.ZodOptional<z.ZodArray<T[K]>>;
} {
  return Object.fromEntries(
    Object.entries(shape).map(([key, schema]) => [
      key,
      (schema as z.ZodTypeAny).array().optional(),
    ])
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ) as any;
}

export const commaSeparatedValuesSchema = z
  .string()
  .optional()
  .transform((values) =>
    values
      ?.split(",")
      .map((v) => v.trim())
      .filter((v) => !!v.length)
  );

export const commaSeparatedRollupsSchema = commaSeparatedValuesSchema.transform(
  (values, ctx) =>
    values?.map((v) => {
      const res = lowercaseToUpercaseDBRollupSchema.safeParse(v);

      if (!res.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          params: {
            value: v,
          },
          message: "Provided rollup value is invalid",
        });

        return z.NEVER;
      }

      return res.data;
    })
);

export const commaSeparatedCategoriesSchema =
  commaSeparatedValuesSchema.transform((values, ctx) =>
    values?.map((v) => {
      const res = lowercaseToUppercaseDBCategorySchema.safeParse(v);

      if (!res.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          params: {
            value: v,
          },
          message: "Provided category value is invalid",
        });

        return z.NEVER;
      }

      return res.data;
    })
  );

export const blobIdSchema = z
  .string()
  .superRefine((val, ctx) => {
    if (!hexSchema.safeParse(val).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.invalid_format,
        format: "regex",
        message: "Invalid input: must be a valid hex string",
        fatal: true,
      });

      return z.NEVER;
    }

    if (val.length !== 66 && val.length !== 98) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Invalid input length: must be a versioned hash (32 bytes) or a kzg commitment (48 bytes)",
        fatal: true,
      });

      return z.NEVER;
    }

    if (val.length === 66 && !val.startsWith("0x01")) {
      ctx.addIssue({
        code: z.ZodIssueCode.invalid_format,
        format: "regex",
        message: 'Invalid versioned hash: must start with "0x01"',
        fatal: true,
      });

      return z.NEVER;
    }
  })
  .describe(
    "Blob identifier. It can be the blob's versioned hash or kzg commitment."
  );

export const prismaBlockSchema = BlockSchema.omit({
  insertedAt: true,
  updatedAt: true,
});

export const baseBlockSchema = prismaBlockSchema.merge(
  blockAllComputedFieldsSchema
);

export const prismaBlobSchema = BlobSchema.omit({
  firstBlockNumber: true,
  insertedAt: true,
  updatedAt: true,
}).extend({
  dataStorageReferences: z.array(
    BlobDataStorageReferenceSchema.pick({
      blobStorage: true,
      dataReference: true,
    })
  ),
});

export const baseBlobSchema = prismaBlobSchema.extend({
  dataStorageReferences: z.array(
    z.object({
      storage: blobStorageSchema,
      url: z.string().url().optional(),
    })
  ),
});

export const prismaTransactionSchema = TransactionSchema.omit({
  insertedAt: true,
  updatedAt: true,
}).extend({
  from: AddressSchema.pick({
    address: true,
    rollup: true,
  }).extend({ category: dbCategorySchema }),
});

export type PrismaTransaction = z.infer<typeof prismaTransactionSchema>;

export const prismaTransactionBlob = BlobsOnTransactionsSchema.extend({
  blob: prismaBlobSchema,
});
export const prismaBlobOnTransactionSchema = BlobsOnTransactionsSchema;

export const baseTransactionSchema = prismaTransactionSchema
  .omit({
    fromId: true,
    toId: true,
    gasPrice: true,
  })
  .merge(transactionAllComputedFieldsSchema)
  .extend({
    blobGasPrice: prismaBlockSchema.shape.blobGasPrice,
    category: dbCategorySchema,
    rollup: AddressSchema.shape.rollup,
    from: AddressSchema.shape.address,
    to: AddressSchema.shape.address,
    decodedFields: optimismDecodedFieldsSchema.nullable(),
  });

export type PrismaBlob = z.input<typeof prismaBlobSchema>;

export type PrismaBlobOnTransaction = z.input<
  typeof prismaBlobOnTransactionSchema
>;
