<?php

namespace Database\Seeders;

use App\Models\Barangay;
use App\Models\Municipality;
use App\Models\Purok;
use Illuminate\Database\Seeder;

/**
 * Address reference data: the six municipalities of Marinduque and their 218 barangays
 * (PSA PSGC list, via philatlas.com), plus Purok 1-7 in the five demo barangays of Boac.
 * Other barangays start without puroks; the admin adds them on the Puroks page.
 */
class BarangaySeeder extends Seeder
{
    /** Demo barangays in Boac, in seeding order. Balaring stays unused so archiving it succeeds in the demo. */
    public const NAMES = ['Murallon', 'Bantad', 'Mercado', 'Santol', 'Balaring'];

    public const DEMO_MUNICIPALITY = 'Boac';

    /** @var array<string, list<string>> */
    public const MARINDUQUE = [
        'Boac' => ['Agot', 'Agumaymayan', 'Amoingon', 'Apitong', 'Balagasan', 'Balaring', 'Balimbing', 'Balogo', 'Bamban', 'Bangbangalon', 'Bantad', 'Bantay', 'Bayuti', 'Binunga', 'Boi', 'Boton', 'Buliasnin', 'Bunganay', 'Caganhao', 'Canat', 'Catubugan', 'Cawit', 'Daig', 'Daypay', 'Duyay', 'Hinapulan', 'Ihatub', 'Isok I', 'Isok II Poblacion', 'Laylay', 'Lupac', 'Mahinhin', 'Mainit', 'Malbog', 'Maligaya', 'Malusak', 'Mansiwat', 'Mataas na Bayan', 'Maybo', 'Mercado', 'Murallon', 'Ogbac', 'Pawa', 'Pili', 'Poctoy', 'Poras', 'Puting Buhangin', 'Puyog', 'Sabong', 'San Miguel', 'Santol', 'Sawi', 'Tabi', 'Tabigue', 'Tagwak', 'Tambunan', 'Tampus', 'Tanza', 'Tugos', 'Tumagabok', 'Tumapon'],
        'Buenavista' => ['Bagacay', 'Bagtingon', 'Barangay I', 'Barangay II', 'Barangay III', 'Barangay IV', 'Bicas-bicas', 'Caigangan', 'Daykitin', 'Libas', 'Malbog', 'Sihi', 'Timbo', 'Tungib-Lipata', 'Yook'],
        'Gasan' => ['Antipolo', 'Bachao Ibaba', 'Bachao Ilaya', 'Bacongbacong', 'Bahi', 'Bangbang', 'Banot', 'Banuyo', 'Barangay I', 'Barangay II', 'Barangay III', 'Bognuyan', 'Cabugao', 'Dawis', 'Dili', 'Libtangin', 'Mahunig', 'Mangiliol', 'Masiga', 'Matandang Gasan', 'Pangi', 'Pingan', 'Tabionan', 'Tapuyan', 'Tiguion'],
        'Mogpog' => ['Anapog-Sibucao', 'Argao', 'Balanacan', 'Banto', 'Bintakay', 'Bocboc', 'Butansapa', 'Candahon', 'Capayang', 'Danao', 'Dulong Bayan', 'Gitnang Bayan', 'Guisian', 'Hinadharan', 'Hinanggayon', 'Ino', 'Janagdong', 'Lamesa', 'Laon', 'Magapua', 'Malayak', 'Malusak', 'Mampaitan', 'Mangyan-Mababad', 'Market Site', 'Mataas na Bayan', 'Mendez', 'Nangka I', 'Nangka II', 'Paye', 'Pili', 'Puting Buhangin', 'Sayao', 'Silangan', 'Sumangga', 'Tarug', 'Villa Mendez'],
        'Santa Cruz' => ['Alobo', 'Angas', 'Aturan', 'Bagong Silang Poblacion', 'Baguidbirin', 'Baliis', 'Balogo', 'Banahaw Poblacion', 'Bangcuangan', 'Banogbog', 'Biga', 'Botilao', 'Buyabod', 'Dating Bayan', 'Devilla', 'Dolores', 'Haguimit', 'Hupi', 'Ipil', 'Jolo', 'Kaganhao', 'Kalangkang', 'Kamandugan', 'Kasily', 'Kilo-kilo', 'Kiñaman', 'Labo', 'Lamesa', 'Landy', 'Lapu-lapu Poblacion', 'Libjo', 'Lipa', 'Lusok', 'Maharlika Poblacion', 'Makulapnit', 'Maniwaya', 'Manlibunan', 'Masaguisi', 'Masalukot', 'Matalaba', 'Mongpong', 'Morales', 'Napo', 'Pag-asa Poblacion', 'Pantayin', 'Polo', 'Pulong-Parang', 'Punong', 'San Antonio', 'San Isidro', 'Tagum', 'Tamayo', 'Tambangan', 'Tawiran', 'Taytay'],
        'Torrijos' => ['Bangwayin', 'Bayakbakin', 'Bolo', 'Bonliw', 'Buangan', 'Cabuyo', 'Cagpo', 'Dampulan', 'Kay Duke', 'Mabuhay', 'Makawayan', 'Malibago', 'Malinao', 'Maranlig', 'Marlangga', 'Matuyatuya', 'Nangka', 'Pakaskasan', 'Payanas', 'Poblacion', 'Poctoy', 'Sibuyao', 'Suha', 'Talawan', 'Tigwi'],
    ];

    /** Demo puroks per demo barangay; the demo guardians live in Purok 1-7. */
    public const DEMO_PUROKS = 7;

    public function run(): void
    {
        foreach (self::MARINDUQUE as $municipalityName => $barangays) {
            $municipality = Municipality::firstOrCreate(['name' => $municipalityName]);

            foreach ($barangays as $name) {
                Barangay::firstOrCreate(['municipality_id' => $municipality->id, 'name' => $name]);
            }
        }

        foreach (self::demoBarangays() as $barangay) {
            foreach (range(1, self::DEMO_PUROKS) as $number) {
                Purok::firstOrCreate(['barangay_id' => $barangay->id, 'name' => "Purok {$number}"]);
            }
        }
    }

    /**
     * The demo barangays of Boac, in NAMES order.
     *
     * @return list<Barangay>
     */
    public static function demoBarangays(): array
    {
        $boac = Municipality::where('name', self::DEMO_MUNICIPALITY)->firstOrFail();
        $byName = Barangay::where('municipality_id', $boac->id)->whereIn('name', self::NAMES)->get()->keyBy('name');

        return array_map(fn (string $name): Barangay => $byName[$name], self::NAMES);
    }
}
