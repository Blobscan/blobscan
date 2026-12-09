import { Children, forwardRef, useId, useState } from "react";
import type { FC, HTMLAttributes, MouseEvent, ReactNode } from "react";
import {
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  shift,
  useDelayGroup,
  useFloating,
  useHover,
  useInteractions,
} from "@floating-ui/react";
import { ChevronRightIcon } from "@heroicons/react/24/outline";
import cn from "classnames";

import { Rotable } from "~/components/Rotable";
import { Collapsable } from "../Collapsable";
import { IconButton } from "../IconButton";
import { PopoverCard } from "../PopoverCard";
import { TableCell } from "./TableCell";

export type TableRowProps = HTMLAttributes<HTMLTableRowElement>;

export interface ExpandableTableRowProps extends TableRowProps {
  expandItem?: ReactNode;
  /**
   * A short summary of the row. It shows in a floating card when the mouse
   * stays on a closed row. It does not move the other rows.
   */
  previewItem?: ReactNode;
}

/** A click on one of these elements does its own action. */
const INTERACTIVE_ELEMENTS =
  "a, button, input, select, textarea, label, [role='button']";

/** The rows of a table share this delay in one `FloatingDelayGroup`. */
export const ROW_PREVIEW_DELAY = { open: 350, close: 80 };

export const TableRow = forwardRef<HTMLTableRowElement, TableRowProps>(
  function TableRow({ children, ...props }, ref) {
    return (
      <tr ref={ref} {...props}>
        {children}
      </tr>
    );
  }
);

export const ExpandableTableRow: FC<ExpandableTableRowProps> = function ({
  children,
  expandItem,
  previewItem,
  className,
  ...props
}) {
  const [expandOpened, setExpandOpened] = useState(false);
  const [previewOpened, setPreviewOpened] = useState(false);
  const previewId = useId();
  const hasPreview = Boolean(expandItem && previewItem) && !expandOpened;

  const { refs, floatingStyles, context } = useFloating({
    open: hasPreview && previewOpened,
    onOpenChange: setPreviewOpened,
    placement: "bottom-start",
    whileElementsMounted: autoUpdate,
    middleware: [
      offset({ mainAxis: 4, crossAxis: 48 }),
      flip({ padding: 8 }),
      shift({ padding: 8 }),
    ],
  });
  const { delay: groupDelay } = useDelayGroup(context, { id: previewId });
  const hover = useHover(context, {
    enabled: hasPreview,
    mouseOnly: true,
    // Without a `FloatingDelayGroup`, the group delay is 0.
    delay: groupDelay || ROW_PREVIEW_DELAY,
  });
  const { getReferenceProps, getFloatingProps } = useInteractions([hover]);

  function toggle() {
    setPreviewOpened(false);
    setExpandOpened((prevOpened) => !prevOpened);
  }

  function handleRowClick(event: MouseEvent<HTMLTableRowElement>) {
    const target = event.target as HTMLElement;
    const hasTextSelection = Boolean(window.getSelection()?.toString());

    if (target.closest(INTERACTIVE_ELEMENTS) || hasTextSelection) {
      return;
    }

    toggle();
  }

  return (
    <>
      <TableRow
        ref={refs.setReference}
        {...getReferenceProps({
          ...props,
          onClick: expandItem ? handleRowClick : undefined,
        })}
        data-expanded={expandItem ? expandOpened : undefined}
        className={cn(
          className,
          { "cursor-pointer": Boolean(expandItem) },
          expandOpened && "bg-primary-50 dark:bg-coolGray-100"
        )}
      >
        <TableCell className={expandItem ? `border-none` : "border-b"}>
          {expandItem ? (
            <Rotable angle={90} rotated={expandOpened}>
              <IconButton
                aria-label={expandOpened ? "Hide details" : "Show details"}
                aria-expanded={expandOpened}
                onClick={toggle}
              >
                <ChevronRightIcon />
              </IconButton>
            </Rotable>
          ) : (
            <div>
              <div className="sr-only w-12 " />
            </div>
          )}
        </TableCell>
        {children}
      </TableRow>
      {expandItem && (
        <tr>
          <td
            colSpan={Children.count(children) + 1}
            className="border-b dark:border-border-dark/40"
          >
            <Collapsable opened={expandOpened}>{expandItem}</Collapsable>
          </td>
        </tr>
      )}
      {hasPreview && previewOpened && (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            style={floatingStyles}
            className="pointer-events-none z-50 w-[460px] max-w-[calc(100vw-16px)]"
            {...getFloatingProps()}
          >
            {/* The open row shows the same data, so screen readers skip it. */}
            <PopoverCard aria-hidden="true" data-testid="row-preview">
              {previewItem}
            </PopoverCard>
          </div>
        </FloatingPortal>
      )}
    </>
  );
};
