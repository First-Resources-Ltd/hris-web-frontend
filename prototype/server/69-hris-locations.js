/* ===== Work locations of the data access (the user, 05-12-2026) =====
   "Untuk work location itu bs dimana saja yg menjadi akses dia": a work location may be any location, but a user picks only the
   locations of the data access (SRV.me.locations from the server; null = every location). The server checks it again. */
{const XWL=['kode_lokasi_fisik','after_location'];
 const _rp69=rpPick;rpPick=function(f,v,opts,err,extra){const L=SRV.me&&SRV.me.locations;
  if(f&&XWL.includes(f.k)&&Array.isArray(L)&&Array.isArray(opts))opts=opts.filter(o=>L.includes(String(o[0]))||String(o[0])===String(v||''));
  return _rp69.call(this,f,v,opts,err,extra)}}
