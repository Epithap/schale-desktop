export const L2D_CDN_BASES = [
  'https://cdn.jsdelivr.net/gh/asdfdsa12/BA-Spine-Viewer-Asset@main/memorial/assets',
  'https://raw.githubusercontent.com/asdfdsa12/BA-Spine-Viewer-Asset/main/memorial/assets',
];

export const L2D_ICON_BASE = `${L2D_CDN_BASES[0]}/icons`;
export const L2D_ICON_FALLBACK_BASE = `${L2D_CDN_BASES[1]}/icons`;

export const L2D_FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'favorites', label: '★ Favorit' },
  { id: 'Swimsuit', label: 'Swimsuit' },
  { id: 'Dress', label: 'Dress' },
  { id: 'Bunny', label: 'Bunny' },
  { id: 'Abydos', label: 'Abydos' },
  { id: 'Trinity', label: 'Trinity' },
  { id: 'Gehenna', label: 'Gehenna' },
  { id: 'Millennium', label: 'Millennium' },
  { id: 'Hyakkiyako', label: 'Hyakkiyako' },
  { id: 'Red Winter', label: 'Red Winter' },
  { id: 'Other', label: 'Lainnya' },
];

export const L2D_CATALOG = [
  // ==========================================================
  // Featured & Iconic Favorites (83 — kept at top)
  // ==========================================================
  // Abydos (12)
  {
    id: 'Hoshino_swimsuit_home',
    name: 'Hoshino (Summer)',
    variant: 'Swimsuit',
    school: 'Abydos',
    local: true,
    greeting: 'Uhee~ panas banget ya hari ini, Sensei...',
    lines: [
      'Uhee~ panas banget ya hari ini, Sensei...',
      'Mau istirahat sebentar di sampingku?',
      'Kalau semua kerjaan udah beres, tidur siang bareng yuk.',
      'Santai aja, Sensei. Oji-san jagain kok~',
      'Angin pantainya enak banget buat ngadem di sini.',
    ],
  },
  { id: 'CH0258_home', name: 'Hoshino (Armed)', variant: 'Armed', school: 'Abydos' },
  { id: 'Shiroko_home', name: 'Shiroko', variant: 'Original', school: 'Abydos' },
  { id: 'CH0188_home', name: 'Shiroko (Swimsuit)', variant: 'Swimsuit', school: 'Abydos' },
  { id: 'CH0263_home', name: 'Shiroko*Terror', variant: 'Terror', school: 'Abydos' },
  { id: 'Shiroko_ridingsuit_home', name: 'Shiroko (Cycling)', variant: 'Cycling', school: 'Abydos' },
  { id: 'Nonomi_home', name: 'Nonomi', variant: 'Original', school: 'Abydos' },
  { id: 'CH0092_home', name: 'Nonomi (Swimsuit)', variant: 'Swimsuit', school: 'Abydos' },
  { id: 'Serika_home', name: 'Serika', variant: 'Original', school: 'Abydos' },
  { id: 'CH0189_home', name: 'Serika (Swimsuit)', variant: 'Swimsuit', school: 'Abydos' },
  { id: 'Ayane_home', name: 'Ayane', variant: 'Original', school: 'Abydos' },
  { id: 'CH0176_home', name: 'Ayane (Swimsuit)', variant: 'Swimsuit', school: 'Abydos' },

  // Gehenna (15)
  { id: 'Hina_home', name: 'Hina', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0063_home', name: 'Hina (Swimsuit)', variant: 'Swimsuit', school: 'Gehenna' },
  { id: 'CH0230_home', name: 'Hina (Dress)', variant: 'Dress', school: 'Gehenna' },
  { id: 'Aru_home', name: 'Aru', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0240_home', name: 'Aru (Dress)', variant: 'Dress', school: 'Gehenna' },
  { id: 'Aru_newyear_home', name: 'Aru (New Year)', variant: 'New Year', school: 'Gehenna' },
  { id: 'Mutsuki_home', name: 'Mutsuki', variant: 'Original', school: 'Gehenna' },
  { id: 'mutsuki_newyear_home', name: 'Mutsuki (New Year)', variant: 'New Year', school: 'Gehenna' },
  { id: 'Kayoko_home', name: 'Kayoko', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0239_home', name: 'Kayoko (Dress)', variant: 'Dress', school: 'Gehenna' },
  { id: 'Iori_home', name: 'Iori', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0064_home', name: 'Iori (Swimsuit)', variant: 'Swimsuit', school: 'Gehenna' },
  { id: 'CH0156_home', name: 'Iroha', variant: 'Original', school: 'Gehenna' },
  { id: 'Ako_home', name: 'Ako', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0231_home', name: 'Ako (Dress)', variant: 'Dress', school: 'Gehenna' },

  // Trinity (21)
  { id: 'CH0069_home', name: 'Mika', variant: 'Original', school: 'Trinity' },
  { id: 'CH0294_home', name: 'Mika (Swimsuit)', variant: 'Swimsuit', school: 'Trinity' },
  { id: 'Azusa_home', name: 'Azusa', variant: 'Original', school: 'Trinity' },
  { id: 'Azusa_swimsuit_home', name: 'Azusa (Swimsuit)', variant: 'Swimsuit', school: 'Trinity' },
  { id: 'Hanako_home', name: 'Hanako', variant: 'Original', school: 'Trinity' },
  { id: 'CH0209_home', name: 'Hanako (Swimsuit)', variant: 'Swimsuit', school: 'Trinity' },
  { id: 'Koharu_home', name: 'Koharu', variant: 'Original', school: 'Trinity' },
  { id: 'CH0205_home', name: 'Koharu (Swimsuit)', variant: 'Swimsuit', school: 'Trinity' },
  { id: 'kazusa_home', name: 'Kazusa', variant: 'Original', school: 'Trinity' },
  { id: 'CH0250_home', name: 'Kazusa (Band)', variant: 'Band', school: 'Trinity' },
  { id: 'mari_home', name: 'Mari', variant: 'Original', school: 'Trinity' },
  { id: 'CH0186_home', name: 'Mari (Track)', variant: 'Track', school: 'Trinity' },
  { id: 'CH0273_home', name: 'Mari (Idol)', variant: 'Idol', school: 'Trinity' },
  { id: 'CH0070_home', name: 'Seia', variant: 'Original', school: 'Trinity' },
  { id: 'CH0295_home', name: 'Seia (Swimsuit)', variant: 'Swimsuit', school: 'Trinity' },
  { id: 'Nagisa_home', name: 'Nagisa', variant: 'Original', school: 'Trinity' },
  { id: 'CH0293_home', name: 'Nagisa (Swimsuit)', variant: 'Swimsuit', school: 'Trinity' },
  { id: 'CH0169_home', name: 'Ui', variant: 'Original', school: 'Trinity' },
  { id: 'CH0204_home', name: 'Ui (Swimsuit)', variant: 'Swimsuit', school: 'Trinity' },
  { id: 'Hihumi_home', name: 'Hifumi', variant: 'Original', school: 'Trinity' },
  { id: 'CH0058_home', name: 'Hifumi (Swimsuit)', variant: 'Swimsuit', school: 'Trinity' },

  // Millennium (20)
  { id: 'Yuuka_home', name: 'Yuuka', variant: 'Original', school: 'Millennium' },
  { id: 'CH0184_home', name: 'Yuuka (Track)', variant: 'Track', school: 'Millennium' },
  { id: 'CH0284_home', name: 'Yuuka (Pajama)', variant: 'Pajama', school: 'Millennium' },
  { id: 'Aris_home', name: 'Aris', variant: 'Original', school: 'Millennium' },
  { id: 'CH0200_home', name: 'Aris (Maid)', variant: 'Maid', school: 'Millennium' },
  { id: 'CH0187_home', name: 'Toki', variant: 'Original', school: 'Millennium' },
  { id: 'CH0211_home', name: 'Toki (Bunny)', variant: 'Bunny', school: 'Millennium' },
  { id: 'Asuna_home', name: 'Asuna', variant: 'Original', school: 'Millennium' },
  { id: 'CH0098_home', name: 'Asuna (Bunny)', variant: 'Bunny', school: 'Millennium' },
  { id: 'Karin_home', name: 'Karin', variant: 'Original', school: 'Millennium' },
  { id: 'CH0100_home', name: 'Karin (Bunny)', variant: 'Bunny', school: 'Millennium' },
  { id: 'CH0158_home', name: 'Rio', variant: 'Original', school: 'Millennium' },
  { id: 'CH0095_home', name: 'Noa', variant: 'Original', school: 'Millennium' },
  { id: 'CH0285_home', name: 'Noa (Pajama)', variant: 'Pajama', school: 'Millennium' },
  { id: 'CH0198_home', name: 'Koyuki', variant: 'Original', school: 'Millennium' },
  { id: 'CH0159_home', name: 'Himari', variant: 'Original', school: 'Millennium' },
  { id: 'Neru_home', name: 'Neru', variant: 'Original', school: 'Millennium' },
  { id: 'CH0101_home', name: 'Neru (Bunny)', variant: 'Bunny', school: 'Millennium' },
  { id: 'Midori_home', name: 'Midori', variant: 'Original', school: 'Millennium' },
  { id: 'Momoi_home', name: 'Momoi', variant: 'Original', school: 'Millennium' },

  // Other Schools (15)
  { id: 'Wakamo_home', name: 'Wakamo', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'CH0175_home', name: 'Wakamo (Swimsuit)', variant: 'Swimsuit', school: 'Hyakkiyako' },
  { id: 'Izuna_home', name: 'Izuna', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'CH0179_home', name: 'Izuna (Swimsuit)', variant: 'Swimsuit', school: 'Hyakkiyako' },
  { id: 'CH0139_home', name: 'Kisaki', variant: 'Original', school: 'Shanhaijing' },
  { id: 'CH0356_home', name: 'Kisaki (Swimsuit)', variant: 'Swimsuit', school: 'Shanhaijing' },
  { id: 'Miyako_home', name: 'Miyako', variant: 'Original', school: 'SRT' },
  { id: 'CH0215_home', name: 'Miyako (Swimsuit)', variant: 'Swimsuit', school: 'SRT' },
  { id: 'Saori_home', name: 'Saori', variant: 'Original', school: 'Arius' },
  { id: 'CH0266_home', name: 'Saori (Swimsuit)', variant: 'Swimsuit', school: 'Arius' },
  { id: 'Atsuko_home', name: 'Atsuko', variant: 'Original', school: 'Arius' },
  { id: 'CH0267_home', name: 'Atsuko (Swimsuit)', variant: 'Swimsuit', school: 'Arius' },
  { id: 'CH0170_home', name: 'Kanna', variant: 'Original', school: 'Valkyrie' },
  { id: 'CH0242_home', name: 'Hikari', variant: 'Original', school: 'Highlander' },
  { id: 'CH0243_home', name: 'Nozomi', variant: 'Original', school: 'Highlander' },

  // ==========================================================
  // Extended Verified Roster (197 — total 280 Spine 4.2 models)
  // ==========================================================
  // Abydos (1)
  { id: 'Serika_Newyear_home', name: 'Serika (New Year)', variant: 'New Year', school: 'Abydos' },

  // Gehenna (36)
  { id: 'CH0079_home', name: 'Makoto', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0344_home', name: 'Makoto (Swimsuit)', variant: 'Swimsuit', school: 'Gehenna' },
  { id: 'CH0080_home', name: 'Satsuki', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0345_home', name: 'Satsuki (Swimsuit)', variant: 'Swimsuit', school: 'Gehenna' },
  { id: 'CH0238_home', name: 'Chiaki', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0348_home', name: 'Chiaki (Swimsuit)', variant: 'Swimsuit', school: 'Gehenna' },
  { id: 'Ibuki_home', name: 'Ibuki', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0347_home', name: 'Ibuki (Swimsuit)', variant: 'Swimsuit', school: 'Gehenna' },
  { id: 'CH0346_home', name: 'Iroha (Swimsuit)', variant: 'Swimsuit', school: 'Gehenna' },
  { id: 'Chinatsu_home', name: 'Chinatsu', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0163_home', name: 'Chinatsu (Hot Spring)', variant: 'Hot Spring', school: 'Gehenna' },
  { id: 'CH0086_home', name: 'Kayoko (New Year)', variant: 'New Year', school: 'Gehenna' },
  { id: 'Haruka_home', name: 'Haruka', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0247_home', name: 'Haruka (Dress)', variant: 'Dress', school: 'Gehenna' },
  { id: 'CH0087_home', name: 'Haruka (New Year)', variant: 'New Year', school: 'Gehenna' },
  { id: 'CH0246_home', name: 'Mutsuki (Dress)', variant: 'Dress', school: 'Gehenna' },
  { id: 'Haruna_home', name: 'Haruna', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0191_home', name: 'Haruna (New Year)', variant: 'New Year', school: 'Gehenna' },
  { id: 'CH0193_home', name: 'Haruna (Track)', variant: 'Track', school: 'Gehenna' },
  { id: 'Izumi_home', name: 'Izumi', variant: 'Original', school: 'Gehenna' },
  { id: 'Izumi_swimsuit_home', name: 'Izumi (Swimsuit)', variant: 'Swimsuit', school: 'Gehenna' },
  { id: 'CH0197_home', name: 'Izumi (New Year)', variant: 'New Year', school: 'Gehenna' },
  { id: 'Zunko_home', name: 'Junko', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0192_home', name: 'Junko (New Year)', variant: 'New Year', school: 'Gehenna' },
  { id: 'CH0196_home', name: 'Akari (New Year)', variant: 'New Year', school: 'Gehenna' },
  { id: 'Fuuka_home', name: 'Fuuka', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0177_home', name: 'Fuuka (New Year)', variant: 'New Year', school: 'Gehenna' },
  { id: 'Juri_home', name: 'Juri', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0286_home', name: 'Juri (Part-Time)', variant: 'Part-Time', school: 'Gehenna' },
  { id: 'CH0081_home', name: 'Sena', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0082_home', name: 'Sena (Casual)', variant: 'Casual', school: 'Gehenna' },
  { id: 'CH0088_home', name: 'Megu', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0089_home', name: 'Kasumi', variant: 'Original', school: 'Gehenna' },
  { id: 'CH0328_home', name: 'Kasumi (Swimsuit)', variant: 'Swimsuit', school: 'Gehenna' },
  { id: 'Kirara_home', name: 'Kirara', variant: 'Original', school: 'Gehenna' },
  { id: 'erika_home', name: 'Erika', variant: 'Original', school: 'Gehenna' },

  // Trinity (36)
  { id: 'Airi_home', name: 'Airi', variant: 'Original', school: 'Trinity' },
  { id: 'CH0251_home', name: 'Airi (Band)', variant: 'Band', school: 'Trinity' },
  { id: 'CH0155_home', name: 'Natsu', variant: 'Original', school: 'Trinity' },
  { id: 'CH0221_home', name: 'Natsu (Band)', variant: 'Band', school: 'Trinity' },
  { id: 'Yoshimi_home', name: 'Yoshimi', variant: 'Original', school: 'Trinity' },
  { id: 'CH0220_home', name: 'Yoshimi (Band)', variant: 'Band', school: 'Trinity' },
  { id: 'CH0380_home', name: 'Azusa (Racing)', variant: 'Racing', school: 'Trinity' },
  { id: 'CH0379_home', name: 'Hifumi (Racing)', variant: 'Racing', school: 'Trinity' },
  { id: 'CH0167_home', name: 'Reisa', variant: 'Original', school: 'Trinity' },
  { id: 'CH0326_home', name: 'Reisa (Magical)', variant: 'Magical', school: 'Trinity' },
  { id: 'Suzumi_home', name: 'Suzumi', variant: 'Original', school: 'Trinity' },
  { id: 'CH0325_home', name: 'Suzumi (Magical)', variant: 'Magical', school: 'Trinity' },
  { id: 'Shimiko_home', name: 'Shimiko', variant: 'Original', school: 'Trinity' },
  { id: 'CH0327_home', name: 'Shimiko (Magical)', variant: 'Magical', school: 'Trinity' },
  { id: 'Mashiro_home', name: 'Mashiro', variant: 'Original', school: 'Trinity' },
  { id: 'Mashiro_swimsuit_home', name: 'Mashiro (Swimsuit)', variant: 'Swimsuit', school: 'Trinity' },
  { id: 'Tsurugi_home', name: 'Tsurugi', variant: 'Original', school: 'Trinity' },
  { id: 'Hasumi_home', name: 'Hasumi', variant: 'Original', school: 'Trinity' },
  { id: 'CH0291_home', name: 'Hasumi (Swimsuit)', variant: 'Swimsuit', school: 'Trinity' },
  { id: 'CH0190_home', name: 'Hasumi (Track)', variant: 'Track', school: 'Trinity' },
  { id: 'CH0071_home', name: 'Ichika', variant: 'Original', school: 'Trinity' },
  { id: 'CH0292_home', name: 'Ichika (Swimsuit)', variant: 'Swimsuit', school: 'Trinity' },
  { id: 'CH0152_home', name: 'Mine', variant: 'Original', school: 'Trinity' },
  { id: 'CH0275_home', name: 'Mine (Idol)', variant: 'Idol', school: 'Trinity' },
  { id: 'serina_home', name: 'Serina', variant: 'Original', school: 'Trinity' },
  { id: 'CH0194_home', name: 'Serina (Christmas)', variant: 'Christmas', school: 'Trinity' },
  { id: 'Hanae_home', name: 'Hanae', variant: 'Original', school: 'Trinity' },
  { id: 'CH0195_home', name: 'Hanae (Christmas)', variant: 'Christmas', school: 'Trinity' },
  { id: 'Sakurako_home', name: 'Sakurako', variant: 'Original', school: 'Trinity' },
  { id: 'CH0274_home', name: 'Sakurako (Idol)', variant: 'Idol', school: 'Trinity' },
  { id: 'Hinata_home', name: 'Hinata', variant: 'Original', school: 'Trinity' },
  { id: 'CH0210_home', name: 'Hinata (Swimsuit)', variant: 'Swimsuit', school: 'Trinity' },
  { id: 'CH0317_home', name: 'Miyo', variant: 'Original', school: 'Trinity' },
  { id: 'CH0318_home', name: 'Fuyu', variant: 'Original', school: 'Trinity' },
  { id: 'CH0319_home', name: 'Ritsu', variant: 'Original', school: 'Trinity' },
  { id: 'CH0322_home', name: 'Lana', variant: 'Original', school: 'Trinity' },

  // Millennium (33)
  { id: 'CH0280_home', name: 'Neru (Uniform)', variant: 'Uniform', school: 'Millennium' },
  { id: 'CH0281_home', name: 'Asuna (Uniform)', variant: 'Uniform', school: 'Millennium' },
  { id: 'CH0282_home', name: 'Karin (Uniform)', variant: 'Uniform', school: 'Millennium' },
  { id: 'Akane_home', name: 'Akane', variant: 'Original', school: 'Millennium' },
  { id: 'CH0307_home', name: 'Akane (Uniform)', variant: 'Uniform', school: 'Millennium' },
  { id: 'CH0099_home', name: 'Akane (Bunny)', variant: 'Bunny', school: 'Millennium' },
  { id: 'CH0333_home', name: 'Toki (Armed)', variant: 'Armed', school: 'Millennium' },
  { id: 'CH0334_home', name: 'Aris (Armed)', variant: 'Armed', school: 'Millennium' },
  { id: 'CH0331_home', name: 'Rio (Armed)', variant: 'Armed', school: 'Millennium' },
  { id: 'CH0332_home', name: 'Himari (Armed)', variant: 'Armed', school: 'Millennium' },
  { id: 'CH0337_home', name: 'Eimi (Armed)', variant: 'Armed', school: 'Millennium' },
  { id: 'CH0336_home', name: 'Yuzu (Armed)', variant: 'Armed', school: 'Millennium' },
  { id: 'CH0203_home', name: 'Yuzu (Maid)', variant: 'Maid', school: 'Millennium' },
  { id: 'CH0201_home', name: 'Momoi (Maid)', variant: 'Maid', school: 'Millennium' },
  { id: 'CH0202_home', name: 'Midori (Maid)', variant: 'Maid', school: 'Millennium' },
  { id: 'CH0335_home', name: 'Kei', variant: 'Original', school: 'Millennium' },
  { id: 'Eimi_home', name: 'Eimi', variant: 'Original', school: 'Millennium' },
  { id: 'CH0219_home', name: 'Eimi (Swimsuit)', variant: 'Swimsuit', school: 'Millennium' },
  { id: 'CH0310_home', name: 'Koyuki (Pajama)', variant: 'Pajama', school: 'Millennium' },
  { id: 'Maki_home', name: 'Maki', variant: 'Original', school: 'Millennium' },
  { id: 'CH0235_home', name: 'Maki (Camp)', variant: 'Camp', school: 'Millennium' },
  { id: 'Hare_home', name: 'Hare', variant: 'Original', school: 'Millennium' },
  { id: 'CH0233_home', name: 'Hare (Camp)', variant: 'Camp', school: 'Millennium' },
  { id: 'Kotama_home', name: 'Kotama', variant: 'Original', school: 'Millennium' },
  { id: 'CH0232_home', name: 'Kotama (Camp)', variant: 'Camp', school: 'Millennium' },
  { id: 'CH0160_home', name: 'Chihiro', variant: 'Original', school: 'Millennium' },
  { id: 'Kotori_home', name: 'Kotori', variant: 'Original', school: 'Millennium' },
  { id: 'CH0185_home', name: 'Kotori (Cheer)', variant: 'Cheer', school: 'Millennium' },
  { id: 'Utaha_home', name: 'Utaha', variant: 'Original', school: 'Millennium' },
  { id: 'CH0182_home', name: 'Utaha (Cheer)', variant: 'Cheer', school: 'Millennium' },
  { id: 'Hibiki_home', name: 'Hibiki', variant: 'Original', school: 'Millennium' },
  { id: 'CH0181_home', name: 'Hibiki (Cheer)', variant: 'Cheer', school: 'Millennium' },
  { id: 'Sumire_home', name: 'Sumire', variant: 'Original', school: 'Millennium' },
  { id: 'CH0287_home', name: 'Sumire (Part-Time)', variant: 'Part-Time', school: 'Millennium' },
  { id: 'CH0245_home', name: 'Rei', variant: 'Original', school: 'Millennium' },

  // Hyakkiyako (25)
  { id: 'CH0222_home', name: 'Nagusa', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'CH0303_home', name: 'Nagusa (Swimsuit)', variant: 'Swimsuit', school: 'Hyakkiyako' },
  { id: 'CH0224_home', name: 'Renge', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'CH0302_home', name: 'Renge (Swimsuit)', variant: 'Swimsuit', school: 'Hyakkiyako' },
  { id: 'CH0225_home', name: 'Kikyou', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'CH0300_home', name: 'Kikyou (Swimsuit)', variant: 'Swimsuit', school: 'Hyakkiyako' },
  { id: 'CH0161_home', name: 'Yukari', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'CH0301_home', name: 'Yukari (Swimsuit)', variant: 'Swimsuit', school: 'Hyakkiyako' },
  { id: 'CH0109_home', name: 'Niya', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'CH0107_home', name: 'Kaho', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'Chise_home', name: 'Chise', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'CH0178_home', name: 'Chise (Swimsuit)', variant: 'Swimsuit', school: 'Hyakkiyako' },
  { id: 'Tsubaki_home', name: 'Tsubaki', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'CH0255_home', name: 'Tsubaki (Guide)', variant: 'Guide', school: 'Hyakkiyako' },
  { id: 'Mimori_home', name: 'Mimori', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'CH0183_home', name: 'Mimori (Swimsuit)', variant: 'Swimsuit', school: 'Hyakkiyako' },
  { id: 'Kaede_home', name: 'Kaede', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'Pina_home', name: 'Pina', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'CH0257_home', name: 'Pina (Guide)', variant: 'Guide', school: 'Hyakkiyako' },
  { id: 'Shizuko_home', name: 'Shizuko', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'CH0180_home', name: 'Shizuko (Swimsuit)', variant: 'Swimsuit', school: 'Hyakkiyako' },
  { id: 'CH0110_home', name: 'Umika', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'CH0113_home', name: 'Michiru', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'CH0296_home', name: 'Michiru (Dress)', variant: 'Dress', school: 'Hyakkiyako' },
  { id: 'CH0114_home', name: 'Tsukuyo', variant: 'Original', school: 'Hyakkiyako' },
  { id: 'CH0297_home', name: 'Tsukuyo (Dress)', variant: 'Dress', school: 'Hyakkiyako' },

  // Red Winter (15)
  { id: 'Cherino_home', name: 'Cherino', variant: 'Original', school: 'Red Winter' },
  { id: 'CH0164_home', name: 'Cherino (Hot Spring)', variant: 'Hot Spring', school: 'Red Winter' },
  { id: 'Tomoe_home', name: 'Tomoe', variant: 'Original', school: 'Red Winter' },
  { id: 'CH0271_home', name: 'Tomoe (Qipao)', variant: 'Qipao', school: 'Red Winter' },
  { id: 'Marina_home', name: 'Marina', variant: 'Original', school: 'Red Winter' },
  { id: 'CH0270_home', name: 'Marina (Qipao)', variant: 'Qipao', school: 'Red Winter' },
  { id: 'Nodoka_home', name: 'Nodoka', variant: 'Original', school: 'Red Winter' },
  { id: 'CH0165_home', name: 'Nodoka (Hot Spring)', variant: 'Hot Spring', school: 'Red Winter' },
  { id: 'Shigure_home', name: 'Shigure', variant: 'Original', school: 'Red Winter' },
  { id: 'CH0123_home', name: 'Shigure (Hot Spring)', variant: 'Hot Spring', school: 'Red Winter' },
  { id: 'CH0124_home', name: 'Meru', variant: 'Original', school: 'Red Winter' },
  { id: 'momiji_home', name: 'Momiji', variant: 'Original', school: 'Red Winter' },
  { id: 'CH0214_home', name: 'Minori', variant: 'Original', school: 'Red Winter' },
  { id: 'CH0228_home', name: 'Yakumo', variant: 'Original', school: 'Red Winter' },
  { id: 'CH0229_home', name: 'Takane', variant: 'Original', school: 'Red Winter' },

  // Shanhaijing (10)
  { id: 'CH0135_home', name: 'Rumi', variant: 'Original', school: 'Shanhaijing' },
  { id: 'CH0138_home', name: 'Mina', variant: 'Original', school: 'Shanhaijing' },
  { id: 'CH0137_home', name: 'Kokona', variant: 'Original', school: 'Shanhaijing' },
  { id: 'Shun_home', name: 'Shun', variant: 'Original', school: 'Shanhaijing' },
  { id: 'CH0355_home', name: 'Shun (Swimsuit)', variant: 'Swimsuit', school: 'Shanhaijing' },
  { id: 'CH0066_home', name: 'Shun (Small)', variant: 'Small', school: 'Shanhaijing' },
  { id: 'Saya_home', name: 'Saya', variant: 'Original', school: 'Shanhaijing' },
  { id: 'Saya_casual_home', name: 'Saya (Casual)', variant: 'Casual', school: 'Shanhaijing' },
  { id: 'reizyo_home', name: 'Reijo', variant: 'Original', school: 'Shanhaijing' },

  // Valkyrie & SRT (13)
  { id: 'CH0260_home', name: 'Kanna (Swimsuit)', variant: 'Swimsuit', school: 'Valkyrie' },
  { id: 'CH0141_home', name: 'Fubuki', variant: 'Original', school: 'Valkyrie' },
  { id: 'CH0261_home', name: 'Fubuki (Swimsuit)', variant: 'Swimsuit', school: 'Valkyrie' },
  { id: 'kirino_home', name: 'Kirino', variant: 'Original', school: 'Valkyrie' },
  { id: 'CH0262_home', name: 'Kirino (Swimsuit)', variant: 'Swimsuit', school: 'Valkyrie' },
  { id: 'CH0264_home', name: 'Konoka', variant: 'Original', school: 'Valkyrie' },
  { id: 'CH0144_home', name: 'Saki', variant: 'Original', school: 'SRT' },
  { id: 'CH0217_home', name: 'Saki (Swimsuit)', variant: 'Swimsuit', school: 'SRT' },
  { id: 'CH0145_home', name: 'Miyu', variant: 'Original', school: 'SRT' },
  { id: 'CH0218_home', name: 'Miyu (Swimsuit)', variant: 'Swimsuit', school: 'SRT' },
  { id: 'Moe_home', name: 'Moe', variant: 'Original', school: 'SRT' },
  { id: 'CH0216_home', name: 'Moe (Swimsuit)', variant: 'Swimsuit', school: 'SRT' },
  { id: 'CH0172_home', name: 'Niko', variant: 'Original', school: 'SRT' },
  { id: 'CH0173_home', name: 'Kurumi', variant: 'Original', school: 'SRT' },
  { id: 'CH0174_home', name: 'Otogi', variant: 'Original', school: 'SRT' },

  // Arius (7)
  { id: 'CH0259_home', name: 'Saori (Dress)', variant: 'Dress', school: 'Arius' },
  { id: 'Misaki_home', name: 'Misaki', variant: 'Original', school: 'Arius' },
  { id: 'CH0268_home', name: 'Misaki (Swimsuit)', variant: 'Swimsuit', school: 'Arius' },
  { id: 'Hiyori_home', name: 'Hiyori', variant: 'Original', school: 'Arius' },
  { id: 'CH0269_home', name: 'Hiyori (Swimsuit)', variant: 'Swimsuit', school: 'Arius' },
  { id: 'CH0309_home', name: 'Subaru', variant: 'Original', school: 'Arius' },

  // Wild Hunt, Highlander & Others (13)
  { id: 'CH0288_home', name: 'Aoba', variant: 'Original', school: 'Highlander' },
  { id: 'CH0252_home', name: 'Tsumugi', variant: 'Original', school: 'Wild Hunt' },
  { id: 'CH0304_home', name: 'Eri', variant: 'Original', school: 'Wild Hunt' },
  { id: 'CH0305_home', name: 'Rena', variant: 'Original', school: 'Wild Hunt' },
  { id: 'CH0306_home', name: 'Kanoe', variant: 'Original', school: 'Wild Hunt' },
  { id: 'CH0166_home', name: 'Rabu', variant: 'Original', school: 'Other' },
  { id: 'CH0320_home', name: 'Anna', variant: 'Original', school: 'Other' },
  { id: 'CH0321_home', name: 'Erina', variant: 'Original', school: 'Other' },
  { id: 'CH0339_home', name: 'Manami', variant: 'Original', school: 'Other' },
  { id: 'CH0340_home', name: 'Urara', variant: 'Original', school: 'Other' },
  { id: 'CH0358_home', name: 'Ikumi', variant: 'Original', school: 'Other' },
  { id: 'CH0359_home', name: 'Mami', variant: 'Original', school: 'Other' },
  { id: 'CH0368_home', name: 'Kokoro', variant: 'Original', school: 'Other' },
  { id: 'CH0369_home', name: 'Kotone', variant: 'Original', school: 'Other' },

  // Collab (4)
  { id: 'CH9999_home', name: 'Hatsune Miku', variant: 'Original', school: 'Collab' },
  { id: 'CH9998_home', name: 'Misaka Mikoto', variant: 'Original', school: 'Collab' },
  { id: 'CH9997_home', name: 'Shokuhou Misaki', variant: 'Original', school: 'Collab' },
  { id: 'CH9996_home', name: 'Saten Ruiko', variant: 'Original', school: 'Collab' },
];

export function getL2DById(id) {
  return L2D_CATALOG.find((item) => item.id === id) || L2D_CATALOG[0];
}

export function getL2DShortName(entry) {
  const name = String(entry?.name || 'Hoshino');
  return name.split(' (')[0];
}

export function getL2DIconUrl(id, fallback = false) {
  const base = fallback ? L2D_ICON_FALLBACK_BASE : L2D_ICON_BASE;
  const slug = String(id || 'Hoshino_swimsuit_home').replace(/_home$/i, '');
  return `${base}/Lobbyillust_Icon_${slug}_01.png`;
}

export function getL2DAssetUrls(entry) {
  if (!entry || entry.local) {
    return [
      {
        skel: '/l2d/hoshino_swimsuit/Hoshino_swimsuit_home.skel',
        atlas: '/l2d/hoshino_swimsuit/Hoshino_swimsuit_home.atlas',
      },
    ];
  }
  return L2D_CDN_BASES.map((base) => ({
    skel: `${base}/${entry.id}.skel`,
    atlas: `${base}/${entry.id}.atlas`,
  }));
}

export function getL2DLines(entry) {
  if (entry?.lines?.length) return entry.lines;
  const shortName = getL2DShortName(entry);
  return [
    `Halo, Sensei! Ada yang bisa ${shortName} bantu hari ini?`,
    `Kerjaan hari ini gimana, Sensei? Jangan lupa istirahat sebentar ya.`,
    `Senang bisa menemani desktop Sensei sekarang~`,
    `Kalau sudah selesai, kita ngobrol santai lagi ya, Sensei.`,
  ];
}
