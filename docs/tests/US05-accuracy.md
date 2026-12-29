# US05 accuracy test

**Date:** 29 Dec 2026. **Tester:** Yi Wen uploaded on the live site; Claude scored the AI's stored answers (`ai_raw`) against the answer key made before the test.

**Result: 39 of 40 details right (97.5%). Target: over 90%. Pass.**

| Detail | Right |
|---|---|
| Vendor | 10 of 10 |
| Date | 10 of 10 |
| Total | 10 of 10 |
| Category | 9 of 10 |

| Receipt | Vendor | Look | Vendor right | Date right | Total right | Category right |
|---|---|---|---|---|---|---|
| 01 | Pasar Mini Seri Contoh | clear | Yes | Yes | Yes | Yes |
| 02 | Kedai Runcit Harapan Ujian | blurry | Yes | Yes | Yes | Yes |
| 04 | Air Johor Ujian Sdn Bhd | clear | Yes | Yes | Yes | Yes |
| 10 | Hardware Jaya Contoh | faded | Yes | Yes | Yes | Yes |
| 11 | Bengkel Kereta Ujian Maju | tilted | Yes | Yes | Yes | Yes |
| 12 | Stesen Minyak Contoh | clear | Yes | Yes | Yes | Yes |
| 14 | Pusat Tuisyen Contoh Cerdik | handwriting-style font | Yes | Yes | Yes | Yes |
| 16 | Agensi Gaji Contoh | clear | Yes | Yes | Yes | Yes |
| 19 | Pasar Borong Contoh Segar | faded, tilted | Yes | Yes | Yes | Yes |
| 20 | Kedai Perabot Ujian Indah | blurry, handwriting-style font | Yes | Yes | Yes | No: Maintenance, expected Others |

## Limits

- 10 of the planned 20 receipts were tested. Yi Wen decided that was enough.
- The receipts are computer-made fakes. Real photos, and real handwriting, may score lower.
- Not every receipt was read by the same Gemini model: the backup model read some, and the model setting was being changed during the test because of slow answers. The logs do not name the model.

## Speed

| | Time for the AI answer |
|---|---|
| First 3 receipts (01, 02, 12) | 18 to 22 seconds |
| Last 6 receipts | 5 of them in 2 to 6 seconds; one took about 13 seconds because Gemini was busy |

## The one mistake

A study table from a furniture shop was read as Maintenance instead of Others. The admin corrected it before confirming. The AI instructions do not say where furniture belongs.
