import publicApi from './public-api';

export async function fetchShare(id) {
  const { data } = await publicApi.get(`/api/v1/public/shares/${id}`);
  return data;
}

export async function consumeShareDownload(id) {
  const { data } = await publicApi.post(`/api/v1/public/shares/${id}/download`);
  return data;
}

export async function fetchShareDownloadUrl(id, grantToken) {
  const { data } = await publicApi.post(`/api/v1/public/shares/${id}/download-url`, { grantToken });
  return data;
}