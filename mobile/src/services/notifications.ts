import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

export const REMINDERS_CHANNEL_ID = 'agendamed-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export interface MedicationReminderInput {
  id: string;
  name: string;
  dosage?: string;
  frequency?: string;
  startTime?: string;
  times?: string[];
  active?: boolean;
}

export interface AppointmentReminderInput {
  id: string;
  specialty?: string;
  doctorName?: string;
  date: string;
  time?: string;
  location?: string;
  intensiveAlerts?: boolean;
  status?: string;
}

export async function ensureNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(REMINDERS_CHANNEL_ID, {
      name: 'Lembretes de Saúde',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#135E70',
      sound: 'default',
    });
  } catch (err) {
    console.warn('Falha ao configurar canal de notificação Android:', err);
  }
}

export async function getNotificationPermissionStatus(): Promise<'granted' | 'denied' | 'undetermined'> {
  try {
    const settings = await Notifications.getPermissionsAsync();
    if (settings.granted || settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
      return 'granted';
    }
    if (settings.canAskAgain === false) {
      return 'denied';
    }
    return 'undetermined';
  } catch {
    return 'undetermined';
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    await ensureNotificationChannel();
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted || existing.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
      return true;
    }
    const requested = await Notifications.requestPermissionsAsync();
    return Boolean(
      requested.granted || requested.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
    );
  } catch (err) {
    console.warn('Falha ao solicitar permissão de notificação:', err);
    return false;
  }
}

async function cancelByKind(kind: 'medication' | 'appointment'): Promise<void> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((item) => item.content?.data?.kind === kind)
        .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier))
    );
  } catch (err) {
    console.warn(`Falha ao cancelar notificações (${kind}):`, err);
  }
}

function resolveDailyTimes(med: MedicationReminderInput): string[] {
  if (med.frequency === 'sos' || med.startTime === '--:--') {
    return [];
  }
  if (Array.isArray(med.times) && med.times.length > 0) {
    return med.times.filter((t) => /^\d{2}:\d{2}$/.test(t));
  }

  const start = med.startTime && /^\d{2}:\d{2}$/.test(med.startTime) ? med.startTime : '';
  if (!start) return [];

  const [sh, sm] = start.split(':').map(Number);
  if (med.frequency === 'daily' || med.frequency === '1x') {
    return [start];
  }

  const intervalMap: Record<string, number> = {
    '12h': 12,
    '8h': 8,
    '6h': 6,
    '4h': 4,
    '2x': 12,
    '3x': 8,
    '4x': 6,
  };

  const interval = med.frequency ? intervalMap[med.frequency] : undefined;
  if (!interval) {
    return [start];
  }

  const times: string[] = [];
  const count = Math.floor(24 / interval);
  for (let i = 0; i < count; i++) {
    const hour = (sh + i * interval) % 24;
    times.push(`${hour.toString().padStart(2, '0')}:${sm.toString().padStart(2, '0')}`);
  }
  return Array.from(new Set(times));
}

export async function syncMedicationReminders(
  medications: MedicationReminderInput[],
  patientName?: string
): Promise<void> {
  const status = await getNotificationPermissionStatus();
  if (status !== 'granted') return;

  await ensureNotificationChannel();
  await cancelByKind('medication');

  for (const med of medications) {
    if (med.active === false) continue;
    const times = resolveDailyTimes(med);

    for (const time of times) {
      const [hourStr, minStr] = time.split(':');
      const hour = Number(hourStr);
      const minute = Number(minStr);
      if (Number.isNaN(hour) || Number.isNaN(minute)) continue;

      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `Hora do medicamento: ${med.name}`,
            body: [med.dosage, patientName].filter(Boolean).join(' • ') || 'Confirme a dose na Agenda.',
            sound: 'default',
            data: { kind: 'medication', medicationId: med.id, time },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour,
            minute,
            channelId: REMINDERS_CHANNEL_ID,
          },
        });
      } catch (err) {
        console.warn('Falha ao agendar lembrete de medicamento:', med.name, time, err);
      }
    }
  }
}

function advanceLabelToMs(label?: string): number {
  switch (label) {
    case '1h':
      return 1 * 60 * 60 * 1000;
    case '2h':
      return 2 * 60 * 60 * 1000;
    case '6h':
      return 6 * 60 * 60 * 1000;
    case '12h':
      return 12 * 60 * 60 * 1000;
    case '24h':
    default:
      return 24 * 60 * 60 * 1000;
  }
}

function parseAppointmentTimestamp(dateStr: string, timeStr?: string): number {
  const datePart = dateStr.split('T')[0];
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart) && timeStr && /^\d{2}:\d{2}$/.test(timeStr)) {
    const [y, m, d] = datePart.split('-').map(Number);
    const [hh, mm] = timeStr.split(':').map(Number);
    return new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
  }
  return new Date(dateStr).getTime();
}

export async function syncAppointmentReminders(
  appointments: AppointmentReminderInput[],
  options: {
    defaultAlertAdvance?: string;
    defaultIntensiveAlerts?: boolean;
    patientName?: string;
  } = {}
): Promise<void> {
  const status = await getNotificationPermissionStatus();
  if (status !== 'granted') return;

  await ensureNotificationChannel();
  await cancelByKind('appointment');

  const now = Date.now();
  const baseAdvanceMs = advanceLabelToMs(options.defaultAlertAdvance);

  for (const appt of appointments) {
    if (appt.status === 'cancelled' || appt.status === 'completed') continue;
    const apptTime = parseAppointmentTimestamp(appt.date, appt.time);
    if (Number.isNaN(apptTime) || apptTime <= now) continue;

    const isIntensive = appt.intensiveAlerts ?? options.defaultIntensiveAlerts ?? true;
    const offsetsMs = isIntensive
      ? Array.from(new Set([baseAdvanceMs, 2 * 60 * 60 * 1000, 30 * 60 * 1000]))
      : [baseAdvanceMs];

    for (const offsetMs of offsetsMs) {
      const triggerTime = apptTime - offsetMs;
      if (triggerTime <= now + 10_000) continue;

      const labelHours = Math.round(offsetMs / (60 * 60 * 1000));
      const whenText =
        offsetMs < 60 * 60 * 1000
          ? `em ${Math.round(offsetMs / 60000)} minutos`
          : labelHours === 1
            ? 'em 1 hora'
            : `em ${labelHours} horas`;

      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `Consulta ${whenText}: ${appt.specialty || 'Atendimento'}`,
            body:
              [appt.doctorName, appt.location, options.patientName].filter(Boolean).join(' • ') ||
              'Confira os detalhes na aba Consultas.',
            sound: 'default',
            data: { kind: 'appointment', appointmentId: appt.id, offsetMs },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(triggerTime),
            channelId: REMINDERS_CHANNEL_ID,
          },
        });
      } catch (err) {
        console.warn('Falha ao agendar lembrete de consulta:', appt.id, err);
      }
    }
  }
}

export async function scheduleTestNotification(): Promise<boolean> {
  const granted = await requestNotificationPermissions();
  if (!granted) return false;

  await ensureNotificationChannel();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Lembretes AgendaMed ativos',
      body: 'Você receberá avisos de doses e consultas neste aparelho.',
      sound: 'default',
      data: { kind: 'test' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
      channelId: REMINDERS_CHANNEL_ID,
    },
  });
  return true;
}

export async function cancelAllScheduledNotifications(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (err) {
    console.warn('Falha ao limpar notificações agendadas:', err);
  }
}
