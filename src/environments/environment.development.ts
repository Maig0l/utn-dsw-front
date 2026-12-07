// Se usa en desarrollo: angular.json reemplaza environment.ts por este archivo (configuración "development").
// La URL del back se puede cambiar con NG_APP_API_URL o API_URL; si no, apunta al back local.
export const environment = {
  production: false,
  apiUrl: import.meta.env.NG_APP_API_URL || import.meta.env.API_URL || 'http://localhost:8080/api',
};
