# Sorteio determinístico e relógios

Como todo jogador recebe o mesmo desafio na mesma data e como o tempo é medido sem servidor.

## Algoritmo

- Semente: **`cyrb128`**. Gerador: **`sfc32`**, com 15 saídas de aquecimento.
- `splitmix32` só para detalhe cosmético a partir de `partSeed`. `Math.random()` só em `ui/`.
- Não usar FNV-1a (dias seguidos saem parecidos) nem mulberry32 (não gera 1/3 dos inteiros).

## Um fluxo por assunto

| Stream | Chave | Vai no save? | Uso |
|---|---|---|---|
| world | v1\|world\|\<worldSeed> | Sim ([a, b, c, d]) | Chegada orgânica de naves, lotes locais e clientes regulares; seu estado evolui em sequência salva atomicamente |
| daily | v1\|daily\|\<YYYY-MM-DD>\|\<entidade>\|\<índice> | Não (derivado sob demanda) | Stateless e independente de ordem: cada lote, cliente ou modificação do Desafio Diário instancia seu próprio stream derivado; abrir o Lote 3 antes do Lote 0 gera exatamente os mesmos itens em qualquer dispositivo |
| workbench | v1\|bench\|\<worldSeed>\|\<partId>\|\<step> | Não (derivado do contador de passos) | Desmontes, reparos e fusões na bancada; nunca consome entropia de world nem de daily |
| vfx | Math.random() / splitmix32 em ui/ | Não | Faíscas de solda, vibração de tela e micro-variação de pitch de áudio; estritamente banido da pasta engine/ |

Semanal (do dossiê 3, na forma das chaves acima): `v1|weekly|YYYY-Www|<entidade>|<índice>`, semana ISO 8601 em UTC. O `v1` muda quando o balanceamento mudar.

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

### Vetores de teste

Calculados em 27/12/2026 rodando o código acima no Node 24. Os vetores publicados no dossiê 3 são de `xmur3` e **não servem** aqui.

| Chave | Estado `cyrb128` | 4 primeiros `nextU32()` após `fromDomain` | 6 primeiros `nextInt(24)` |
|---|---|---|---|
| `v1\|world\|12345` | 0x4951167f, 0x15330479, 0xb7d17e13, 0x05986fe2 | 0x28b03d51, 0x8c143b1d, 0xfe693b70, 0x7339fd38 | 1, 5, 8, 16, 0, 6 |
| `v1\|daily\|2026-12-27\|lote\|0` | 0xb2812f06, 0xe25e3cb0, 0x6f56019a, 0xc4258bfb | 0x573e12b3, 0xb979ab49, 0xabe986b0, 0x49c04b7a | 19, 1, 0, 18, 17, 16 |
| `v1\|daily\|2026-12-27\|lote\|1` | 0x739f57d9, 0xe6e1bbc3, 0xb10b2a11, 0xc6b587a1 | 0xde2901b9, 0x5a3079be, 0x93d1e22f, 0x6fe27af8 | 17, 14, 23, 8, 11, 21 |
| `v1\|weekly\|2026-W52\|lote\|0` | 0xcddf2d28, 0x56f44b14, 0xd3710d9a, 0x8ead3a8b | 0xbd1f5949, 0x2924786a, 0x7583b921, 0x556842bd | 1, 18, 1, 21, 4, 15 |

## Regras de determinismo em `engine/`

1. Proibidos por teste (`test/purity.test.ts`; o ESLint ainda não lê TypeScript 7): `Math.sin`, `cos`, `tan`, `atan2`, `pow`, `exp`, `log` e demais transcendentais (`tanh` incluso). O resultado varia entre navegadores. `+ - × ÷` dão o mesmo bit em todos, então são livres.
2. Sorteio em pontos-base inteiros (0..10000); sino com `nextBellInt`. Atributos e preço são números comuns, somados sempre em ordem de id. As curvas usam as três funções abaixo.
3. Nunca iterar chaves de objeto. Usar array ordenado por `a < b ? -1 : a > b ? 1 : 0`; nunca `localeCompare()`.
4. Passo fixo de simulação em microssegundos inteiros (ou tolerância de 1e-6 s).
5. Data só por UTC: `Math.floor(utcMs / 86400000)`, `getUTCFullYear()`, `getUTCMonth() + 1`, `getUTCDate()`.

### Curvas sem `Math`

[Avaliação](../motor/avaliacao.md) e [recursão](../motor/reacoes-fusao.md) usam estas três. O erro contra `Math.tanh` é de 4.1e-9.

```ts
export function tanhDet(x: number): number {
  const y = Math.max(-10, Math.min(10, x)) / 32;
  let t = (y * (15 + y * y)) / (15 + 6 * y * y);
  for (let i = 0; i < 5; i++) t = (2 * t) / (1 + t * t);
  return t;
}
export function sqrtDet(x: number): number {
  if (x <= 0) return 0;
  let g = Math.max(1, x);
  for (let i = 0; i < 32; i++) {
    const n = (g + x / g) / 2;
    if (n === g) break;
    g = n;
  }
  return g;
}
export function powInt(base: number, n: number): number {
  let r = 1;
  for (let i = 0; i < n; i++) r *= base;
  return r;
}
```

Vitrine e maturação usam `exp` e potência quebrada; ganham versão própria quando entrarem, depois do protótipo.

## Três relógios

| Relógio | Lê | Serve para |
|---|---|---|
| Simulação | `performance.now()`, delta máx. 100 ms por quadro | animação e ticks |
| Parede com catraca | `clockFloor = max(clockFloor + monoDelta, Date.now())` | cronômetros durante a sessão; nunca recua |
| Offline | `Date.now()` cru contra `lastSavedUtcMs` e `highWaterUtcMs` | tempo fora do jogo, ao reabrir |

- **Relógio atrasado ao reabrir:** `offlineDeltaMs = 0`, nada é removido, aviso discreto ("Relógio local ajustado — eventos mantidos") e `endAt = min(endAt, agora + event.maxDurationMs)`.
- **Relógio adiantado ou semanas fora:** teto de simulação offline de 72 h (o dossiê 4 aceita de 24 a 72; 72 é o da maturação), em passos discretos. Nunca destrói estoque.
- **Recompensa diária:** salvar `maxSeenUtcDay` e os últimos 60 `claimedUtcDays`. Dia já visto não reabre.
- **Opcional, com internet:** `HEAD ./manifest.webmanifest` com `no-store` e ler o cabeçalho `Date`. Diferença acima de 2 a 5 min só segura dias futuros do desafio; nunca pune quem está offline.

---
Origem: [PRNG e relógio](../../pesquisa/4-arquitetura/2-prng-e-relogio.md) · [eventos UTC](../../pesquisa/3-retencao/3-camada-online.md)
