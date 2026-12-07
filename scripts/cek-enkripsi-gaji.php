<?php
// Shows how the salary data is stored in the database of port 3200, without opening it, and then checks that every
// salary amount can only be read with the salary key. Prints no amount, name or employee ID.
$db = DB::connection(config('database.default'));
echo "\n== 1. Isi tabel gaji seperti yang tersimpan di database (tidak dibuka) ==\n";
$show = [
    ['employees', 'base_salary_encrypted', 'Gaji pokok karyawan'],
    ['transaction_lines', 'amount_encrypted', 'Nilai transaksi (SK gaji, income, potongan)'],
    ['payroll_results', 'totals_encrypted', 'Hasil gaji per karyawan'],
    ['payroll_result_lines', 'amount_encrypted', 'Rincian slip gaji'],
    ['payroll_payments', 'amount_encrypted', 'Transfer gaji'],
    ['employee_loans', 'principal_amount_encrypted', 'Pinjaman karyawan'],
];
foreach ($show as [$table, $column, $label]) {
    $n = $db->table($table)->whereNotNull($column)->count();
    $one = (string) $db->table($table)->whereNotNull($column)->orderBy('id')->value($column);
    echo str_pad($label, 45).' '.str_pad(number_format($n, 0, ',', '.').' baris', 14).' contoh: '.($one === '' ? '-' : substr($one, 0, 40).'...')."\n";
}
echo "\nAngka gaji tidak terlihat: yang tersimpan hanya kode acak. Tanpa kunci gaji, isi ini tidak bisa dibaca.\n";
echo "\n== 2. Pemeriksaan seluruh isian gaji ==\n";
try {
    $n = app(App\Services\Hris\SalaryStore::class)->check($db);
    echo 'OK: '.number_format($n, 0, ',', '.')." isian gaji diperiksa. Semuanya terenkripsi dan hanya terbuka dengan kunci gaji.\n";
} catch (Throwable $e) {
    echo "PERHATIAN: ada isian gaji yang tidak terenkripsi atau tidak terbuka dengan kunci gaji (".class_basename($e)."). Hubungi IT.\n";
}
