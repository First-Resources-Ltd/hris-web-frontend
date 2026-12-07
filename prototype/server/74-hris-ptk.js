/* ---------- PTK Rule: the lowest requester group is a JL Group of the master (the user, 06-12-2026). ESS compares the groups by
   the PTK Order of each JL Group (A lowest), which the bridge writes to ESS together with the rule. ---------- */
{const jlg=()=>(DB['/jl_group']||[]).filter(g=>g.aktif!=='Inactive'&&g.status!=='Inactive').slice().sort((a,b)=>String(a.urutan_ptk||'Z').localeCompare(String(b.urutan_ptk||'Z'))).map(g=>g.kode);
 if(typeof optsFrom37==='function')optsFrom37('/ptk_rule','lowest_requester_group',jlg);
 else{const f=((CFG['/ptk_rule']||{}).F||[]).find(x=>x.k==='lowest_requester_group');if(f)Object.defineProperty(f,'opts',{configurable:true,enumerable:true,get:()=>jlg(),set(){}})}}
