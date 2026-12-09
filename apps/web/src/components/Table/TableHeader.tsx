import type { FC } from "react";
import { twMerge } from "tailwind-merge";

import type { BaseTableCellElementProps, TableElementProps } from "./utils";
import { alignmentStyles, colSpan, sizeStyles, stickyStyles } from "./utils";

export type TableHeaderProps = TableElementProps & BaseTableCellElementProps;

export const TableHeader: FC<TableHeaderProps> = function ({
  alignment = "left",
  className,
  children,
  size = "md",
  spanFullRow = false,
  sticky = false,
  colSpan: colSpanProp,
  ...props
}) {
  return (
    <th
      scope="col"
      className={twMerge(
        `
        ${sizeStyles(size)}
        ${alignmentStyles(alignment)}
        ${stickyStyles(sticky)}
        z-9
        sticky
        top-0
        break-words
        border-b
        border-border-light
        bg-surfaceHeader-light
        text-[11px]
        font-semibold
        uppercase
        tracking-[0.06em]
        text-contentTertiary-light
        dark:border-border-dark
        dark:bg-coolGray-100
        dark:text-coolGray-600
        `,
        className
      )}
      colSpan={colSpan(spanFullRow, colSpanProp)}
      {...props}
    >
      {children}
    </th>
  );
};
