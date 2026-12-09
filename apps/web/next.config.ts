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
};

export default nextConfig;
