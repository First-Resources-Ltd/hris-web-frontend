# Connecting screens to api-hris

The screens in `prototype/src` are the approved design. They keep all data in one object `DB` (keyed by screen route,
e.g. `DB['/agama']`) and render from it. The connection to api-hris fills `DB` from the API and sends saves and deletes
to the API. The design files are not changed for this.

## Files

| File | What |
|---|---|
| `src/38-api.js` | Engine: `api()`, `apiMap()`, loading, sign-in with NIK, save/delete/bulk/upload hooks, "Sample data" banner. |
| `src/api-00-core.js` | Employees (`/personal_data_center`), used by almost every screen. |
| `src/api-NN-<group>.js` | One file per screen group. Each file only calls `apiMap()` and wraps screen functions for its own routes. |
| `order.mjs` | File order (build and test). `api-*.js` files are picked up automatically, sorted by name. |
| `test/api-harness.cjs` | Runs the screens in Node against the running backend: loads and renders every connected route. |

Backend (`../backend`): new endpoints for a group go in `routes/web-hris/<group>.php` (already inside the
authenticated route group), their access keys in `config/access_routes/<group>.php`, the code in
`app/Http/Controllers/WebHris/<Group>Controller.php`. Both folders are loaded automatically.

## How a screen is connected

```js
if (API_ON) {
  apiMap('/agama', {
    list: 'agama',                    // GET agama -> data[] (paginated endpoints are read in one page)
    key: 'kode',                      // identifies the row for update/delete
    create: 'POST agama', update: 'PUT agama', del: 'DELETE agama',
    row: (x) => ({ ...x, aktif: AK.toS(x.aktif) }),          // api row -> screen row (optional)
    body: (r) => ({ kode: r.kode, nama: r.nama, aktif: AK.toN(r.aktif) }), // screen row -> payload (optional)
  });
}
```

See the comment at the top of `38-api.js` for every option (`deps`, `reload`, `bulk`, `after`, `pageSize`, functions
instead of paths). Helpers: `api(method, path, data)`, `apiAll(path, q, method, pageSize)`, `apiLoad(route, force)`,
`AK` (value conversions: `toS`/`toN` for aktif, `sex`, `d` date, `dt` datetime, `yn`).

Rules:

1. **Match the screen, not the other way round.** The row given to the screen must have the field names the screen's
   `CFG[route].C` (columns) and `CFG[route].F` (form) use. Convert in `row`/`body`. Do not edit the design files
   (`01-…37-*.js`, `master-data.js`). If a custom screen needs different behaviour, wrap its function in your own file
   (`const _x = x; x = function () { … }`) and only for your routes.
2. **The payload must contain only real columns.** Many existing insert/update endpoints copy every input key into the
   model (`foreach ($input as $key => $value)`), so an extra key is an SQL error.
3. **Saving goes to the database, nothing else.** After a successful write the route is read again from the API.
   A failed write keeps the form open with the server's message.
4. **No table changes.** If a screen needs a new table or column, leave it on sample data (it shows the "Sample data"
   banner) and write down the proposed `ALTER/CREATE TABLE` for approval.
5. **New endpoints** use existing tables and follow `../backend/AGENTS.md` (types, `jsonTrue`/`jsonFalse`, imports).
6. A screen that has nothing to load (pure calculator, help page) sets `CFG[route].apiNone = true` in its group file so
   it does not show the "Sample data" banner.

## Test

```bash
cd frontend
node prototype/test/api-harness.cjs                         # every connected route
API_FILES=api-00-core.js,api-20-personnel.js node prototype/test/api-harness.cjs 2026010901 /new_employee
npm run build:hris                                           # rebuild public/hris/app.js for the browser
```

The harness signs in with `POST dev_login` (only on a local backend with `DEV_LOGIN=true`).
