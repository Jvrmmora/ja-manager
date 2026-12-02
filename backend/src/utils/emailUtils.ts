/**
 * Filtro de correos "enviables" para los envíos automáticos (resumen mensual
 * y tarjeta de cumpleaños).
 *
 * En la base hay jóvenes registrados con correos de relleno porque no tenían
 * uno real (p. ej. `sinmail@mail.com`, `andrea@sinmail.com`,
 * `sinespecificar@gmail.com`). Enviarles es inútil y, si el buzón existe,
 * le llegan datos del grupo a un tercero. No se bloquea todo `mail.com`
 * porque es un proveedor real.
 */

const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Dominios que solo se usan como relleno. */
const PLACEHOLDER_DOMAINS = ['sinmail.com'];

/** Inicios de la parte local que delatan un correo de relleno. */
const PLACEHOLDER_LOCAL_PART =
  /^(sin[-_.]?e?[-_.]?mail|sin[-_.]?correo|sin[-_.]?especificar|sin[-_.]?dato|no[-_.]?tiene|no[-_.]?e?[-_.]?mail|no[-_.]?correo)/;

/** true si el correo parece de relleno (sinmail@…, …@sinmail.com, etc.). */
export const isPlaceholderEmail = (email: string): boolean => {
  const normalized = email.trim().toLowerCase();
  const [localPart, domain] = normalized.split('@');
  if (!localPart || !domain) return false;
  return PLACEHOLDER_DOMAINS.includes(domain) || PLACEHOLDER_LOCAL_PART.test(localPart);
};

/**
 * true si vale la pena enviarle un correo: no vacío ni solo espacios, con
 * formato válido y que no sea de relleno.
 */
export const isDeliverableEmail = (email: string | null | undefined): email is string => {
  if (typeof email !== 'string') return false;
  const normalized = email.trim();
  if (normalized === '') return false;
  if (!EMAIL_FORMAT.test(normalized)) return false;
  return !isPlaceholderEmail(normalized);
};
