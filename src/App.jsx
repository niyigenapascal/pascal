import { useCallback, useEffect, useMemo, useState } from 'react';
import api from './api.js';
import {
  ArrowDownLeft, ArrowUpRight, BadgeDollarSign, Banknote, Building2,
  CalendarDays, CarFront, Check, ClipboardList, Download, FileBarChart2,
  LayoutDashboard, LogOut, Menu, Pencil, Plus, Search, ShieldCheck, Trash2,
  UserRoundPlus, Users, X,
} from 'lucide-react';

const sections = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'departments', label: 'Departments', icon: Building2 },
  { id: 'salaries', label: 'Payroll', icon: Banknote },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
  { id: 'users', label: 'User access', icon: UserRoundPlus, adminOnly: true },
];

const currentMonth = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};

const money = (value) => new Intl.NumberFormat('en-RW', {
  style: 'currency',
  currency: 'RWF',
  maximumFractionDigits: 0,
}).format(Number(value || 0));

const displayDate = (value) => {
  if (!value) return '—';
  return new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

function Field({ label, children }) {
  return <label className="field-label"><span>{label}</span>{children}</label>;
}

function TextInput({ label, value, onChange, ...props }) {
  return <Field label={label}><input className="input-control" value={value ?? ''} onChange={onChange} {...props} /></Field>;
}

function SelectInput({ label, value, onChange, children, ...props }) {
  return <Field label={label}><select className="input-control" value={value ?? ''} onChange={onChange} {...props}>{children}</select></Field>;
}

function EmployeeForm({ initial, departments, onSubmit, onCancel, saving }) {
  const [values, setValues] = useState(() => initial || {
    employeeNumber: '', firstName: '', lastName: '', position: '', address: '',
    telephone: '', gender: '', hiredDate: '', departmentCode: '',
  });
  const change = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }));
  return (
    <form onSubmit={(event) => { event.preventDefault(); onSubmit(values); }} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Employee number" value={values.employeeNumber} onChange={change('employeeNumber')} required maxLength={30} disabled={Boolean(initial)} placeholder="e.g. SP-001" />
        <SelectInput label="Department" value={values.departmentCode} onChange={change('departmentCode')} required>
          <option value="">Select department</option>
          {departments.map((department) => <option key={department.departmentCode} value={department.departmentCode}>{department.departmentName}</option>)}
        </SelectInput>
        <TextInput label="First name" value={values.firstName} onChange={change('firstName')} required maxLength={80} />
        <TextInput label="Last name" value={values.lastName} onChange={change('lastName')} required maxLength={80} />
        <TextInput label="Position" value={values.position} onChange={change('position')} required maxLength={100} placeholder="e.g. Technician" />
        <TextInput label="Telephone" value={values.telephone} onChange={change('telephone')} required maxLength={30} placeholder="+250 ..." />
        <TextInput label="Address" value={values.address} onChange={change('address')} required maxLength={255} placeholder="District, sector" />
        <SelectInput label="Gender" value={values.gender} onChange={change('gender')} required>
          <option value="">Select gender</option><option>Female</option><option>Male</option><option>Other</option>
        </SelectInput>
        <TextInput label="Hired date" type="date" value={String(values.hiredDate || '').slice(0, 10)} onChange={change('hiredDate')} required />
      </div>
      <FormActions onCancel={onCancel} saving={saving} />
    </form>
  );
}

function DepartmentForm({ initial, onSubmit, onCancel, saving }) {
  const [values, setValues] = useState(() => initial || {
    departmentCode: '', departmentName: '', grossSalary: '', defaultDeduction: '',
  });
  const change = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }));
  return (
    <form onSubmit={(event) => { event.preventDefault(); onSubmit(values); }} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Department code" value={values.departmentCode} onChange={change('departmentCode')} required maxLength={10} disabled={Boolean(initial)} placeholder="e.g. CW" />
        <TextInput label="Department name" value={values.departmentName} onChange={change('departmentName')} required maxLength={100} />
        <TextInput label="Monthly gross salary (RWF)" type="number" min="0" step="1" value={values.grossSalary} onChange={change('grossSalary')} required />
        <TextInput label="Standard deduction (RWF)" type="number" min="0" step="1" value={values.defaultDeduction} onChange={change('defaultDeduction')} required />
      </div>
      <p className="text-xs leading-5 text-slate-500">The standard deduction is suggested when preparing a payroll record. Saved payslips keep their original amounts.</p>
      <FormActions onCancel={onCancel} saving={saving} />
    </form>
  );
}

function UserForm({ onSubmit, onCancel, saving }) {
  const [values, setValues] = useState({ username: '', password: '' });
  const change = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }));
  return (
    <form onSubmit={(event) => { event.preventDefault(); onSubmit(values); }} className="space-y-4">
      <TextInput label="Username" value={values.username} onChange={change('username')} required minLength={3} maxLength={30} pattern="[A-Za-z0-9._-]+" autoComplete="off" placeholder="e.g. payroll.staff" />
      <TextInput label="Temporary password" type="password" value={values.password} onChange={change('password')} required minLength={10} maxLength={128} autoComplete="new-password" />
      <p className="text-xs leading-5 text-slate-500">The new user signs in with these credentials. Share the temporary password securely and ask them to change it after signing in.</p>
      <FormActions onCancel={onCancel} saving={saving} />
    </form>
  );
}

function SalaryForm({ initial, employees, departments, onSubmit, onCancel, saving, selectedMonth }) {
  const [values, setValues] = useState(() => initial || {
    employeeNumber: '', month: selectedMonth, grossSalary: '', totalDeduction: '',
  });
  const selectedEmployee = employees.find((employee) => employee.employeeNumber === values.employeeNumber);
  const selectedDepartment = departments.find((department) => department.departmentCode === selectedEmployee?.departmentCode);
  const net = Math.max(0, Number(values.grossSalary || 0) - Number(values.totalDeduction || 0));
  const chooseEmployee = (event) => {
    const employeeNumber = event.target.value;
    const employee = employees.find((item) => item.employeeNumber === employeeNumber);
    const department = departments.find((item) => item.departmentCode === employee?.departmentCode);
    setValues((current) => ({
      ...current,
      employeeNumber,
      grossSalary: department ? String(department.grossSalary) : '',
      totalDeduction: department ? String(department.defaultDeduction) : '',
    }));
  };
  const change = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }));
  return (
    <form onSubmit={(event) => { event.preventDefault(); onSubmit(values); }} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectInput label="Employee" value={values.employeeNumber} onChange={chooseEmployee} required disabled={Boolean(initial)}>
          <option value="">Select employee</option>
          {employees.map((employee) => <option key={employee.employeeNumber} value={employee.employeeNumber}>{employee.firstName} {employee.lastName} · {employee.employeeNumber}</option>)}
        </SelectInput>
        <TextInput label="Payroll month" type="month" value={values.month} onChange={change('month')} required />
        <TextInput label="Gross salary (RWF)" type="number" min="0" step="1" value={values.grossSalary} onChange={change('grossSalary')} required />
        <TextInput label="Total deduction (RWF)" type="number" min="0" step="1" value={values.totalDeduction} onChange={change('totalDeduction')} required />
      </div>
      <div className="flex items-center justify-between rounded-xl bg-blue-50 px-4 py-3">
        <div><p className="text-xs font-medium text-slate-500">Net salary</p><p className="mt-1 text-lg font-bold text-ink">{money(net)}</p></div>
        <div className="text-right text-xs text-slate-500">{selectedDepartment?.departmentName || 'Choose an employee'}<br />Calculated automatically</div>
      </div>
      <FormActions onCancel={onCancel} saving={saving} />
    </form>
  );
}

function FormActions({ onCancel, saving }) {
  return <div className="flex justify-end gap-3 border-t border-slate-100 pt-4"><button type="button" className="button-secondary" onClick={onCancel}>Cancel</button><button type="submit" className="button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save record'}</button></div>;
}

function DataTable({ columns, rows, emptyTitle, emptyText, actions }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left">
        <thead><tr>{columns.map((column) => <th key={column.key} className="table-heading">{column.label}</th>)}{actions && <th className="table-heading text-right">Actions</th>}</tr></thead>
        <tbody>
          {rows.map((row) => <tr key={row.id} className="table-row">
            {columns.map((column) => <td key={column.key} className="table-cell">{column.render ? column.render(row) : row[column.key]}</td>)}
            {actions && <td className="table-cell"><div className="flex justify-end gap-1">{actions(row)}</div></td>}
          </tr>)}
          {!rows.length && <tr><td colSpan={columns.length + (actions ? 1 : 0)} className="py-16 text-center"><ClipboardList className="mx-auto mb-3 text-slate-300" size={30} /><p className="font-semibold text-ink">{emptyTitle}</p><p className="mt-1 text-sm text-slate-500">{emptyText}</p></td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function StatCard({ label, value, note, icon: Icon, tone }) {
  return <div className="panel-card flex items-start justify-between gap-3 p-5 sm:p-6"><div><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-[28px]">{value}</p><p className="mt-2 text-xs text-slate-500">{note}</p></div><div className={`rounded-xl p-3 ${tone}`}><Icon size={20} /></div></div>;
}

function BrandMark() {
  return <div className="flex items-center gap-3"><div className="brand-mark"><CarFront size={22} strokeWidth={2.2} /></div><div><p className="font-bold leading-5 text-ink">SmartPark</p><p className="text-[11px] font-medium tracking-wide text-slate-400">PEOPLE & PAYROLL</p></div></div>;
}

function Login({ onLogin, busy, error }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  return <div className="login-shell"><div className="login-card">
    <BrandMark /><p className="mt-8 text-sm font-semibold text-accent">SMARTPARK OPERATIONS</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Welcome back</h1><p className="mt-2 text-sm leading-6 text-slate-500">Sign in to manage your team and monthly payroll.</p>
    {error && <div className="alert-error mt-5">{error}</div>}
    <form className="mt-7 space-y-4" onSubmit={(event) => { event.preventDefault(); onLogin(username, password); }}>
      <TextInput label="Username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required />
      <TextInput label="Password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
      <button type="submit" className="button-primary mt-2 w-full justify-center py-3" disabled={busy}>{busy ? 'Signing in…' : 'Sign in securely'}</button>
    </form>
    <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400"><ShieldCheck size={14} /> Protected staff access</div>
  </div><p className="mt-6 text-center text-xs text-slate-400">SmartPark · Rubavu District, Rwanda</p></div>;
}

function SectionHeader({ title, subtitle, buttonLabel, onAdd }) {
  return <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-6"><div><h2 className="text-lg font-bold text-ink">{title}</h2><p className="mt-1 text-sm text-slate-500">{subtitle}</p></div><button className="button-primary self-start sm:self-auto" onClick={onAdd}><Plus size={16} />{buttonLabel}</button></div>;
}

function SearchBar({ value, onChange, placeholder }) {
  return <div className="px-5 py-4 sm:px-6"><div className="search-wrap"><Search size={16} className="text-slate-400" /><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label="Search records" /></div></div>;
}

function RowActions({ onEdit, onDelete }) {
  return <><button className="icon-button" onClick={onEdit} aria-label="Edit record" title="Edit"><Pencil size={15} /></button><button className="icon-button danger-hover" onClick={onDelete} aria-label="Delete record" title="Delete"><Trash2 size={15} /></button></>;
}

function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [currentUserId, setCurrentUserId] = useState(null);
  const [username, setUsername] = useState('');
  const [userRole, setUserRole] = useState('');
  const [page, setPage] = useState('dashboard');
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [salaries, setSalaries] = useState([]);
  const [userAccounts, setUserAccounts] = useState([]);
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [month, setMonth] = useState(currentMonth);
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [employeeResponse, departmentResponse, salaryResponse] = await Promise.all([
        api.get('/employees'), api.get('/departments'), api.get('/salaries'),
      ]);
      setEmployees(employeeResponse.data);
      setDepartments(departmentResponse.data);
      setSalaries(salaryResponse.data);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load payroll data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      const { data } = await api.get('/users');
      setUserAccounts(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load user accounts.');
    }
  }, []);

  useEffect(() => {
    api.get('/auth/me')
      .then(({ data }) => { setCurrentUserId(Number(data.userId)); setUsername(data.username); setUserRole(data.role); setAuthenticated(true); })
      .catch(() => setAuthenticated(false))
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => { if (authenticated) loadData(); }, [authenticated, loadData]);

  useEffect(() => {
    if (authenticated && userRole === 'admin') loadUsers();
  }, [authenticated, userRole, loadUsers]);

  useEffect(() => {
    if (!authenticated || page !== 'reports') return undefined;
    let active = true;
    setReportLoading(true);
    api.get('/reports/monthly', { params: { month } })
      .then(({ data }) => { if (active) setMonthlyReport(data); })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not generate the monthly report.');
      })
      .finally(() => { if (active) setReportLoading(false); });
    return () => { active = false; };
  }, [authenticated, page, month]);

  const currentSalaries = useMemo(() => salaries.filter((salary) => salary.month === month), [salaries, month]);
  const reportTotals = useMemo(() => currentSalaries.reduce((totals, salary) => ({
    grossSalary: totals.grossSalary + Number(salary.grossSalary),
    totalDeduction: totals.totalDeduction + Number(salary.totalDeduction),
    netSalary: totals.netSalary + Number(salary.netSalary),
  }), { grossSalary: 0, totalDeduction: 0, netSalary: 0 }), [currentSalaries]);

  const signIn = async (user, password) => {
    setLoginBusy(true);
    setLoginError('');
    try {
      const { data } = await api.post('/auth/login', { username: user, password });
      setCurrentUserId(Number(data.userId));
      setUsername(data.username);
      setUserRole(data.role);
      setAuthenticated(true);
    } catch (requestError) {
      setLoginError(requestError.response?.data?.message || 'Unable to sign in. Check that the server is running.');
    } finally {
      setLoginBusy(false);
    }
  };

  const signOut = async () => {
    try { await api.post('/auth/logout'); } finally { setAuthenticated(false); setCurrentUserId(null); setUsername(''); setUserRole(''); }
  };

  const saveRecord = async (values) => {
    setSaving(true);
    setError('');
    try {
      const { kind, record } = dialog;
      const collection = kind === 'employee' ? 'employees' : kind === 'department' ? 'departments' : kind === 'user' ? 'users' : 'salaries';
      const id = kind === 'employee' ? record?.employeeNumber : kind === 'department' ? record?.departmentCode : record?.salaryId;
      const url = `/${collection}${id ? `/${encodeURIComponent(id)}` : ''}`;
      await api.request({ method: id ? 'put' : 'post', url, data: values });
      setDialog(null);
      setNotice(kind === 'user' ? 'User account created successfully.' : `${kind === 'salary' ? 'Payroll' : kind[0].toUpperCase() + kind.slice(1)} record ${id ? 'updated' : 'created'} successfully.`);
      window.setTimeout(() => setNotice(''), 3500);
      if (kind === 'user') await loadUsers();
      else await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save this record.');
    } finally { setSaving(false); }
  };

  const deleteRecord = async (kind, record) => {
    const description = kind === 'user' ? `the user account "${record.username}"` : kind === 'employee'
      ? `${record.firstName} ${record.lastName}`
      : kind === 'department' ? record.departmentName : `${record.firstName} ${record.lastName}'s ${record.month} payroll`;
    if (!window.confirm(`Permanently delete ${description}?`)) return;
    const collection = kind === 'employee' ? 'employees' : kind === 'department' ? 'departments' : kind === 'user' ? 'users' : 'salaries';
    const id = kind === 'employee' ? record.employeeNumber : kind === 'department' ? record.departmentCode : kind === 'user' ? record.userId : record.salaryId;
    try {
      await api.delete(`/${collection}/${encodeURIComponent(id)}`);
      setNotice('Record deleted successfully.');
      window.setTimeout(() => setNotice(''), 3500);
      if (kind === 'user') await loadUsers();
      else await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to delete this record.');
    }
  };

  const filteredEmployees = employees.filter((employee) => (
    `${employee.employeeNumber} ${employee.firstName} ${employee.lastName} ${employee.position} ${employee.departmentName}`.toLowerCase().includes(search.toLowerCase())
  ));
  const filteredDepartments = departments.filter((department) => (
    `${department.departmentCode} ${department.departmentName}`.toLowerCase().includes(search.toLowerCase())
  ));
  const pageInfo = sections.find((section) => section.id === page) || sections[0];
  const visibleSections = sections.filter((section) => !section.adminOnly || userRole === 'admin');
  const reportRows = monthlyReport?.month === month ? monthlyReport.employees : [];
  const displayedReportTotals = monthlyReport?.month === month ? monthlyReport.totals : reportTotals;
  const greetingName = username ? username[0].toUpperCase() + username.slice(1) : 'Admin';

  if (checkingAuth) return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading SmartPark Payroll…</div>;
  if (!authenticated) return <Login onLogin={signIn} busy={loginBusy} error={loginError} />;

  const openNew = (kind) => setDialog({ kind, record: null });
  const openEdit = (kind, record) => setDialog({ kind, record });
  const exportCsv = () => {
    const lines = [
      ['Employee number', 'First name', 'Last name', 'Position', 'Department', 'Gross salary', 'Total deduction', 'Net salary'],
      ...reportRows.map((row) => [row.employeeNumber, row.firstName, row.lastName, row.position, row.departmentName, row.grossSalary, row.totalDeduction, row.netSalary]),
    ];
    const csv = lines.map((row) => row.map((cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.download = `smartpark-payroll-${month}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return <div className="app-shell">
    {mobileMenu && <button className="mobile-backdrop lg:hidden" aria-label="Close navigation" onClick={() => setMobileMenu(false)} />}
    <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
      <div className="px-6 pb-8 pt-7"><BrandMark /></div>
      <p className="nav-caption">WORKSPACE</p>
      <nav className="mt-3 space-y-1 px-3">
        {visibleSections.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => { setPage(id); setMobileMenu(false); setSearch(''); }} className={`nav-item ${page === id ? 'nav-item-active' : ''}`}><Icon size={18} strokeWidth={1.9} /><span>{label}</span>{page === id && <span className="nav-active-dot" />}</button>)}
      </nav>
      <div className="sidebar-bottom"><div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3"><div className="avatar">{greetingName[0]}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink">{greetingName}</p><p className="text-xs capitalize text-slate-400">{userRole || 'Staff'}</p></div><button onClick={signOut} title="Logout" aria-label="Logout" className="icon-button"><LogOut size={17} /></button></div></div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <button className="icon-button mr-2 lg:hidden" onClick={() => setMobileMenu(true)} aria-label="Open menu"><Menu size={20} /></button>
        <div className="min-w-0"><p className="hidden text-xs font-medium text-slate-400 sm:block">SmartPark / {pageInfo.label}</p><h1 className="truncate text-lg font-bold text-ink sm:mt-1 sm:text-xl">{pageInfo.label}</h1></div>
        <div className="ml-auto flex items-center gap-3"><div className="hidden items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-500 sm:flex"><CalendarDays size={15} />{new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</div><button onClick={signOut} className="button-secondary px-3 py-2 sm:hidden" aria-label="Logout"><LogOut size={16} /></button><div className="avatar avatar-small">{greetingName[0]}</div></div>
      </header>

      <div className="content-area">
        {error && <div className="alert-error mb-5 flex items-center justify-between gap-3"><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss error"><X size={16} /></button></div>}
        {notice && <div className="alert-success mb-5 flex items-center gap-2"><Check size={16} />{notice}</div>}
        {loading && <div className="mb-4 text-xs font-medium text-slate-400">Refreshing records…</div>}

        {page === 'dashboard' && <>
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm text-slate-500">Good to see you, {greetingName}.</p><h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">Here’s your payroll overview</h2><p className="mt-2 text-sm text-slate-500">Keep your people and payments in sync.</p></div><button className="button-primary self-start sm:self-auto" onClick={() => openNew('salary')}><Plus size={17} />Create payroll</button></div>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-sm font-semibold text-ink"><CalendarDays size={17} className="text-accent" />Monthly snapshot</div><input className="input-control month-control" type="month" value={month} onChange={(event) => setMonth(event.target.value)} /></div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Total employees" value={employees.length} note="Active employee records" icon={Users} tone="bg-blue-50 text-blue-600" /><StatCard label="Departments" value={departments.length} note="Across the organization" icon={Building2} tone="bg-violet-50 text-violet-600" /><StatCard label="Payroll records" value={currentSalaries.length} note={`For ${month}`} icon={ClipboardList} tone="bg-amber-50 text-amber-600" /><StatCard label="Net payroll" value={money(reportTotals.netSalary)} note="Total take-home pay" icon={BadgeDollarSign} tone="bg-emerald-50 text-emerald-600" /></div>
          <section className="panel-card mt-6"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6"><div><h3 className="font-bold text-ink">Recent payroll</h3><p className="mt-1 text-xs text-slate-500">Latest payments for {month}</p></div><button className="button-link" onClick={() => setPage('salaries')}>View all <ArrowUpRight size={14} /></button></div><DataTable columns={[
            { key: 'name', label: 'Employee', render: (row) => <div><p className="font-semibold text-ink">{row.firstName} {row.lastName}</p><p className="mt-1 text-xs text-slate-400">{row.employeeNumber}</p></div> },
            { key: 'departmentName', label: 'Department' }, { key: 'month', label: 'Month' }, { key: 'netSalary', label: 'Net salary', render: (row) => <span className="font-semibold text-ink">{money(row.netSalary)}</span> },
          ]} rows={currentSalaries.slice(0, 5).map((row) => ({ ...row, id: row.salaryId }))} emptyTitle="No payroll for this month" emptyText="Create a payroll record to see it here." /></section>
        </>}

        {page === 'employees' && <section className="panel-card"><SectionHeader title="Employee directory" subtitle={`${employees.length} employee${employees.length === 1 ? '' : 's'} on record`} buttonLabel="Add employee" onAdd={() => openNew('employee')} /><SearchBar value={search} onChange={setSearch} placeholder="Search name, ID, position…" /><DataTable columns={[
          { key: 'employee', label: 'Employee', render: (row) => <div className="flex items-center gap-3"><div className="avatar">{row.firstName[0]}{row.lastName[0]}</div><div><p className="font-semibold text-ink">{row.firstName} {row.lastName}</p><p className="mt-1 text-xs text-slate-400">{row.employeeNumber}</p></div></div> },
          { key: 'position', label: 'Position' }, { key: 'departmentName', label: 'Department' }, { key: 'telephone', label: 'Telephone' }, { key: 'hiredDate', label: 'Hired', render: (row) => displayDate(row.hiredDate) },
        ]} rows={filteredEmployees.map((row) => ({ ...row, id: row.employeeNumber }))} emptyTitle="No employees found" emptyText="Add an employee or adjust your search." actions={(row) => <RowActions onEdit={() => openEdit('employee', row)} onDelete={() => deleteRecord('employee', row)} />} /></section>}

        {page === 'departments' && <section className="panel-card"><SectionHeader title="Departments" subtitle="Manage salary bands and standard deductions" buttonLabel="Add department" onAdd={() => openNew('department')} /><SearchBar value={search} onChange={setSearch} placeholder="Search departments…" /><DataTable columns={[
          { key: 'department', label: 'Department', render: (row) => <div className="flex items-center gap-3"><div className="department-badge">{row.departmentCode.slice(0, 2)}</div><div><p className="font-semibold text-ink">{row.departmentName}</p><p className="mt-1 text-xs text-slate-400">{row.departmentCode}</p></div></div> },
          { key: 'employeeCount', label: 'Employees', render: (row) => <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{row.employeeCount}</span> },
          { key: 'grossSalary', label: 'Gross salary', render: (row) => money(row.grossSalary) }, { key: 'defaultDeduction', label: 'Standard deduction', render: (row) => money(row.defaultDeduction) }, { key: 'net', label: 'Net salary', render: (row) => <span className="font-semibold text-emerald-700">{money(row.grossSalary - row.defaultDeduction)}</span> },
        ]} rows={filteredDepartments.map((row) => ({ ...row, id: row.departmentCode }))} emptyTitle="No departments found" emptyText="Add a department to organize your employees." actions={(row) => <RowActions onEdit={() => openEdit('department', row)} onDelete={() => deleteRecord('department', row)} />} /></section>}

        {page === 'salaries' && <section className="panel-card"><SectionHeader title="Payroll records" subtitle={`${currentSalaries.length} payslip${currentSalaries.length === 1 ? '' : 's'} · ${month}`} buttonLabel="Create payroll" onAdd={() => openNew('salary')} /><div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6"><p className="text-sm text-slate-500">Review and manage monthly employee payments.</p><input className="input-control month-control" type="month" value={month} onChange={(event) => setMonth(event.target.value)} /></div><DataTable columns={[
          { key: 'employee', label: 'Employee', render: (row) => <div><p className="font-semibold text-ink">{row.firstName} {row.lastName}</p><p className="mt-1 text-xs text-slate-400">{row.employeeNumber} · {row.position}</p></div> },
          { key: 'departmentName', label: 'Department' }, { key: 'grossSalary', label: 'Gross', render: (row) => money(row.grossSalary) }, { key: 'totalDeduction', label: 'Deductions', render: (row) => <span className="text-rose-600">{money(row.totalDeduction)}</span> }, { key: 'netSalary', label: 'Net pay', render: (row) => <span className="font-bold text-emerald-700">{money(row.netSalary)}</span> },
        ]} rows={currentSalaries.map((row) => ({ ...row, id: row.salaryId }))} emptyTitle="No payroll records yet" emptyText="Create this month’s payroll for your employees." actions={(row) => <RowActions onEdit={() => openEdit('salary', row)} onDelete={() => deleteRecord('salary', row)} />} /><div className="flex flex-wrap justify-end gap-5 border-t border-slate-100 px-5 py-4 text-sm sm:px-6"><span className="text-slate-500">Gross <b className="ml-1 text-ink">{money(reportTotals.grossSalary)}</b></span><span className="text-slate-500">Deductions <b className="ml-1 text-rose-600">{money(reportTotals.totalDeduction)}</b></span><span className="font-semibold text-ink">Net total <b className="ml-1 text-emerald-700">{money(reportTotals.netSalary)}</b></span></div></section>}

        {page === 'reports' && <section className="space-y-5">{reportLoading && <p className="text-xs font-medium text-slate-400">Generating report…</p>}<div className="panel-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:px-6"><div><p className="text-sm font-semibold text-accent">PAYROLL REPORT</p><h2 className="mt-1 text-xl font-bold text-ink">Monthly employee payroll</h2><p className="mt-1 text-sm text-slate-500">Employee, position, department and net salary breakdown.</p></div><div className="flex flex-wrap items-center gap-2"><input className="input-control month-control" type="month" value={month} onChange={(event) => setMonth(event.target.value)} /><button className="button-secondary" onClick={exportCsv}><Download size={16} />Export CSV</button><button className="button-primary" onClick={() => window.print()}><FileBarChart2 size={16} />Print report</button></div></div>
          <div className="grid gap-4 sm:grid-cols-3"><StatCard label="Gross payroll" value={money(displayedReportTotals.grossSalary)} note={`${reportRows.length} employee records`} icon={ArrowUpRight} tone="bg-blue-50 text-blue-600" /><StatCard label="Total deductions" value={money(displayedReportTotals.totalDeduction)} note={`For ${month}`} icon={ArrowDownLeft} tone="bg-rose-50 text-rose-600" /><StatCard label="Net payroll" value={money(displayedReportTotals.netSalary)} note="Total take-home pay" icon={BadgeDollarSign} tone="bg-emerald-50 text-emerald-600" /></div>
          <div className="panel-card print-report"><div className="border-b border-slate-100 px-5 py-5 sm:px-6"><div className="flex items-center justify-between"><div><div className="flex items-center gap-2"><CarFront size={18} className="text-accent" /><span className="font-bold text-ink">SmartPark</span></div><h3 className="mt-3 font-bold text-ink">Payroll register · {month}</h3><p className="mt-1 text-xs text-slate-500">Rubavu District, Western Province, Rwanda</p></div><div className="hidden text-right text-xs text-slate-500 sm:block">Generated {new Date().toLocaleDateString('en-GB')}</div></div></div><DataTable columns={[
            { key: 'employeeNumber', label: 'Employee no.' }, { key: 'name', label: 'Employee name', render: (row) => `${row.firstName} ${row.lastName}` }, { key: 'position', label: 'Position' }, { key: 'departmentName', label: 'Department' }, { key: 'netSalary', label: 'Net salary', render: (row) => <span className="font-semibold text-ink">{money(row.netSalary)}</span> },
          ]} rows={reportRows.map((row) => ({ ...row, id: row.salaryId }))} emptyTitle="No report data for this month" emptyText="Create payroll records to generate the monthly report." /><div className="flex justify-end border-t border-slate-100 px-5 py-4 text-sm font-bold text-ink sm:px-6">Total net salary: <span className="ml-2 text-emerald-700">{money(displayedReportTotals.netSalary)}</span></div></div>
        </section>}

        {page === 'users' && userRole === 'admin' && <section className="panel-card">
          <SectionHeader title="User access" subtitle={`${userAccounts.length} account${userAccounts.length === 1 ? '' : 's'} · create individual staff logins`} buttonLabel="Add user" onAdd={() => openNew('user')} />
          <DataTable columns={[
            { key: 'username', label: 'Username', render: (row) => <div className="flex items-center gap-3"><div className="avatar">{row.username[0].toUpperCase()}</div><span className="font-semibold text-ink">{row.username}</span></div> },
            { key: 'role', label: 'Access level', render: (row) => <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${row.role === 'admin' ? 'bg-violet-50 text-violet-700' : 'bg-blue-50 text-blue-700'}`}>{row.role === 'admin' ? 'Administrator' : 'Staff'}</span> },
            { key: 'createdAt', label: 'Created', render: (row) => displayDate(row.createdAt) },
          ]} rows={userAccounts.map((account) => ({ ...account, id: account.userId }))} emptyTitle="No user accounts found" emptyText="Create an account so another person can sign in." actions={(row) => row.userId === currentUserId ? <span className="px-2 text-xs text-slate-400">Current account</span> : <button className="icon-button danger-hover" onClick={() => deleteRecord('user', row)} aria-label={`Delete ${row.username}`} title="Delete account"><Trash2 size={15} /></button>} />
        </section>}
      </div>
    </main>

    {dialog && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setDialog(null); }}><div className="modal-card">
      <div className="flex items-start justify-between border-b border-slate-100 px-5 py-5 sm:px-6"><div><h2 className="text-lg font-bold capitalize text-ink">{dialog.record ? 'Edit' : 'Add'} {dialog.kind === 'salary' ? 'payroll' : dialog.kind}</h2><p className="mt-1 text-sm text-slate-500">{dialog.kind === 'salary' ? 'Review amounts and calculate take-home pay.' : `Enter the ${dialog.kind} details below.`}</p></div><button className="icon-button" onClick={() => setDialog(null)} aria-label="Close dialog" disabled={saving}><X size={19} /></button></div>
      <div className="p-5 sm:p-6">
        {dialog.kind === 'employee' && <EmployeeForm key={`${dialog.kind}-${dialog.record?.employeeNumber || 'new'}`} initial={dialog.record} departments={departments} onSubmit={saveRecord} onCancel={() => setDialog(null)} saving={saving} />}
        {dialog.kind === 'department' && <DepartmentForm key={`${dialog.kind}-${dialog.record?.departmentCode || 'new'}`} initial={dialog.record} onSubmit={saveRecord} onCancel={() => setDialog(null)} saving={saving} />}
        {dialog.kind === 'user' && <UserForm onSubmit={saveRecord} onCancel={() => setDialog(null)} saving={saving} />}
        {dialog.kind === 'salary' && <SalaryForm key={`${dialog.kind}-${dialog.record?.salaryId || 'new'}`} initial={dialog.record} employees={employees} departments={departments} selectedMonth={month} onSubmit={saveRecord} onCancel={() => setDialog(null)} saving={saving} />}
      </div>
    </div></div>}
  </div>;
}

export default App;