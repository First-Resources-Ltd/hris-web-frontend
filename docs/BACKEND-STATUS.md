# Backend status (2 December 2026, afternoon)

Port 3200 runs with the backend: every screen reads and saves through the server, and payroll is calculated on the
server. Nothing is pushed. Code: backend `hris-backend` (branch `feat/hris-backend`), screens `prototype/server/39-48-*.js`
built into `dist-server/hris.js`. Start: `Mulai HRIS Server Lokal.cmd`. A screen update only needs Ctrl+F5.

## Data of port 3200

`hris_local` holds the final October data with the masters and settings of `hris_backup_01-12-2026.json`; November is
empty. October payroll gives 531 of 531 the same results as port 3100 (PPh 21 Rp2.718.094.594; the 529 of Blue plus the
two advisors of J37 and J38). The data was reset to this state on 2 December at the user's request; the state before is
kept in `hris-tools/data-backup-3200-20261202-1448.sql` (real data: never share it).

## Tested

- 132 backend tests pass (fictional data).
- Screens on a separate test database: payroll (Generate, Post, Transfer, Payment and cancels), THR, PPh21 Final, New
  Employee (form and upload), PCN, termination, SK, salary template and criteria, policies, tax and BPJS records,
  Personal Data Center changes, leave, attendance, loans, severance, medical, personal data change, recruitment,
  Accommodation & Transport, user manager, audit, rights of a limited user.
- Report files for October compared with port 3100, all cells: Upah, Non Upah, BPJS TK, Astek, BPJS Kesehatan,
  Jamsostek, Loan Monthly, PPh Rekap, e-Bupot BPMP and A1 are the same; severance 15 of 15 the same.
- Load test with 5,232 fictional employees: Generate 112 s, Post 126 s, Transfer 11 s, Payment 3 s (in parts of 200).

## Rules decided by the user on 2 December

- A record that was never approved may be deleted (it leaves every list; the audit keeps it).
- An identity card number used by another employee is a warning; only a blacklisted candidate stops it. Rehire without
  the former employee is allowed.
- Violations, awards, salary by schedule and leave may be added for a date on or before the resign date.
- Transaction lists open on "To process" (In Progress and Approved, whatever the date).
- Medical limits follow the master Medical Plafon (port 3100 used fixed amounts).
- The monthly salary is transferred and paid in two parts: Upah (default date the 25th) and Non Upah (default the 1st of
  the next month). Non Upah is the income of the salary components of the type Non Upah; every deduction is taken from
  Upah. The Upah transfer closes the month (no Generate, Unpost or Ungenerate). THR stays one part.
- A fully posted month only generates the Employee IDs that are typed; Ungenerate all only takes Processed results.
- Report Salary Payment (Payroll Reports) lists the confirmed payments per part, with the company account of the master
  Company (Company Bank, Company Account No, Company Account Name).
- e-Bupot A1 follows the note "Keterangan A1 Coretax": amounts by the PPh Component (1721-A1) of each salary component,
  FullYear / PartialYear / Annualized (death or change of citizenship), "Pemberi Kerja Selanjutnya" Yes for a KPP move.

## Not done yet

- Reports read the posted payroll of a year in the browser: about 23 s for 5,000 employees. Next step: totals of the
  reports calculated on the server.
- Paging on the server is done for transaction lists, payroll results and the audit; employees, masters and module lists
  are still read whole (fast for about 650 employees).
- Attachments have an API but no screen. C&B Approval and Onboarding use the general module screen.
- Installer for IT (empty database with the legal masters, fixed legal settings, new keys), removal of the foreign
  workers' names from the code and its history, and replacement of the inline handlers: after the user's UAT.
