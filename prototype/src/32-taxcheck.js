/* ===== 32 Tax Calculation Check: the cases came from payroll data of the company and are not kept in this repository. ===== */
V.taxchk=route=>ph('Tax Calculation Check','')+'<section class="card" style="padding:20px"><p class="mut">The example cases of this check are not included in this repository. Use the TER Report and the Tax Simulation.</p></section>';
L('/tax_check',{t:'taxchk',ti:'Tax Calculation Check',c:'',f:''});LIVE.add('/tax_check');
(function(){const path=IDX['/tax_simulation'];if(!path)return;const grp=path[path.length-2];if(!grp||!grp.k||grp.k.some(x=>x.r==='/tax_check'))return;const n=N('Tax Calculation Check','/tax_check');grp.k.splice(grp.k.findIndex(x=>x.r==='/tax_simulation')+1,0,n);n.top=path[0];IDX[n.r]=path.slice(0,-1).concat([n]);IDX_R[n.r]=n;LEAVES.push(n)})();
ACT.txkxl=()=>toast('No example cases in this repository.','err');
