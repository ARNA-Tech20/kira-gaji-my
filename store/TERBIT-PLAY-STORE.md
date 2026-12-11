# Senarai semak terbit ke Google Play: KIRA CUKAI

Untuk sesiapa (atau ejen) yang menguruskan pelancaran. Laluan: **akaun pembangun personal → ujian tertutup 12 penguji × 14 hari → mohon production**.

## 1. Identiti app (muktamad)

| Item | Nilai |
|---|---|
| Nama di Play | `KIRA CUKAI: LHDN & Resit` |
| Nama di telefon | `KIRA CUKAI` |
| Pakej | `com.rickyazwan.kiracukai` (tidak boleh ditukar selepas AAB pertama) |
| Versi | 1.13.0 |
| Bahasa lalai | Bahasa Melayu (ms-MY) |
| Harga | Percuma, dengan langganan dalam app dan iklan |
| Edaran | Malaysia sahaja |

## 2. Perlu dibuat oleh pemilik akaun dahulu

| # | Langkah | Di mana |
|---|---|---|
| 1 | Hidupkan GitHub Pages: branch `main`, folder `/docs` | GitHub repo → Settings → Pages |
| 2 | Isi emel sokongan menggantikan `[emel sokongan]` dalam `docs/privacy.html` dan `store/privacy.html` | Repo |
| 3 | Cipta Access token Expo, simpan sebagai rahsia repo `EXPO_TOKEN` | expo.dev → Account settings → Access tokens; GitHub → Settings → Secrets and variables → Actions |
| 4 | Jalankan aliran kerja **Release** (Run workflow, submit = false) | GitHub → Actions → Release |
| 5 | Muat turun AAB dari Releases → `aab-terkini` | GitHub → Releases |

Langkah 4 membina AAB bertandatangan di EAS (kira-kira 15–30 minit). EAS menjana dan menyimpan kunci muat naik secara automatik. Jika langkah "Bina AAB" gagal dengan mesej keystore, jalankan sekali di PC: `npx eas-cli credentials` → Android → production → Set up a new keystore, kemudian ulang langkah 4.

Dasar privasi akan hidup di: `https://arna-tech20.github.io/kira-gaji-my/privacy.html`

## 3. Play Console: cipta app

| Langkah | Isi |
|---|---|
| Create app | Nama `KIRA CUKAI: LHDN & Resit`, bahasa Bahasa Melayu, App, Free |
| Pengisytiharan | Tandakan dasar pembangun dan undang-undang eksport AS |

## 4. App content (Policy → App content)

| Borang | Jawapan |
|---|---|
| Privacy policy | URL dasar privasi di atas |
| App access | Semua fungsi tersedia tanpa log masuk |
| Ads | Ya, app mengandungi iklan |
| Content rating | Kategori Utility/Productivity; jawab "Tidak" untuk semua kandungan sensitif |
| Target audience | 18 tahun ke atas sahaja; tidak menarik minat kanak-kanak |
| News app | Tidak |
| Data safety | Lihat bahagian 5 |
| Government apps | Tidak (app bebas, tidak mewakili LHDN) |
| Financial features | App tidak menyediakan perkhidmatan kewangan (kalkulator anggaran sahaja) |
| Health | Tidak |
| Advertising ID | Ya, digunakan untuk iklan (AdMob) |

## 5. Data safety

App sendiri tidak menghantar data keluar (resit, gambar dan kiraan kekal dalam telefon). Isytihar data yang dikumpul oleh **Google AdMob SDK**:

| Jenis data | Dikumpul | Dikongsi | Tujuan |
|---|---|---|---|
| Lokasi anggaran (daripada IP) | Ya | Ya | Iklan, analitik, pencegahan penipuan |
| ID peranti atau lain (Advertising ID) | Ya | Ya | Iklan, analitik, pencegahan penipuan |
| Interaksi app (interaksi iklan) | Ya | Ya | Iklan, analitik |
| Diagnostik (log ranap, prestasi) | Ya | Tidak | Analitik |

Soalan umum: data disulitkan semasa dihantar **Ya**; pengguna boleh minta data dipadam **Tidak berkenaan** (tiada akaun; data app dipadam dengan nyahpasang). Semak semula dengan panduan AdMob terkini sebelum hantar.

## 6. Store listing (Grow → Store presence → Main store listing)

| Medan | Fail |
|---|---|
| Nama, keterangan pendek, keterangan penuh | `store/listing.md` |
| Ikon 512×512 | `store/icon-512.png` |
| Feature graphic 1024×500 | `store/feature-graphic.png` |
| Tangkapan skrin telefon (4) | `store/playstore-1.png` hingga `playstore-4.png` |
| Kategori | Finance |
| Emel hubungan | Emel sokongan yang sama dengan dasar privasi |

## 7. Ujian tertutup (wajib untuk akaun personal)

| # | Langkah |
|---|---|
| 1 | Testing → Closed testing → Create track (atau guna "Alpha") |
| 2 | Testers: senarai emel (sekurang-kurangnya 12 akaun Google; sasar 15–20 sebagai simpanan) |
| 3 | Create release → muat naik AAB dari `aab-terkini` → nota keluaran (contoh di bawah) |
| 4 | Countries: Malaysia → Review and roll out → hantar untuk semakan |
| 5 | Selepas lulus semakan, kongsi pautan opt-in kepada penguji; setiap penguji mesti **sertai dan pasang** app |
| 6 | Penguji kekal sertai selama **14 hari berturut-turut** (minta mereka buka app beberapa kali) |
| 7 | Hari ke-15: Dashboard → Apply for production; jawab soalan tentang ujian dengan jujur |

Nota keluaran (ms-MY):

```
Keluaran pertama KIRA CUKAI: kira cukai LHDN, pelepasan dan bayaran balik; simpan resit ikut kategori pelepasan dan jana PDF A4 untuk e-Filing.
```

## 8. Langganan dan pembayaran

| Langkah | Nota |
|---|---|
| Payments profile | Wajib sebelum mencipta produk berbayar |
| Monetize → Subscriptions | `kiracukai_plus` dan `kiracukai_pro`, base plan `tahunan` dan `bulanan`, harga dalam README bahagian 12 |
| License testing | Tambah emel penguji supaya boleh cuba beli tanpa dicaj |

Langganan hanya boleh dicipta selepas AAB pertama (yang mengandungi kebenaran Billing) dimuat naik.

## 9. Selepas diluluskan ke production

- AdMob → Apps → pautkan app kepada listing Play Store (nama app di AdMob boleh ditukar ke KIRA CUKAI).
- `app-ads.txt` mesti berada di akar domain laman pembangun (perlukan repo `ARNA-Tech20.github.io`), dan URL laman itu dimasukkan dalam Store settings → Website.
- Kemas kini butang Google Play di `docs/index.html` (sekarang `href="#"`).
- Untuk keluaran seterusnya: pasang kunci akaun perkhidmatan Google di EAS, kemudian tolak tag `v<versi>` dengan submit automatik.
- Semak kadar cukai setiap Jan, Mac, Jul, Okt (`src/calc/rates.js`).

**Jangan sekali-kali commit fail .jks, kata laluan atau kunci akaun perkhidmatan.**
