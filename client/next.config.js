/** @type {import('next').NextConfig} */
const nextConfig = {
	poweredByHeader: false,
	reactStrictMode: true,
	experimental: {
		optimizePackageImports: ['lucide-react', 'sonner', 'better-auth'],
	},
};

module.exports = nextConfig;
