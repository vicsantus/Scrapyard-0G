<!-- Dossiê 4: Guia Técnico de Arquitetura: Simulador 2D Pixel Art Offline-First em GitHub Pages -->
<!-- Texto integral e congelado. Não editar: o que vale está em docs/regras/. [n] é citação, ver referencias.md. -->

## 2. PRNG Determinístico Multi-Camada e Relógio Real Sem Servidor

### 2.1 Seleção de Hash de Seeds, PRNGs 32-Bit e Streams Isolados

Em um jogo com Desafio Diário semeado por strings sequenciais curtas como YYYY-MM-DD, a qualidade de avalanche do hash de semeadura é tão decisiva quanto o próprio gerador pseudoaleatório. Em avaliação empírica sobre os 365 dias UTC consecutivos de 2026 (2026-01-01 a 2026-12-31), o **FNV-1a (32-bit bruto)** apresenta uma falha severa de difusão: sua distância de Hamming média entre dias vizinhos fica em apenas **10,11/32 bits** (ideal: 16,0; mínimo: 6), com viés agudo nos bits extremos (**88,2%** de inversão no LSB contra apenas **8,2%** no MSB), produzindo prefixos hexadecimais idênticos em dias consecutivos (2026-12-20 = 0x4824318e, 2026-12-21 = 0x49243321, 2026-12-22 = 0x46242e68)[37]. Mesmo sua variante finalizada (xfnv1a) é classificada como inferior à família MurmurHash3[38]. Em contraste, xmur3a (baseado em MurmurHash3 32-bit) e cyrb128 (hash de 128 bits) atingem avalanche quase ideal (**15,96/32** e **16,08/32** bits médios no primeiro inteiro; **64,10/128** bits no estado completo de cyrb128), com taxas de inversão próximas de 50% em ambos os extremos[37].

![FNV-1a correlaciona dias UTC consecutivos; cyrb128 + sfc32 garante avalanche](../figuras/doc4-hash-e-prng.png)

**Figura: FNV-1a correlaciona dias UTC consecutivos; cyrb128 + sfc32 garante avalanche.** *(transcrição da imagem)*

**1. Avalanche em 365 datas UTC consecutivas de 2026** (distância de Hamming em 32 bits; ideal 16,0).

| Hash | Mín. | Média | Máx. | Avaliação |
|---|---|---|---|---|
| FNV-1a (32-bit raw) | 6 | 10,11 | 21 | Avalanche insuficiente |
| xmur3a (Murmur3 32-bit) | 9 | 15,96 | 24 | Boa dispersão |
| cyrb128 (h1 32-bit) | 9 | 16,08 | 24 | Recomendado (semeadura) |

cyrb128 em 128 bits completos: média 64,10 / 128 (ideal 64,0; mín. 45, máx. 83).

**2. Viés de inversão nos bits extremos entre dias vizinhos** (ideal 50%).

| Hash | LSB (bit 0) | MSB (bit 31) |
|---|---|---|
| FNV-1a (raw) | 88,2% | 8,2% (falha severa) |
| xmur3a | 48,1% | 47,8% |
| cyrb128 (h1) | 52,2% | 53,8% |

**3. Vazão e rigor estatístico de PRNGs em JavaScript** (milhões de operações).

| PRNG | Vazão | Características | Uso |
|---|---|---|---|
| splitmix32 | 10,48 M | 32-bit, fmix32 | Micro-VFX / derivação |
| mulberry32 | 10,44 M | 32-bit, gjrand | Compacto (não bijetivo) |
| sfc32 | 7,45 M | 128-bit, PractRand + BigCrush | Recomendado (simulação) |
| xoshiro128** | 6,93 M | 128-bit, LFSR (estado ≠ 0) | Alternativa |

Fontes indicadas na figura: bryc/code — JavaScript PRNGs (GitHub); simulação empírica de avalanche.

*(fim da figura)*

Na escolha do algoritmo gerador em JavaScript/TypeScript — mantendo toda a matemática em inteiros de 32 bits via Math.imul, | 0 e >>> 0 para evitar o custo de promoção para ponto flutuante nos motores JS[39] — **sfc32 (Small Fast Counter, estado de 128 bits)** destaca-se como a escolha mais robusta para a simulação principal. Ele integra a suíte PractRand, passa no PractRand, no TestU01 (Crush/BigCrush) e nos testes de complexidade linear e *binary-rank*, sem possuir um estado absorvente zero[38]. Duas precauções de implementação são obrigatórias: usar a formulação alinhada ao PractRand que computa t = (a + b | 0) + d | 0 antes de incrementar d[38], e descartar as primeiras 12–15 saídas (*warm-up*) após semear com cyrb128 para misturar totalmente o estado inicial[39].

Como alternativa de 128 bits, **xoshiro128\*\*** é amplamente usado em runtimes nativos (.NET, raylib, Vim), tendo o scrambler \*\* projetado por Blackman e Vigna para sanar a fragilidade de bits baixos das variantes + e \* (com xoshiro128++ sendo hoje a opção 32-bit preferida pelos autores)[41]. Contudo, no comparativo de referência em JavaScript do repositório bryc/code, xoshiro128\*\* registra vazão menor que sfc32 (~6,93M contra ~7,45M ops), é apontado com ressalvas herdadas da família LFSR/xorshift em testes de complexidade linear e exige verificação para nunca ser semeado com (0, 0, 0, 0)[38]. Já entre os geradores de 32 bits (superando 10,4M ops no mesmo benchmark[38]), mulberry32 possui saída não-bijetiva — deixando de produzir cerca de 1/3 dos inteiros uint32 possíveis, razão pela qual até referências ligadas ao próprio autor recomendam **splitmix32** (baseado no finalizador fmix32 do MurmurHash3 com constantes otimizadas 0x21f0aaad e 0x735a2d97)[38]. Adote sfc32 + cyrb128 para toda lógica de simulação e reserve splitmix32 apenas para derivações efêmeras de 32 bits (como texturas procedurais e arranhões a partir de partSeed).

Para impedir que desmontar uma sucata ou renegociar um cliente desalinhe o Desafio Diário compartilhado, isole completamente os streams por **separação de domínio** em vez de compartilhar um único PRNG global:

| **Stream PRNG** | **Chave de Semeadura Canônica** | **Persistido no Save?** | **Escopo de Responsabilidade e Regra de Isolamento** |
|---|---|---|---|
| **world** | v1\|world\|\<worldSeed> | Sim ([a, b, c, d]) | Chegada orgânica de naves, lotes locais e clientes regulares; seu estado evolui em sequência salva atomicamente |
| **daily** | v1\|daily\|\<YYYY-MM-DD>\|\<entidade>\|\<índice> | Não (derivado sob demanda) | **Stateless e independente de ordem:** cada lote, cliente ou modificação do Desafio Diário instancia seu próprio stream derivado; abrir o Lote 3 antes do Lote 0 gera exatamente os mesmos itens em qualquer dispositivo |
| **workbench** | v1\|bench\|\<worldSeed>\|\<partId>\|\<step> | Não (derivado do contador de passos) | Desmontes, reparos e fusões na bancada; nunca consome entropia de world nem de daily |
| **vfx** | Math.random() / splitmix32 em ui/ | Não | Faíscas de solda, vibração de tela e micro-variação de pitch de áudio; estritamente banido da pasta engine/ |

```ts
// engine/rng/prng.ts — Zero DOM, aritmética estrita 32-bit, estado serializável
export type RngState128 = [number, number, number, number];

export function cyrb128(str: string): RngState128 {
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 = (h1 ^ h2 ^ h3 ^ h4) >>> 0;
  return [h1, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
}

export class Sfc32Stream {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  private constructor(state: RngState128) {
    [this.a, this.b, this.c, this.d] = state;
  }

  static fromDomain(domainKey: string): Sfc32Stream {
    const rng = new Sfc32Stream(cyrb128(domainKey));
    for (let i = 0; i < 15; i++) rng.nextU32(); // Warm-up recomendado (PractRand)
    return rng;
  }

  static fromState(state: RngState128): Sfc32Stream {
    return new Sfc32Stream(state);
  }

  snapshot(): RngState128 {
    return [this.a >>> 0, this.b >>> 0, this.c >>> 0, this.d >>> 0];
  }

  nextU32(): number {
    let a = this.a | 0, b = this.b | 0, c = this.c | 0, d = this.d | 0;
    const t = ((a + b) | 0) + d | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = ((c << 21) | (c >>> 11)) + t | 0;
    this.a = a; this.b = b; this.c = c; this.d = d;
    return t >>> 0;
  }

  /** Inteiro uniforme sem viés de módulo em [0, maxExclusive - 1] (rejection sampling) */
  nextInt(maxExclusive: number): number {
    if (maxExclusive <= 1) return 0;
    const bound = maxExclusive >>> 0;
    const threshold = (-bound >>> 0) % bound;
    let r: number;
    do { r = this.nextU32(); } while (r < threshold);
    return r % bound;
  }

  /** Aproximação de curva em sino 100% inteira (Irwin-Hall ordem 4, zero Math.log/cos) */
  nextBellInt(min: number, max: number): number {
    const span = max - min;
    const sum = this.nextInt(span + 1) + this.nextInt(span + 1)
              + this.nextInt(span + 1) + this.nextInt(span + 1);
    return min + ((sum + 2) >> 2);
  }
}
```

### 2.2 Determinismo Cross-Browser e Neutralização de Fusos Horários

Garantir paridade bit-a-bit entre Chrome/Android (V8), Safari/iOS (JavaScriptCore) e Firefox (SpiderMonkey) requer eliminar três fontes sutis de divergência. A primeira são as funções transcendentais de ponto flutuante (Math.sin, Math.cos, Math.tan, Math.atan2, Math.pow, Math.exp e Math.log), cuja precisão final é deixada à escolha da implementação pela especificação ECMAScript e varia entre motores JS[44]. Bloqueie essas chamadas dentro de engine/ via regra de ESLint (no-restricted-properties), conduzindo sorteios em pontos-base inteiros (0..10000), atributos em inteiros de ponto fixo (0..1023), curvas de desgaste em tabelas de consulta inteiras e distribuições gaussianas via nextBellInt. No loop de simulação de passo fixo (*fixed timestep*), evite o acúmulo de erros binários de frações como 1000 / 60 ms — em que 6 frames de 60 Hz somam 0,09999999999999999 s e falham em atingir um tick de 0,1 s — acumulando tempo em microssegundos inteiros ou aplicando uma tolerância de 1e-6 s no comparador de passos[46].

A segunda fonte de desvio é a enumeração de chaves de objetos JavaScript. Desde o ES2020, Object.keys, Object.entries, for..in e JSON.stringify seguem OrdinaryOwnPropertyKeys, listando primeiro todas as chaves que se comportam como índices inteiros não negativos ("0", "12", "405") em ordem numérica ascendente e só depois as demais strings na ordem cronológica em que foram inseridas[47]. Se dois clientes popularem um dicionário de peças ou defeitos em sequências distintas, iterar sobre o objeto altera a ordem em que o PRNG é consumido. Sempre serialize e itere listas determinísticas sobre arrays ordenados por comparação ASCII de código de unidade (a \< b ? -1 : a > b ? 1 : 0), jamais usando localeCompare(), cujo resultado depende do idioma do dispositivo.

A terceira fonte são fusos horários e transições de Horário de Verão (DST). Calcule a chave diária exclusivamente a partir de milissegundos UTC inteiros (utcDayIndex = Math.floor(utcMs / 86_400_000)), montando YYYY-MM-DD via getUTCFullYear(), getUTCMonth() + 1 e getUTCDate(). Como dias UTC possuem duração constante de exatamente 86.400.000 ms no tempo POSIX do JavaScript, o Desafio Diário sincroniza no mesmo instante globalmente e ignora horário de verão ou deslocamentos de viagem[50].

### 2.3 Eventos de Tempo Real Offline Sem Servidor e Desvio de Relógio

Sem backend autoritativo, um único relógio (Date.now()) falha em atender simultaneamente a simulação frame-a-frame, os timers em curso e o cálculo de progresso offline. A solução limpa emprega a **Arquitetura de Três Relógios** guiada por duas regras de design: nunca punir o jogador inocente e nunca fazer o relógio lógico recuar[46]. O **Relógio de Simulação** lê performance.now() (com teto de delta por frame, ex.: 100 ms), mantendo animações e ticks da bancada imunes a alterações no relógio do sistema[46]. O **Relógio de Parede com Catraca Monotônica (*Wall-Clock Ratchet*)** inicializa em clockFloor = Math.max(savedHighWaterUtcMs, rawWallNow) e avança entre leituras com performance.now() (clockFloor = Math.max(clockFloor + monoDelta, rawWallNow)), garantindo que atrasar o relógio durante uma sessão nunca congele entregas ou cronômetros[46]. Por fim, o **Relógio Offline (*High-Water Mark*)** compara na reabertura o valor bruto rawWallNow = Date.now() — deliberadamente sem a catraca, para que retrocessos permaneçam detectáveis[46] — contra lastSavedUtcMs e highWaterUtcMs.

Quando o dispositivo reabre com o **relógio atrasado** (rawWallNow \< lastSavedUtcMs) — seja por sincronização NTP, mudança de fuso manual ou retorno após adiantar a data[51] —, o motor credita offlineDeltaMs = 0, não remove recursos nem trava o save, exibe uma notificação discreta ("Relógio local ajustado — eventos mantidos") e executa *clamping* de todos os timestamps futuros pendentes (endAt = Math.min(endAt, trustedNow + event.maxDurationMs)), impedindo que uma entrega de 2 horas fique presa aguardando uma data futura[51]. Para impedir repetição de recompensas diárias ao voltar a data, persista maxSeenUtcDay e o conjunto dos últimos 60 claimedUtcDays: dias já vistos nunca reabrem[51]. Quando o relógio avança muito ou o jogador fica semanas ausente (rawWallNow > lastSavedUtcMs), aplique um teto de simulação offline por sessão (como 24 h a 72 h, conforme o ritmo de balanceamento[46]), processando o salto em passos determinísticos discretos e projetando mutações/oxidação de prateleira para saturarem em estados interessantes ou recuperáveis — nunca destruindo um estoque acumulado por meses. Como calibração opcional sem backend, sempre que navigator.onLine for true, uma requisição HEAD leve e não-bloqueante ao ./manifest.webmanifest com { cache: 'no-store' } lê o cabeçalho HTTP Date da borda estática do GitHub Pages; se houver divergência relevante (por exemplo, acima de ±2 a 5 minutos[51]), a diferença serve apenas para conter novos dias futuros no Desafio Diário, sem jamais penalizar sessões 100% offline.
