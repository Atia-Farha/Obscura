export default function sitemap() {
	const baseUrl = 'https://obscura-share.vercel.app';
	const currentDate = new Date();

	return [
		{
			url: baseUrl,
			lastModified: currentDate,
			changeFrequency: 'weekly',
			priority: 1.0,
		},
		{
			url: `${baseUrl}/signup`,
			lastModified: currentDate,
			changeFrequency: 'monthly',
			priority: 0.9,
		},
		{
			url: `${baseUrl}/login`,
			lastModified: currentDate,
			changeFrequency: 'monthly',
			priority: 0.8,
		},
	];
}
