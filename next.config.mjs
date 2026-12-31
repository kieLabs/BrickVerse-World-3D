/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath: '/BrickVerse-World-3D',
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  reactStrictMode: false,
};

export default nextConfig;
