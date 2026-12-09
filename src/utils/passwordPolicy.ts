/**
 * Regla de fortaleza de la contraseña, la misma que valida el back (@StrongPassword):
 * al menos 8 caracteres, con letras, números y algún carácter especial
 */
export const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;
