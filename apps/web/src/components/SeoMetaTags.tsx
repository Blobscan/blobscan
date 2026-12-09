import type { ComponentType } from "react";
import type { NextPage } from "next";
import Head from "next/head";

const DEFAULT_TITLE = "Blobscan";
const DEFAULT_DESCRIPTION =
  "Blobscan is the first EIP4844 Blob Transaction explorer, a web-based application that offers a seamless experience for navigating and indexing blob data.";

export type SeoMetaTagsProps = {
  /** The title of the page. The default is the name of the site. */
  title?: string;
  /** The description of the page. The default is the description of the site. */
  description?: string;
  /**
   * Absolute canonical URL (for example `https://blobscan.com/blob/0x01...`),
   * for pages that have more than one URL. Leave it unset if you do not know
   * the correct URL: an incorrect canonical URL is worse than none.
   */
  canonicalUrl?: string;
};

export function SeoMetaTags({
  title,
  description = DEFAULT_DESCRIPTION,
  canonicalUrl,
}: SeoMetaTagsProps = {}) {
  const fullTitle = title ? `${title} | ${DEFAULT_TITLE}` : DEFAULT_TITLE;

  return (
    <Head>
      <title>{fullTitle}</title>
      <meta name="description" content={description} key="description" />
      <meta
        property="og:description"
        content={description}
        key="og:description"
      />
      <meta
        name="twitter:description"
        content={description}
        key="twitter:description"
      />
      <meta property="og:title" content={fullTitle} key="og:title" />
      <meta name="twitter:title" content={fullTitle} key="twitter:title" />
      {canonicalUrl && (
        <link rel="canonical" href={canonicalUrl} key="canonical" />
      )}
    </Head>
  );
}

/**
 * The SEO meta tags of a page that the server can render: an object, or a
 * function of the page props. They must not use the URL query, the browser
 * or fetched data, because the server does not have them.
 */
export type PageSeo<P = Record<string, never>> =
  | SeoMetaTagsProps
  | ((pageProps: P) => SeoMetaTagsProps);

/** A page with SEO meta tags that the server renders. */
export type NextPageWithSeo<P = Record<string, never>> = NextPage<P> & {
  seo?: PageSeo<P>;
};

type PageSeoMetaTagsProps = {
  /** The page component. Its `seo` property gives the meta tags. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  page: ComponentType<any> & { seo?: PageSeo<any> };
  pageProps: unknown;
};

/**
 * The SEO meta tags of the current page, for the app shell. The app shell
 * shows the page only in the browser, so the tags of a page must render
 * outside the page to be in the server HTML. A page without a `seo`
 * property gets the default tags. A `SeoMetaTags` element in the page
 * replaces these tags in the browser.
 */
export function PageSeoMetaTags({ page, pageProps }: PageSeoMetaTagsProps) {
  const seo = typeof page.seo === "function" ? page.seo(pageProps) : page.seo;

  return <SeoMetaTags {...seo} />;
}
