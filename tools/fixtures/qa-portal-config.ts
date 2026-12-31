/** Build-only test stage. The browser probe intercepts every request. */
export const DEPLOY_STAGE = 'test' as const;
export const BACKEND_CONTRACT_SHA256 = 'qa-portal-fixture';

export const GENERATED_APP_CONFIG = Object.freeze({
  backend: 'mock' as 'mock' | 'aws',
  requireAuth: false,
  aws: Object.freeze({ region: '', userPoolId: '', userPoolClientId: '', apiBaseUrl: '' }),
});
