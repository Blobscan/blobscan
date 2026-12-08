import { env } from "~/env";
import { Indicator } from "./Indicator";
import { Link } from "./Link";

export const BlobscanVersionInfo: React.FC = () => {
  let url = "https://github.com/Blobscan/blobscan/";
  let label = "Development";

  // A release build shows its tag. A build without a release (for example
  // staging) shows its commit.
  if (env.NEXT_PUBLIC_BLOBSCAN_RELEASE) {
    url = `https://github.com/Blobscan/blobscan/releases/tag/${env.NEXT_PUBLIC_BLOBSCAN_RELEASE}`;
    label = env.NEXT_PUBLIC_BLOBSCAN_RELEASE;
  } else if (env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA) {
    url = `https://github.com/Blobscan/blobscan/commit/${env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA}`;
    label = env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA.slice(0, 7);
  }

  return (
    <div className="flex items-center gap-1">
      <Indicator
        name="Version"
        value={
          <div className="relative">
            <Link href={url} isExternal>
              <div className="relative -top-0.5 text-xs">{label}</div>
            </Link>
          </div>
        }
      />
    </div>
  );
};
