import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // The old site's About and Contact pages are parts of the main page now.
  redirects: async () => [
    // The old site was also in French.
    ...["about", "contact"].map((part) => ({
      source: `/fr/${part}`,
      destination: `/en#${part}`,
      permanent: true,
    })),
    { source: "/fr/:path*", destination: "/en/:path*", permanent: true },
    ...["about", "contact"].flatMap((part) => [
      { source: `/${part}`, destination: `/#${part}`, permanent: true },
      {
        source: `/:locale(en|tr)/${part}`,
        destination: `/:locale#${part}`,
        permanent: true,
      },
    ]),
  ],
};

export default withNextIntl(nextConfig);
