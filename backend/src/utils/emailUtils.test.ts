import { isDeliverableEmail, isPlaceholderEmail } from './emailUtils';

describe('isDeliverableEmail', () => {
  it.each([null, undefined, '', '   ', '\t'])('descarta vacíos: %p', email => {
    expect(isDeliverableEmail(email)).toBe(false);
  });

  it.each(['sin correo', 'joven@', '@gmail.com', 'joven@gmail'])(
    'descarta formato inválido: %p',
    email => {
      expect(isDeliverableEmail(email)).toBe(false);
    }
  );

  it.each([
    // Los tres que existen en producción
    'sinmail@mail.com',
    'andrea@sinmail.com',
    'sinespecificar@gmail.com',
    // Variantes
    'sinemail@mail.com',
    'SinEmail@Mail.com',
    '  sinmail@mail.com  ',
    'sin.correo@gmail.com',
    'sin_dato@hotmail.com',
    'notiene@gmail.com',
    'no.email@outlook.com',
    'nomail@yahoo.com',
    'nocorreo@gmail.com',
  ])('descarta correos de relleno: %p', email => {
    expect(isDeliverableEmail(email)).toBe(false);
  });

  it.each([
    'valentina@gmail.com',
    'joven@mail.com', // mail.com es un proveedor real
    'sinai.perez@gmail.com', // empieza por "sin" pero no es relleno
    'nora@hotmail.com', // empieza por "no" pero no es relleno
    'natalia.montano@outlook.com',
  ])('acepta correos reales: %p', email => {
    expect(isDeliverableEmail(email)).toBe(true);
  });
});

describe('isPlaceholderEmail', () => {
  it('no marca como relleno un texto sin @', () => {
    expect(isPlaceholderEmail('sinmail')).toBe(false);
  });
});
