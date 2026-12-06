import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { api } from './api';

export interface MedicalReportMetrics {
  adherencePercentage: number;
  totalScheduledDoses: number;
  takenDoses: number;
}

export interface MedicalReportData {
  metrics: MedicalReportMetrics;
  medications?: Array<{
    name: string;
    dosage: string;
    frequency: string;
    times?: string[];
    active?: boolean;
  }>;
  historyLogs?: Array<{
    date: string;
    time: string;
    medicationName: string;
    dosage: string;
    registeredBy?: string;
  }>;
}

function escapeHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDateBR(isoDate: string): string {
  if (!isoDate) return '-';
  const part = isoDate.split('T')[0];
  const [y, m, d] = part.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

function buildReportHtml(params: {
  patientName: string;
  startDate: string;
  endDate: string;
  periodDays: number;
  data: MedicalReportData;
}): string {
  const { patientName, startDate, endDate, periodDays, data } = params;
  const metrics = data.metrics || {
    adherencePercentage: 0,
    totalScheduledDoses: 0,
    takenDoses: 0,
  };

  const medsRows =
    (data.medications || []).length > 0
      ? (data.medications || [])
          .map(
            (m) => `
          <tr>
            <td><strong>${escapeHtml(m.name)}</strong></td>
            <td>${escapeHtml(m.dosage || '-')}</td>
            <td>${escapeHtml(m.frequency || '-')}</td>
            <td>${escapeHtml(m.times?.join(', ') || '-')}</td>
            <td>${m.active === false ? 'Inativo' : 'Ativo'}</td>
          </tr>`
          )
          .join('')
      : `<tr><td colspan="5" class="empty">Nenhum medicamento registrado no período.</td></tr>`;

  const logsRows =
    (data.historyLogs || []).length > 0
      ? (data.historyLogs || [])
          .slice(0, 30)
          .map(
            (log) => `
          <tr>
            <td>${escapeHtml(formatDateBR(log.date))}</td>
            <td>${escapeHtml(log.time || '-')}</td>
            <td>${escapeHtml(log.medicationName || '-')}</td>
            <td>${escapeHtml(log.dosage || '-')}</td>
            <td>${escapeHtml(log.registeredBy || 'Cuidador')}</td>
          </tr>`
          )
          .join('')
      : `<tr><td colspan="5" class="empty">Nenhum check-in registrado no período.</td></tr>`;

  const generatedAt = new Date().toLocaleDateString('pt-BR');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <style>
    @page { margin: 16mm 14mm; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0F172A;
      font-size: 11px;
      line-height: 1.45;
      margin: 0;
    }
    .header {
      background: #04273A;
      color: #FFFFFF;
      padding: 16px 20px;
      border-radius: 10px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .brand { font-size: 18px; font-weight: 800; letter-spacing: -0.3px; }
    .subtitle { font-size: 11px; color: #CBE6EB; margin-top: 2px; }
    .meta { text-align: right; font-size: 10px; color: #CBE6EB; }
    .patient-box {
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 10px 14px;
      margin-bottom: 14px;
      display: flex;
      justify-content: space-between;
    }
    .metrics {
      display: flex;
      gap: 10px;
      margin-bottom: 18px;
    }
    .metric-card {
      flex: 1;
      border-radius: 8px;
      padding: 10px;
      text-align: center;
      border: 1px solid #E2E8F0;
    }
    .metric-card.adherence { background: #F0F9FF; border-color: #BAE6FD; color: #0369A1; }
    .metric-card.scheduled { background: #EFF6FF; border-color: #BFDBFE; color: #1E40AF; }
    .metric-card.taken { background: #ECFDF5; border-color: #A7F3D0; color: #065F46; }
    .metric-label { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; }
    .metric-value { font-size: 20px; font-weight: 800; margin-top: 4px; }
    h2 {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      color: #475569;
      margin: 14px 0 6px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
    }
    th {
      background: #04273A;
      color: #FFFFFF;
      text-align: left;
      padding: 6px 8px;
      font-size: 10px;
      font-weight: 700;
    }
    td {
      border-bottom: 1px solid #E2E8F0;
      padding: 6px 8px;
      font-size: 10px;
    }
    tr:nth-child(even) td { background: #F8FAFC; }
    .empty { text-align: center; color: #64748B; padding: 12px; }
    .footer-notes {
      margin-top: 22px;
      border: 1px dashed #CBD5E1;
      border-radius: 8px;
      padding: 12px 14px;
      min-height: 60px;
      color: #64748B;
      font-size: 10px;
    }
    .signature {
      margin-top: 26px;
      text-align: right;
      font-size: 10px;
      color: #475569;
    }
    .sig-line {
      display: inline-block;
      width: 220px;
      border-top: 1px solid #94A3B8;
      padding-top: 4px;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">AgendaMed</div>
      <div class="subtitle">Relatório Clínico de Adesão Medicamentosa</div>
    </div>
    <div class="meta">
      <div>Emitido em ${escapeHtml(generatedAt)}</div>
      <div>Período: últimos ${escapeHtml(periodDays)} dias</div>
    </div>
  </div>

  <div class="patient-box">
    <div><strong>Paciente:</strong> ${escapeHtml(patientName)}</div>
    <div><strong>Intervalo:</strong> ${escapeHtml(formatDateBR(startDate))} a ${escapeHtml(formatDateBR(endDate))}</div>
  </div>

  <div class="metrics">
    <div class="metric-card adherence">
      <div class="metric-label">Adesão ao Tratamento</div>
      <div class="metric-value">${escapeHtml(metrics.adherencePercentage)}%</div>
    </div>
    <div class="metric-card scheduled">
      <div class="metric-label">Doses Previstas</div>
      <div class="metric-value">${escapeHtml(metrics.totalScheduledDoses)}</div>
    </div>
    <div class="metric-card taken">
      <div class="metric-label">Doses Tomadas</div>
      <div class="metric-value">${escapeHtml(metrics.takenDoses)}</div>
    </div>
  </div>

  <h2>Medicamentos em Prescrição</h2>
  <table>
    <thead>
      <tr>
        <th>Medicamento</th>
        <th>Dosagem</th>
        <th>Frequência</th>
        <th>Horários</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${medsRows}
    </tbody>
  </table>

  <h2>Histórico Diário de Registros (Últimos Check-ins)</h2>
  <table>
    <thead>
      <tr>
        <th>Data</th>
        <th>Hora</th>
        <th>Medicamento</th>
        <th>Dosagem</th>
        <th>Registrado por</th>
      </tr>
    </thead>
    <tbody>
      ${logsRows}
    </tbody>
  </table>

  <div class="footer-notes">
    <strong>Observações Clínicas / Anotações do Médico:</strong>
  </div>

  <div class="signature">
    <div class="sig-line">Assinatura / Carimbo Médico</div>
  </div>
</body>
</html>`;
}

export async function generateAndShareMedicalReportPdf(params: {
  patientId: string;
  patientName: string;
  periodDays: number;
}): Promise<void> {
  const { patientId, patientName, periodDays } = params;

  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - periodDays);

  const endDate = end.toISOString().split('T')[0];
  const startDate = start.toISOString().split('T')[0];

  const data: MedicalReportData = await api.get(
    `/api/patients/${patientId}/report-data?startDate=${startDate}&endDate=${endDate}`
  );

  const html = buildReportHtml({
    patientName,
    startDate,
    endDate,
    periodDays,
    data,
  });

  const { uri } = await Print.printToFileAsync({ html });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    try {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Relatório Médico - ${patientName}`,
        UTI: 'com.adobe.pdf',
      });
      return;
    } catch {
      // Fallback no Android/Expo Go quando o FileProvider restringe leitura do cache temporário
    }
  }

  await Print.printAsync({ html });
}
