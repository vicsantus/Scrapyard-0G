<!-- Dossiê 4: Guia Técnico de Arquitetura: Simulador 2D Pixel Art Offline-First em GitHub Pages -->
<!-- Texto integral e congelado. Não editar: o que vale está em docs/regras/. [n] é citação, ver referencias.md. -->

## 3. Engenharia do Cartão de Sucata (Compartilhamento que Sobrevive ao WhatsApp e Discord)

### 3.1 Como Mensageiros e Redes Sociais Manipulam Imagens na Prática

Projetar um cartão compartilhável sem backend exige confrontar o que os mensageiros fazem aos bytes da imagem no fluxo padrão da galeria. Enquanto o envio como Arquivo/Documento preserva os bytes exatos sem preview inline[7], o envio padrão de foto aplica recompressão com perda e remoção de metadados na quase totalidade dos aplicativos móveis:

| **Plataforma / Modo de Envio** | **Redimensionamento** | **Recompressão / Formato** | **Metadados PNG (tEXt/zTXt) & EXIF** | **Sobrevivência LSB** | **Sobrevivência QR Pixel Art (≥4 px/mód.)** |
|---|---|---|---|---|---|
| **WhatsApp — Foto Padrão** (default) | Sim, aresta longa ~1280–1600 px[8] | PNG → JPEG Q60–75 (~60–120 KB; Android mais agressivo que iOS/Desktop)[8] | **Removidos 100%**[7] | **0%** (~49–51% BER em canal simulado)[10] | **Alta** (0,00% BER de módulo em simulação)[37] |
| **WhatsApp — HD / Encaminhada** | HD ~2560–5120 px (varia por OS em testes independentes); Status/Fwd degrada mais[7] | JPEG com perda em cada reenvio[7] | Removidos na conversão PNG→JPEG; EXIF inconsistente em HD[8] | **0%**[10] | **Alta** (0,00% BER mesmo 2× Q55)[37] |
| **WhatsApp — Documento** | Nenhum (até 2 GB)[7] | Nenhuma[7] | **Preservados 100%**[9] | 100% | **100%** (sem preview inline no chat[7]) |
| **Telegram — Foto Padrão** | Sim, até 1280 px (2560 px em modo grande)[57] | JPEG progressivo no servidor[57] | **Removidos**[9] | **0%** (~49,5% BER simulado)[10] | **Alta** (0,00% BER em ≥3 px/mód.)[37] |
| **Telegram — Enviar como Arquivo** | Nenhum[9] | Nenhuma[9] | **Preservados 100%**[9] | 100% | **100%** |
| **Discord — Upload PNG** | Arquivo PNG original retido; previews/CDN móvel servem versões otimizadas[52] | Estudo forense (Nash, 2025) observou PNG preservado e JPEG sempre recomprimido[60] | Frequentemente preservados no PNG original[52], perdidos em previews/prints[61] | Apenas no download do PNG original | **Alta** (sobrevive inclusive a prints) |
| **X / Twitter** | Ajustado a limites de feed/card[63] | Frequentemente convertido para JPEG/WebP[63] | **Removidos** no upload padrão[61] | **0%** | **Alta** |

### 3.2 Avaliação Comparativa das 4 Formas de Embutimento

Os resultados quantitativos abaixo contrastam o colapso imediato da esteganografia invisível sob compressão/redimensionamento frente à margem de segurança obtida por um QR Code pixel art dimensionado corretamente na moldura do cartão.

![LSB vira ruído na primeira compressão JPEG; QR pixel art atinge 0% de erro com ≥ 4 px/módulo](../figuras/doc4-esteganografia-vs-qr.png)

**Figura: LSB vira ruído na primeira compressão JPEG; QR pixel art atinge 0% de erro com ≥ 4 px/módulo.** *(transcrição da imagem)*

**Painel 1 — Taxa de erro de bit (BER) da esteganografia** (média de 10 ensaios por canal; ~50% = ruído aleatório).

| Canal | LSB (substituição de bit) | dwtDctSvd (domínio de frequência) |
|---|---|---|
| Baseline PNG (sem perda) | 0,00% | 0,00% |
| JPEG QF90 (sem resize) | 51,29% | 0,00% |
| Simulação Telegram (q89) | 49,53% | 0,04% |
| Simulação WhatsApp (≤1600, q72) | 49,38% | 3,20% |
| Resize → 1080 px (sem JPEG) | 51,21% | 51,68% |
| Simulação Instagram (≤1080, q80) | 51,02% | 50,12% |

**Painel 2 — QR Code pixel art V10** (57×57 + quiet zone de 4 módulos, cartão de 1080×1440 px, alto contraste). BER e S = razão sinal-ruído de separação de módulos.

| Módulo / QR | WhatsApp padrão (1600, Q65) | WhatsApp encaminhado 2× (1600, Q55) | Telegram (1280, Q75) | Severo (960, Q50 2×) |
|---|---|---|---|---|
| 2 px/mód (130×130 px) | 0,00% · S = 10,8 | 0,00% · S = 9,1 | 9,08% · S = 1,7 | 23,70% · S = 0,9 |
| 3 px/mód (195×195 px) | 0,00% · S = 10,8 | 0,00% · S = 9,1 | 0,00% · S = 14,1 | 0,00% · S = 8,6 |
| **4 px/mód (260×260 px)** | 0,00% · S = 19,2 | 0,00% · S = 14,5 | 0,00% · S = 17,0 | 0,00% · S = 13,0 |
| **5 px/mód (325×325 px)** | 0,00% · S = 14,8 | 0,00% · S = 12,4 | 0,00% · S = 20,4 | 0,00% · S = 10,7 |
| **6 px/mód (390×390 px)** | 0,00% · S = 20,5 | 0,00% · S = 15,0 | 0,00% · S = 22,1 | 0,00% · S = 11,0 |

Zona segura recomendada: ≥ 4 px/módulo (≥ 260×260 px).

**Paletas verificadas a 4 px/módulo nos 4 canais** (todas com 0,00% BER):

| Paleta | Escuro | Claro | S |
|---|---|---|---|
| Alto Contraste | `#101414` | `#EEF2E6` | 13,0–19,2 |
| Fósforo Verde | `#0A2810` | `#A8F090` | 11,9–22,3 |
| Âmbar Retro | `#2B1406` | `#F5C860` | 10,5–21,1 |

Fontes indicadas na figura: HarrisonSec (Hidden Data Dies in Chat Apps, 2026); simulação física OpenCV.

*(fim da figura)*

Os **chunks textuais PNG (tEXt, zTXt, iTXt)** — padrão adotado por ferramentas como Stable Diffusion, ComfyUI e cartões de personagem do SillyTavern[68] — permitem embutir dados binários sem qualquer impacto estético e com leitura instantânea em milissegundos. Contudo, são descartados pela conversão PNG→JPEG no WhatsApp Foto, Telegram Foto e X/Twitter[8], sobrevivendo apenas no modo Documento/Arquivo ou no download do PNG original no Discord Desktop[9]. Devem atuar exclusivamente como *fast-path* secundário, nunca como canal principal.

A **esteganografia em pixels (LSB)** — seja em canais RGB ou no canal alfa (*stealth pnginfo*) — é inviável para mensageiros[68]. Em testes experimentais publicados em setembro de 2026 sobre canais simulados com parâmetros de mensageiros (ressaltando-se que o autor modelou compressão/resize sem envios reais pela rede dos apps), a substituição LSB apresentou **51,29% de BER** mesmo em JPEG QF90 sem redimensionamento e **49,38% de BER** no canal WhatsApp simulado (≤1600 px, Q72) — ruído aleatório puro sem possibilidade de correção[10]. Mesmo marcas transformadas no domínio DWT/DCT com correção Reed-Solomon (dwt-rs) encolhem a carga útil para meros **8 bytes** e ainda sofrem perda total (0/10) diante de qualquer redimensionamento geométrico[10], ao passo que marcas neurais robustas como TrustMark carregam apenas ~100 bits (~12 bytes) e exigem inferência de modelos pesados[10]. Descarte LSB completamente.

O **QR Code pixel art integrado à moldura do cartão** é a camada visual determinística mais confiável para transportar 100–450 bytes através de WhatsApp, Telegram, Discord, X/Twitter e capturas de tela. Exporte o cartão em **1080×1440 px** (retrato 3:4, já abaixo do teto de ~1600 px do WhatsApp, evitando o downscale inicial[7]), com **módulos de 4 a 6 px**, **quiet zone obrigatória de 4 módulos** em todos os lados sem scanlines ou enfeites[73] e **módulos escuros sobre fundo claro** (cores invertidas falham em muitos leitores nativos[74]). Em nossa simulação física de degradação JPEG 4:2:0 e redimensionamento de área sobre um QR V10 (57×57) num cartão 1080×1440 px, usar 2 px/módulo falhou no redimensionamento de 1280 px do Telegram (8,9–9,1% de erro de módulo), enquanto **≥4 px/módulo** (≥260×260 px) atingiu **0,00% de erro de amostragem** e alta separação de luminância (S ≥ 10,5) mesmo sob dupla compressão Q50 a 960 px e em paletas temáticas retro como Fósforo Verde (#0A2810 sobre #A8F090) ou Âmbar (#2B1406 sobre #F5C860)[37]. Em termos de densidade de bits, letras minúsculas forçam o modo Byte do QR (~10,7 bits por byte binário em Base62/Base64), ao passo que o **Base45 (RFC 9285)** explora o modo Alfanumérico (5,5 bits/char) consumindo apenas **8,25 bits por byte** — cerca de **23% menos bits**[76]. Uma alternativa útil para manter o QR clicável diretamente pela câmera do celular é codificar o prefixo URL em modo Byte seguido de um segmento Alfanumérico em Base36 maiúsculo (0-9A-Z), reduzindo um payload de 140 bytes (ECC M) de QR V11 (61×61) para V10 (57×57), enquanto Base45 puro cabe em V10 já com ECC Q (25% de correção)[37].

Na decodificação client-side, não dependa de BarcodeDetector como leitor único: ele permanece desabilitado no Safari/iOS e ausente no Firefox, sendo aproveitável apenas como *fast-path* em Chrome/Android e Samsung Internet[11]. Evite também bibliotecas abandonadas como jsQR (sem release desde 2021 e sujeita a picos de >1000 ms na main thread em benchmark móvel da Tokopedia[81]) e nimiq/qr-scanner[81]. A pilha recomendada combina **paulmillr/qr** (npm install qr, zero dependências: **5,4 KB gzipped** para encoder, **7,3 KB gzipped** para decoder e **11,5 KB** combinados, decodificando 57,5%–60,6% dos vetores BoofCV segundo benchmark do próprio autor em agosto de 2026[83]) como leitor primário leve, acrescido de fallback *lazy-loaded* com **zxing-wasm/reader** (~936 KiB WASM rodando em Web Worker com tryHarder, ~75% no mesmo conjunto BoofCV[84]) acionado somente quando uma foto severamente degradada falhar no leitor leve. Como o jogo conhece as coordenadas relativas exatas da área do QR na moldura do Cartão de Sucata, o pipeline de importação deve recortar a ROI do quadrante do QR, converter para luminância, aplicar upscale 2× e binarização de Otsu caso a leitura na imagem inteira falhe.

Por fim, o **código textual curto e o link ?i=... (ou ?item=...)** completam a experiência com características complementares por alfabeto: **Base64url** (6,00 bits/char) é marginalmente menor, mas seus símbolos - e _ quebram a seleção por duplo toque[76]; **Base62** (0-9A-Za-z, 5,95 bits/char) perde apenas ~1% de compacidade, dispensa percent-encoding em URLs e seleciona com um duplo clique (exigindo apenas documentar o alfabeto exato e o tratamento de zeros à esquerda, pois não há RFC formal)[76], sendo o ideal para o parâmetro ?i=...; **Base58** (alfabeto Bitcoin sem 0, O, I, l, 5,86 bits/char) acrescenta ~2,4% sobre Base64url e previne ambiguidades visuais em leitura humana ou OCR (Live Text do iOS / Google Lens)[89], sendo o ideal para estampar no rodapé do cartão; e **Base45**, por incluir espaço e pontuação (%, +, :, /), deve ficar restrito a payloads internos de QR Code[76].

### 3.3 Arquitetura Híbrida Mais Confiável (Imune ao WhatsApp e às Quirk do navigator.share)

Uma armadilha frequente em PWAs móveis ocorre ao passar simultaneamente files, text e url para navigator.share(): muitos alvos nativos — notadamente o WhatsApp no iOS — **descartam silenciosamente text e url quando files está presente**[92]. Consequentemente, a imagem do Cartão de Sucata precisa ser 100% autossuficiente, enquanto o link curto deve existir como botão de compartilhamento paralelo.

Na exportação, gere um único PNG 1080×1440 px contendo três camadas redundantes: um chunk tEXt (SUCATA1) com o binário puro para leitura instantânea quando o arquivo chega intacto (Discord PNG original, Telegram Arquivo, WhatsApp Documento ou AirDrop); o **QR Code pixel art** (4–6 px/módulo, quiet zone de 4 módulos, alto contraste escuro-sobre-claro, ECC M ou Q) carregando https://usuario.github.io/sucata/?i=\<Base62> (ou Base45 puro caso o payload ultrapasse 220 bytes, mantendo o QR compacto abaixo da V15); e o código curto em **Base58** agrupado (SCRP-XXXX-XXXX-...) impresso em fonte bitmap nítida no rodapé. Na UI, ofereça dois controles claros: **"Enviar Cartão (Imagem)"** (navigator.share({ files }) com fallback \<a download>) e **"Copiar Link Direto"** (?i=\<Base62>).

Na importação pelo amigo, o cliente executa uma cascata totalmente transparente ao usuário:

1. **Abertura por link (?i=... ou ?item=...):** O index.html servido do precache com ignoreSearch: true[18] lê URLSearchParams, decodifica Base62, valida CRC32, limpa a URL via history.replaceState e abre a prévia da peça.
2. **Importação de imagem** (via \<input type="file" accept="image/\*">, colar da área de transferência, arrastar/soltar ou share_target no PWA Android[93]): o decodificador lê os 8 primeiros bytes do ArrayBuffer e, se for PNG com chunk SUCATA1, extrai os dados em menos de 1 ms; caso o mensageiro tenha convertido para JPEG ou removido chunks, renderiza em OffscreenCanvas e tenta BarcodeDetector (quando suportado) → paulmillr/qr na imagem completa → recorte de ROI do quadrante do QR + escala de cinza + upscale 2× + limiar de Otsu → fallback *lazy-loaded* zxing-wasm/reader (tryHarder em Web Worker).
3. **Colagem de código textual:** Limpa espaços, quebras de linha, hifens e o prefixo SCRP-, aceitando tanto URL completa quanto o código Base58/Base62 copiado via Live Text/OCR diretamente da foto recebida no WhatsApp.

### 3.4 Compactação da Linhagem Recursiva, raw DEFLATE Adaptativo e CRC32

Uma peça submetida a dez gerações de fusões pode acumular centenas ou milhares de ancestrais, o que inviabilizaria sua serialização direta em poucas centenas de bytes. A solução é substituir a árvore completa por uma **Prova de Linhagem Limitada (*Bounded Lineage Proof*)**: um cabeçalho agregado fixo de **10 bytes** preserva as estatísticas globais exatas (genDepth em 1B, totalAncestors em 2B, originHistoryMask em 2B marcando quais das 16 facções/biomas existem em toda a genealogia, lineageMerkle32 em 4B <!-- Defeito do original: crases e barras quebradas. Leitura provável: H(p) = xmur3a(arch \|\| seed \|\| H(left) \|\| H(right)), funcionando como impressão digital genealógica, e nodeCount em 1B. --> calculado recursivamente como `H(p) = xmur3a(arch |

| seed | | H(left) | | H(right))funcionando como impressão digital genealógica enodeCount` em 1B), seguido por uma seleção curada de K ancestrais-chave (os 2 pais diretos mais até K-2 ancestrais mais raros ou fundadores), cada um empacotado em **40 bits (5 bytes)**[37].

Comprimir payloads binários curtos de forma incondicional desperdiça espaço. Nossos testes com raw DEFLATE (wbits = -15, eliminando cabeçalhos zlib/gzip) sobre payloads realistas do formato abaixo mostraram que, **abaixo de ~185 bytes, o cabeçalho da tabela Huffman acrescenta +2 a +3 bytes** (penalidade de 1,5% a 5,0%)[37]. O ponto de equilíbrio ocorre próximo de **190 bytes** (~24 ancestrais, economia inicial de 1,6%), evoluindo para **-39 bytes (-12,2%)** em 320 bytes e **-117 bytes (-22,5%)** em 520 bytes[37]. Por isso, o bit FLAG_COMPRESSED no cabeçalho aciona compressão **adaptativa**: o encoder testa raw DEFLATE — usando a API nativa CompressionStream('deflate-raw'), com suporte completo no Chrome/Edge 103+, Firefox 113+ e Safari/iOS 16.4+[95], ou fflate síncrono (~8 KB minified, importando exclusivamente deflateSync/inflateSync e mantendo a biblioteca atualizada pós-0.8.3 devido a vulnerabilidades de DoS corrigidas em unzipSync[96]) — e grava a forma comprimida somente se ela reduzir estritamente o tamanho total.

Para integridade ponta-a-ponta, anexe um trailer **CRC32 (IEEE 802.3, 4 bytes)** calculado sobre todos os bytes anteriores (header + payload). O CRC32 detecta instantaneamente truncamentos ao copiar no WhatsApp, erros de OCR ou leituras corrompidas de QR antes que qualquer dado entre na engine/. Cabe ressaltar que CRC32 protege contra corrupção acidental, não contra falsificação deliberada — limitação inerente a qualquer arquitetura 100% client-side sem chave secreta em servidor.
