/** @type {import('next').NextConfig} */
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
				destination: 'https://obscura-backend-olive.vercel.app/api/:path*',
			},
		];
	},
};

module.exports = nextConfig;