/* ===== Payroll base: BPJS wage base and PPh 21 taxable components (UAT 27 Nov 2026, from the real Jan–Oct 2026 payroll) =====
 * The real payroll pays BPJS on the paid basic salary (plus any component marked "BPJS base = Yes"), not on the whole gross:
 * Kesehatan 4% + 1% on the monthly (not prorated) salary up to the template's maximum wage; JKK + JKM on the base; JHT on the base; JP on the base up to the JP wage cap, until the pension age (template, 59). Each employee uses the BPJS TK
 * and Kesehatan template mapped to them (Employee BPJS), else the first active template.
 * PPh 21 bruto = income components marked "PPh 21 = Taxable" (default) − deductions marked "Reduces taxable income"
 * + BPJS Kesehatan company + JKK + JKM. Non-taxable components (e.g. Biaya Medical Claim, B. Perjalanan Cuti) are still paid.
 * This wraps the base calculation (07-payroll), so proration (15, 30), the final month (28) and gross-up (33) build on it. */
const compK=code=>code?refFind('/komponen_gaji',code):null;
const isTaxable=code=>{const k=compK(code);return !k||k.pph21!=='Not taxable'};
const isBpjsBase=code=>{const k=compK(code);return !!k&&k.bpjs_base==='Yes'};
const reducesTax=code=>{const k=compK(code);return !!k&&k.iod==='Deduction'&&k.pph21==='Reduces taxable income'};
const tplAt=(route,code)=>{const A=actv(route);return (code&&A.find(t=>t.kode===code))||A[0]||null};
const memberAt=(m,p)=>!m||((!m.membership_date||m.membership_date<=perEnd(p))&&(!m.end_of_membership||m.end_of_membership>=perStart(p)));
function bpjsTplOf(e){const tk=(DB['/employee_bpjs_tk']||[]).find(x=>x.nik===e.nik)||{},ks=(DB['/employee_bpjs_kesehatan']||[]).find(x=>x.nik===e.nik)||{};
 return {tk:tplAt('/bpjs_tk',tk.mapped_bpjs_tk),kes:tplAt('/bpjs_kesehatan',ks.mapped_bpjs_kesehatan_template),tkMember:tk.membership!=='Inactive',kesMember:ks.membership!=='Inactive',tkRow:tk,kesRow:ks}}
function umrOf(e,p){const l=refFind('/lokasi',e.kode_lokasi_payroll)||{},city=l.kode_kota||'';const R=(DB['/umr']||[]).filter(u=>u.aktif!=='Inactive'&&u.kode_kota===city&&(!u.start_date||u.start_date<=perEnd(p))).sort((a,b)=>String(b.start_date).localeCompare(String(a.start_date)));return R.length?+R[0].upah||0:0}
/* C&B Diary (Exception, 37i): the exceptions of an employee that cover the period */
const cnbEx=(nik,p)=>(DB['/cnb_exception']||[]).filter(r=>r.nik===nik&&r.aktif!=='Inactive'&&r.tanggal_awal&&r.tanggal_awal<=perEnd(p)&&(!r.tanggal_akhir||r.tanggal_akhir>=perStart(p)));
function cnbApply(e,p,x){const EX=cnbEx(e.nik,p);if(!EX.length)return {};const flag={};
 EX.forEach(r=>{const code=r.kode_komponen_gaji,k=compK(code)||{},sgn=k.iod==='Deduction'?-1:1;
  if(['D03','D08','I56','D06','I59','D04'].includes(code)){flag[code]=r.tipe==='Not paid'?0:+r.nominal||0;return}
  if(code==='I01'){x.basic=r.tipe==='Not paid'?0:+r.nominal||0;return}
  x.comp=(x.comp||[]).filter(c=>c[2]!==code);if(r.tipe==='Fixed amount'&&+r.nominal)x.comp.push([k.nama||code,sgn*+r.nominal,code])});
 x.allow=x.comp.filter(c=>c[1]>0).reduce((a,c)=>a+c[1],0);x.ded=-x.comp.filter(c=>c[1]<0).reduce((a,c)=>a+c[1],0);x.gross=(+x.basic||0)+x.allow;x.cnb=EX.map(r=>r.kode_komponen_gaji+' '+r.tipe);return flag}
const _calcPay07b=calcPay;calcPay=function(e,p){const x=_calcPay07b(e,p);try{const XF=cnbApply(e,p,x);
 const T=bpjsTplOf(e),tk=T.tk||{jht_p:3.7,jht_tk:2,jp_p:2,jp_tk:1,jkk:.24,jk:.3,maks_gaji_jp:11086300},kes=T.kes||{perusahaan:4,karyawan:1,premi_maks:12000000};
 const pos=(x.comp||[]).filter(c=>+c[1]>0),neg=(x.comp||[]).filter(c=>+c[1]<0);
 const extra=pos.filter(c=>isBpjsBase(c[2])).reduce((a,c)=>a+ +c[1],0),base0=Math.round((+x.basic||0)+extra),base=base0>0?Math.max(base0,+tk.min_gaji||0):0;
 /* BPJS TK: at least the template's minimum wage (1.000.000 in the payroll data, for a short first month) */
 /* Kesehatan: on the monthly salary (not prorated), at most the maximum wage; by UMR = the UMR of the payroll city */
 const kmax=+kes.premi_maks>0&&+kes.premi_maks<1e9?+kes.premi_maks:12000000,full=Math.round((+e.upah||+x.basic||0)+extra);
 const kb=!base?0:kes.tipe_bpjs==='by UMR'?(umrOf(e,p)||full):Math.min(kmax,full);
 /* JP: up to the JP wage cap. The last month is the month of the pension age of the template (59 in 2025-2027, PP 45/2015
  * art. 15): the pension counts from the 1st of the next month (art. 19) */
 const ageM=e.tanggal_lahir?monthsBetween(e.tanggal_lahir,p):0,jpOn=!(ageM>(+tk.maks_umur_jp||59)*12);
 const jb=jpOn?Math.min(base,+tk.maks_gaji_jp||11086300):0,r=Math.round;
 const P={base,kb,jb,jkk:r(base*(+tk.jkk||0)/100),jkm:r(base*(+tk.jk||0)/100),jhtC:r(base*(+tk.jht_p||0)/100),jhtE:r(base*(+tk.jht_tk||0)/100),jpC:r(jb*(+tk.jp_p||0)/100),jpE:r(jb*(+tk.jp_tk||0)/100),
  kesC:r(kb*(+kes.perusahaan||0)/100),kesE:r(kb*(+kes.karyawan||0)/100)};
 if(!T.tkMember||!memberAt(T.tkRow,p)){P.jkk=P.jkm=P.jhtC=P.jhtE=P.jpC=P.jpE=0}if(!T.kesMember||!memberAt(T.kesRow,p)){P.kesC=P.kesE=0}
 /* C&B Diary: no JHT / JP / JKK-JKM / BPJS Kesehatan for this employee and period */
 if('D03' in XF){P.jhtE=XF.D03;P.jhtC=XF.D03?P.jhtC:0}if('D08' in XF){P.jpE=XF.D08;P.jpC=XF.D08?P.jpC:0}if('I56' in XF){P.jkk=XF.I56;P.jkm=0}if('D06' in XF||'I59' in XF){if(!XF.D06&&!XF.I59){P.kesE=P.kesC=0}}
 const nonTax=pos.filter(c=>!isTaxable(c[2])).reduce((a,c)=>a+ +c[1],0),less=-neg.filter(c=>reducesTax(c[2])).reduce((a,c)=>a+ +c[1],0);
 x.kesE=P.kesE;x.kesC=P.kesC;x.tkE=P.jhtE+P.jpE;x.tkC=P.jkk+P.jkm+P.jhtC+P.jpC;x.tk=P;x.nonTax=nonTax;
 x.bruto=Math.max(0,(+x.gross||0)-nonTax-less)+P.kesC+P.jkk+P.jkm;x.rate=terRate(x.cat,x.bruto);x.pph=Math.round(x.bruto*x.rate/100);if('D04' in XF){x.pph=XF.D04;x.cnbPph=1}
 x.thp=x.gross-x.kesE-x.tkE-(x.dt?0:x.pph)-x.loan-x.ded}catch(err){console.warn('paybase',err)}return x};
