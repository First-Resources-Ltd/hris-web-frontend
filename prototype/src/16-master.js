/* ===== Master data migration: real master data from the first web replaces the sample masters ===== */
const MASTER_VER='fr-master-2026-11-23';

/* sample code -> real code (used to re-point sample employees & transactions to real masters) */
const CODEMAP={
 '/perusahaan':{CN:'R03',CL:'T05'},
 '/group_bisnis':{RTL:'FR',DST:'FAP'},
 '/unit_bisnis':{BUR:'PO',BUL:'PO'},
 '/department':{BOD:'880101000000000',CHR:'880101030000000',FIN:'880101010010000',ITE:'880101050000000',SLS:'880101090000000',MKT:'880102090020000',OPS:'880101100000000',LGL:'880101020000000',GA:'880101060010000'},
 '/tipe_organisasi':{DIR:'MGT',DIV:'MGT',DEP:'CMS'},
 '/posisi':{P01:'JD004002',P02:'JD025039',P03:'JD003507',P04:'JD003512',P05:'JD001008',P06:'JD001550',P07:'JD000092',P08:'JD009509',P09:'JD004010',P10:'JTEX067',P11:'JD004504',P12:'JD017510',P13:'JD004513',P14:'JD002501',P15:'JD008012'},
 '/tingkat_jabatan':{D1:'G3',M1:'E2',SP1:'C4',O1:'C1',S1:'B1'},
 '/tipe_karyawan':{PKWTT:'PMN',PKWT:'CON',PRB:'PRB',ITN:'MGG'},
 '/lokasi':{HO:'OF01-01',BDG:'OF02-01',SBY:'OF04-01',BKS:'DR04'},
 '/lokasi_group':{HO:'CORP',BR:'RIAU',WH:'RIAU'},
 '/tipe_lokasi':{OFC:'OFC',WRH:'DS',STR:'EST'},
 '/agama':{ISL:'AG004',KRS:'AG001',KTL:'AG003',HND:'AG006',BDH:'AG002',KHC:'AG005'},
 '/etnis':{JW:'ET016',SD:'ET028',BTK:'ET007',MNG:'ET024',TNG:'ET011',BTW:'ET008'},
 '/status_pernikahan':{TK:'SP002',K:'SP001',CH:'SP003',CM:'SP004'},
 '/negara':{ID:'INA',SG:'SIN',MY:'MAL'},
 '/provinsi':{'31':'DKI','32':'JABAR','34':'DIY','35':'JATIM','12':'SUMUT'},
 '/kota':{JKS:'JAKA',JKP:'JAKA'},
 '/bank':{BCA:'BCA',MDR:'MANDI',BNI:'BNI',BRI:'BRI'},
 '/komponen_gaji':{GP:'I01',TJB:'I19',TMK:'I2701',TTR:'I26',LBR:'I51',PKP:'D02'},
 '/group_komponen_gaji':{FIX:'FIN',VAR:'OIN',DED:'ODE'},
 '/template_gaji':{'TG-M':'TG001','TG-S':'TG001'},
 '/tipe_pinjaman':{KOP:'L06',DRT:'L01',KND:'L03'},
 '/pelanggaran':{V01:'V12',V02:'V01',V03:'V22'},
 '/tingkat_peringatan':{SP1:'P1',SP2:'P2',SP3:'P3'},
 '/bpjs_kesehatan':{'KES-STD':'BK001'},
 '/bpjs_tk':{'TK-STD':'BT001'},
 '/npp_bpjs_kes':{'0123K001':'R03-0001','0123K002':'T05-0001'},
 '/npp_bpjs_tk':{NN012345:'D.D00.0079',NN012346:'SS.020.708.000'},
 '/kpp':{'012':'508.0-0580','407':'688.4-0310'},
 '/pph_template':{'PPh Gross':'UMUM','PPh Borne by Company':'EXPAT'},
 '/institusi_pendidikan':{UI:'I0062',ITB:'I0013',UGM:'I0058',UNAIR:'I0152'},
 '/jurusan_pendidikan':{MAN:'E0090',AKT:'E0007',TIF:'E0154',PSI:'E0055',HKM:'E0022'}
};
const MAPC=(r,c)=>(CODEMAP[r]&&CODEMAP[r][c])||c;

/* which record fields point at which master (code fields / name fields) */
const MF_CODE={kode_perusahaan:'/perusahaan',kode_grup_bisnis:'/group_bisnis',kode_unit_bisnis:'/unit_bisnis',kode_department:'/department',after_department:'/department',kode_tipe_organisasi:'/tipe_organisasi',
 kode_posisi:'/posisi',kode_tingkat_jabatan:'/tingkat_jabatan',after_level:'/tingkat_jabatan',from_job_level:'/tingkat_jabatan',to_job_level:'/tingkat_jabatan',
 kode_tipe_karyawan:'/tipe_karyawan',after_type:'/tipe_karyawan',jenis_kontrak:'/tipe_karyawan',kode_lokasi:'/lokasi',kode_lokasi_fisik:'/lokasi',kode_lokasi_payroll:'/lokasi',after_location:'/lokasi',
 kode_lokasi_grup:'/lokasi_group',kode_tipe_lokasi:'/tipe_lokasi',kode_agama:'/agama',kode_etnis:'/etnis',kode_status_pernikahan:'/status_pernikahan',kode_negara:'/negara',kode_provinsi:'/provinsi',kode_kota:'/kota',
 kode_bank:'/bank',kode_komponen_gaji:'/komponen_gaji',kode_grup_komponen_gaji:'/group_komponen_gaji',template_code:'/template_gaji',loan_type:'/tipe_pinjaman',kode_tipe_pinjaman:'/tipe_pinjaman',
 kode_pelanggaran:'/pelanggaran',kode_peringatan:'/tingkat_peringatan',mapped_bpjs_kesehatan_template:'/bpjs_kesehatan',bpjs_kesehatan_template:'/bpjs_kesehatan',mapped_bpjs_tk:'/bpjs_tk',bpjs_tk:'/bpjs_tk',
 bu:'/npp_bpjs_kes',npp:'/npp_bpjs_tk',mapped_npp:'/npp_bpjs_tk',mapped_kpp:'/kpp',kode_kpp:'/kpp',mapped_pph_template:'/pph_template',kode_institusi:'/institusi_pendidikan',kode_jurusan:'/jurusan_pendidikan'};
const MF_NAME={nama_perusahaan:'/perusahaan',company:'/perusahaan',perusahaan:'/perusahaan',nama_grup_bisnis:'/group_bisnis',group_bisnis:'/group_bisnis',nama_unit_bisnis:'/unit_bisnis',
 department:'/department',nama_department:'/department',posisi:'/posisi',nama_posisi:'/posisi',jabatan:'/posisi',jabatan_mentee:'/posisi',applied_position:'/posisi',position:'/posisi',nama_jabatan:'/posisi',
 tingkat_jabatan:'/tingkat_jabatan',nama_tingkat_jabatan:'/tingkat_jabatan',job_level:'/tingkat_jabatan',nama_group_jabatan:'/tingkat_jabatan',nama_from_jabatan:'/tingkat_jabatan',nama_to_jabatan:'/tingkat_jabatan',category:'/tingkat_jabatan',
 tipe_karyawan:'/tipe_karyawan',employment_type:'/tipe_karyawan',employee_type:'/tipe_karyawan',tipe_organisasi:'/tipe_organisasi',nama_tipe_organisasi:'/tipe_organisasi',
 lokasi_fisik:'/lokasi',lokasi_payroll:'/lokasi',nama_lokasi:'/lokasi',nama_lokasi_fisik:'/lokasi',nama_lokasi_payroll:'/lokasi',location:'/lokasi',payroll_location:'/lokasi',homebase:'/lokasi',location_name:'/lokasi',
 nama_lokasi_grup:'/lokasi_group',nama_tipe_lokasi:'/tipe_lokasi',agama:'/agama',religion:'/agama',etnis:'/etnis',status_pernikahan:'/status_pernikahan',marital_status:'/status_pernikahan',
 kewarganegaraan:'/negara',nationality:'/negara',nama_negara:'/negara',nama_provinsi:'/provinsi',provinsi:'/provinsi',nama_kota:'/kota',nama_bank:'/bank',bank:'/bank',
 nama_komponen_gaji:'/komponen_gaji',nama_grup_komponen_gaji:'/group_komponen_gaji',salary_template:'/template_gaji',nama_tipe_pinjaman:'/tipe_pinjaman',
 nama_pelanggaran:'/pelanggaran',nama_peringatan:'/tingkat_peringatan',nama_kpp:'/kpp',education:'/institusi_pendidikan'};
/* route-specific ambiguous keys */
const MF_ROUTE={'/ess_attendance_correction_setting':{kode:['/perusahaan','c']},'/recruitment_config/company_letter':{code:['/perusahaan','c']},
 '/recruitment_config/recruitment_sla':{location:['/lokasi','c']},'/ess_medical_plafon':{level:['/tingkat_jabatan','c']},'/employee_movement':{after:['/posisi','c']},
 '/ess_medical_request':{level:['/tingkat_jabatan','n']},'/ess_hotel':{kode_kota:['/lokasi','c']},'/ess_transport_location':{kode_kota:['/lokasi','c']}};

/* ---- parse the scraped flat text ---- */
function masterParse(){const out={};
 MASTER_FLAT.split('¤').forEach(seg=>{const rows=seg.split('§'),h=rows[0].split('¦'),r=h.shift();
  out[r]={h,r:rows.slice(1).map(x=>x.split('¦')).filter(a=>a.length===h.length||(a.length>1&&h.length>1))}});return out}
const PGTAIL=/(\s+(\d{1,2}|…))+$/;
function mClean(h,a){a=a.slice();let polluted=false;
 a=a.map((v,i)=>{v=String(v==null?'':v);const lab=h[i];
  if(lab==='Status'||lab==='Default?'){if(/^Default/.test(v))return 'Default';if(/^Active/.test(v))return 'A';if(/^Inactive/.test(v))return 'I';return v}
  if(/^[\d …]+$/.test(v)&&/Parent/.test(lab)){polluted=true;return ''}
  if(/^\d{4}-\d\d-\d\d\s+\d{1,2}$/.test(v))return v.slice(0,10);
  const m=v.match(/^(.*?\S)((\s+(\d{1,2}|…)){2,})$/);if(m){polluted=true;return m[1]}
  return v});
 if(polluted)a=a.map((v,i)=>/Status|Default/.test(h[i])?v:v.replace(/^(.*?[A-Za-z].*?)\s+\d{1,2}$/,'$1'));
 return a}
const mNum=v=>{v=String(v==null?'':v).trim();if(v===''||v==='-')return '';if(/^Rp/.test(v))return +v.replace(/[^\d]/g,'');if(/%$/.test(v))return +v.replace('%','');return isNaN(+v)?v:+v};

function masterRows(route,src){const c=CFG[route];if(!c)return null;const h=src.h;
 const byLabel={};c.C.forEach(x=>byLabel[x.l.toLowerCase()]=x.k);
 const fType={};c.F.forEach(f=>fType[f.k]=f.type);
 const keys=h.map(l=>{const L=l.toLowerCase();if(L==='status')return '__st';return byLabel[L]||slug(l)});
 return src.r.map((a0,i)=>{const a=mClean(h,a0),row={id:i+1,created_by:'Migration'};
  keys.forEach((k,j)=>{let v=a[j];if(v===undefined)return;
   if(k==='__st'){const act=v==='I'?'Inactive':'Active';if(c.stc)row.status=act;else row.aktif=act;return}
   const t=fType[k];
   if(['money','num','pct'].includes(t)||/^(upah|ptkp|pendapatan_mulai|pendapatan_akhir|persentase|maximum_biaya|premi_maks|min_gaji|maks_gaji_jp|maks_umur_jp|jkk|jk|jpk|jht_p|jht_tk|jp_p|jp_tk|perusahaan|karyawan|bulan|level|period_month|subsidi_perusahaan|porsi_karyawan|approvers_needed|levels_above_requester)$/.test(k)&&!(route==='/ptk_rule'&&k==='perusahaan'))v=mNum(v);
   if(t==='bool'){v=v==='1'||v==='Yes'||v==='Default'?'Yes':v==='0'||v==='No'?'No':v}
   if(k==='is_default')v=v==='Default'?'Yes':v;
   row[k]=v});
  if(!c.stc&&c.st&&!row.aktif)row.aktif='Active';
  return row})}

/* fill name columns from referenced masters (generic, via form ref fields) */
function masterFillNames(route){const c=CFG[route],rows=DB[route];if(!c||!rows)return;
 c.F.filter(f=>f.type==='ref'&&f.arg&&f.map.length>=2&&f.map[1][0]!=='+').forEach(f=>{const ck=f.map[0],nk=f.map[1];
  rows.forEach(r=>{if(r[nk])return;const x=refFind(f.arg,r[ck]);if(x)r[nk]=x[rn(f.arg)]||x.nama||''})})}

function migrateMaster(){
 const src=masterParse(),OLD={};
 /* remember sample rows (code -> name) before replacing */
 Object.keys(src).concat(['/kota']).forEach(r=>{OLD[r]=(DB[r]||[]).map(x=>Object.assign({},x))});
 /* replace masters with the real data */
 Object.keys(src).forEach(r=>{const rows=masterRows(r,src[r]);if(!rows)return;
  const newKeys=new Set(rows.map(x=>String(x[rk(r)]))),oldKeys=new Set(Object.keys(CODEMAP[r]||{})),seedKeys=new Set(((CFG[r].seed)||[]).map(a=>String(a[0])));
  /* keep rows a user added himself (not sample, not in real data) */
  const extra=(OLD[r]||[]).filter(x=>{const k=String(x[rk(r)]);return k&&!newKeys.has(k)&&!oldKeys.has(k)&&!seedKeys.has(k)&&x.created_by!=='System'});
  DB[r]=rows.concat(extra.map((x,i)=>Object.assign(x,{id:rows.length+i+1})))});
 /* City master: derived from the real location data (code + city name) */
 const kota={};(DB['/lokasi']||[]).forEach(l=>{if(l.kode_kota&&!kota[l.kode_kota])kota[l.kode_kota]=l.nama_kota||l.kode_kota});
 DB['/kota']=Object.keys(kota).sort().map((k,i)=>({id:i+1,kode:k,nama:kota[k],kode_provinsi:'',nama_provinsi:'',kode_negara:'INA',nama_negara:'Indonesia',aktif:'Active',created_by:'Migration'}));
 /* links & names between masters */
 (DB['/trn_department']||[]).forEach(r=>{r.id_trn_department=r.id});
 (DB['/trn_posisi']||[]).forEach(r=>{const d=(DB['/trn_department']||[]).find(x=>x.kode_department===r.kode_department&&x.kode_lokasi===r.kode_lokasi);r.id_trn_department=d?d.id:''});
 (DB['/department']||[]).forEach(r=>{if(r.parent_code){const p=refFind('/department',r.parent_code);r.parent_department=p?p.nama:''}});
 (DB['/pph_template']||[]).forEach(r=>{r.metode=r.metode||'PPh Gross'});
 Object.keys(src).concat(['/kota']).forEach(masterFillNames);
 /* old -> new name maps */
 const NAMEMAP={};Object.keys(CODEMAP).forEach(r=>{const m={};(OLD[r]||[]).forEach(o=>{const oc=String(o[rk(r)]),nc=CODEMAP[r][oc];if(nc==null)return;const n=refFind(r,nc);const on=o[rn(r)]||o.nama;if(n&&on)m[on]=n[rn(r)]||n.nama});NAMEMAP[r]=m});
 const fix=(route,o)=>{if(!o||typeof o!=='object')return;
  if(Array.isArray(o)){o.forEach(x=>fix(route,x));return}
  const RS=MF_ROUTE[route]||{};
  Object.keys(o).forEach(k=>{const v=o[k];
   if(v&&typeof v==='object'){if(k==='companies'&&Array.isArray(v)){o[k]=v.map(c=>MAPC('/perusahaan',c));return}fix(route,v);return}
   if(typeof v!=='string'||!v)return;
   if(RS[k]){const [m,t]=RS[k];if(t==='c'){if(CODEMAP[m]&&CODEMAP[m][v]!=null)o[k]=CODEMAP[m][v]}else if(NAMEMAP[m]&&NAMEMAP[m][v])o[k]=NAMEMAP[m][v];return}
   const mc=MF_CODE[k];if(mc&&CODEMAP[mc]&&CODEMAP[mc][v]!=null){o[k]=CODEMAP[mc][v];return}
   const mn=MF_NAME[k];if(mn&&NAMEMAP[mn]&&NAMEMAP[mn][v])o[k]=NAMEMAP[mn][v]})};
 const MR=new Set(Object.keys(src).concat(['/kota']));
 Object.keys(DB).forEach(r=>{if(MR.has(r)||r==='policy')return;fix(r,DB[r])});
 /* employees: organisation type follows the (real) department */
 EMP().forEach(e=>{const d=refFind('/department',e.kode_department);if(d)e.tipe_organisasi=d.nama_tipe_organisasi||e.tipe_organisasi});
 /* saved search templates use employment-type names */
 if(DB.__tpl){const tk=NAMEMAP['/tipe_karyawan']||{};DB.__tpl=JSON.parse(JSON.stringify(DB.__tpl).replace(/\b(Permanent|Contract|Probation|Intern)\b/g,w=>tk[w]||w))}
 DB.__masterVer=MASTER_VER}

/* ---- engine adapters for the real master formats ---- */
const terKey=s=>String(s==null?'':s).replace(/^TER\s*/i,'').trim();
function ptkpRow(st){const R=actv('/ptkp');const ex=R.find(x=>x.jenis_ptkp===st);if(ex)return ex;
 const f=re=>+((R.find(x=>re.test(x.jenis_ptkp))||{}).ptkp)||0,base=f(/sendiri/i)||54000000,mar=f(/menikah/i)||4500000,dep=f(/tanggungan/i)||4500000;
 const m=String(st||'TK/0').match(/^(TK|K)\/(\d)/i),n=m?+m[2]:0,k=m&&m[1].toUpperCase()==='K';return {jenis_ptkp:st,ptkp:base+(k?mar:0)+n*dep}}
function taxBrackets(){const a=actv('/pph_pajak');return a.length?a:(DB['/pph_pajak']||[])}
(function(){const c=CFG['/pph_template'];if(c&&!c.F.some(f=>f.k==='metode')){c.C.splice(1,0,{l:'Tax Method',k:'metode'});c.F.push(pform('Tax Method*#metode:sel=PPh Gross,PPh Borne by Company')[0]);c.dk=c.C.map(x=>x.k).filter(k=>!AUTOK.includes(k)).concat(c.xk||[])}})();
const _pphTpl7=pphTpl;pphTpl=function(nik){const v=_pphTpl7(nik),t=(DB['/pph_template']||[]).find(x=>x.nama===v);return t?(t.metode||'PPh Gross'):v};

/* fresh seed and existing saved data both get the real masters */
const _seedAll7=seedAll;seedAll=function(){_seedAll7();migrateMaster()};
const _load7=load;load=function(){const ok=_load7();if(ok&&DB.__masterVer!==MASTER_VER){if(IS_UAT&&DB.__masterVer)DB.__masterVer=MASTER_VER;else migrateMaster();save()}return ok};

/* company picker for payroll/THR: 90+ real companies -> searchable, scrollable list; companies with employees first & pre-checked */
function coRows(){const n={};activeEmps().forEach(e=>n[e.kode_perusahaan]=(n[e.kode_perusahaan]||0)+1);
 return refRows('/perusahaan').map(x=>[x.kode,x.nama,n[x.kode]||0]).sort((a,b)=>(b[2]>0)-(a[2]>0)||a[1].localeCompare(b[1]))}
function coList(cos){const w=cos.filter(c=>c[2]).length;
 return '<div class="row" style="gap:8px;margin-bottom:8px;flex-wrap:nowrap"><input type="search" placeholder="Search company..." aria-label="Search company" oninput="const q=this.value.toLowerCase();document.querySelectorAll(\'.cosl label\').forEach(l=>l.style.display=l.textContent.toLowerCase().includes(q)?\'\':\'none\')" style="flex:1">'+
 '<button class="btn sm" type="button" onclick="document.querySelectorAll(\'.cosl label\').forEach(l=>{if(l.style.display!==\'none\')l.querySelector(\'input\').checked=true})">Select all</button><button class="btn sm" type="button" onclick="document.querySelectorAll(\'.cosl input\').forEach(i=>i.checked=false)">Clear</button></div>'+
 '<p class="mut small" style="margin:0 0 6px">'+w+' of '+cos.length+' companies have active employees (pre-selected).</p>'+
 '<div class="cks cosl" style="flex-direction:column;flex-wrap:nowrap;max-height:300px;overflow:auto;border:1px solid var(--line,#e5e7eb);border-radius:10px;padding:6px">'+cos.map(c=>'<label style="display:flex;justify-content:space-between;gap:8px"><span><input type="checkbox" data-co="'+esc(c[0])+'"'+(c[2]?' checked':'')+'> '+esc(c[1])+' <span class="mut small">'+esc(c[0])+'</span></span><span class="chip">'+(c[2]||0)+' emp</span></label>').join('')+'</div>'}
