<!-- Dossiê 3: Dossiê de Design Sistêmico: Retenção de Longo Prazo, Live-Ops Offline e Camada Social Sem Servidor para Simulador de Ferro-Velho Espacial -->
<!-- Texto integral e congelado. Não editar: o que vale está em docs/regras/. [n] é citação, ver referencias.md. -->

## 3. Camada "Online" 100% Sem Servidor (Client-Side PWA)

### Eventos Diários e Semanais Sincronizados por UTC com Determinismo Entre Navegadores

O alcance orgânico de *Wordle* e o apelo comunitário dos modos diários de *Spelunky* e *Slay the Spire* mostram que a competição assíncrona dispensa servidor: basta que todos recebam **o mesmo cenário na mesma data** e disponham de um formato compacto para comparar estratégias fora do jogo[82]. Para evitar a divergência de sementes entre plataformas que afeta o *Daily Climb* de *Slay the Spire* entre PC e mobile[85], o PWA estático no GitHub Pages segue três regras estritas de determinismo:

1. **Chave Temporal Canônica em UTC:** desafios diários derivam de SUCATA-v1|DAILY|YYYY-MM-DD calculada exclusivamente por métodos Date.prototype.getUTC\*() (evitando o viés de fuso local ao interpretar datas ISO sem sufixo Z[87]); desafios semanais empregam ano e semana ISO 8601 em UTC (SUCATA-v1|WEEKLY|YYYY-Www, onde a Semana 1 contém a primeira quinta-feira do ano[89]). O prefixo v1 isola futuras versões de balanceamento.
2. **Pipeline xmur3 → sfc32 com 15 Iterações de Aquecimento:** a chave textual é misturada pela função hash xmur3 (inspirada no MurmurHash3) para produzir quatro sementes de 32 bits que alimentam **sfc32** (estado de 128 bits)[4]. Segundo o benchmark comunitário de PRNGs em JavaScript (bryc/code), sfc32 atinge índice de velocidade de 7,45 milhões, passa na suíte *PractRand* e nos testes de complexidade linear e posto binário; em contraste, mulberry32 possui estado de 32 bits e não é equidistribuído (seu próprio criador, Tommy Ettinger, documentou que ele omite cerca de 1/3 dos inteiros uint32 possíveis[92]), enquanto xoshiro128\*\* apresenta fraqueza nos bits inferiores e falha nos testes de complexidade linear e posto binário[4]. Após inicializar sfc32, o motor descarta as primeiras **15 saídas** (*warmup*) para dissipar correlações iniciais[1].
3. **Aritmética Inteira de 32 Bits na Geração e na Avaliação:** como a especificação ECMAScript permite aproximações dependentes de implementação em funções transcendentais (Math.exp, Math.sin, Math.pow) e o ponto flutuante acumula desvios sutis entre motores[2], toda geração de sucata, reação anômala e fórmula de pontuação nos eventos sincronizados usa o inteiro bruto t >>> 0 de sfc32[93], aritmética inteira de 32 bits (| 0, >>> 0, Math.imul[5]) e ordem fixa de iteração de vetores[84].

Sobre essa base determinística, três modos estruturam o calendário offline:

1. **Contêiner do Dia (Diário, 5–10 min):** todos abrem o mesmo lote de 7 peças brutas com 1 comprador específico e 1 modificador leve, operando com bancada padronizada e Vitrine desativada para igualar novatos e veteranos[35]. Apenas a primeira tentativa recebe selo OFICIAL ✓; rejogos livres ficam marcados como TREINO.
2. **Leilão do Dia (Diário, 5–8 min):** todos começam com exatamente 1.500 Cr virtuais diante de 6 lotes fechados (cada qual oferecendo pistas sensoriais parciais antes do lance) contra licitantes simulados deterministicamente. A comparação combina **Retorno Líquido (ROI%)** e valor máximo de uma única peça construída.
3. **Desafio de Bancada Semanal (Semanal ISO-UTC, 15–25 min):** disponibiliza 14 peças + **exatamente 2 modificadores temáticos** (calibrado para evitar o excesso de 3 modificadores simultâneos criticado por jogadores no *Daily Climb* de *Slay the Spire*[97]) e pontua a entrega num painel multi-eixo inspirado em *Opus Magnum*[98]: **Valor Comercial**, **Compacidade (menor n.º de peças)** e **Profundidade Anômala**.

### Troca Assíncrona ("Cartão de Sucata") e Desafios por Link Direto

A hospedagem estática no GitHub Pages (limite publicado de 1 GB de site, com tetos flexíveis de 100 GB/mês de banda e 10 builds/hora fora de GitHub Actions[99]) trabalha perfeitamente com compartilhamento via **fragmento de URL (#)**: navegadores nunca enviam o fragmento ao servidor HTTP, evitando erros 414 URI Too Long e mantendo os dados no cliente[101]. Contudo, aplicativos de mensagem (WhatsApp, Discord, Slack) costumam truncar links acima de ~2.000–4.000 caracteres, e diretrizes práticas de compartilhamento móvel (como as do projeto *SharePaste*) indicam manter payloads em até ~350 caracteres para QR Codes de alto contraste confiáveis[105].

Serializar objetos como JSON + lz-string desperdiça bytes em aspas e chaves repetidas: no estudo de caso técnico do *StateForge*, substituir JSON + lz-string por **empacotamento binário em nível de bits (*Bit-Packing*)** reduziu URLs de grafos em **66% a 75%**, chegando a 1,4× do limite teórico de Shannon[106]. Aplicando o mesmo princípio ao ferro-velho espacial — empacotando os 12 atributos (0–100, 7 bits cada) em 11 bytes, cada nó da árvore em 3 bytes e um checksum CRC-32 de 4 bytes — obtemos compacidade extrema[1]:

- **Cartão de Sucata (#c=...):** uma criação de 7 nós, profundidade D3, 12 atributos e 4 donos no histórico cai de 319 bytes em JSON (336 caracteres na URL completa mesmo após zlib + Base64URL) para **107 bytes binários**, gerando **143 caracteres Base64URL** (URL completa de **176 caracteres** — redução de 55,2% frente ao JSON bruto e de 47,6% frente à URL com zlib) ou **172 caracteres** em Crockford Base32 para códigos digitáveis agrupados 4-a-4[1]. Ao abrir o link no PWA, a peça entra diegeticamente como um **Viajante no Balcão** exibindo sua procedência (*"Núcleo Criovivo-7 · Forjado na oficina de Ana_V · 3 donos atrás"*). Reexportar após uso anexa o novo dono numa janela rotativa (forjador original eterno + 4 últimos donos), gerando artefatos comunitários nômades sem inflar o link.

- **Cartão Visual PNG com QR Code (Resiliência à Recompressão):** diferente de esteganografia pura ou metadados PNG estilo *Spore* / *PICO-8* — que frequentemente são corrompidos quando mensageiros e redes sociais recomprimem imagens[108] — a exportação de imagem em pixel art imprime a URL #c= de 176 caracteres num **QR Code de alto contraste** na moldura do cartão, sobrevivendo ao envio pelo WhatsApp.

- **Desafio por Link Direto (#d=...):** permite ao jogador congelar **5 a 8 sobras específicas** de seu pátio, fixar um perfil de comprador e o contexto de setor/crise, concluir sua própria montagem para registrar a pontuação-alvo e gerar um link único. Com 8 peças congeladas, placar, metadados, apelido do criador e CRC-32, o payload binário ocupa **60 bytes** (**80 caracteres Base64URL**, URL completa de apenas **113 caracteres**[1]). Quem abre o link joga em uma bancada isolada com exatamente o mesmo lixo congelado e, ao bater a marca do amigo, pode responder colando seu card de resultado e o link #c= da criação vencedora como prova verificável.

### Prevenção de Quebra de Economia Sem Servidor (Anti-Bypass e Integridade Física)

Numa arquitetura 100% *client-side*, é essencial calibrar expectativas de segurança: **CRC-32 detecta corrupção acidental de transporte, não autentica autoria nem impede adulteração intencional**[111], e qualquer lógica executada no navegador pode ser inspecionada por usuários avançados[7]. Por isso, em vez de criptografia frágil no frontend, a defesa contra quebra involuntária de progressão (como um veterano enviando uma peça de Setor 7 para um amigo iniciante) e contra links forjados combina **quatro travas locais determinísticas**:

1. **Avaliação Local + Taxa de Corretagem (+25%):** o link nunca dita o preço de venda. O motor local calcula ValorLocal a partir dos 12 atributos, contrastes antagônicos, profundidade recursiva e anomalias, e o Viajante cobra 1,25 × ValorLocal[1]. Na simulação econômica, uma Peça Comum S1 sai por 268 Cr, uma Fusão Criogênica D1 por 1.254 Cr, um Núcleo Criovivo-7 (D3) por 5.154 Cr e uma Anomalia Endgame S7 por 14.581 Cr, contendo naturalmente o *power creep* via orçamento[1].
2. **Selo "Peça de Visitante" (Zero Arbitragem e Isolamento):** toda peça comprada de um Viajante carrega isVisitor = true, travando sua revenda direta em 0,85 × ValorLocal — o que garante perda líquida de 32% sobre o capital pago (40 pontos percentuais de *spread* sobre o valor local) e impede lucro por arbitragem[1]. Peças de visitante ficam fora dos recordes oficiais e entram no Manual apenas como *"Amostra de Terceiros"* (destravando pistas no grafo de rumores, mas exigindo desmontagem ou nova fusão própria para consolidar maestria).
3. **Trava de Licença / Reputação por Setor:** inspirada na regra de obediência por insígnias de *Pokémon*[114], cada peça recebe localmente uma LicencaMinima (S1 a S8) derivada da profundidade recursiva, número de anomalias e picos de atributo (≥ 85)[1]. Se o jogador ainda não atingiu aquele setor, o Viajante continua aparecendo para inspeção e admiração social, mas a peça só pode ser guardada na **Estante de Trânsito** (inativa para Vitrine e vendas) até a licença correspondente ser conquistada.
4. **Re-Simulação Física da Árvore (Anti-Forjamento):** ao decodificar um link #c=, o PWA reconstrói a criação a partir da **Árvore de Montagem** e re-executa localmente as regras de reação e fusão. Se o vetor de 12 atributos declarado no cabeçalho divergir do resultado fisicamente simulável em mais de ±2 pontos, a peça não trava a aplicação: é reclassificada diegeticamente como **"Contrabando Corrompido"**, restrita ao Modo Livre, com valor comercial zero e bloqueada na Vitrine e no Manual.

![URLs ultracompactas e barreira econômica anti-bypass](../figuras/doc3-url-e-anti-bypass.png)

**Figura: URLs ultracompactas e barreira econômica anti-bypass.** *(transcrição da imagem)*

**Painel A — Comprimento da URL completa** (domínio + hash; prefixo `https://user.github.io/sucata/#x=` com 33 caracteres). Limite ótimo de QR Code: 350 caracteres. Limite prático em WhatsApp/Discord: ~2.000.

| Formato | URL | Binário |
|---|---|---|
| Desafio Direto (8 peças, bit-packed) | 113 caracteres | 60 B |
| Cartão de Sucata (bit-packed + Base64URL) | 176 caracteres | 107 B |
| Cartão de Sucata (bit-packed + Crockford Base32) | 205 caracteres (172 isolado) | 107 B |
| Cartão de Sucata (JSON + zlib + Base64URL) | 336 caracteres | 319 B |

**Painel B — Preço local de peças viajantes (Cr).** Viajante cobra +25%; revenda de visitante limitada a 85%; perda certa de 40 pontos entre comprar e revender.

| Peça | Licença | Viajante cobra (125%) | Valor local (100%) | Teto de revenda (85%) |
|---|---|---|---|---|
| Peça Comum S1 | S1 | 268 | 214 | 182 |
| Fusão Criogênica D1 | S2 | 1.254 | 1.003 | 853 |
| Núcleo Criovivo-7 D3 | S6 | 5.154 | 4.123 | 3.505 |
| Anomalia Endgame D4 | S7 | 14.581 | 11.665 | 9.915 |

Fontes indicadas na figura: SharePaste (GitHub); simulações técnicas do protocolo client-side.

*(fim da figura)*
