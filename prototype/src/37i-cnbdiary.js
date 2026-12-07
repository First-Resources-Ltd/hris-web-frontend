/* ===== C&B Diary (Exception): payroll exceptions per employee and salary component (UAT 27 Nov 2026) =====
 * One row = one employee + one salary component + a period. "Not paid" leaves the component out of the payroll
 * (e.g. a foreign worker does not get I08 Biaya Lokasi or I58 Transport & Meal from Salary by Criteria);
 * "Fixed amount" pays that amount instead of the calculated one. BPJS and tax lines are components too:
 * D03 = no JHT, D08 = no JP, I56 = no JKK/JKM, D06 or I59 = no BPJS Kesehatan, D04 = no PPh 21.
 * The payroll applies it in 07b-paybase (cnbApply); the list is the C&B Diary of exceptions (Blueprint: C&B Diary). */
L('/cnb_exception',{ti:'C&B Diary (Exception)',su:'Payroll exceptions per employee and salary component: not paid, or a fixed amount, for a period. Applied by Monthly Salary.',add:'Add Exception',q:'Search employee or component...',btn:'Template|Upload',
 c:'Nik|Nama|Salary Component#kode_komponen_gaji|Nama Komponen Gaji|Exception#tipe|Amount#nominal|Start Date#tanggal_awal|End Date#tanggal_akhir|Reason#alasan|Created|Updated',
 f:'Employee*:emp>nik,nama|Salary Component*:ref=/komponen_gaji>kode_komponen_gaji,nama_komponen_gaji|Exception*#tipe:sel=Not paid,Fixed amount|Amount (Fixed amount)#nominal:money|Start Date*#tanggal_awal:date|End Date#tanggal_akhir:date|Reason#alasan'});
LIVE.add('/cnb_exception');
navAdd30('pay-set',I('C&B Diary (Exception)','/cnb_exception','PS','Salary'));
const _validate37i=validate;validate=function(route,vals,id){const E=_validate37i.apply(this,arguments);if(route!=='/cnb_exception')return E;
 if(vals.tipe==='Fixed amount'&&(vals.nominal===''||vals.nominal==null||isNaN(+vals.nominal)||+vals.nominal<0))E.nominal='Enter the amount (0 or more)';
 if(vals.tanggal_akhir&&vals.tanggal_awal&&vals.tanggal_akhir<vals.tanggal_awal)E.tanggal_akhir='End date is before the start date';
 if(vals.nik&&vals.kode_komponen_gaji&&vals.tanggal_awal&&(DB['/cnb_exception']||[]).some(r=>String(r.id)!==String(id)&&r.nik===vals.nik&&r.kode_komponen_gaji===vals.kode_komponen_gaji&&r.aktif!=='Inactive'&&
  r.tanggal_awal<=(vals.tanggal_akhir||'9999-12-31')&&(!r.tanggal_akhir||r.tanggal_akhir>=vals.tanggal_awal)))E.kode_komponen_gaji='This employee already has an exception for this component in this period';
 return E};
