import type { DocumentContext } from "next/document";
import NextDocument, { Head, Html, Main, NextScript } from "next/document";

const DEFAULT_TITLE = "Blobscan";

export default class Document extends NextDocument<{ baseUrl: string }> {
  static async getInitialProps(ctx: DocumentContext) {
    const initialProps = await NextDocument.getInitialProps(ctx);
    const { req } = ctx;
    const protocol = req?.headers["x-forwarded-proto"] ?? "http";
    const host = req?.headers.host ?? "localhost:3000";
    const baseUrl = `${protocol}://${host}`;
    return { ...initialProps, baseUrl };
  }

  render() {
    const { baseUrl } = this.props;
    const ogImage = `${baseUrl}/blobscan-og.png`;

    return (
      <Html lang="en" className="dark h-full">
        <Head>
          {/*
            The title and the description tags are not here: `SeoMetaTags`
            renders them for each page. A tag here cannot be replaced by a
            page, and the page would then have two.
          */}
          <link rel="stylesheet" href="https://rsms.me/inter/inter.css" />
          <link rel="icon" href="/favicon.ico" key="favicon" />
          <meta property="og:type" content="website" key="og:type" />
          <meta property="og:image" content={ogImage} key="og:image" />
          <meta
            property="og:site_name"
            content={DEFAULT_TITLE}
            key="og:site_name"
          />
          <meta
            name="twitter:card"
            content="summary_large_image"
            key="twitter:card"
          />
          <meta name="twitter:image" content={ogImage} key="twitter:image" />
        </Head>
        <body
          className={`
        h-full
        bg-background-light
        text-content-light
        dark:bg-background-dark
        dark:text-content-dark
        `}
        >
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
