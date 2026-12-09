import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // PDF.js must resolve its worker from node_modules at runtime on Vercel.
  serverExternalPackages: ['pdfjs-dist'],
};

export default nextConfig;
