import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // The old site's About and Contact pages are parts of the main page now.
  redirects: async () =>
    ["about", "contact"].flatMap((part) => [
      { source: `/${part}`, destination: `/#${part}`, permanent: true },
      {
        source: `/:locale(en|tr|fr)/${part}`,
        destination: `/:locale#${part}`,
        permanent: true,
      },
    ]),
};

export default withNextIntl(nextConfig);
