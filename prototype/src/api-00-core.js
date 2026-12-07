/* ===== api: employees (the data most screens look up) ===== */
if(API_ON){
 /* POST personal_data_center: every employee (active, inactive, resigned), same row format as the first web */
 const empRow=x=>({nik:x.nik,nama:x.nama,status:x.status||'Active',
  posisi:x.nama_posisi||x.nama_jabatan||'',kode_posisi:x.kode_posisi||'',department:x.nama_department||'',kode_department:x.kode_department||'',
  tingkat_jabatan:x.nama_tingkat_jabatan||'',kode_tingkat_jabatan:x.kode_tingkat_jabatan||'',tipe_karyawan:x.nama_tipe_karyawan||'',kode_tipe_karyawan:x.kode_tipe_karyawan||'',
  tipe_organisasi:x.nama_tipe_organisasi||'',kode_tipe_organisasi:x.kode_tipe_organisasi||'',
  lokasi_payroll:x.nama_lokasi_payroll||'',kode_lokasi_payroll:x.kode_lokasi_payroll||'',lokasi_fisik:x.nama_lokasi_fisik||'',kode_lokasi_fisik:x.kode_lokasi_fisik||'',
  kode_perusahaan:x.kode_perusahaan||'',nama_perusahaan:x.nama_perusahaan||'',
  tanggal_bergabung:AK.d(x.tanggal_bergabung),tanggal_resign:AK.d(x.tanggal_resign),tanggal_awal_tipe_karyawan:AK.d(x.tanggal_awal_tipe_karyawan),tanggal_akhir_kontrak:AK.d(x.tanggal_akhir_kontrak),
  jenis_kelamin:AK.sex(x.jenis_kelamin),tanggal_lahir:AK.d(x.tanggal_lahir),
  status_pernikahan:x.nama_status_pernikahan||'',kode_status_pernikahan:x.kode_status_pernikahan||'',agama:x.nama_agama||'',kode_agama:x.kode_agama||'',etnis:x.nama_etnis||'',kode_etnis:x.kode_etnis||'',
  email_kantor:x.email_kantor||'',email_pribadi:x.email_pribadi||'',no_telp_1:x.no_telp_01||'',no_telp_2:x.no_telp_02||'',alamat_ktp:x.alamat_ktp||'',alamat_domisili:x.alamat_domisili||'',
  nama_jabatan:x.nama_jabatan||'',upah:'',created_at:AK.dt(x.created_at),updated_at:AK.dt(x.updated_at)});
 apiMap('/personal_data_center',{list:{path:'personal_data_center',method:'POST',pageSize:20},row:empRow,key:'nik'});
}
