import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Keep the PDF parser as a Node.js runtime dependency on Vercel.
  serverExternalPackages: ['pdf-parse'],
};

export default nextConfig;
