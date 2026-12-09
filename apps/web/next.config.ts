import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Don't advertise the framework in response headers.
  poweredByHeader: false,
  // Don't generate AGENTS.md files in the project.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // The browser itself may not be framed by another site (clickjacking).
          // A policy on the app's script-src is deliberately not set here: a srcdoc
          // frame inherits its parent's CSP, and each page frame sets its own (frame-document.ts).
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      },
    ];
  },
};

export default nextConfig;
