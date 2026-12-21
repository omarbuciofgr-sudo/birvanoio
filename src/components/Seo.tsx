import { Helmet } from "react-helmet-async";

export const SITE_URL = "https://www.brivano.io";

type SeoProps = {
  title: string;
  description: string;
  /** Path on the public site, starting with "/". */
  path: string;
  noindex?: boolean;
};

/** The single set of head tags for a public page. The static copies in index.html carry data-rh so Helmet replaces them. */
export function Seo({ title, description, path, noindex = false }: SeoProps) {
  const url = `${SITE_URL}${path}`;
  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:type" content="website" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      {noindex && <meta name="robots" content="noindex, follow" />}
    </Helmet>
  );
}

/** Keeps a page that has no public head tags of its own out of search results. */
export function NoIndex() {
  return (
    <Helmet>
      <meta name="robots" content="noindex, follow" />
    </Helmet>
  );
}

export default Seo;
