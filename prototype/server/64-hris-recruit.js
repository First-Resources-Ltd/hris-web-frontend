/* ===== Recruitment setup as in the recruitment application of the colleague of the user (the user, 05-12-2026) =====
   Every list has its own code (the code of that application), the rejection reasons have its categories, the candidate sources
   show on the portal in an order, the costs are filled in at a step, and the SLA is one lead time per location (master Location). */
{const R=(r,ti,c,f,o)=>L(r,Object.assign({ti,add:'Add '+ti,q:'Search '+ti.toLowerCase()+'...',c,f,seed:[],st:1},o||{}));
 R('/recruitment_config/interview_competency','Interview Competency','Competency|Sub-competency#sub_competency|Description|Updated','Competency*|Sub-competency#sub_competency|Description:area');
 R('/recruitment_config/rejection_reason','Rejection Reason','Code|Category|Reason|Note Required#note_required|Updated','Code*|Category*:sel=General,Offering,Talent Pool,Reject|Reason*|Note Required#note_required:bool',{key:'code',rk:'code',rn:'reason'});
 R('/recruitment_config/document','Document','Code|Document|Applies to|Instructions|Updated','Code*|Document*|Applies to*:sel=All candidates,Experienced,Married,Requested manually|Instructions:area',{key:'code',rk:'code',rn:'document'});
 R('/recruitment_config/relationship','Relationship','Code|Relationship|Updated','Code*|Relationship*',{key:'code',rk:'code',rn:'relationship'});
 R('/recruitment_config/mcu_lab','MCU Laboratory','Code|Laboratory Name|Address|Phone|Updated','Code*|Laboratory Name*|Address*:area|Phone',{key:'code',rk:'code',rn:'laboratory_name'});
 R('/recruitment_config/candidate_source','Candidate Source','Code|Source Name|Show on Portal#show_on_portal|Order|Updated','Code*|Source Name*|Show on Portal#show_on_portal:bool|Order:num',{key:'code',rk:'code',rn:'source_name'});
 R('/recruitment_config/recruitment_cost','Recruitment Cost','Code|Cost Item|Type|Required|Filled In At|Updated','Code*|Cost Item*|Type*:sel=Fixed,Per Candidate|Filled In At*:sel=Screening,Interview,Technical Test,Psychotest,Offering,MCU,Onboarding|Required:bool',{key:'code',rk:'code',rn:'cost_item'});
 R('/recruitment_config/recruitment_sla','Recruitment SLA','Location|Location Name|Lead Time (days)#lead_time|Updated','Location*:ref=/lokasi>location,location_name|Lead Time (days)*#lead_time:num',{key:'location'});
 R('/recruitment_form_template','Form Template','Code|Template|Description|Updated','Code*|Template Name*#template|Description:area',{key:'code',rk:'code',rn:'template'})}
