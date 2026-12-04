import type { FC, ReactNode } from "react";

import { routes } from "~/routes";
import type { BlobPosition } from "~/types";
import { Link } from "./Link";

type BlobLinkProps = {
  versionedHash: string;
  position?: BlobPosition;
  children?: ReactNode;
};

/**
 * A link to a blob page. If the link has a position (`?tx=&index=`), it gets
 * `rel="nofollow"`.
 *
 * The page content is the same for each position. A blob in many
 * transactions thus has many position URLs. Each URL loads all the
 * transactions of the blob. The `nofollow` value tells crawlers not to follow
 * these links.
 */
export const BlobLink: FC<BlobLinkProps> = function ({
  versionedHash,
  position,
  children,
}) {
  return (
    <Link
      href={routes.blob(versionedHash, position)}
      rel={position ? "nofollow" : undefined}
    >
      {children ?? versionedHash}
    </Link>
  );
};
