// FRONTEND_URL must have no trailing slash: a slashed value makes the CORS
// header stop matching the browser's origin, and breaks the URLs built below.
export const getFrontendUrl = () =>
  (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, '');
