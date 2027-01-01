# Cartão de Sucata: formato e compartilhamento

Uma peça vira imagem, link e código curto que sobrevivem ao WhatsApp. O que acontece no jogo ao importar está em [eventos-desafios.md](../social/eventos-desafios.md).

## SCRAPBIN v1

Big-endian. Exemplo auditado: Peça Veterana com 4 defeitos, 6 ancestrais e nome de 15 bytes = 95 bytes.

| Offset | Tamanho | Seção | Bits e significado |
|---|---|---|---|
| 0 | 1 B (8 b) | Header: Versão (Fixo) | magic (4b = 0xA peça / 0xC desafio) \| schemaVer (4b = 1..15) |
| 1 | 1 B (8 b) | Header: Flags (Fixo) | b0: compressed (raw DEFLATE), b1: hasName, b2: hasChallenge, b3: hasLineage, b4: isDailyOrigin, b5..7: reserved (0) |
| 2..4 | 3 B (24 b) | Identidade e Origem (Fixo) | archetypeId (12b: 0–4095) \| rarity (3b: 0–7) \| originFaction (5b: 0–31) \| originBiome (4b: 0–15) |
| 5..6 | 2 B (16 b) | Origem Temporal (Fixo) | discoveredUtcDayOffset (14b: dias desde 2026-01-01, cobre até 2070) \| craftingTier (2b: 0–3) |
| 7..10 | 4 B (32 b) | Semente Visual (Fixo) | partSeed (uint32 — alimenta splitmix32 para ferrugem, arranhões e variações cosméticas) |
| 11..25 | 15 B (120 b) | 12 Atributos Quantitativos (Fixo) | 12 × 10 bits contíguos (0..1023, ponto fixo 0.0–102.3 ou normalizado 0–1000) |
| 26 | 1 B (8 b) | Cabeçalho de Defeitos (Fixo) | defectCount (4b: N = 0–15) \| conditionFlags (4b: oxidado, irradiado, selado, recalibrado) |
| 27..34 | 2×N B (ex.: 8 B) | Lista de Defeitos (Variável) | Cada defeito em 16 bits: defectId (8b: 0–255) \| severity (4b: 1–15) \| slotIndex (4b: 0–15) |
| 35..44 | 10 B (80 b) | Cabeçalho de Linhagem (se b3=1) | genDepth (8b) \| totalAncestors (16b) \| originHistoryMask (16b) \| lineageMerkle32 (32b) \| nodeCount (8b: K) |
| 45..74 | 5×K B (ex.: 30 B) | Nós Resumidos da Linhagem (se b3=1) | Cada ancestral em 40 bits: archetypeId (12b) \| rarity (3b) \| opType (3b) \| origin (6b) \| dominantTrait (4b) \| dayDelta (12b) |
| 75..90 | 1+L B (ex.: 16 B) | Nome Customizado (se b1=1) | nameLen (8b: 0–32) + L bytes UTF-8 (ex.: "Reator-Mk7-Vega" = 1B + 15B) |
| (Opcional) | 8 B (se b2=1) | Metadados de Desafio (Condicional) | challengeUtcDay (16b) \| targetScore (32b) \| ruleMask (16b) |
| 91..94 | 4 B (32 b) | Integridade (Fixo, Trailer) | CRC32 (IEEE 802.3, uint32 calculado sobre os bytes 0..90) |

- Com `compressed`, o raw DEFLATE cobre só o miolo entre o cabeçalho e o CRC32. Aplicar **só se diminuir** (compensa a partir de ~185 B). API `CompressionStream('deflate-raw')` ou `fflate`.
- `lineageMerkle32 = xmur3a(arch || seed || H(esquerda) || H(direita))`. Ancestrais escolhidos: os 2 pais e até K-2 mais raros ou fundadores.
- CRC32 IEEE 802.3: polinômio refletido 0xEDB88320, valor inicial e XOR final 0xFFFFFFFF, sobre todos os bytes anteriores. Pega cópia truncada e erro de leitura; **não** impede falsificação.
- `defectId`: códigos 1 a 9 da tabela de [oficio.md](../bancada/oficio.md).
- **Atributo nos 10 bits** (aprovado em 30/12/2026): Temperatura, Energia e Gravidade, `round((v + 100) * 5)`, de 0 a 1000, com 500 = zero; os outros, `round(v * 10)`.
- **Nível tecnológico** (7D) não está nesta tabela, que tem lugar fixo para 12 atributos. Ganha o seu na etapa 14, antes de o formato ser publicado.
- Falta na fonte o que são os níveis de `rarity` e `craftingTier`: fecha na etapa 14. Ver [divergencias.md](../divergencias.md).

| Peça | JSON | SCRAPBIN | Base62 | Base58 | Base45 | QR com link (ECC M) | QR Base45 (ECC Q) |
|---|---|---|---|---|---|---|---|
| Simples (2 def., 0 anc.) | 351 B | 35 B | 47 | 48 | 53 | V5 | V4 |
| Padrão (3 def., 2 pais) | 496 B | 57 B | 77 | 78 | 86 | V7 | V5 |
| Veterana (5 def., 6 anc., nome) | 809 B | 97 B | 131 | 133 | 146 | V9 | V8 |
| Peça + Desafio (6 def., 12 anc., nome) | 1205 B | 140 B | 188 | 192 | 210 | V11 | V10 |
| Extrema (10 def., 30 anc., nome) | 2362 B | 242 B | 326 | 331 | 363 | V14 | V14 |

As versões de QR supõem link de 33 caracteres antes do código. O endereço real tem 35 + o nome do usuário: com 44, a Simples passa a V6 e a Extrema a V15.

## O PNG

**1080×1440 px**, com três cópias dos dados:

1. Chunk `tEXt` `SUCATA1` com o binário (só sobrevive se o arquivo chegar intacto).
2. **QR Code pixel art**, o canal principal: 4 a 6 px por módulo, margem de 4 módulos, escuro sobre claro, ECC M ou Q. Conteúdo: link `?i=<Base62>`, ou Base45 puro acima de 220 bytes.
3. Código **Base58** em grupos (`SCRP-XXXX-XXXX-...`) no rodapé, em fonte bitmap.

Paletas testadas (0% de erro a 4 px/módulo): `#101414` sobre `#EEF2E6` · `#0A2810` sobre `#A8F090` · `#2B1406` sobre `#F5C860`.

Dois botões separados: **Enviar Cartão (Imagem)** com `navigator.share({ files })` e fallback `<a download>`; **Copiar Link Direto**. Nunca juntar: o WhatsApp no iOS descarta texto e link quando há arquivo.

## O que cada app faz com a imagem

| App e modo | Redimensiona | Recomprime | Metadados | LSB | QR ≥ 4 px |
|---|---|---|---|---|---|
| WhatsApp — Foto Padrão (default) | Sim, aresta longa ~1280–1600 px | PNG → JPEG Q60–75 (~60–120 KB; Android mais agressivo que iOS/Desktop) | Removidos 100% | 0% (~49–51% BER em canal simulado) | Alta (0.00% BER de módulo em simulação) |
| WhatsApp — HD / Encaminhada | HD ~2560–5120 px (varia por OS em testes independentes); Status/Fwd degrada mais | JPEG com perda em cada reenvio | Removidos na conversão PNG→JPEG; EXIF inconsistente em HD | 0% | Alta (0.00% BER mesmo 2× Q55) |
| WhatsApp — Documento | Nenhum (até 2 GB) | Nenhuma | Preservados 100% | 100% | 100% (sem preview inline no chat) |
| Telegram — Foto Padrão | Sim, até 1280 px (2560 px em modo grande) | JPEG progressivo no servidor | Removidos | 0% (~49.5% BER simulado) | Alta (0.00% BER em ≥3 px/mód.) |
| Telegram — Enviar como Arquivo | Nenhum | Nenhuma | Preservados 100% | 100% | 100% |
| Discord — Upload PNG | Arquivo PNG original retido; previews/CDN móvel servem versões otimizadas | Estudo forense (Nash, 2025) observou PNG preservado e JPEG sempre recomprimido | Frequentemente preservados no PNG original, perdidos em previews/prints | Apenas no download do PNG original | Alta (sobrevive inclusive a prints) |
| X / Twitter | Ajustado a limites de feed/card | Frequentemente convertido para JPEG/WebP | Removidos no upload padrão | 0% | Alta |

Esteganografia LSB está descartada: ~50% de erro na primeira compressão.

## Importar

1. **Link** `?i=` (aceita também `?item=`): decodifica Base62, valida CRC32, limpa a URL com `history.replaceState`, abre a prévia.
2. **Imagem** (arquivo, colar, arrastar, `share_target` no Android), na ordem: chunk `SUCATA1` → `BarcodeDetector` se existir → `paulmillr/qr` na imagem inteira → recorte da área do QR + cinza + 2× + Otsu → `zxing-wasm/reader` em Worker, carregado sob demanda.
3. **Código colado:** remove espaços, quebras, hifens e `SCRP-`; aceita link inteiro, Base58 ou Base62.

`BarcodeDetector` não existe no Safari do iPhone nem no Firefox. Não usar `jsQR` nem `nimiq/qr-scanner`. Tamanho: `qr` 11.5 KB; `zxing-wasm` ~936 KB.

## Desafio por link

Vai em `?d=<Base62>`, com o cabeçalho do SCRAPBIN (`magic = 0xC`) e os campos de sobras do dossiê 3 (aprovado em 30/12/2026).

O SCRAPBIN reserva `magic = 0xC` e 8 bytes de metadados, mas **não tem campo para as sobras congeladas**. O único layout completo é o do dossiê 3 (60 bytes com 8 sobras):

`1 B cabeçalho (v:4b | 0x2) + 1 B comprador + 2 B flags setor/crise + 4 B pontuação-alvo uint32 + 2 B meta do criador (peças:4b | prof:4b | anom:4b | margem:4b) + 1 B len + apelido + 1 B qtd sobras (5..8) + 4 B por sobra (arq:10b | delta:12b | desgaste:6b | tag:4b) + 4 B CRC-32`

---
Origem: [cartão](../../pesquisa/4-arquitetura/3-cartao-de-sucata.md) · [SCRAPBIN](../../pesquisa/4-arquitetura/e2-scrapbin.md) · [payload do desafio](../../pesquisa/3-retencao/4.4-protocolo-social.md)
