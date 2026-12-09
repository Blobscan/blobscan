import { Fragment } from "react";
import type { FC, ReactNode } from "react";
import { FloatingDelayGroup } from "@floating-ui/react";
import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import cn from "classnames";
import { twMerge } from "tailwind-merge";

import type { Size } from "~/types";
import { getContentRevealProps } from "../ContentReveal";
import { TableCell } from "./TableCell";
import type { TableCellProps } from "./TableCell";
import { TableHeader } from "./TableHeader";
import type { TableHeaderProps } from "./TableHeader";
import { ExpandableTableRow, ROW_PREVIEW_DELAY, TableRow } from "./TableRow";
import type { Alignment } from "./utils";

const tableVariants = cva("px-4 sm:px-6 lg:px-8", {
  variants: {
    variant: {
      outline: `
          border
          border-border-light
          dark:border-border-dark
          rounded-lg
        `,
    },
  },
});

/** The rows of the body get a light overlay when the mouse is on them. */
const ROW_CLASS_NAME =
  "transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]";

type HeaderCell = {
  item: ReactNode;
} & TableHeaderProps;

type RowCell = {
  item: ReactNode;
} & TableCellProps;

export type TableHeader = {
  cells: HeaderCell[];
  sticky?: boolean;
  spanFullRow?: boolean;
  className?: string;
};

export type TableRow = {
  cells: RowCell[];
  expandItem?: ReactNode;
  /** A summary that shows on hover. Only rows with an `expandItem` use it. */
  previewItem?: ReactNode;
  sticky?: boolean;
  spanFullRow?: boolean;
  className?: string;
};

export type TableProps = {
  expandableRowsMode?: boolean;
  headers?: TableHeader[];
  rows?: TableRow[];
  className?: string;
  size?: Size;
  alignment?: Alignment;
  fixedColumnsWidth?: boolean;
  revealRows?: boolean;
} & VariantProps<typeof tableVariants>;

export const Table: FC<TableProps> = function ({
  variant,
  alignment = "left",
  size = "md",
  className,
  expandableRowsMode,
  headers,
  rows,
  fixedColumnsWidth = false,
  revealRows = false,
}) {
  return (
    <div className={twMerge(tableVariants({ variant }))}>
      <div className="flow-root">
        <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div
            className={twMerge(
              "inline-block w-full min-w-0 py-2 align-middle",
              className
            )}
          >
            <table
              className={cn("w-full border-separate border-spacing-0 rounded", {
                "table-fixed": fixedColumnsWidth,
              })}
            >
              {headers && (
                <thead>
                  {headers.map(
                    (
                      {
                        cells,
                        sticky,
                        spanFullRow,
                        className: generalHeaderStyles,
                      },
                      i
                    ) => (
                      <TableRow key={i}>
                        {cells.map(
                          (
                            { item, className: specificHeaderStyles, ...props },
                            i
                          ) => (
                            <Fragment key={i}>
                              {Boolean(expandableRowsMode && i === 0) && (
                                <TableHeader className="w-[3%] px-1" />
                              )}
                              <TableHeader
                                className={twMerge(
                                  generalHeaderStyles,
                                  specificHeaderStyles
                                )}
                                alignment={alignment}
                                size={size}
                                spanFullRow={spanFullRow}
                                sticky={sticky}
                                {...props}
                              >
                                {item}
                              </TableHeader>
                            </Fragment>
                          )
                        )}
                      </TableRow>
                    )
                  )}
                </thead>
              )}
              <FloatingDelayGroup delay={ROW_PREVIEW_DELAY}>
                <tbody key={revealRows ? "revealed" : "static"}>
                  {rows?.map(
                    (
                      {
                        cells,
                        expandItem,
                        previewItem,
                        className: generalRowClassName,
                      },
                      i
                    ) => {
                      const tableCells = cells.map(
                        (
                          {
                            item,
                            spanFullRow,
                            sticky,
                            className: specificClassName,
                            ...props
                          },
                          i
                        ) => (
                          <TableCell
                            key={i}
                            alignment={alignment}
                            size={size}
                            spanFullRow={spanFullRow}
                            sticky={sticky}
                            className={`${generalRowClassName} ${specificClassName} ${
                              expandableRowsMode
                                ? expandItem
                                  ? "border-none"
                                  : "border-b dark:border-border-dark/40"
                                : ""
                            } truncate`}
                            {...props}
                          >
                            {item}
                          </TableCell>
                        )
                      );

                      const { className: revealClassName, ...revealProps } =
                        revealRows
                          ? getContentRevealProps(i)
                          : { className: "" };
                      const rowClassName = cn(ROW_CLASS_NAME, revealClassName);

                      return expandableRowsMode ? (
                        <ExpandableTableRow
                          key={i}
                          expandItem={expandItem}
                          previewItem={previewItem}
                          className={rowClassName}
                          {...revealProps}
                        >
                          {tableCells}
                        </ExpandableTableRow>
                      ) : (
                        <TableRow
                          key={i}
                          className={rowClassName}
                          {...revealProps}
                        >
                          {tableCells}
                        </TableRow>
                      );
                    }
                  )}
                </tbody>
              </FloatingDelayGroup>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
