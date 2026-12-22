import { isSuperAdminSession } from './payrollStore.mjs';
import { generateMonthlyReportPdfBuffer, generatePayslipPdfBuffer } from './pdf.mjs';

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildPayrollCsv(payslips) {
  const header = [
    'Payslip No',
    'Employee ID',
    'Employee Name',
    'Department',
    'Designation',
    'Salary Month',
    'Basic Salary (INR)',
    'Allowances (INR)',
    'Incentives (INR)',
    'Gross Salary (INR)',
    'Deductions (INR)',
    'Net Salary (INR)',
    'Status',
    'Approved By',
    'Approved At',
  ];

  const rows = payslips.map((p) =>
    [
      p.payslipNo || p.id,
      p.employeeId,
      p.employeeName,
      p.department,
      p.designation,
      p.month,
      p.basicSalary,
      p.allowances,
      p.incentives,
      p.grossSalary,
      p.deductions,
      p.netSalary,
      p.status,
      p.approvedBy || '',
      p.approvedAt || '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return `${header.join(',')}\r\n${rows.join('\r\n')}`;
}

/**
 * Shared handler for Super Admin & Employee Payroll API endpoints.
 * Returns null when the route does not belong to payroll endpoints.
 */
export async function handlePayrollApi({
  method,
  pathname,
  searchParams,
  readJsonBody,
  employee,
  store,
}) {
  const isSuperAdminRoute = pathname.startsWith('/api/super-admin/');
  const isEmployeeRoute = pathname.startsWith('/api/employee/');
  const isPayslipDownloadRoute = /^\/api\/payroll\/payslips\/([^/]+)\/pdf$/.test(pathname);

  if (!isSuperAdminRoute && !isEmployeeRoute && !isPayslipDownloadRoute) {
    return null;
  }

  if (!employee) {
    return { status: 401, json: { error: 'Unauthorized access. Please log in.' } };
  }

  if (isSuperAdminRoute && !isSuperAdminSession(employee)) {
    return {
      status: 403,
      json: { error: 'Access denied. Only authorized Super Admin accounts can access this section.' },
    };
  }

  // ---- SUPER ADMIN ROUTES ----
  if (method === 'GET' && pathname === '/api/super-admin/overview') {
    const overview = await store.getSuperAdminOverview();
    return { status: 200, json: overview };
  }

  if (method === 'POST' && pathname === '/api/super-admin/employees') {
    const body = await readJsonBody();
    const res = await store.createEmployee(body, employee);
    if (res.error) return { status: res.status || 400, json: { error: res.error } };
    return { status: 201, json: res };
  }

  const empMatch = pathname.match(/^\/api\/super-admin\/employees\/([^/]+)$/);
  if (method === 'PATCH' && empMatch) {
    const body = await readJsonBody();
    const targetId = decodeURIComponent(empMatch[1]);
    const res = await store.updateEmployee(targetId, body, employee);
    if (res.error) return { status: res.status || 400, json: { error: res.error } };
    return { status: 200, json: res };
  }

  if (method === 'POST' && pathname === '/api/super-admin/incentives') {
    const body = await readJsonBody();
    const res = await store.addIncentive(body, employee);
    if (res.error) return { status: res.status || 400, json: { error: res.error } };
    return { status: 201, json: res };
  }

  const incMatch = pathname.match(/^\/api\/super-admin\/incentives\/([^/]+)\/status$/);
  if (method === 'PATCH' && incMatch) {
    const body = await readJsonBody();
    const id = decodeURIComponent(incMatch[1]);
    const res = await store.updateIncentiveStatus(id, String(body.status || '').trim(), employee);
    if (res.error) return { status: res.status || 400, json: { error: res.error } };
    return { status: 200, json: res };
  }

  if (method === 'POST' && pathname === '/api/super-admin/attendance') {
    const body = await readJsonBody();
    const res = await store.logAttendance(body, employee);
    if (res.error) return { status: res.status || 400, json: { error: res.error } };
    return { status: 201, json: res };
  }

  if (method === 'POST' && pathname === '/api/super-admin/payslips') {
    const body = await readJsonBody();
    const res = await store.generatePayslip(body, employee);
    if (res.error) return { status: res.status || 400, json: { error: res.error } };
    return { status: 201, json: res };
  }

  const payMatch = pathname.match(/^\/api\/super-admin\/payslips\/([^/]+)\/status$/);
  if (method === 'PATCH' && payMatch) {
    const body = await readJsonBody();
    const id = decodeURIComponent(payMatch[1]);
    const res = await store.updatePayslipStatus(id, String(body.status || '').trim(), employee);
    if (res.error) return { status: res.status || 400, json: { error: res.error } };
    return { status: 200, json: res };
  }

  if (method === 'GET' && pathname === '/api/super-admin/reports/payroll') {
    const month = String(searchParams.get('month') || '').trim();
    const format = String(searchParams.get('format') || 'pdf').trim().toLowerCase();
    const reportData = await store.getMonthlyPayrollReportData(month);
    const suffix = reportData.month || 'all-months';

    if (format === 'csv') {
      const csvText = buildPayrollCsv(reportData.payslips);
      return {
        status: 200,
        binary: Buffer.from(csvText, 'utf8'),
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="Novaarya-Payroll-Report-${suffix}.csv"`,
          'Cache-Control': 'private, no-store',
        },
      };
    }

    const pdfBuf = generateMonthlyReportPdfBuffer(reportData);
    return {
      status: 200,
      binary: pdfBuf,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Novaarya-Payroll-Report-${suffix}.pdf"`,
        'Cache-Control': 'private, no-store',
      },
    };
  }

  // ---- EMPLOYEE SELF-SERVICE ROUTES (STRICTLY SELF-SCOPED) ----
  if (method === 'GET' && pathname === '/api/employee/me') {
    const res = await store.getEmployeePortalData(employee.employeeId);
    if (res.error) return { status: res.status || 404, json: { error: res.error } };
    return { status: 200, json: res };
  }

  if (method === 'POST' && pathname === '/api/employee/notifications/read') {
    const res = await store.markNotificationsRead(employee.employeeId);
    return { status: 200, json: res };
  }

  if (method === 'POST' && pathname === '/api/employee/attendance/check-in') {
    const body = await readJsonBody().catch(() => ({}));
    const istNow = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
    const todayDate = istNow.toISOString().slice(0, 10);
    const checkInTime = istNow.toISOString().slice(11, 16);
    const res = await store.logAttendance(
      {
        employeeId: employee.employeeId,
        date: todayDate,
        status: 'Present',
        checkIn: checkInTime,
        checkOut: '',
        notes: String(body.notes || 'Self Check-In').trim(),
      },
      employee
    );
    if (res.error) return { status: res.status || 400, json: { error: res.error } };
    return { status: 201, json: res };
  }

  // ---- SECURED PAYSLIP PDF DOWNLOAD ----
  const pdfMatch = pathname.match(/^\/api\/payroll\/payslips\/([^/]+)\/pdf$/);
  if (method === 'GET' && pdfMatch) {
    const payslipId = decodeURIComponent(pdfMatch[1]);
    const res = await store.getPayslipForDownload(payslipId, employee);
    if (res.error) return { status: res.status || 403, json: { error: res.error } };

    const pdfBuf = generatePayslipPdfBuffer({
      payslip: res.payslip,
      employee: res.employee,
    });
    const fileName = `Novaarya-Payslip-${res.payslip.employeeId}-${res.payslip.month}.pdf`;
    return {
      status: 200,
      binary: pdfBuf,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'private, no-store',
      },
    };
  }

  return { status: 404, json: { error: 'Payroll endpoint not found.' } };
}
