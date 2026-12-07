/* ===== 33 PPh methods per the client's decisions (25-11-2026):
   - Mix: two TER rates each month: allowance = TER(G+X)·(G+X) − TER(N)·N (G = gross-up part, N = netto/gross part)
   - Netto components are part of the A1
   - December / final month recalculates: allowance for the year = PPh(all income + allowance) − PPh(income the employee bears);
     the company still bears its part, also after a method change in the middle of the year
   - Death: neto ÷ months worked × 12 (no proration back, policy setting) ===== */
Object.assign(POLDEF.pph,{death_prorate:'No'});
(function(){const pg=POLPAGES.find(x=>x.k==='pph');if(pg&&!pg.tabs.some(t=>t.l==='Methods & Death'))pg.tabs.push({l:'Methods & Death',f:'Death - prorate the annual tax to the months worked#death_prorate:sel=No,Yes',use:'Final month for death: neto ÷ months worked × 12. Methods per PPh Template: Gross, Gross Up, Borne by Company, Mix (two TER rates)'});
 const c=CFG['/pph_template'];if(!c)return;const f=c.F.find(x=>x.k==='metode');if(f){f.opts=['PPh Gross','PPh Gross Up','PPh Borne by Company','PPh Mix'];f.arg=f.opts.join(',')}
 if(!c.F.some(x=>x.k==='gu_comp')){c.F=c.F.concat(pform('Gross-up components for Mix (codes, BASIC = basic salary)#gu_comp'));c.C.splice(2,0,{l:'Gross-up Components',k:'gu_comp'})}
 /* taxable items of the template (the old HRIS, 07-12-2026): empty = the PPh 21 setting of each Salary Item; filled = only these items are taxed */
 if(!c.F.some(x=>x.k==='pph_items'))c.F=c.F.concat(pform('Taxable items (codes, e.g. I01,I02,D98; empty = the PPh 21 setting of each salary item; NONE = nothing taxed)#pph_items:area'))})();
/* method of an employee in period p (PPh Template mapping by effective date) */
function pphMapAt(nik,p){const R=(DB['/employee_template_pph']||[]).filter(r=>r.nik===nik&&(!r.effective_date||r.effective_date<=p+'-31')).sort((a,b)=>String(a.effective_date).localeCompare(String(b.effective_date)));return R[R.length-1]||null}
function methodAt(nik,p){const m=pphMapAt(nik,p);if(!m)return 'Gross';const t=(DB['/pph_template']||[]).find(x=>x.nama===m.mapped_pph_template)||{},v=t.metode||m.mapped_pph_template||'';
 return /mix/i.test(v)?'Mix':/gross up/i.test(v)?'Gross Up':/borne|netto/i.test(v)?'Netto':'Gross'}
function guCodes(nik,p){const m=pphMapAt(nik,p),t=m&&(DB['/pph_template']||[]).find(x=>x.nama===m.mapped_pph_template);return String((t&&t.gu_comp)||'BASIC').split(',').map(s=>s.trim().toUpperCase()).filter(Boolean)}
const terOf=(ptkp,g)=>terRate(terCat(ptkp),g)/100;
function guFix(f){let x=0;for(let i=0;i<200;i++){const y=f(x);if(Math.abs(y-x)<0.5)return y;x=y}return x}
/* monthly: returns {G,N,X,tG,tN,rate} */
function guMonth(ptkp,G,N){const tN=Math.round(terOf(ptkp,N)*N),X=Math.max(0,guFix(x=>Math.round(terOf(ptkp,G+x)*(G+x))-tN)),tG=Math.round(terOf(ptkp,G+X)*(G+X));return {G,N,X:Math.round(X),tG,tN,rate:terOf(ptkp,G+X)*100}}
/* annual: total bruto without allowance B, income the employee bears C, months n, pension contributions iur */
function guYear(o){const bj0=BJP(),cap=o.n*bj0.maximum_biaya,death=o.death,pr=death&&pol('pph').death_prorate==='Yes';
 const T=(b,iu)=>{const bj=Math.min(b*bj0.persentase/100,cap),neto=b-bj-iu,net=death?neto/o.n*12:neto,pkp=Math.max(0,Math.floor((net-ptkpAmt(o.ptkp))/1000)*1000),q=p17(pkp);return {bj,neto,net,pkp,layers:q.layers,tax:pr?q.tax/12*o.n:q.tax}};
 const iC=o.iurC!=null?o.iurC:o.iur,tC=o.C>0?T(o.C,iC).tax:0,X=Math.max(0,guFix(x=>T(o.B+x,o.iur).tax-tC)),F=T(o.B+X,o.iur);return {X:Math.round(X),tC:Math.round(tC),F,tax:Math.round(F.tax)}}
const _calcPay33=calcPay;calcPay=function(e,p){const x=_calcPay33(e,p),y=p.slice(0,4),mo=+p.slice(5,7),m=methodAt(e.nik,p);
 const split=(c,meth)=>{if(meth==='Gross Up')return {G:c.bruto,N:0};if(meth!=='Mix')return {G:0,N:c.bruto};const gu=guCodes(e.nik,p);let N=0;if(!gu.includes('BASIC'))N+=+c.basic||0;(c.comp||[]).forEach(z=>{if(z[1]>0&&!gu.includes(String(z[2]||'').toUpperCase()))N+=z[1]});return {G:c.bruto-N,N}};
 const thp=()=>{x.thp=x.gross-x.kesE-x.tkE-(x.dt?0:x.pph)-x.loan-x.ded};
 if(!x.final){if(m!=='Gross Up'&&m!=='Mix')return x;const s=split(x,m),g=guMonth(x.ptkp,s.G,s.N);
  x.comp=x.comp.concat([['Tunjangan PPh',g.X,'I52']]);x.allow+=g.X;x.gross+=g.X;x.bruto+=g.X;x.pph=g.tG;x.rate=Math.round(g.rate*100)/100;x.gu=Object.assign({m},g);thp();return x}
 /* final month: recalculate when any month of the year was Gross Up or Mix */
 const m1=String(e.tanggal_bergabung||'').startsWith(y)?+e.tanggal_bergabung.slice(5,7):1,M=[];let any=m==='Gross Up'||m==='Mix';
 for(let k=m1;k<mo;k++){const pp=y+'-'+pad(k,2),run=(DB.payruns||[]).find(r=>r.period===pp),z=run&&run.rows.find(q=>q.nik===e.nik&&q.is_posted==='Yes'),c=z?z.calc:calcPay(e,pp);if(!c)continue;
  const gu=c.gu||null;if(gu)any=true;const thr=((DB.thr||[]).filter(r=>r.period===pp).flatMap(r=>r.rows.filter(q=>q.nik===e.nik)).reduce((a,q)=>({b:a.b+(+q.upah||0),t:a.t+(+q.pph||0)}),{b:0,t:0}));
  M.push({b:(+c.bruto||0)-(gu?gu.X:0)+thr.b,X:gu?gu.X:0,C:(gu?gu.N:(+c.bruto||0))+thr.b,iur:+c.tkE||0,iurC:gu?0:+c.tkE||0,w:(+c.pph||0)+thr.t})}
 if(!any)return x;const ter0=x.terMonthly;const s=split(Object.assign({},x,{bruto:x.bruto}),m);M.push({b:x.bruto,X:0,C:m==='Gross Up'||m==='Mix'?s.N:x.bruto,iur:x.tkE,iurC:m==='Gross Up'||m==='Mix'?0:x.tkE,w:0});
 const B=M.reduce((a,r)=>a+r.b,0),C=M.reduce((a,r)=>a+r.C,0),iur=M.reduce((a,r)=>a+r.iur,0),paidX=M.reduce((a,r)=>a+r.X,0),W=M.reduce((a,r)=>a+r.w,0),n=mo-m1+1;
 const Y=guYear({B,C,iur,iurC:M.reduce((a,r)=>a+r.iurC,0),n,ptkp:x.ptkp,death:x.final.reason==='Death'}),decX=Y.X-paidX;
 x.comp=x.comp.concat([['Tunjangan PPh',decX,'I52']]);x.allow+=decX;x.gross+=decX;x.bruto+=decX;x.pph=Y.tax-W;
 x.final=Object.assign({},x.final,{method:m,allowYear:Y.X,allowPaid:paidX,borneEmp:Y.tC,bruto:B+Y.X,bj:Math.round(Y.F.bj),neto:Math.round(Y.F.neto),netoTax:Math.round(Y.F.net),pkp:Y.F.pkp,layers:Y.F.layers,tax:Math.round(Y.F.tax),taxDue:Y.tax,terPaid:W,last:Y.tax-W,refund:Y.tax-W<0});x.terMonthly=ter0;thp();return x};
/* death without proration (policy) for the gross method too */
const _pphFinal33=pphFinal;pphFinal=function(o){const f=_pphFinal33(o);if(o.reason==='Death'&&pol('pph').death_prorate!=='Yes'){f.taxDue=Math.round(f.tax-(+o.prevTax||0));f.last=Math.round(f.taxDue-f.terPaid);f.refund=f.last<0}return f};
/* demo: a Mix employee and a method change from Gross to Gross Up in July (fictitious) */
function pphMethodSeed(){const T=DB['/pph_template']=DB['/pph_template']||[],nx=()=>T.reduce((a,x)=>Math.max(a,+x.id||0),0)+1;
 if(!T.some(t=>t.nama==='GROSS UP'))T.push({id:nx(),nama:'GROSS UP',start_date:'2026-01-01',end_date:'',aktif:'Active',metode:'PPh Gross Up',gu_comp:'',created_by:'Migration'});
 if(!T.some(t=>t.nama==='MIX'))T.push({id:nx(),nama:'MIX',start_date:'2026-01-01',end_date:'',aktif:'Active',metode:'PPh Mix',gu_comp:'BASIC',created_by:'Migration'});
 const M=DB['/employee_template_pph']=DB['/employee_template_pph']||[],add=(n,tpl,d)=>{const e=EMP().find(z=>z.nama===n);if(!e||M.some(r=>r.nik===e.nik&&r.mapped_pph_template===tpl))return;const b=M.find(r=>r.nik===e.nik)||{};M.push(Object.assign({},b,{id:M.reduce((a,x)=>Math.max(a,+x.id||0),0)+1,nik:e.nik,name:e.nama,effective_date:d,mapped_pph_template:tpl,mapping:'Matched',created_at:nowS(),created_by:'Migration'}))};
 const f=EMP().find(z=>z.nama==='FAJAR NUGROHO');if(f){const r=M.find(x=>x.nik===f.nik);if(r&&r.mapped_pph_template!=='MIX'){r.mapped_pph_template='MIX'}}
 add('CONTOH NAMA 105','GROSS UP','2026-07-01')}
const _load33=load;load=function(){const r=_load33.apply(this,arguments);if(r&&!DB.__pphm1){pphMethodSeed();prRegen();pphFixSeed();DB.__pphm1=1;save()}return r};
const _seedAll33=seedAll;seedAll=function(){const r=_seedAll33.apply(this,arguments);pphMethodSeed();prRegen();pphFixSeed();DB.__pphm1=1;return r};
