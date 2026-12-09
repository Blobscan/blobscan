import { InternalServerErrorView } from "~/components/ErrorViews/InternalServerErrorView";
import type { PageSeo } from "~/components/SeoMetaTags";

export default function Custom500() {
  return (
    <>
      <InternalServerErrorView />
    </>
  );
}

Custom500.seo = {
  title: "Server Error",
  description: "An unexpected server error occurred.",
} satisfies PageSeo;
