<!-- Dossiê 4: Guia Técnico de Arquitetura: Simulador 2D Pixel Art Offline-First em GitHub Pages -->
<!-- Texto integral e congelado. Não editar: o que vale está em docs/regras/. [n] é citação, ver referencias.md. -->

## Entregável 2: Especificação do Formato Binário Compacto de Cartão de Sucata (SCRAPBIN v1)

Para caber com folga em links curtos e em QR Codes facilmente escaneáveis (Versões V5–V14 com módulos ≥4 px), evite serializar JSON diretamente: uma peça veterana em JSON consome 809 bytes (378 bytes mesmo após raw DEFLATE), ao passo que o formato binário bit-packed **SCRAPBIN v1** empacota os mesmos campos em **95–97 bytes** — economia de **~88% sobre JSON bruto** e **~74% sobre JSON comprimido**, mantendo até bundles extremos com 30 ancestrais dentro de 242 bytes (bem abaixo do teto de 600 bytes)[37]. Todos os inteiros multibyte usam ordem **big-endian**; quando FLAG_COMPRESSED = 1, o raw DEFLATE aplica-se apenas ao corpo entre o fim do Header (Offset 2) e o trailer CRC32 (últimos 4 bytes), deixando o Header legível antes da descompressão.

### Layout de Campos Auditado Byte a Byte (SCRAPBIN v1)

A tabela abaixo audita um exemplo concreto de **Peça Veterana** (12 atributos, 4 defeitos, 6 ancestrais resumidos e nome customizado "Reator-Mk7-Vega" de 15 bytes UTF-8), somando exatamente **95 bytes (760 bits)**[37]:

| **Offset (Bytes)** | **Tamanho** | **Tipo / Seção** | **Layout Interno Bit-a-Bit e Semântica** |
|---|---|---|---|
| 0 | 1 B (8 b) | **Header: Versão** (Fixo) | magic (4b = 0xA peça / 0xC desafio) \| schemaVer (4b = 1..15) |
| 1 | 1 B (8 b) | **Header: Flags** (Fixo) | b0: compressed (raw DEFLATE), b1: hasName, b2: hasChallenge, b3: hasLineage, b4: isDailyOrigin, b5..7: reserved (0) |
| 2..4 | 3 B (24 b) | **Identidade e Origem** (Fixo) | archetypeId (12b: 0–4095) \| rarity (3b: 0–7) \| originFaction (5b: 0–31) \| originBiome (4b: 0–15) |
| 5..6 | 2 B (16 b) | **Origem Temporal** (Fixo) | discoveredUtcDayOffset (14b: dias desde 2026-01-01, cobre até 2070) \| craftingTier (2b: 0–3) |
| 7..10 | 4 B (32 b) | **Semente Visual** (Fixo) | partSeed (uint32 — alimenta splitmix32 para ferrugem, arranhões e variações cosméticas) |
| 11..25 | 15 B (120 b) | **12 Atributos Quantitativos** (Fixo) | 12 × 10 bits contíguos (0..1023, ponto fixo 0,0–102,3 ou normalizado 0–1000) |
| 26 | 1 B (8 b) | **Cabeçalho de Defeitos** (Fixo) | defectCount (4b: N = 0–15) \| conditionFlags (4b: oxidado, irradiado, selado, recalibrado) |
| 27..34 | 2×N B (ex.: 8 B) | **Lista de Defeitos** (Variável) | Cada defeito em 16 bits: defectId (8b: 0–255) \| severity (4b: 1–15) \| slotIndex (4b: 0–15) |
| 35..44 | 10 B (80 b) | **Cabeçalho de Linhagem** (se b3=1) | genDepth (8b) \| totalAncestors (16b) \| originHistoryMask (16b) \| lineageMerkle32 (32b) \| nodeCount (8b: K) |
| 45..74 | 5×K B (ex.: 30 B) | **Nós Resumidos da Linhagem** (se b3=1) | Cada ancestral em 40 bits: archetypeId (12b) \| rarity (3b) \| opType (3b) \| origin (6b) \| dominantTrait (4b) \| dayDelta (12b) |
| 75..90 | 1+L B (ex.: 16 B) | **Nome Customizado** (se b1=1) | nameLen (8b: 0–32) + L bytes UTF-8 (ex.: "Reator-Mk7-Vega" = 1B + 15B) |
| *(Opcional)* | 8 B (se b2=1) | **Metadados de Desafio** (Condicional) | challengeUtcDay (16b) \| targetScore (32b) \| ruleMask (16b) |
| 91..94 | 4 B (32 b) | **Integridade** (Fixo, Trailer) | CRC32 (IEEE 802.3, uint32 calculado sobre os bytes 0..90) |

![SCRAPBIN v1 reduz payloads em até 89% frente a JSON e só aciona DEFLATE acima de ~185 bytes](../figuras/doc4-scrapbin-tamanhos.png)

**Figura: SCRAPBIN v1 reduz payloads em até 89% frente a JSON e só aciona DEFLATE acima de ~185 bytes.** *(transcrição da imagem)*

**1. Fita de memória — Peça Veterana** (4 defeitos, 6 ancestrais): 95 bytes, 760 bits, offsets 0..94.

| Seção | Offsets | Tamanho |
|---|---|---|
| Header | 0..1 | 2 B (16 b) |
| ID + Origem + Seed | 2..10 | 9 B (72 b) |
| 12 Atributos (10 b) | 11..25 | 15 B (120 b) |
| Defeitos (4×2 B + 1) | 26..34 | 9 B (72 b) |
| Linhagem (cabeçalho + 6×5 B) | 35..74 | 40 B (320 b) — 42,1% |
| Nome (1 + 15 B) | 75..90 | 16 B (128 b) |
| CRC32 (trailer) | 91..94 | 4 B (32 b) |

Em texto: Base64url 127 · Base62 128 · Base58 130 · Base45 143 caracteres.

**2. Tamanho do payload em cinco perfis.**

| Perfil | JSON puro | JSON + raw DEFLATE | SCRAPBIN v1 |
|---|---|---|---|
| Peça Simples (2 def., 0 anc.) | 351 B | 227 B | 35 B |
| Peça Padrão (3 def., 2 pais) | 496 B | 281 B | 57 B |
| Peça Veterana (5 def., 6 anc.) | 809 B | 378 B | 97 B |
| Peça + Desafio (6 def., 12 anc.) | 1.205 B | 480 B | 140 B |
| Bundle Extremo (10 def., 30 anc.) | 2.362 B | 734 B | 242 B |

Nota da figura: a Peça Veterana do benchmark tem 5 defeitos (97 B) e a da fita tem 4 (95 B); cada defeito adicional soma 2 B.

**3. Efeito líquido do raw DEFLATE** (entropia realista, wbits = −15; crossover em ~185 B).

| Ancestrais (tamanho cru) | 0 (60 B) | 2 (80 B) | 6 (100 B) | 12 (130 B) | 24 (190 B) | 50 (320 B) | 90 (520 B) |
|---|---|---|---|---|---|---|---|
| Diferença | +3 B | +3 B | +3 B | +2 B | −3 B | −39 B (−12,2%) | −117 B (−22,5%) |

Regra `FLAG_COMPRESSED`: abaixo de ~185 B manter cru; a partir daí ativar raw DEFLATE. Aplicar só se `compressed.length < raw.length`.

*(fim da figura)*

### Estimativas de Tamanho Final e Versões QR Resultantes

As projeções abaixo assumem um prefixo de link de 33 caracteres (https://user.github.io/sucata/?i=) para o modo URL + Base62 em Byte mode, comparado ao modo Base45 puro em Alphanumeric mode (ISO/IEC 18004)[37]:

| **Cenário de Serialização** | **JSON Bruto** | **SCRAPBIN v1 (Bytes)** | **Base64url (chars)** | **Base62 (?i=, chars)** | **Base58 (Impresso, chars)** | **Base45 (QR Alnum, chars)** | **QR URL+B62 (ECC M 15%)** | **QR Pure B45 (ECC Q 25%)** |
|---|---|---|---|---|---|---|---|---|
| **Peça Simples** (2 defeitos, 0 ancestrais) | 351 B | **35 B** | 47 | 47 | 48 | 53 | **V5** (37×37) | **V4** (33×33) |
| **Peça Padrão** (3 defeitos, 2 pais) | 496 B | **57 B** | 76 | 77 | 78 | 86 | **V7** (45×45) | **V5** (37×37) |
| **Peça Veterana** (5 defeitos, 6 anc. + nome) | 809 B | **97 B** | 130 | 131 | 133 | 146 | **V9** (53×53) | **V8** (49×49) |
| **Peça + Desafio** (6 defeitos, 12 anc. + nome) | 1.205 B | **140 B** | 187 | 188 | 192 | 210 | **V11** (61×61) | **V10** (57×57) |
| **Bundle Extremo** (10 defeitos, 30 anc. + nome) | 2.362 B | **242 B** | 323 | 326 | 331 | 363 | **V14** (73×73) | **V14** (73×73) |

Para uma Peça Veterana típica de 97 bytes, um QR V9 de 53×53 módulos mais 8 módulos de quiet zone (61 módulos totais) renderizado a **5 px/módulo** ocupa apenas **305×305 px** dentro de um cartão de 1080×1440 px — preservando mais de três quartos da tela para a arte ampliada da sucata, os 12 atributos e os selos de linhagem, com alta margem de sobrevivência a recompressões JPEG[37].
