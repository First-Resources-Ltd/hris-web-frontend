import Script from 'next/script';

/**
 * The prototype (approved design, prototype/src) for every screen that is not migrated to Next.js yet,
 * built to public/hris by `npm run build:hris`. It renders itself into #root (pages) and #ov (dialogs).
 * window.HRIS_API turns on the connection to api-hris (prototype/src/38-api.js). The address comes from
 * NEXT_PUBLIC_API_URL (default http://localhost:8001); set NEXT_PUBLIC_API_URL=off to show the sample data only.
 * window.HRIS_NEXT turns on the migration bridge (prototype/src/39-nextbridge.js): /#/<route> opens a screen and
 * migrated routes go to their Next.js page.
 */
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001';
/* sign-in (NIK + password) goes to the users service; default: the api-hris address with api-users-new */
const USERS_URL = process.env.NEXT_PUBLIC_USERS_API_URL || API_URL.replace('api-new-hris-ai', 'api-users-new');
const apiConfig = (API_URL === 'off' ? '' : `window.HRIS_API=${JSON.stringify({ base: API_URL.replace(/\/$/, '') + '/api', users: USERS_URL.replace(/\/$/, '') })};`) + 'window.HRIS_NEXT=true;';

export default function Home() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: apiConfig }} />
      <div id="root" />
      <div id="ov" />
      <Script src="/hris/app.js" strategy="afterInteractive" />
    </>
  );
}
