import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { jsPDF } from 'jspdf';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOGO_CANDIDATES = [
  path.resolve(__dirname, '..', 'public', 'assets', 'novaarya-logo-hires.png'),
  path.resolve(__dirname, '..', 'public', 'assets', 'NOVAARYA CAPITAL LOGO.png'),
  path.resolve(__dirname, '..', 'public', 'assets', 'header-logo.png'),
];

let cachedLogoBase64 = null;

function getLogoDataUrl() {
  if (cachedLogoBase64 !== null) return cachedLogoBase64;
  for (const candidate of LOGO_CANDIDATES) {
    try {
      if (fs.existsSync(candidate)) {
        const bytes = fs.readFileSync(candidate);
        cachedLogoBase64 = `data:image/png;base64,${bytes.toString('base64')}`;
        return cachedLogoBase64;
      }
    } catch {
      // Try next logo candidate
    }
  }
  cachedLogoBase64 = '';
  return cachedLogoBase64;
}

function formatInr(amount) {
  const value = Number(amount || 0);
  return `Rs. ${value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatMonthLabel(ym) {
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym || '-';
  const [y, m] = ym.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, 1));
  return date.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatDateDisplay(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function drawCompanyHeader(doc, pageWidth, documentSubtitle) {
  // Deep navy corporate header banner
  doc.setFillColor(8, 32, 62);
  doc.rect(0, 0, pageWidth, 108, 'F');

  // Gold accent strip
  doc.setFillColor(217, 119, 6);
  doc.rect(0, 108, pageWidth, 4, 'F');

  // White badge holding the official Novaarya logo
  const logoData = getLogoDataUrl();
  if (logoData) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(36, 18, 96, 70, 6, 6, 'F');
    doc.addImage(logoData, 'PNG', 42, 22, 84, 62);
  }

  const textStartX = logoData ? 148 : 36;
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('NOVAARYA CAPITAL PRIVATE LIMITED', textStartX, 42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(226, 232, 240);
  doc.text(
    '815 SP Brundavan, 202, 2nd Floor, Secretariat Colony, Manikonda, Hyderabad, Telangana - 500089',
    textStartX,
    59
  );
  doc.text('Email: enquiry@novaaryacapital.com  |  Phone: +91 72077 70852 / +91 93983 66456', textStartX, 74);

  doc.setTextColor(251, 191, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(documentSubtitle, textStartX, 94);
}

/** Generate a Novaarya Capital branded monthly payslip PDF buffer. */
export function generatePayslipPdfBuffer({ payslip, employee }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;
  const monthLabel = formatMonthLabel(payslip.month);

  drawCompanyHeader(doc, pageWidth, `MONTHLY SALARY PAYSLIP - ${monthLabel.toUpperCase()}`);

  // Metadata Ribbon
  let y = 132;
  doc.setFillColor(244, 248, 252);
  doc.setDrawColor(210, 222, 236);
  doc.roundedRect(margin, y, contentWidth, 42, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(8, 32, 62);
  doc.text(`Payslip Ref: ${payslip.payslipNo || payslip.id}`, margin + 14, y + 17);
  doc.text(`Pay Period: ${monthLabel}`, margin + 230, y + 17);

  const statusText = payslip.status === 'Approved' ? 'APPROVED & PUBLISHED' : String(payslip.status || 'DRAFT').toUpperCase();
  doc.setTextColor(payslip.status === 'Approved' ? 4 : 180, payslip.status === 'Approved' ? 120 : 83, payslip.status === 'Approved' ? 87 : 9);
  doc.text(`Status: ${statusText}`, pageWidth - margin - 14, y + 17, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Generated On: ${formatDateDisplay(payslip.generatedAt)}`, margin + 14, y + 33);
  if (payslip.approvedAt) {
    doc.text(
      `Approved By: ${payslip.approvedBy || 'Super Admin'} (${formatDateDisplay(payslip.approvedAt)})`,
      margin + 230,
      y + 33
    );
  }

  // Employee Information Box
  y += 60;
  doc.setFillColor(8, 32, 62);
  doc.rect(margin, y, contentWidth, 24, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text('EMPLOYEE DETAILS', margin + 12, y + 16);

  y += 24;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(210, 222, 236);
  doc.rect(margin, y, contentWidth, 88, 'FD');

  const empName = payslip.employeeName || employee?.fullName || employee?.name || '-';
  const empId = payslip.employeeId || employee?.employeeId || '-';
  const dept = payslip.department || employee?.department || '-';
  const role = payslip.designation || employee?.designation || employee?.role || '-';
  const email = employee?.email || '-';
  const phone = employee?.phone || '-';
  const joining = formatDateDisplay(employee?.joiningDate);

  const infoRows = [
    ['Employee Name', empName, 'Employee ID', empId],
    ['Designation', role, 'Department', dept],
    ['Email', email, 'Phone / Joining', `${phone}  |  ${joining}`],
  ];

  infoRows.forEach(([l1, v1, l2, v2], idx) => {
    const rowY = y + 22 + idx * 26;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(100, 116, 139);
    doc.text(l1, margin + 12, rowY);
    doc.text(l2, margin + contentWidth / 2 + 8, rowY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(String(v1), margin + 102, rowY);
    doc.text(String(v2), margin + contentWidth / 2 + 94, rowY);
  });

  // Salary Breakdown Table
  y += 108;
  doc.setFillColor(8, 32, 62);
  doc.rect(margin, y, contentWidth, 26, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text('SALARY COMPONENT', margin + 14, y + 17);
  doc.text('TYPE', margin + 300, y + 17);
  doc.text('AMOUNT (INR)', pageWidth - margin - 14, y + 17, { align: 'right' });

  y += 26;
  const salaryRows = [
    ['Basic Salary', 'Earnings', formatInr(payslip.basicSalary)],
    ['Allowances (HRA / Conveyance / Special)', 'Earnings', formatInr(payslip.allowances)],
    ['Monthly Incentives & Bonuses', 'Earnings', formatInr(payslip.incentives)],
    ['Gross Monthly Earnings', 'Subtotal', formatInr(payslip.grossSalary)],
    ['Deductions (PF / Tax / Advances)', 'Deductions', `- ${formatInr(payslip.deductions)}`],
  ];

  salaryRows.forEach(([label, kind, amountText], idx) => {
    const isSubtotal = kind === 'Subtotal';
    const isDeduction = kind === 'Deductions';
    doc.setFillColor(isSubtotal ? 241 : idx % 2 === 0 ? 255 : 249, isSubtotal ? 246 : 252, isSubtotal ? 253 : 255);
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, y, contentWidth, 30, 'FD');

    doc.setFont('helvetica', isSubtotal ? 'bold' : 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(isDeduction ? 185 : 15, isDeduction ? 28 : 23, isDeduction ? 28 : 42);
    doc.text(label, margin + 14, y + 19);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(kind, margin + 300, y + 19);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.8);
    doc.setTextColor(isDeduction ? 185 : 8, isDeduction ? 28 : 32, isDeduction ? 28 : 62);
    doc.text(amountText, pageWidth - margin - 14, y + 19, { align: 'right' });
    y += 30;
  });

  // Net Salary Payable Highlight Box
  y += 14;
  doc.setFillColor(8, 32, 62);
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(1.5);
  doc.roundedRect(margin, y, contentWidth, 54, 8, 8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(251, 191, 36);
  doc.text('NET SALARY PAYABLE', margin + 18, y + 23);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(203, 213, 225);
  doc.text('Calculated automatically (Basic + Allowances + Incentives - Deductions)', margin + 18, y + 40);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(255, 255, 255);
  doc.text(formatInr(payslip.netSalary), pageWidth - margin - 18, y + 34, { align: 'right' });

  y += 74;
  if (payslip.notes) {
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(253, 230, 138);
    doc.setLineWidth(0.8);
    doc.roundedRect(margin, y, contentWidth, 42, 6, 6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(146, 64, 14);
    doc.text('Remarks / Notes:', margin + 12, y + 16);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(String(payslip.notes).slice(0, 110), margin + 12, y + 31);
    y += 58;
  }

  // Footer verification block
  const footerY = Math.max(y + 24, 740);
  doc.setDrawColor(210, 222, 236);
  doc.line(margin, footerY, pageWidth - margin, footerY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'This is an official system-generated salary statement from Novaarya Capital Private Limited Payroll System.',
    margin,
    footerY + 18
  );
  doc.text(
    'Authorized by Finance & Super Administration Desk, Hyderabad, Telangana.',
    margin,
    footerY + 31
  );

  return Buffer.from(doc.output('arraybuffer'));
}

/** Generate a monthly payroll expense summary PDF report for Super Admin. */
export function generateMonthlyReportPdfBuffer({ month, payslips }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;
  const monthLabel = month ? formatMonthLabel(month) : 'All Months';

  drawCompanyHeader(doc, pageWidth, `MONTHLY PAYROLL REPORT - ${monthLabel.toUpperCase()}`);

  const totalBasic = payslips.reduce((sum, p) => sum + Number(p.basicSalary || 0), 0);
  const totalAllowances = payslips.reduce((sum, p) => sum + Number(p.allowances || 0), 0);
  const totalIncentives = payslips.reduce((sum, p) => sum + Number(p.incentives || 0), 0);
  const totalDeductions = payslips.reduce((sum, p) => sum + Number(p.deductions || 0), 0);
  const totalNet = payslips.reduce((sum, p) => sum + Number(p.netSalary || 0), 0);

  let y = 132;
  doc.setFillColor(244, 248, 252);
  doc.setDrawColor(210, 222, 236);
  doc.roundedRect(margin, y, contentWidth, 56, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(8, 32, 62);
  doc.text(`Payslips Included: ${payslips.length}`, margin + 14, y + 21);
  doc.text(`Total Basic: ${formatInr(totalBasic)}`, margin + 170, y + 21);
  doc.text(`Total Net Payroll Expense: ${formatInr(totalNet)}`, pageWidth - margin - 14, y + 21, {
    align: 'right',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Allowances: ${formatInr(totalAllowances)}`, margin + 14, y + 41);
  doc.text(`Incentives: ${formatInr(totalIncentives)}`, margin + 170, y + 41);
  doc.text(`Deductions: ${formatInr(totalDeductions)}`, pageWidth - margin - 14, y + 41, {
    align: 'right',
  });

  y += 74;
  // Table header
  doc.setFillColor(8, 32, 62);
  doc.rect(margin, y, contentWidth, 24, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.3);
  doc.setTextColor(255, 255, 255);
  doc.text('EMP ID', margin + 8, y + 16);
  doc.text('EMPLOYEE', margin + 68, y + 16);
  doc.text('MONTH', margin + 188, y + 16);
  doc.text('GROSS', margin + 250, y + 16);
  doc.text('DED.', margin + 322, y + 16);
  doc.text('NET PAY', margin + 382, y + 16);
  doc.text('STATUS', pageWidth - margin - 8, y + 16, { align: 'right' });
  y += 24;

  if (payslips.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text('No payslips recorded for the selected period.', margin + 10, y + 24);
  } else {
    payslips.forEach((p, idx) => {
      if (y > 760) {
        doc.addPage();
        y = 48;
      }
      doc.setFillColor(idx % 2 === 0 ? 255 : 248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.rect(margin, y, contentWidth, 24, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(15, 23, 42);
      doc.text(String(p.employeeId || '-'), margin + 8, y + 15);
      doc.text(String(p.employeeName || '-').slice(0, 22), margin + 68, y + 15);
      doc.text(String(p.month || '-'), margin + 188, y + 15);
      doc.text(formatInr(p.grossSalary), margin + 250, y + 15);
      doc.text(formatInr(p.deductions), margin + 322, y + 15);
      doc.setFont('helvetica', 'bold');
      doc.text(formatInr(p.netSalary), margin + 382, y + 15);
      doc.text(String(p.status || 'Draft'), pageWidth - margin - 8, y + 15, { align: 'right' });
      y += 24;
    });
  }

  return Buffer.from(doc.output('arraybuffer'));
}
