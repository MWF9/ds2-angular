/**
 * Backend connection: every service builds its URLs from apiUrl.
 * '/api' is forwarded to http://localhost:8080 by proxy.conf.json during `ng serve`,
 * so the Spring Boot API needs no CORS configuration.
 */
export const environment = {
  apiUrl: '/api',
};
