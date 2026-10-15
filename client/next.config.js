/** @type {import('next').NextConfig} */
const API_PROXY_TARGET = process.env.API_PROXY_TARGET || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const nextConfig = {
	poweredByHeader: false,
	reactStrictMode: true,
	experimental: {
		optimizePackageImports: ['lucide-react', 'sonner', 'better-auth'],
	},
	images: {
		formats: ['image/avif', 'image/webp'],
		deviceSizes: [640, 750, 828, 1080, 1200, 1920],
		imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
		qualities: [75, 100],
		minimumCacheTTL: 31536000,
	},
	async rewrites() {
		return [
			{
				source: '/api/:path*',
				destination: `${API_PROXY_TARGET}/api/:path*`,
			},
		];
	},
};

module.exports = nextConfig;
