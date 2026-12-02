jest.mock('../models/Young');
jest.mock('./emailService', () => ({
  emailService: {
    isConfigured: jest.fn().mockReturnValue(true),
    sendEmailOrThrow: jest.fn().mockResolvedValue(undefined),
  },
}));

import Young from '../models/Young';
import { emailService } from './emailService';
import { buildHtml, buildSubject, buildText } from './emailProviders/emailTemplates';
import {
  DIGEST_TIME_BUDGET_MS,
  sendBirthdayDigestPreview,
  sendMonthlyBirthdayDigest,
} from './birthdayDigestService';

const mockedYoung = Young as jest.Mocked<typeof Young>;
const mockedSend = emailService.sendEmailOrThrow as jest.Mock;
const mockedConfigured = emailService.isConfigured as jest.Mock;

const birthday = (fullName: string, iso: string) => ({
  fullName,
  birthday: new Date(`${iso}T00:00:00.000Z`),
  profileImage: null,
});

const recipient = (id: string) => ({
  _id: id,
  fullName: `Joven ${id}`,
  email: `${id}@example.com`,
  birthdayDigestSentMonth: '2026-11',
});

// La 1.ª consulta trae los cumpleañeros; la 2.ª, los destinatarios.
const mockQueries = (birthdays: unknown[], recipients: unknown[]) => {
  mockedYoung.find
    .mockReturnValueOnce({ select: jest.fn().mockResolvedValue(birthdays) } as any)
    .mockReturnValueOnce({ select: jest.fn().mockResolvedValue(recipients) } as any);
};

const december = [
  birthday('Zoe Díaz', '2001-12-20'),
  birthday('Ana Ruiz', '1999-12-01'),
  birthday('Luis Gómez', '2000-11-30'),
];

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date('2026-12-01T12:00:00.000Z'));
  jest.resetAllMocks();
  mockedConfigured.mockReturnValue(true);
  mockedSend.mockResolvedValue(undefined);
  mockedYoung.findOneAndUpdate.mockResolvedValue({} as any);
  mockedYoung.updateOne.mockResolvedValue({} as any);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('sendMonthlyBirthdayDigest', () => {
  it('no consulta nada si el email no está configurado', async () => {
    mockedConfigured.mockReturnValue(false);
    const result = await sendMonthlyBirthdayDigest();
    expect(result.sent).toBe(0);
    expect(mockedYoung.find).not.toHaveBeenCalled();
  });

  it('envía solo los cumpleaños del mes, ordenados por día', async () => {
    mockQueries(december, [recipient('y1')]);

    const result = await sendMonthlyBirthdayDigest();

    expect(result).toMatchObject({ month: '2026-12', birthdays: 2, sent: 1, remaining: 0 });
    const params = mockedSend.mock.calls[0][0];
    expect(params.digestMonthName).toBe('diciembre');
    expect(params.digestBirthdays.map((b: any) => [b.day, b.weekday, b.fullName])).toEqual([
      [1, 'martes', 'Ana Ruiz'],
      [20, 'domingo', 'Zoe Díaz'],
    ]);
  });

  it('filtra destinatarios de grupo 1, activos, con correo y sin envío este mes', async () => {
    mockQueries(december, []);
    await sendMonthlyBirthdayDigest();
    expect((mockedYoung.find.mock.calls as any[])[1][0]).toMatchObject({
      group: 1,
      deletedAt: null,
      isSpam: { $ne: true },
      email: { $nin: [null, ''] },
      birthdayDigestSentMonth: { $ne: '2026-12' },
    });
  });

  it('omite correos de relleno o solo con espacios y los cuenta en excluded', async () => {
    mockQueries(december, [
      recipient('y1'),
      { ...recipient('y2'), email: 'sinmail@mail.com' },
      { ...recipient('y3'), email: 'andrea@sinmail.com' },
      { ...recipient('y4'), email: 'sinespecificar@gmail.com' },
      { ...recipient('y5'), email: '   ' },
    ]);

    const result = await sendMonthlyBirthdayDigest();

    expect(result).toMatchObject({ sent: 1, excluded: 4, remaining: 0 });
    expect(mockedSend).toHaveBeenCalledTimes(1);
    expect(mockedSend.mock.calls[0][0].toEmail).toBe('y1@example.com');
    expect(mockedYoung.findOneAndUpdate).toHaveBeenCalledTimes(1);
  });

  it('no envía nada si el mes no tiene cumpleaños', async () => {
    mockQueries([birthday('Luis Gómez', '2000-11-30')], [recipient('y1')]);
    const result = await sendMonthlyBirthdayDigest();
    expect(result.birthdays).toBe(0);
    expect(mockedSend).not.toHaveBeenCalled();
  });

  it('salta a quien otra corrida ya reservó', async () => {
    mockQueries(december, [recipient('y1')]);
    mockedYoung.findOneAndUpdate.mockResolvedValue(null as any);
    const result = await sendMonthlyBirthdayDigest();
    expect(result).toMatchObject({ sent: 0, skipped: 1 });
    expect(mockedSend).not.toHaveBeenCalled();
  });

  it('si un envío falla revierte la reserva y sigue con los demás', async () => {
    mockQueries(december, [recipient('y1'), recipient('y2')]);
    mockedSend.mockRejectedValueOnce(new Error('SMTP'));

    const result = await sendMonthlyBirthdayDigest();

    expect(result.sent).toBe(1);
    expect(result.failed).toEqual([{ youngId: 'y1', message: 'SMTP' }]);
    expect(mockedYoung.updateOne).toHaveBeenCalledWith(
      { _id: 'y1' },
      { $set: { birthdayDigestSentMonth: '2026-11' } }
    );
  });

  it('al agotar el tiempo informa los pendientes', async () => {
    mockQueries(december, [recipient('y1'), recipient('y2'), recipient('y3')]);
    mockedSend.mockImplementation(async () => {
      jest.advanceTimersByTime(DIGEST_TIME_BUDGET_MS);
    });

    const result = await sendMonthlyBirthdayDigest();

    expect(result).toMatchObject({ sent: 1, remaining: 2 });
  });
});

describe('sendBirthdayDigestPreview', () => {
  it('envía a un solo correo sin marcar envíos', async () => {
    mockQueries(december, []);
    const result = await sendBirthdayDigestPreview('admin@example.com', 'Admin', 11);
    expect(result).toEqual({ month: 12, birthdays: 2 });
    expect(mockedSend).toHaveBeenCalledTimes(1);
    expect(mockedYoung.findOneAndUpdate).not.toHaveBeenCalled();
  });
});

describe('plantilla del resumen', () => {
  const params = {
    toEmail: 'a@example.com',
    toName: 'Ana Ruiz',
    message: '',
    type: 'birthday_digest' as const,
    digestMonthName: 'diciembre',
    digestBirthdays: [{ fullName: '<b>Zoe</b> Díaz', day: 20, weekday: 'domingo' }],
  };

  it('arma asunto, texto y HTML escapado', () => {
    expect(buildSubject(params)).toBe('Cumpleaños de diciembre en Jóvenes Modelia');
    expect(buildText(params)).toContain('- domingo 20: <b>Zoe</b> Díaz');
    expect(buildHtml(params)).toContain('&lt;b&gt;Zoe&lt;/b&gt; Díaz');
    expect(buildHtml(params)).not.toContain('<b>Zoe</b>');
  });
});
