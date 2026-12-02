import Young from '../models/Young';
import { emailService } from './emailService';
import { DigestBirthday } from './emailProviders/EmailProviderInterface';
import {
  getBirthdayCalendarParts,
  getCurrentDateTimeColombia,
} from '../utils/dateUtils';
import logger from '../utils/logger';
import { isDeliverableEmail } from '../utils/emailUtils';

export interface BirthdayDigestResult {
  month: string; // "YYYY-MM"
  birthdays: number; // cumpleañeros del mes
  sent: number;
  skipped: number;
  excluded: number; // correos vacíos, inválidos o de relleno: no se les envía
  remaining: number; // destinatarios pendientes: volver a llamar
  failed: Array<{ youngId: string; message: string }>;
}

/**
 * Tiempo máximo para EMPEZAR envíos en una llamada. El backend corta las
 * peticiones a los 30 s, así que se deja margen para el último envío.
 */
export const DIGEST_TIME_BUDGET_MS = 15_000;

const MONTH_NAMES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

const WEEKDAY_NAMES = [
  'domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado',
];

/** Jóvenes de grupo 1 activos (sin eliminados, spam ni cuentas fusionadas). */
const activeGroupOne = () => ({
  group: 1,
  deletedAt: null,
  isSpam: { $ne: true },
  mergedInto: { $in: [null, undefined] },
});

/** Cumpleaños del mes (0-11) de grupo 1, tengan o no correo, por día. */
export const getMonthBirthdays = async (
  year: number,
  month: number
): Promise<DigestBirthday[]> => {
  const youngs = await Young.find({
    ...activeGroupOne(),
    birthday: { $exists: true, $ne: null },
  }).select('fullName birthday profileImage');

  return youngs
    .map(young => ({ young, parts: getBirthdayCalendarParts(young.birthday) }))
    .filter(({ parts }) => parts.month === month)
    .map(({ young, parts }) => {
      const date = new Date(year, month, parts.day);
      return {
        fullName: young.fullName,
        day: parts.day,
        // 29 de febrero en año no bisiesto: sin día de la semana
        weekday:
          date.getMonth() === month ? WEEKDAY_NAMES[date.getDay()] : undefined,
        profileImage: young.profileImage,
      };
    })
    .sort((a, b) => a.day - b.day || a.fullName.localeCompare(b.fullName, 'es'));
};

const buildDigestEmail = (
  toEmail: string,
  toName: string,
  month: number,
  birthdays: DigestBirthday[]
) => ({
  toEmail,
  toName,
  type: 'birthday_digest' as const,
  message: `Cumpleaños de ${MONTH_NAMES[month]}`,
  digestMonthName: MONTH_NAMES[month],
  digestBirthdays: birthdays,
});

/**
 * Envía el resumen de cumpleaños del mes en curso (hora de Colombia) a los
 * jóvenes de grupo 1 que tienen un correo real: los vacíos, inválidos o de
 * relleno (`sinmail@mail.com`…) se omiten y se cuentan en `excluded`. Si el
 * mes no tiene cumpleaños, no se envía nada.
 *
 * Idempotente: reserva `birthdayDigestSentMonth` de forma atómica antes de
 * enviar y la revierte si el envío falla. Trabaja por tandas: al agotar el
 * tiempo devuelve `remaining` y quien llama repite.
 */
export const sendMonthlyBirthdayDigest = async (): Promise<BirthdayDigestResult> => {
  const now = getCurrentDateTimeColombia();
  const month = now.getMonth();
  const monthKey = `${now.getFullYear()}-${String(month + 1).padStart(2, '0')}`;
  const result: BirthdayDigestResult = {
    month: monthKey,
    birthdays: 0,
    sent: 0,
    skipped: 0,
    excluded: 0,
    remaining: 0,
    failed: [],
  };

  if (!emailService.isConfigured()) {
    logger.warn('Servicio de email no configurado: no se envía el resumen de cumpleaños', {
      context: 'BirthdayDigestService',
      method: 'sendMonthlyBirthdayDigest',
    });
    return result;
  }

  const birthdays = await getMonthBirthdays(now.getFullYear(), month);
  result.birthdays = birthdays.length;
  if (birthdays.length === 0) return result;

  const candidates = await Young.find({
    ...activeGroupOne(),
    email: { $nin: [null, ''] },
    birthdayDigestSentMonth: { $ne: monthKey },
  }).select('fullName email birthdayDigestSentMonth');

  const recipients = candidates.filter(young => isDeliverableEmail(young.email));
  result.excluded = candidates.length - recipients.length;

  const startedAt = Date.now();

  for (const [index, young] of recipients.entries()) {
    if (Date.now() - startedAt >= DIGEST_TIME_BUDGET_MS) {
      result.remaining = recipients.length - index;
      break;
    }

    const youngId = (young._id as any).toString();
    const previousMonth = young.birthdayDigestSentMonth ?? null;

    try {
      const reserved = await Young.findOneAndUpdate(
        { _id: young._id, birthdayDigestSentMonth: { $ne: monthKey } },
        { $set: { birthdayDigestSentMonth: monthKey } }
      );

      if (!reserved) {
        result.skipped++;
        continue;
      }

      try {
        await emailService.sendEmailOrThrow(
          buildDigestEmail(young.email as string, young.fullName, month, birthdays)
        );
        result.sent++;
      } catch (sendError) {
        await Young.updateOne(
          { _id: young._id },
          { $set: { birthdayDigestSentMonth: previousMonth } }
        );
        throw sendError;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      result.failed.push({ youngId, message });
      logger.error('Error enviando el resumen de cumpleaños', {
        context: 'BirthdayDigestService',
        method: 'sendMonthlyBirthdayDigest',
        youngId,
        error: message,
      });
    }
  }

  logger.info('Envío del resumen mensual de cumpleaños', {
    context: 'BirthdayDigestService',
    method: 'sendMonthlyBirthdayDigest',
    ...result,
    failed: result.failed.length,
  });

  return result;
};

/**
 * Envía el resumen con los cumpleaños reales de un mes (por defecto el actual)
 * a un solo correo, sin marcar nada: para revisar el diseño antes del envío.
 */
export const sendBirthdayDigestPreview = async (
  toEmail: string,
  toName: string,
  month?: number
): Promise<{ month: number; birthdays: number }> => {
  const now = getCurrentDateTimeColombia();
  const target = month ?? now.getMonth();
  // Un mes ya pasado se muestra con los días de la semana del año siguiente.
  const year = now.getFullYear() + (target < now.getMonth() ? 1 : 0);
  const birthdays = await getMonthBirthdays(year, target);

  if (birthdays.length > 0) {
    await emailService.sendEmailOrThrow(
      buildDigestEmail(toEmail, toName, target, birthdays)
    );
  }

  return { month: target + 1, birthdays: birthdays.length };
};
