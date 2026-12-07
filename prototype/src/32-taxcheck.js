/* ===== 32 Tax Calculation Check (Tax_Calculation.zip): the client's Excel cases recomputed by the engine.
   1. Method change mid-year (Gross Jan–Jun, Gross Up Jul–Dec)  2. Mix (gross-up and gross components)
   3. Death  4. Late termination (correction report). For each: Excel reproduced, system (web PayrollController rules), difference, findings. ===== */
const TXK={
 a1(o){const bj=Math.min(o.bruto*0.05,o.capFlat?6e6:o.months*5e5),neto=o.bruto-bj-o.iur,net=o.annual?o.annual(neto):neto,pkp=Math.max(0,Math.floor((net-ptkpAmt(o.ptkp))/1000)*1000),tax=p17(pkp).tax;return {bj,neto,net,pkp,tax}},
 /* gross-up fixed point: X = f(X) */
 fix(f){let x=0;for(let i=0;i<200;i++){const y=f(x);if(Math.abs(y-x)<0.5)return y;x=y}return x},
 ter:(ptkp,g)=>terRate(terCat(ptkp),g)/100};

/* ---------- case 1: method change ---------- */
const TC1={ptkp:'K/1',C:{gaji:52500000,tunj:34200000,premi:2541000,bonus:5242465,iur:1575000},D:{gaji:51816600,tunj:36436259,premi:2162478,bonus:21390100,iur:1554498},
 xl:{taxC:1010150,allow:14502700,taxD:15512850,brutoE:220791602,taxE:16299300}};
function tc1(){const c=TC1,C=c.C,D=c.D,sum=(o,k)=>o.gaji+o.tunj+o.premi+(k?o.bonus:0);
 /* Excel as built: Netto column = Jan–Jun without bonus, flat 6.000.000 cap; Gross Up column = full year without Jan–Jun bonus */
 const xC=TXK.a1({bruto:sum(C,0),iur:C.iur,ptkp:c.ptkp,capFlat:1}),dBase=sum(C,0)+sum(D,1),iur=C.iur+D.iur;
 const xX=TXK.fix(x=>TXK.a1({bruto:dBase+x,iur,ptkp:c.ptkp,capFlat:1}).tax-xC.tax),xD=TXK.a1({bruto:dBase+xX,iur,ptkp:c.ptkp,capFlat:1}),xE=TXK.a1({bruto:dBase+C.bonus+xX,iur,ptkp:c.ptkp,capFlat:1});
 /* Excel with Jan–Jun bonus in the Netto column (C10 already includes it) */
 const fC=TXK.a1({bruto:sum(C,1),iur:C.iur,ptkp:c.ptkp,capFlat:1}),fX=TXK.fix(x=>TXK.a1({bruto:sum(C,1)+sum(D,1)+x,iur,ptkp:c.ptkp,capFlat:1}).tax-fC.tax),fE=TXK.a1({bruto:sum(C,1)+sum(D,1)+fX,iur,ptkp:c.ptkp,capFlat:1});
 /* System (decision 25-11-2026): December recalculates; allowance = PPh(all + allowance) − PPh(income the employee bears) */
 const sY=guYear({B:sum(C,1)+sum(D,1),C:sum(C,1),iur,iurC:C.iur,n:12,ptkp:c.ptkp}),sX=sY.X,sE={tax:sY.tax,bj:sY.F.bj,pkp:sY.F.pkp,tC:sY.tC};
 return {sB:sum(C,1)+sum(D,1)+sX,xC,xX,xD,xE,fC,fX,fE,sX,sE,match:Math.abs(xC.tax-c.xl.taxC)<1&&Math.abs(xX-c.xl.allow)<1&&Math.abs(xD.tax-c.xl.taxD)<1&&Math.abs(xE.tax-c.xl.taxE)<1}}

/* ---------- case 2: Mix ---------- */
const TC2={ptkp:'K/1',m1:6,m2:12,
 G:[[21980396,12193038,664635,6301161],[21980396,12515463,664635,0],[21980396,12714250,664635,0],[21980396,12553038,664635,0],[21980396,11274250,664635,0],[21980396,12875463,664635,0],[21980396,9474250,664635,0]],
 N:[9130000,9130000,9490000,9490000,8050000,9490000,0],jht:545082,
 xl:{X:[8316107,6588546,6565637,6534930,5891050,6596344],tG:[8407407,6679846,6707987,6677280,5971550,6738694],tN:[91300,91300,142350,142350,80500,142350],annual:24370650,bruto:272786780}};
function tc2(){const c=TC2,M=[];let sumXlX=0,sumSys=0,sumSysX=0;
 for(let i=0;i<6;i++){const g=c.G[i].reduce((a,b)=>a+b,0),n=c.N[i];
  /* Excel: allowance = TER(G+X)·(G+X) − TER(N)·N, each with its own TER rate */
  const tN=Math.round(TXK.ter(c.ptkp,n)*n),X=TXK.fix(x=>Math.round(TXK.ter(c.ptkp,g+x)*(g+x))-tN),tG=Math.round(TXK.ter(c.ptkp,g+X)*(g+X));
  const gm=guMonth(c.ptkp,g,n),sX=gm.X,sN=gm.tN,r=gm.rate/100;
  M.push({m:c.m1+i,g,n,X,tG,tN,xlX:c.xl.X[i],xlG:c.xl.tG[i],xlN:c.xl.tN[i],sX,sN,sRate:r*100,xRate:TXK.ter(c.ptkp,g+X)*100});sumXlX+=X;sumSys+=gm.tG;sumSysX+=sX}
 const G=c.G.reduce((a,r)=>a+r.reduce((x,y)=>x+y,0),0),N=c.N.reduce((a,b)=>a+b,0),iur=c.jht*7,mo=c.m2-c.m1+1;
 /* Excel December: full gross-up of the annual tax on G only (netto components are not in the A1) */
 const xA=TXK.fix(x=>TXK.a1({bruto:G+x,iur,ptkp:c.ptkp,months:mo}).tax),xF=TXK.a1({bruto:G+xA,iur,ptkp:c.ptkp,months:mo});
 /* System December (decision): netto components in the A1; allowance = PPh(G + N + X) − PPh(N) */
 const sY=guYear({B:G+N,C:N,iur,iurC:0,n:mo,ptkp:c.ptkp}),sA=sY.X,sF={tax:sY.tax,pkp:sY.F.pkp};
 const terPaidXl=M.reduce((a,m)=>a+m.tG,0),terPaidSys=sumSys;
 return {M,xA,xF,sA,sF,sY,sumSysX,G,N,terPaidXl,terPaidSys,match:M.every(m=>Math.abs(m.X-m.xlX)<=1&&Math.abs(m.tG-m.xlG)<=1&&m.tN===m.xlN)&&Math.abs(xF.tax-c.xl.annual)<1&&Math.abs(G+xA-c.xl.bruto)<1}}

/* ---------- case 3: death ---------- */
const TC3={ptkp:'TK/0',m1:4,m2:12,months:[[10693548,1258065,429826,319345],[8500000,1000000,411400,255000],[8500000,950000,411400,255000],[8500000,1050000,411400,255000],[8500000,1000000,411400,255000],[8500000,950000,411400,255000],[8500000,1000000,411400,255000],[8500000,1050000,411400,255000]],decBonus:6558904,
 xl:{ter:[495258,198228,197228,199228,198228,197228,198228,199228],neto:81799790.85,annual:109066387.8,tax:2753300,dec:2753300}};
function tc3(){const c=TC3,ter=c.months.map(m=>{const b=m[0]+m[1]+m[2];return Math.round(TXK.ter(c.ptkp,b)*b)});
 const bruto=c.months.reduce((a,m)=>a+m[0]+m[1]+m[2],0)+c.decBonus,iur=c.months.reduce((a,m)=>a+m[3],0),n=c.m2-c.m1+1;
 const xl=TXK.a1({bruto,iur,ptkp:c.ptkp,months:n,annual:neto=>neto+neto/12*(12-(c.m2-c.m1))});
 const sy=TXK.a1({bruto,iur,ptkp:c.ptkp,months:n,annual:neto=>neto/n*12}),sTax=pol('pph').death_prorate==='Yes'?Math.round(sy.tax/12*n):sy.tax,terPaid=ter.reduce((a,b)=>a+b,0);
 /* how the two annualisations differ when death happens in other months */
 const alt=[6,8,10,11].map(m2=>{const k=m2-c.m1+1;return {m2,k,xl:1+(12-(m2-c.m1))/12,sys:12/k}});
 return {ter,bruto,iur,n,xl,sy,sTax,terPaid,dec:sTax-terPaid,alt,match:ter.every((t,i)=>t===c.xl.ter[i])&&Math.abs(xl.neto-c.xl.neto)<0.01&&Math.abs(xl.net-c.xl.annual)<0.01&&xl.tax===c.xl.tax}}

/* ---------- page ---------- */
const r0=v=>rpN(Math.round(v));
const dRow=(l,a,b,note)=>'<tr><td>'+l+'</td><td class="r num">'+(a===''?'':r0(a))+'</td><td class="r num">'+(b===''?'':r0(b))+'</td><td class="r num">'+(a===''||b===''?'':(Math.round(b-a)?'<b style="color:var(--err,#b42318)">'+r0(b-a)+'</b>':'0'))+'</td><td class="mut small">'+(note||'')+'</td></tr>';
const tHead='<thead><tr><th>Item</th><th class="r">Excel</th><th class="r">System</th><th class="r">System − Excel</th><th>Note</th></tr></thead>';
const okChip=ok=>'<span class="chip '+(ok?'c-ok':'c-err')+'">'+(ok?'Excel formulas reproduced exactly':'Excel not reproduced')+'</span>';
V.taxchk=route=>{const a=tc1(),b=tc2(),c=tc3(),F=pphFixRows();
 const card=(n,t,ok,body,find)=>'<section class="card" style="overflow:hidden"><div class="tbar"><b>'+n+' · '+t+'</b>'+(ok==null?'':okChip(ok))+'</div>'+body+(find?'<div style="padding:10px 16px 14px"><b class="small">Findings</b><ol class="small" style="margin:6px 0 0 18px;line-height:1.7">'+find.map(x=>'<li>'+x+'</li>').join('')+'</ol></div>':'')+'</section>';
 const c1='<div class="tw"><table class="sa-t">'+tHead+'<tbody>'+dRow('PPh on income the employee bears (Jan–Jun)',a.xC.tax,a.sE.tC,'System includes the Jan–Jun bonus')+dRow('Tunjangan PPh (02) for the year',a.xX,a.sX,'Allowance = PPh(all + allowance) − PPh(Jan–Jun)')+dRow('Total bruto (08)',TC1.xl.brutoE,a.sB,'')+dRow('Biaya jabatan (09)',a.xE.bj,a.sE.bj,'')+dRow('PKP (16)',a.xE.pkp,a.sE.pkp,'')+dRow('PPh 21 for the year (17)',a.xE.tax,a.sE.tax,'')+dRow('Borne by the employee',a.xE.tax-a.xX,a.sE.tax-a.sX,'')+'</tbody></table></div>';
 const f1=['Rule applied (your decision): December recalculates the year; the company keeps bearing its part through the allowance, the employee bears the tax on the Jan–Jun income (Gross months).',
  'The only difference with the Excel: its “Netto” column leaves out the Jan–Jun bonus ('+r0(TC1.C.bonus)+') although the summary above it (C10) includes it. The system includes it, so the employee bears '+r0(a.sE.tax-a.sX)+' instead of '+r0(a.xE.tax-a.xX)+'. Without the bonus the system gives exactly the Excel figures.'];
 const c2='<div class="tw"><table class="sa-t"><thead><tr><th>Month</th><th class="r">Gross-up bruto</th><th class="r">Netto bruto</th><th class="r">TER % (gross-up)</th><th class="r">Excel allowance</th><th class="r">System allowance</th><th class="r">PPh on gross-up</th><th class="r">PPh on netto</th><th class="r">Diff</th></tr></thead><tbody>'+b.M.map(m=>'<tr><td>'+MONTHS_EN[m.m-1]+'</td><td class="r num">'+r0(m.g)+'</td><td class="r num">'+r0(m.n)+'</td><td class="r">'+m.xRate+'</td><td class="r num">'+r0(m.xlX)+'</td><td class="r num">'+r0(m.sX)+'</td><td class="r num">'+r0(m.tG)+'</td><td class="r num">'+r0(m.sN)+'</td><td class="r num">'+(m.sX-m.xlX?'<b style="color:var(--err,#b42318)">'+r0(m.sX-m.xlX)+'</b>':'0')+'</td></tr>').join('')+'</tbody></table></div>'+
  '<div class="tw"><table class="sa-t">'+tHead+'<tbody>'+dRow('Total bruto (08)',TC2.xl.bruto,b.G+b.N+b.sA,'System includes the netto components ('+r0(b.N)+') — your decision')+dRow('Tunjangan PPh (02) for the year',b.xA,b.sA,'System: PPh(all + allowance) − PPh(netto part)')+dRow('PKP (16)',b.xF.pkp,b.sF.pkp,'')+dRow('PPh 21 for the year (17)',TC2.xl.annual,b.sF.tax,'')+dRow('PPh withheld Jun–Nov (gross-up part)',b.terPaidXl,b.terPaidSys,'')+dRow('PPh 21 December',TC2.xl.annual,b.sF.tax-b.terPaidSys,'System deducts the PPh already withheld')+dRow('Tunjangan PPh December',TC2.xl.annual,b.sA-b.sumSysX,'Allowance for the year − allowances paid Jun–Nov')+'</tbody></table></div>';
 const f2=['Monthly: two TER rates as in the Excel (Pak CONTOH NAMA 5 example) — allowance = TER(gross-up + allowance) − TER(netto). All six months match the Excel.',
  'December: the netto “Tunjangan Lainnya” ('+r0(b.N)+') is now in the A1 (item 03), so the annual PPh is '+r0(b.sF.tax)+' instead of '+r0(TC2.xl.annual)+'. The allowance for the year covers everything except the tax on the netto part ('+r0(b.sY.tC)+'), which the employee bears.',
  'December PPh = annual PPh − PPh already withheld Jun–Nov; December allowance = allowance for the year − allowances already paid (can be negative). The Excel leaves “PPh already withheld” (row 18) empty.'];
 const c3='<div class="tw"><table class="sa-t">'+tHead+'<tbody>'+dRow('TER withheld Apr–Nov',TC3.xl.ter.reduce((x,y)=>x+y,0),c.terPaid,'Same TER table and rates')+dRow('Penghasilan neto (Apr–Dec, '+c.n+' months)',c.xl.neto,c.sy.neto,'')+dRow('Neto annualised',c.xl.net,c.sy.net,'System: neto ÷ '+c.n+' × 12 (your formula)')+dRow('PPh 21 for the year',c.xl.tax,c.sTax,pol('pph').death_prorate==='Yes'?'Prorated to months worked (policy)':'Not prorated (policy)')+dRow('PPh 21 in the final month',TC3.xl.dec,c.dec,'System deducts the TER already withheld')+'</tbody></table></div>';
 const f3=['Rule applied (your decision): neto ÷ months worked in the year × 12, PPh on that, not prorated back. Setting: PPh 21 Policy › Methods & Death.',
  'The Excel formula neto + neto ÷ 12 × (12 − (end − start)) equals this only for 9 months. Other months: '+c.alt.map(x=>MONTHS_EN[x.m2-1]+' ('+x.k+' months): Excel × '+(Math.round(x.xl*1000)/1000)+', system × '+(Math.round(x.sys*1000)/1000)).join('; ')+'.',
  'Final month = PPh for the year − TER already withheld ('+r0(c.terPaid)+') = '+r0(c.dec)+'. The Excel leaves the withheld TER empty.',
  'Web backend (PayrollController, gross-up branch, death) uses <code>+=</code> when annualising, which overstates PKP for gross-up employees who die. To fix in the backend phase.'];
 const c4='<div style="padding:12px 16px" class="small">When the termination is entered after that month’s payroll was posted with TER, the month must be recalculated as the final month and reported as a correction (pembetulan). The system lists these cases in <b>PPh Correction (Late Termination)</b> with the same columns as “Report PPh Migration Calculation”: before, after, difference, PTKP, method, NPWP, template, job level, location and company. Demo: '+F.length+' case(s)'+(F.length?' — '+esc(F.map(r=>r.e.nama+' '+r.p+': '+r0(r.b.pph)+' → '+r0(r.a.pph)).join('; ')):'')+'. Excel example: January TER 167.121 → final −168.113, difference 335.234 to refund.</div><div style="padding:0 16px 14px">'+B('Open PPh Correction','goto',{sm:1,p:1,id:'/pph_correction'})+'</div>';
 return ph('Tax Calculation Check','Your four Excel cases recomputed by the engine: first the Excel formulas reproduced exactly, then the system with the rules you decided on 25-11-2026, and the differences.',B('Export Excel','txkxl',{i:'dl'}))+
  '<div style="display:flex;flex-direction:column;gap:16px">'+card('1','Method change mid-year (Gross Jan–Jun, Gross Up Jul–Dec)',a.match,c1,f1)+card('2','Mix: gross-up and gross components (Jun–Dec)',b.match,c2,f2)+card('3','Death (Apr–Dec, gross method)',c.match,c3,f3)+card('4','Late termination — PPh correction',null,c4,null)+'</div>'};
L('/tax_check',{t:'taxchk',ti:'Tax Calculation Check',c:'',f:''});LIVE.add('/tax_check');
(function(){const path=IDX['/tax_simulation'];if(!path)return;const grp=path[path.length-2];if(!grp||!grp.k||grp.k.some(x=>x.r==='/tax_check'))return;const n=N('Tax Calculation Check','/tax_check');grp.k.splice(grp.k.findIndex(x=>x.r==='/tax_simulation')+1,0,n);n.top=path[0];IDX[n.r]=path.slice(0,-1).concat([n]);IDX_R[n.r]=n;LEAVES.push(n)})();
ACT.txkxl=()=>{const a=tc1(),b=tc2(),c=tc3(),hd=v=>({v,s:XS.hd}),R=[[hd('Case'),hd('Item'),hd('Excel'),hd('System'),hd('System − Excel')]],add=(k,l,x,s)=>R.push([k,l,x===''?'':xN(x),s===''?'':xN(s),x===''||s===''?'':xN(s-x)]);
 add('1 Method change','Tunjangan PPh',a.xX,a.sX);add('1 Method change','PPh 21 year',a.xE.tax,a.sE.tax);add('1 Method change','Borne by employee',a.xE.tax-a.xX,a.sE.tax-a.sX);
 b.M.forEach(m=>add('2 Mix','Allowance '+MONTHS_EN[m.m-1],m.xlX,m.sX));add('2 Mix','PPh 21 year',TC2.xl.annual,b.sF.tax);add('2 Mix','PPh 21 December',TC2.xl.annual,b.sF.tax-b.terPaidSys);add('2 Mix','Tunjangan PPh year',b.xA,b.sA);
 add('3 Death','Neto annualised',c.xl.net,c.sy.net);add('3 Death','PPh 21 months worked',c.xl.tax,c.sTax);add('3 Death','PPh 21 final month',TC3.xl.dec,c.dec);
 saveXlsx('Tax calculation check',xlsxBook([{name:'Check',rows:R,opt:{freezeRow:1,widths:[18,30,16,16,16]}}]))};
