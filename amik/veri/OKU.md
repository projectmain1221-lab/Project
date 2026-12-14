# veri/

Analiz çıktıları bu klasöre aşağıdaki adlarla konduğunda sayfa onları kendiliğinden gösterir.

| Dosya | Kaynak (Earth Engine betiği) |
|---|---|
| `siklik_tum.png` | Bölüm 8, "PNG — sıklık (tüm kışlar)" bağlantısı |
| `siklik_once.png` | Bölüm 8, "PNG — sıklık (deprem öncesi)" bağlantısı |
| `siklik_sonra.png` | Bölüm 8, "PNG — sıklık (deprem sonrası)" bağlantısı |
| `eski_gol.geojson` | `amik_eski_gol_poligonlari.geojson` (yeniden adlandırılır) |
| `zaman_serisi.csv` | `amik_su_alani_zaman_serisi.csv` (yeniden adlandırılır) |
| `sonuclar.json` | Bölüm 6 Console değerleri |

`sonuclar.json` örneği:

```json
{
  "ova_tabani_km2": 0,
  "eski_gol_81m_km2": 0,
  "sik_taskin_km2": 0,
  "sik_taskinin_eski_goldeki_payi": 0,
  "yogunlasma_orani": 0,
  "not": "İsteğe bağlı kısa açıklama"
}
```

PNG'ler EPSG:3857'de, sınırları [batı 36.15, güney 36.18, doğu 36.62, kuzey 36.58] olmalıdır.
