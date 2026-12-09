/* ===== Recruitment as in the old recruitment app (the user, 08-12-2026) =====
   The process and the UX follow the old app (Flutter, lib/modules/recruitment); the look is the one of HRIS. The menu has the
   groups of the old app: Dashboard, Transaction, Master and Configuration, plus Module overview and Recruitment Report Builder,
   which are new in HRIS. Onboarding and Psychotest are steps of Recruitment Process in the old app, not menus.
   Rights: the menus and buttons of User Group, as everywhere in HRIS. The server turns them into the actions of the old app
   (hris-backend RecruitmentAccess) and sends them as SRV.me.rec_keys; recCan('recruitment_process.pass_step') reads them. */
const RECK=k=>{const K=(SRV.me||{}).rec_keys;return Array.isArray(K)&&K.includes(k)};
const recCan=RECK;
/* C&B Proposal: payroll's right on Recruitment Process (C&B and onboarding). It is granted in User Group; the sidebar shows
   Recruitment Process for it, as the old app did. */
const RCNBP='/recruitment_cnb_proposal';
L(RCNBP,{ti:'C&B Proposal',c:'',f:''});
{const rec=(IDX['g:rec']||[])[0];
 if(rec){
  const leaf=(r,l)=>{const n=IDX_R[r]||I(l,r,'R');n.l=l;n.hid=0;n.top=rec;return n};
  const grp=(g,l,k)=>({g,l,k});
  const tree=[
   leaf('/recruitment_dashboard','Dashboard'),
   grp('rec-x','Transaction',[
    leaf('/recruitment_cnb_approval','C&B Approval'),
    leaf('/recruitment_candidate_database','Candidate Database'),
    leaf('/recruitment_candidate_personal_data_center','Candidate Personal Data Center'),
    leaf('/recruitment_employee_request','Employee Request (PTK)'),
    leaf('/recruitment_failed_candidate','Failed Candidates'),
    leaf('/recruitment_job_vacancy','Job Vacancy'),
    leaf('/recruitment_process','Recruitment Process'),
    leaf('/recruitment_shortlist','Shortlist'),
    leaf('/recruitment_contract_letter','Contract Letters'),
    Object.assign(leaf(RCNBP,'C&B Proposal (rights for payroll)'),{sbHide:1})]),
   grp('rec-m','Master',[
    leaf('/recruitment_config/candidate_source','Candidate Source'),
    leaf('/recruitment_config/company_letter','Company Letter'),
    leaf('/recruitment_config/document','Document'),
    leaf('/recruitment_config/interview_competency','Interview Competency'),
    leaf('/recruitment_config/mcu_lab','MCU Laboratory'),
    leaf('/recruitment_config/rejection_reason','Rejection Reason'),
    leaf('/recruitment_config/relationship','Relationship')]),
   grp('rec-t','Configuration',[
    leaf('/recruitment_form_template','Form Template'),
    leaf('/recruitment_config/process_template','Interview Template'),
    leaf('/recruitment_config/mcu_template','MCU Template'),
    leaf('/recruitment_config/recruitment_cost','Recruitment Cost'),
    leaf('/recruitment_config/recruitment_sla','Recruitment SLA'),
    leaf('/recruitment_config/recruitment_template','Recruitment Template'),
    leaf('/ptk_rule','PTK Rule')]),
   leaf('/recruitment_report_builder','Recruitment Report Builder')];
  // the old leaves that are not menus of the old app stay out of the tree (their pages are not reached from the menu)
  ['/recruitment_onboarding','/recruitment_psychotest'].forEach(r=>{if(IDX_R[r])IDX_R[r].hid=1});
  rec.k=tree;
  // the index follows the new tree
  (function walk(list,path){list.forEach(n=>{if(!n.k){IDX[n.r]=path.concat([n]);IDX_R[n.r]=n;if(!LEAVES.includes(n))LEAVES.push(n);return}
   IDX['g:'+n.g]=path.concat([n]);walk(n.k,path.concat([n]))})})(tree,[rec]);
  ['/recruitment_dashboard','/recruitment_employee_request','/recruitment_job_vacancy','/recruitment_candidate_database','/recruitment_candidate_personal_data_center',
   '/recruitment_process','/recruitment_cnb_approval','/recruitment_shortlist','/recruitment_failed_candidate','/recruitment_contract_letter',RCNBP].forEach(r=>LIVE.add(r))}}
/* the sidebar leaves out what is only a right */
{const _sbl76=sbLeaves;sbLeaves=function(n,hit){return _sbl76.call(this,n,l=>!l.sbHide&&hit(l))}}

/* Screens that are still being made like the old app show that, instead of data of another source (removed one by one). */
const RECTODO=new Set(['/recruitment_dashboard','/recruitment_candidate_personal_data_center','/recruitment_process','/recruitment_cnb_approval',
 '/recruitment_shortlist','/recruitment_failed_candidate','/recruitment_contract_letter',RCNBP]);
{const _canMenu76=canMenu;canMenu=function(r){if(RECTODO.has(r)&&SRV.me){const M=SRV.me.menus;return M===null||!!(M||{})[r]}return _canMenu76.apply(this,arguments)};
 const _page76=page;page=function(){const r=S.v;if(RECTODO.has(r)&&SRV.ready&&S.auth){const n=IDX_R[r]||{};
   return ph(n.l||'Recruitment','')+'<div class="card empty" style="padding:40px">'+ic('clock',22)+'<p style="margin:10px 0 0"><b>This screen is being made the same as in the old recruitment app.</b><br><span class="mut small">It will open here with the data of the recruitment portal.</span></p></div>'}
  return _page76.apply(this,arguments)}}
