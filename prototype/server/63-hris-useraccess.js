/* ===== User Access as in Crystal (the user, 05-12-2026) =====
   User Group: type Ordinary / Company Administrator / Administrator; Member Type User or Non User (members by criteria).
   User: Payroll (may see payroll data), User ID Expiration, and Open → Activate → Inactivate → Reactivate. */
{
const XMK=[['company','/perusahaan','Companies'],['organization','/department','Organizations'],['job_title','/posisi','Job Titles'],['job_level','/tingkat_jabatan','Job Levels'],['location','/lokasi','Locations'],['employee_type','/tipe_karyawan','Employee Types']];
const nmX=(c,k)=>{try{return nmOf(c,k)||k}catch(e){return k}};
/* status buttons on the users, Members on the Non User groups, the type on the groups */
const _v=SRVX[XADM];SRVX[XADM]=function(r){let h=_v.apply(this,arguments);const P=xp(r);if(typeof h!=='string'||!P.users)return h;
 if(P.tab==='users')P.users.forEach(u=>{const a=u.status==='Open'?['Activate','Active']:u.status==='Active'?['Inactivate','Inactive']:['Reactivate','Active'];
  h=h.replace('data-act="xuadd" data-id="'+u.id+'" type="button">Edit</button>','data-act="xuadd" data-id="'+u.id+'" type="button">Edit</button>'+B(a[0],'xust',{sm:1,id:u.id+'|'+a[1]})+(u.expires_on?'<span class="mut small" title="User ID Expiration">until '+esc(dfmt(u.expires_on))+'</span>':'')+(u.payroll===false?'<span class="chip" title="Payroll = No">No payroll</span>':''))});
 if(P.tab==='groups')(P.groups||[]).forEach(g=>{if((g.member_rule||{}).member==='Non User')h=h.replace('data-act="xgadd" data-id="'+g.id+'" type="button">Edit</button>','data-act="xgadd" data-id="'+g.id+'" type="button">Edit</button>'+B('Members','xgmem',{sm:1,id:g.id}))});
 return h};
ACT.xust=v=>{const [id,st]=String(v).split('|'),P=xp(XADM),u=P.users.find(x=>String(x.id)===id);if(!u)return;
 const b={version:u.version,name:u.name,employee_no:u.employee_no||null,email:u.email||null,group_id:u.group_id,status:st,is_admin_view:!!u.is_admin_view,payroll:u.payroll!==false,expires_on:u.expires_on||null};
 ['initiator','extra_menus','extra_menu_release','extra_data_scope'].forEach(k=>{if(u[k]!=null)b[k]=u[k]});
 xDo(XADM,'Saving…',()=>sapi('PUT','users/'+u.id,b),()=>u.user_id+' is '+(st==='Active'?'active':'inactive')+'.')};
/* the user form: Payroll and User ID Expiration; the status changes with the buttons of the list */
ACT.xuadd=id=>{const P=xp(XADM),u=P.users.find(x=>String(x.id)===String(id)),G=P.groups.filter(x=>(x.status==='Active'||u&&x.id===u.group_id)&&(x.member_rule||{}).member!=='Non User'),gn=x=>x.code+' - '+x.name;
 xForm({t:u?'Edit user '+u.user_id:'Add user',route:'',r:XADM,note:u?'Status: '+u.status+'. Use Activate, Inactivate or Reactivate in the list.':'A new user is Open; click Activate in the list when it may sign in.',
  fields:Object.assign(u?{}:{user_id:{type:'text',required:true,label:'User ID'}},{name:{type:'text',required:true,label:'User Name'},employee_no:{type:'emp',required:true,label:'Employee'},email:{type:'email',label:'E-mail'},group:{type:'sel',options:G.map(gn),required:true,label:'User Group'},
   payroll:{type:'sel',options:['Yes','No'],required:true,label:'Payroll (may see payroll, PPh 21, BPJS and loan data)'},expires_on:{type:'date',label:'User ID Expiration (empty = never)'}}),
  vals:u?Object.assign({},u,{group:(G.find(x=>x.id===u.group_id)&&gn(G.find(x=>x.id===u.group_id)))||'',payroll:u.payroll===false?'No':'Yes'}):{payroll:'Yes'},
  ok:async d=>{const b={name:d.name,employee_no:d.employee_no||null,email:d.email||null,group_id:(G.find(x=>gn(x)===d.group)||{}).id,status:u?u.status:'Open',is_admin_view:u?!!u.is_admin_view:false,payroll:d.payroll!=='No',expires_on:d.expires_on||null};
   if(u){['initiator','extra_menus','extra_menu_release','extra_data_scope'].forEach(k=>{if(u[k]!=null)b[k]=u[k]});await sapi('PUT','users/'+u.id,Object.assign({version:u.version},b));return 'The user is saved.'}
   xOnce(await sapi('POST','users',Object.assign({user_id:d.user_id},b)));return 'The user is added as Open.'}})};
/* the group form: User Group Type, Member Type and the Member by Criteria */
ACT.xgadd=id=>{const x=xp(XADM).groups.find(z=>String(z.id)===String(id)),b=xGroupBody(x||{}),mr=b.member_rule||{},crit=mr.criteria||[];
 const F=Object.assign(x?{}:{code:{type:'text',required:true,label:'Code'},type:{type:'sel',options:['Ordinary','Company Administrator','Administrator'],required:true,label:'User Group Type'}},
  {name:{type:'text',required:true,label:'User Group'},member:{type:'sel',options:['User','Non User'],required:true,label:'Member Type (Non User = the employees who meet the member criteria)'},
   trustee:{type:'sel',options:['All','Selected'],required:true,label:'Company Trustee (Company Administrator: Selected)'},companies:{type:'text',label:'Company codes (for Selected, separated by commas)'}}),
  v={name:b.name||'',member:mr.member||'User',trustee:mr.trustee||'All',companies:b.companies.join(', '),status:b.status,type:'Ordinary'};
 Object.keys(XSC).forEach(k=>{F['on_'+k]={type:'bool',required:true,label:'Data Trustee: limit by '+XSC[k][1]};F['in_'+k]={type:'text',label:XSC[k][1]+' (codes, separated by commas)'};v['on_'+k]=b.criteria[k]?'Yes':'No';v['in_'+k]=(b.data_scope[k]||[]).join(', ')});
 F.on_dep={type:'bool',required:true,label:'Data Trustee: Dependency (own organization and below)'};v.on_dep=b.criteria.dep?'Yes':'No';
 XMK.forEach(([k,c,l])=>{F['m_'+k]={type:'text',label:'Member by Criteria (Non User) - '+l+' (codes, separated by commas)'};v['m_'+k]=crit.filter(z=>z.kind===k).map(z=>z.code).join(', ')});
 F.status={type:'sel',options:['Active','Inactive'],required:true,label:'Status'};
 xForm({t:x?'Edit group '+x.code+' ('+x.type+')':'Add group',route:'',r:XADM,fields:F,vals:v,note:'Administrator: every menu and all data. Company Administrator: every menu, the data of its companies. Ordinary: its menus (button Menus) and its Data Trustee.',
  ok:async d=>{b.name=d.name;b.status=d.status;const cr=[];XMK.forEach(([k,c])=>xCodes(d['m_'+k]).forEach(code=>cr.push({kind:k,code:xCode(xMS(c),code)})));
   b.member_rule=Object.assign({},b.member_rule,{trustee:d.trustee,member:d.member,criteria:d.member==='Non User'?cr:[]});
   b.companies=d.trustee==='All'?[]:xCodes(d.companies).map(c=>xCode(xMS('/perusahaan'),c));b.criteria.dep=d.on_dep==='Yes';
   Object.keys(XSC).forEach(k=>{b.criteria[k]=d['on_'+k]==='Yes';b.data_scope[k]=xCodes(d['in_'+k]).map(c=>xCode(xMS(XSC[k][0]),c))});
   if(x)await sapi('PUT','access-groups/'+x.id,Object.assign({version:x.version},b));else await sapi('POST','access-groups',Object.assign({code:d.code,type:d.type},b));return 'The group is saved.'}})};
/* the members of a Non User group */
ACT.xgmem=id=>{const x=xp(XADM).groups.find(z=>String(z.id)===String(id));if(!x)return;
 srvWork('Loading…',()=>sapi('GET','access-groups/'+x.id+'/members').then(R=>()=>openModal({k:'info',w:760,t:'Members of '+esc(x.name),
  b:'<p class="small mut" style="margin-top:0">'+R.length+' active employee(s) meet the criteria: '+esc(((x.member_rule||{}).criteria||[]).map(z=>(XMK.find(m=>m[0]===z.kind)||[,,z.kind])[2]+' '+nmX((XMK.find(m=>m[0]===z.kind)||[])[1],z.code)).join('; '))+'</p>'+
   '<div style="max-height:420px;overflow:auto">'+xTable([['Employee ID'],['Name'],['Company'],['Organization'],['Job Title'],['Location']],R.map(e=>'<tr><td>'+esc(e.employee_no)+'</td><td>'+esc(e.full_name)+'</td><td>'+esc(nmX('/perusahaan',e.company_code))+'</td><td>'+esc(nmX('/department',e.department_code))+'</td><td>'+esc(nmX('/posisi',e.job_title_code))+'</td><td>'+esc(nmX('/lokasi',e.physical_location_code))+'</td></tr>'),'Nobody meets the criteria.')+'</div>'}),e=>()=>toast(esc(e.message),'err'))).then(f=>f&&f())};
}
