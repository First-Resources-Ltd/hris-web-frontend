/* ===== Port 3200 only: Organization Type and Organization Group are one master, "Organization Group" (the user, 04-12-2026).
   The organizations already carry a type (kode_tipe_organisasi / nama_tipe_organisasi) and the separate group master was never
   filled, so the group now reads and writes the type fields of the organization: no data has to move. The old /org_group
   master and the "Organization Type" name are no longer shown. Port 3100 and the UAT package are unchanged. ===== */
{
 const OG='/tipe_organisasi',OGK='kode_tipe_organisasi',OGN='nama_tipe_organisasi',OGL='Organization Group';
 // the master: the same 17 records, under the group name
 const m=CFG[OG];if(m)Object.assign(m,{ti:OGL,su:'Groups organizations for reporting. One organization can be in one group only.',add:'Add '+OGL,q:'Search group...'});
 if(IDX_R[OG])IDX_R[OG].l=OGL;
 // labels everywhere (forms, lists, employee data, uploads, Excel)
 Object.assign(EN,{'Tipe Organisasi':OGL,'Nama Tipe Organisasi':OGL,'Kode Tipe Organisasi':OGL+' Code','Add Tipe Organisasi':'Add '+OGL,'Organization Type':OGL});
 if(RESOLVE.tipe_organisasi)RESOLVE.tipe_organisasi[1]=OGL;
 // the Organization form: one group field, on the type data; the empty old group field goes
 const d=CFG['/department'];if(d&&d.F){d.F=d.F.filter(f=>f.k!=='kode_org_group');d.F.forEach(f=>{if(f.arg===OG)f.l=OGL})}
 // Organization Design: one task "Organization Group" (the group page); the separate type task goes
 const w=BWS['/organization_design'];if(w)w.tasks=w.tasks.filter(t=>t[1]!==OG);
 BWV.ogdetail=route=>grpDetail(route,'og',OG,'/department',OGK,'Organizations in this group (one organization belongs to one group)','Organization');
 XMXL.ogdetail=OG;
 // Data Migration: the Organization Group step fills the same master
 MIGSTEPS.forEach(s=>s[1].forEach(x=>{if(x[0]==='/org_group')x[0]=OG}));
 // adding or removing an organization on the group page also keeps the group name of that organization
 const _add53=ACT.bgadd;ACT.bgadd=(id,b)=>{const v=(document.getElementById('bg_add')||{}).value,[f,g]=String(id).split('|');
  if(f===OGK&&v){const x=refFind('/department',v);if(x&&!x[OGK]){x[OGN]=nmOf(OG,g)||''}}return _add53(id,b)};
 const _rm53=ACT.bgrm;ACT.bgrm=(id,b)=>{const [f,k]=String(id).split('|');if(f===OGK&&b&&b.dataset.r==='/department'){const x=refFind('/department',k);if(x)x[OGN]=''}return _rm53(id,b)};
 // Home: the workforce per group follows the type of the organization
 orgHasGroup37=()=>(DB['/department']||[]).some(x=>x[OGK]);
 orgGroupOf37=e=>{const x=refFind('/department',e.kode_department)||{};if(orgHasGroup37()){const g=refFind(OG,x[OGK]);return g?g.nama:(x[OGN]||'Group not set')}const t=orgTop37(x);return t?(t.nama||t.kode):'—'};
 // Organization List: one "Organization Group" column instead of Group (always empty) and Type
 BWV.orglist=route=>{const q=qf(route,'ol'),M=empCnt(),R=refRows('/department').filter(x=>x.aktif!=='Inactive'&&M['d'+x.kode]&&(!q||(x.kode+' '+x.nama).toLowerCase().includes(q)));
  return card('Organization List','Active organizations that have employees · '+R.length,tbl(['Code','Organization','Level','Parent',OGL,['Employees',1]],lim(R).map(x=>'<tr><td class="mut">'+esc(x.kode)+'</td><td><button class="lnk" data-act="bwsedit" data-r="/department" data-id="'+x.id+'">'+esc(x.nama)+'</button></td><td>'+esc(nmOf('/org_level',x.kode_org_level)||x.kode_org_level||'—')+'</td><td>'+esc(nmOf('/department',x.parent_code)||'—')+'</td><td>'+esc(nmOf(OG,x[OGK])||x[OGN]||'—')+'</td><td class="r num">'+M['d'+x.kode]+'</td></tr>')),bq(route,'ol','Search organization...'))};
 // Organization Structure: the first time it opens, the top two levels are open, so the divisions show at once
 const _org53=V.org;V.org=route=>{const P=pst(route);if(!P.open){const Dp=(DB['/department']||[]).filter(x=>x.aktif!=='Inactive'),has=new Set(Dp.map(x=>x.kode)),top=Dp.filter(x=>!x.parent_code||!has.has(x.parent_code)).map(x=>x.kode);
  P.open=top.concat(Dp.filter(x=>top.includes(x.parent_code)).map(x=>x.kode))}return _org53(route)};
 const _noemp53=BWV.orgnoemp;BWV.orgnoemp=route=>{const h=_noemp53(route);return typeof h==='string'?h.replace('<th>Type</th>','<th>'+OGL+'</th>'):h};
}
