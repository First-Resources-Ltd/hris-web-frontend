import type { NextConfig } from 'next';

// Static export: `npm run build` produces out/, which any web server (shared hosting, no Node) can host.
// trailingSlash: every page is out/<route>/index.html, so a refresh on any page works on a static host.
// No server features (API routes, server actions, middleware, ISR): all data is read in the browser.
const nextConfig: NextConfig = { output: 'export', trailingSlash: true, images: { unoptimized: true } };
export default nextConfig;
