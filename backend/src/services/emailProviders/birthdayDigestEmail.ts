import env from '../../config/env';
import { DigestBirthday, EmailParams } from './EmailProviderInterface';
import { avatarPhotoUrl, escapeHtml, firstName, getInitials } from './emailHelpers';

/**
 * Resumen mensual de cumpleaños. Igual que la tarjeta de cumpleaños: tablas,
 * estilos inline y SIN colores de fondo, para que Gmail en modo oscuro no
 * deje textos ilegibles. No muestra año de nacimiento ni edad.
 */

export const generateBirthdayDigestSubject = (params: EmailParams): string =>
  `Cumpleaños de ${params.digestMonthName} en Jóvenes Modelia`;

const dayLabel = (birthday: DigestBirthday): string =>
  birthday.weekday
    ? `${birthday.weekday} ${birthday.day}`
    : `día ${birthday.day}`;

export const generateBirthdayDigestText = (params: EmailParams): string =>
  [
    `Hola, ${firstName(params.toName)}.`,
    '',
    `Estos son los cumpleaños de ${params.digestMonthName}. ¡Anótalos y no te quedes sin felicitar!`,
    '',
    ...(params.digestBirthdays || []).map(
      birthday => `- ${dayLabel(birthday)}: ${birthday.fullName}`
    ),
    '',
    'Jóvenes Modelia Bogotá · Ministerio Juvenil Modelia',
  ].join('\n');

const avatar = (birthday: DigestBirthday): string => {
  const photo = avatarPhotoUrl(birthday.profileImage);
  if (photo) {
    return `<img src="${escapeHtml(photo)}" width="56" height="56" alt="" style="display:block; width:56px; height:56px; border:2px solid #E07B12; border-radius:30px;">`;
  }
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td align="center" valign="middle" width="56" height="56" style="width:56px; height:56px; padding:0; border:2px solid #E07B12; border-radius:30px; font-size:22px; line-height:56px; font-weight:bold; color:#8A1C45;">${escapeHtml(getInitials(birthday.fullName))}</td>
                      </tr>
                    </table>`;
};

const row = (birthday: DigestBirthday): string => `
                <tr>
                  <td width="76" valign="middle" style="padding:14px 0; border-bottom:1px solid #E7D3C4;">${avatar(birthday)}</td>
                  <td valign="middle" align="left" style="padding:14px 12px 14px 0; border-bottom:1px solid #E7D3C4;">
                    <div style="font-size:17px; line-height:1.35; font-weight:bold; color:#140B10;">${escapeHtml(birthday.fullName)}</div>
                    <div style="margin-top:2px; font-size:14px; line-height:1.4; color:#5B4A50;">${escapeHtml(dayLabel(birthday))}</div>
                  </td>
                  <td width="56" valign="middle" align="right" style="padding:14px 0; border-bottom:1px solid #E7D3C4; font-size:34px; line-height:1; font-weight:bold; color:#C2410F;">${escapeHtml(birthday.day)}</td>
                </tr>`;

export const generateBirthdayDigestTemplate = (params: EmailParams): string => {
  const month = escapeHtml(params.digestMonthName);
  const birthdays = params.digestBirthdays || [];
  const confettiUrl = `${env.frontendUrl}/email/birthday-confetti.png`;

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>Cumpleaños de ${month}</title>
</head>
<body style="margin:0; padding:0;">
  <div style="display:none; max-height:0; overflow:hidden; opacity:0;">Mira quiénes cumplen años en ${month} y no te quedes sin felicitar.</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%; max-width:600px; font-family:Arial, Helvetica, sans-serif; color:#140B10;">
          <tr>
            <td align="center" style="padding:0; font-size:0; line-height:0;">
              <img src="${confettiUrl}" width="600" height="110" alt="" style="display:block; width:100%; max-width:600px; height:auto; max-height:110px; border:0;">
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:6px 24px 20px;">
              <p style="margin:0; font-size:13px; letter-spacing:4px; text-transform:uppercase; color:#8A1C45; font-weight:bold;">Jóvenes Modelia Bogotá</p>
              <h1 style="margin:12px 0 0; font-size:34px; line-height:1.15; color:#8A1C45; font-weight:bold;">Cumpleaños de ${month}</h1>
              <p style="margin:14px 0 0; font-size:17px; line-height:1.6; color:#140B10;">
                Hola, <strong>${escapeHtml(firstName(params.toName))}</strong>. ¡Anótalos y no te quedes sin felicitar!
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 8px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">${birthdays.map(row).join('')}
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:30px 0 0; font-size:13px; line-height:1.5; color:#5B4A50;">
              Jóvenes Modelia Bogotá · Ministerio Juvenil Modelia<br>jovenesmodelia.com
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
};
