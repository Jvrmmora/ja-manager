const CLOUDINARY_VIDEO =
  /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\/)([^?#]+)/;

// so_10p: fotograma al 10% de la duración (evita fundidos a negro del inicio)
const TRANSFORM = 'so_10p,c_limit,w_1280,q_auto';

/**
 * Miniatura JPG de un video alojado en Cloudinary, para usarla como `poster`.
 * Devuelve `undefined` para cualquier otra URL.
 */
export const getVideoPoster = (url: string): string | undefined => {
  const match = CLOUDINARY_VIDEO.exec(url);
  if (!match) return undefined;
  const [, base, path = ''] = match;
  return `${base}${TRANSFORM}/${path.replace(/\.[a-z0-9]+$/i, '')}.jpg`;
};
