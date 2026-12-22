export const cloudConfig = {
  enabled: false,
  applicationId: 'wbapp_9xHXbVVqJBzP8vSAs0FDbs',
  endpoint: '',
  oauthRelayBaseUrl: '',
  publishableKey: '',
  collections: {
    lists: 'price_lists',
    candidates: 'candidates',
    savedItems: 'saved_items',
    aiReports: 'ai_reports'
  }
};

export function isCloudReady() {
  return Boolean(cloudConfig.enabled && cloudConfig.endpoint && cloudConfig.publishableKey);
}
