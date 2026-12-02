// Mandir XR Local App Adapter
export const initializeApp = (config?: any) => ({
  name: "[DEFAULT]",
  options: config || {},
});

export const getAnalytics = (_app?: unknown) => null;

export default { initializeApp, getAnalytics };
