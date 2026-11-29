import { STATUS_TO_CODE } from '@haajari/shared';

function escapeCsv(val) {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function buildMatrixRows({ workers, days, year, month, cellMap, byWorker }) {
  const mm = String(month).padStart(2, '0');
  return workers.map((w) => {
    const dayCodes = days.map((d) => {
      const dateStr = `${year}-${mm}-${String(d).padStart(2, '0')}`;
      const status = cellMap.get(`${w.id}:${dateStr}`);
      return status ? STATUS_TO_CODE[status] || '' : '';
    });
    const summary = byWorker.get(w.id) || { P: 0, A: 0, HF: 0, OT: 0, payableDays: 0 };
    return {
      workerName: w.name,
      workerId: w.id,
      profession: w.profession,
      dayCodes,
      summary,
    };
  });
}

export function exportMonthlyCSV({
  companyName,
  siteName,
  monthLabel,
  year,
  month,
  days,
  workers,
  cellMap,
  byWorker,
}) {
  const rows = buildMatrixRows({ workers, days, year, month, cellMap, byWorker });
  const lines = [
    [escapeCsv('Company'), escapeCsv(companyName), escapeCsv('Site'), escapeCsv(siteName), escapeCsv('Month'), escapeCsv(monthLabel)].join(','),
    [],
    ['Worker Name', 'Worker ID', 'Trade', ...days.map((d) => String(d)), 'P', 'A', 'HF', 'OT', 'Payable Days'].join(','),
  ];

  for (const r of rows) {
    lines.push(
      [
        escapeCsv(r.workerName),
        escapeCsv(r.workerId),
        escapeCsv(r.profession),
        ...r.dayCodes.map(escapeCsv),
        r.summary.P,
        r.summary.A,
        r.summary.HF,
        r.summary.OT,
        r.summary.payableDays,
      ].join(',')
    );
  }

  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const safeSite = siteName.replace(/[^a-z0-9]+/gi, '_').toLowerCase();
  downloadBlob(blob, `haajari_${safeSite}_${year}_${String(month).padStart(2, '0')}.csv`);
}

export function exportMonthlyExcel({
  companyName,
  siteName,
  monthLabel,
  year,
  month,
  days,
  workers,
  cellMap,
  byWorker,
}) {
  const rows = buildMatrixRows({ workers, days, year, month, cellMap, byWorker });
  const dayHeaders = days.map((d) => `<th>${d}</th>`).join('');
  const bodyRows = rows
    .map(
      (r) => `
      <tr>
        <td>${escapeHtml(r.workerName)}</td>
        <td>${escapeHtml(r.workerId)}</td>
        <td>${escapeHtml(r.profession)}</td>
        ${r.dayCodes.map((c) => `<td style="text-align:center;">${escapeHtml(c)}</td>`).join('')}
        <td style="text-align:center;">${r.summary.P}</td>
        <td style="text-align:center;">${r.summary.A}</td>
        <td style="text-align:center;">${r.summary.HF}</td>
        <td style="text-align:center;">${r.summary.OT}</td>
        <td style="text-align:center;font-weight:bold;">${r.summary.payableDays}</td>
      </tr>`
    )
    .join('');

  const html = `
  <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
    <head><meta charset="UTF-8"></head>
    <body>
      <h3>${escapeHtml(companyName)} — Monthly Haajari Register</h3>
      <p><strong>Site:</strong> ${escapeHtml(siteName)} | <strong>Month:</strong> ${escapeHtml(monthLabel)}</p>
      <table border="1" cellspacing="0" cellpadding="4">
        <thead>
          <tr style="background:#0F172A;color:#FFFFFF;">
            <th>Worker Name</th>
            <th>Worker ID</th>
            <th>Trade</th>
            ${dayHeaders}
            <th>P</th><th>A</th><th>HF</th><th>OT</th><th>Payable Days</th>
          </tr>
        </thead>
        <tbody>${bodyRows}</tbody>
      </table>
    </body>
  </html>`;

  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const safeSite = siteName.replace(/[^a-z0-9]+/gi, '_').toLowerCase();
  downloadBlob(blob, `haajari_${safeSite}_${year}_${String(month).padStart(2, '0')}.xls`);
}

export function exportMonthlyPDF({
  companyName,
  siteName,
  monthLabel,
  year,
  month,
  days,
  workers,
  cellMap,
  byWorker,
}) {
  const rows = buildMatrixRows({ workers, days, year, month, cellMap, byWorker });
  const win = window.open('', '_blank', 'width=1200,height=800');
  if (!win) return false;

  const dayHeaders = days.map((d) => `<th>${d}</th>`).join('');
  const bodyRows = rows
    .map(
      (r) => `
      <tr>
        <td style="text-align:left;font-weight:600;">${escapeHtml(r.workerName)}</td>
        <td>${escapeHtml(r.workerId)}</td>
        ${r.dayCodes.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}
        <td>${r.summary.P}</td>
        <td>${r.summary.A}</td>
        <td>${r.summary.HF}</td>
        <td>${r.summary.OT}</td>
        <td style="font-weight:700;">${r.summary.payableDays}</td>
      </tr>`
    )
    .join('');

  win.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>Monthly Haajari Register — ${escapeHtml(siteName)} (${escapeHtml(monthLabel)})</title>
        <style>
          @page { size: landscape; margin: 10mm; }
          body { font-family: Inter, Arial, sans-serif; color: #0F172A; font-size: 10px; }
          h1 { font-size: 16px; margin: 0 0 4px; }
          p { margin: 0 0 10px; color: #3F465C; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #CBD5E1; padding: 4px 3px; text-align: center; }
          th { background: #0F172A; color: #FFFFFF; font-size: 9px; }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(companyName)} — Monthly Haajari Register</h1>
        <p>Site: <strong>${escapeHtml(siteName)}</strong> | Month: <strong>${escapeHtml(monthLabel)}</strong></p>
        <table>
          <thead>
            <tr>
              <th style="text-align:left;">Worker</th>
              <th>ID</th>
              ${dayHeaders}
              <th>P</th><th>A</th><th>HF</th><th>OT</th><th>Payable</th>
            </tr>
          </thead>
          <tbody>${bodyRows}</tbody>
        </table>
      </body>
    </html>
  `);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 250);
  return true;
}
