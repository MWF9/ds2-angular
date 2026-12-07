/**
 * Backend connection: every service builds its URLs from apiUrl.
 * The Spring Boot controllers allow this Angular dev server with
 * @CrossOrigin(origins = "http://localhost:4200"), so the browser can call the API directly.
 */
export const environment = {
  apiUrl: 'http://localhost:8080/api',
};
