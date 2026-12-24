import type { NextConfig } from "next";

// Set only while publishing to GitHub Pages: the part of the address after the
// domain, such as "/moslem_portfolio", or empty when there is none.
const pagesPath = process.env.PAGES_BASE_PATH;

const nextConfig: NextConfig = {
  // Pages can only host plain files, so the site is written to the `out` folder.
  ...(pagesPath !== undefined && { output: "export", basePath: pagesPath }),
  env: { NEXT_PUBLIC_BASE_PATH: pagesPath ?? "" },
};

export default nextConfig;
