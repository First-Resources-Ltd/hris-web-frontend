// The order in which prototype/src files are joined into one script (used by build.mjs and test/api-harness.cjs).
import { readdirSync } from 'node:fs';
import path from 'node:path';

const SCREENS = ['01-nav.js', '015-i18n.js', '02-spec.js', '03-spec2.js', '04-engine.js', '05-pages.js', '06-app.js', '07-payroll.js', '07b-paybase.js', '08-rest.js', '09-pm.js', '10-trx.js', '11-pay.js', '12-ext.js', '13-crystal.js', '14-rail.js', '15-policy.js', 'master-data.js', '16-master.js', '17-compile.js', '18-sidebar.js', '19-compile2.js', '20-compile3.js', '21-compile4.js', '22-compile5.js', '23-compile6.js', '24-useraccess.js', '25-compile7.js', '26-reports.js', '27-compile8.js', '28-tax.js', '29-audit.js', '30-payrule.js', '31-reports2.js', '32-taxcheck.js', '33-pphmethod.js', '35-compile9.js', '36-uat.js', '37-reports3.js', '37b-bulkdelete.js', '37c-zoomall.js', '37d-pdclist.js', '37e-uatpkg.js', '37f-tplcompany.js', '37g-kriteria.js', '37h-paysetup.js', '37i-cnbdiary.js', '37j-uat1.js', '37k-uat2.js', '37l-tpannual.js', '37m-uat3.js', '37n-kriteria2.js', '37o-indsk.js', '37p-sbs.js', '37q-tpl.js', '37r-lock.js', '37s-skform.js', '37t-uat4.js', '37u-home.js', '37v-migration.js', '37w-orgdesign.js', '37x-discipline.js', '37y-payroll4.js', '37z-thrsetup.js', '37za-ump.js', '37zb-pph.js', '37zc-saitem.js', '37zd-uat5.js', '37ze-uat6.js', '37zf-upload.js', '37zg-loanrec.js', '37zh-tpupload.js', '37zi-unpost.js', '37zj-indded.js', '37zl-login.js', '37zm-newhire.js', '37zn-review.js', '37zo-nikfix.js', '37zp-pph21final.js', '37zq-skdate.js', '37zr-pcndate.js', '37zs-selall.js', '37zt-empinfo.js', '37zu-todo.js', '37zv-guides.js', '37zk-freeze.js'];

/** root = frontend folder. apiFilter(file) can leave out api-*.js files (the test harness tests one group at a time). */
export function order(root, apiFilter = () => true) {
  const api = readdirSync(path.join(root, 'prototype/src')).filter((f) => /^api-.*\.js$/.test(f)).sort().filter(apiFilter);
  // api-hris connection (inactive in the review link): the engine, then one file per screen group
  return [...SCREENS, '38-api.js', ...api, '99-boot.js'];
}
