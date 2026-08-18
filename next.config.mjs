/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  cleanDistDir: true,
  webpack: (config, { dev }) => {
    if (dev) {
      // Disable persistent filesystem cache in dev mode on OneDrive Desktop paths to prevent missing module chunk errors
      config.cache = false;
    }
    return config;
  },
};

export default nextConfig;
