// Bilskoç — etkinliklerin (zekâ oyunları) listesi. Plan ve ekranlar bunu ortak kullanır.
export const ETKINLIKLER = [
  { id: 'hanoi', ad: 'Hanoi Kuleleri', simge: '🗼', beceri: 'Plan yapma, mantık', acik: 'Halkaları en az hamleyle başka direğe taşı. Büyük halka küçüğün üstüne konamaz.' },
  { id: 'labirent', ad: 'Labirent', simge: '🌀', beceri: 'Uzamsal düşünme', acik: 'Fareyi peynire ulaştır. Önce gözünle yolu bul, sonra yürü.' },
  { id: 'sudoku', ad: 'Meyve Sudokusu', simge: '🍎', beceri: 'Mantık, dikkat', acik: 'Her satırda, her sütunda ve her küçük karede her meyve bir kez olsun.' },
  { id: 'eslestir', ad: 'Kart Eşleştirme', simge: '🃏', beceri: 'Görsel hafıza', acik: 'Kartları ikişer ikişer çevir, eşlerini bul. Yerlerini aklında tut.' },
  { id: 'desen', ad: 'Desen Kopyalama', simge: '✏️', beceri: 'Görsel algı, çizim', acik: 'Noktaları birleştirerek örnekteki deseni aynen çiz. Zor seviyede aynadaki görüntüsünü çiz!' },
];
export const SEVIYE_ADI = { 1: 'Kolay', 2: 'Orta', 3: 'Zor' };
