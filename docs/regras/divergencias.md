# Divergências, lacunas e propostas

Onde as fontes brigam, o que elas não dizem e o que foi sugerido para fechar os buracos. **Antes de procurar um número que falta, veja a lista de lacunas: se está aqui, não existe na pesquisa.**

Desempate: vale o dossiê especialista. **D1** motor e economia, **D2** bancada, visual e conteúdo, **D3** metas e social, **D4** técnico. Para mudar uma escolha, edite o arquivo da regra e a linha aqui.

## Divergências resolvidas

| # | Assunto | Versões | Vale | Por quê |
|---|---|---|---|---|
| 1 | Plataforma | D2: Godot 4 ou Unity · GDD, D4: Canvas 2D em PWA | Canvas 2D | Decisão de rodar no navegador; os princípios visuais do D2 ficam |
| 2 | Escala dos atributos | GDD, D1, D2: 3 bipolares (-100 a +100) e 9 de 0 a 100 · D3: todos 0 a 100 · D4: 0 a 1023 | D1 no jogo; D4 só ao empacotar | Motor é do D1 |
| 3 | Faixas | D1: 15/40/75 com histerese · D2: 1/34/67 | D1, inclusive nos sinais visuais | O que se vê tem de bater com o que o motor faz |
| 4 | Compradores | D1: 5 perfis com números · D2: 8 clientes · D3: "12 arquétipos" sem lista | D1 para preço, D2 para o elenco; 12 fica como meta | Ver P1. Atenção: a colecionadora do D2 recusa defeito, e o colecionador do D1 paga mais por ele; o pirata do D2 quer silêncio, e o do D1 valoriza Barulho |
| 5 | Reações | D1: R01–R25 · D3: 66 pares + 18 raras, com nomes próprios (Choque Termo-Criogênico em Temp ≥ 55 e Umidade ≥ 55) | D1 é o catálogo; os 66 pares são o tamanho do Manual | D3 não define as receitas |
| 6 | Supercondutor | GDD: Frio + Energia · D1 (R03): Frio + Magnetismo | D1 | Motor é do D1 |
| 7 | Curto e mutação | GDD: reações comuns · D1: falhas que fundem (R17, R19) | D1 | Idem |
| 8 | Laudo | GDD: soma de parcelas · D1: multiplicação de 7 fatores | D1 | O exemplo do GDD era ilustração |
| 9 | Profundidade de fusão | D1: ilimitada, bônus até 3 · D3: teto D2 a D5 por setor | Teto do D3, bônus do D1 | Progressão é do D3 |
| 10 | Linhagem | D1: resumo fixo com hash de 64 bits · D3: árvore no link · D4: DAG no save, resumo com Merkle de 32 bits no cartão | D1 no cálculo, D4 no save e no cartão | Servem a coisas diferentes |
| 11 | Origem da peça | D1: 6 `TipoOrigem` · D2: 5 escolas · D4: facção (5 bits) + bioma (4 bits) | Escola = quem fez; origem = de onde veio | Ver P8 |
| 12 | Cartão | D3: `#c=`, Base64URL, 107 B · D4: `?i=`, SCRAPBIN, Base62/58/45 · GDD: `?desafio=` | D4 | Decisão de Victor |
| 13 | Peça forjada | D3: re-simula e marca "Contrabando Corrompido" · D4: só CRC32 | D4 | Decisão de Victor; re-simular exigiria a árvore e quebraria cartões a cada mudança de reação |
| 14 | Semente | D3: `xmur3`, chave `SUCATA-v1\|DAILY\|...`, `% N` · D4: `cyrb128`, `v1\|daily\|...`, sorteio sem viés | D4 | Os vetores de teste do D3 não valem mais; há novos em [prng-relogio.md](tecnico/prng-relogio.md) |
| 15 | Conta com vírgula | D1 e D3 usam `tanh`, potência e `exp` · D3 e D4 proíbem no motor | Proibição do D4 | Ver P3 |
| 16 | Orientação | D2: só paisagem, 480×270 · D4: adapta a retrato e paisagem | Os dois | Decisão de Victor |
| 17 | Peça acima do dedo | D2: +20, +24 a 32 ou +28 px lógicos · D4: 48 a 64 CSS px | D4 | Toque é do D4 |
| 18 | Ferramentas de inspeção | GDD, D2: 5 · D3: cita osciloscópio | As 5 | Ver P4 |
| 19 | Mala | GDD: 5 peças · D3: 3 a 6 por setor | D3 | Progressão é do D3 |
| 20 | Relógio atrasado | D3: pausa, tolerância de 5 min · D4: três relógios, crédito zero | D4 | Cobre o D3 e mais |
| 21 | Data-base dos dias | D3: 2025-01-01 · D4: 2026-01-01 | D4 | Formato é do D4 |
| 22 | Retorno do cliente | Conversa: 3 dias · D3: 12 a 48 h reais | D3 | Metas são do D3 |
| 23 | Tamanho do protótipo | Conversa: 3 objetos · GDD: 3 a 6 · D2: 6 | 6 | Decisão de Victor |
| 24 | Nome | GDD: Ferro-Velho Espacial · D3: Ferro-Velho Orbital · D4: Sucata Orbital | Scrapyard 0G | Decisão de Victor |
| 25 | Base da escala de tela | D2: 480×270 · D4: 240×320 para tudo | 480×270 em paisagem e computador, 240×320 em retrato | Cada base onde foi pensada; a do D4 em paisagem deixa alvos de 5.3 mm no iPhone e 3× no 1080p |

## Lacunas (não existem em nenhuma fonte)

**Motor**
- L1. Vetor-alvo e `eixos_chave` das 8 funções. Só três pesos de `REFRIGERACAO` são conhecidos.
- L2. 32 dos 40 `peso_funcao`; `s_limpo` do Bio-Contrabandista; `w_linhagem_extra` do Pirata.
- L3. Função F do solver, pesos da soma de instabilidade, limite entre oscilação moderada e extrema.
- L4. λ de Umidade e de Vivo.
- L5. Quais pares geram **conflito** e quanto descontam. Os exemplos usam -0.05, -0.12 e -0.18 sem dizer de onde vêm.
- L6. Reação "fumaça em órbita" (Gravidade + Fumaça) do GDD: não tem ID entre R01 e R25.

**Conteúdo**
- L7. `valor_base`, forma, sockets e origem das 24 peças.
- L8. Receitas das anomalias citadas nos megaprojetos do D3.
- L9. Tabela de defeitos (`defectId`), níveis de raridade e de `craftingTier`, lista de facções e biomas.
- L10. Prazo de validade da gambiarra; números do pátio vivo; quais são as 4 ferramentas de desmonte da barra.

**Economia e metas**
- L11. Onde entra o multiplicador de lucro do setor; dinheiro inicial; preço de sucata, ferramentas e upgrades; taxa elétrica base.
- L12. Metas de pontos e especificações das 7 crises sem exemplo.
- L13. `ValorLocal` da peça viajante: o preço depende do comprador, e a fonte não diz qual usar. Também falta a fórmula da licença mínima.
- L14. Regras do leilão: rivais, lances e pistas.

**Técnico**
- L15. Atributo negativo nos 10 bits do cartão.
- L16. Sobras congeladas no formato do D4.
- L17. Desenho da tela em retrato.
- L18. Save no iPhone: o D4 não traz as seções 1.2 e 1.3, só um link quebrado entre dois códigos. **Preenchido** com fontes oficiais em [save.md](tecnico/save.md).
- L19. Idiomas: nenhuma fonte trata. Regras em [idiomas.md](tecnico/idiomas.md).
- L20. 16 linhas dos prompts estão cortadas na margem do PDF do Gemini. Não afeta os dossiês.

## Propostas (aguardam aprovação de Victor; não são regra)

- **P1. Cliente → perfil de preço.** Caminhoneiro = Engenheiro com `s_defeito` 0 · Colecionadora Purista = Colecionador com `s_defeito` +1.30 · Contrabandista = Pirata com Barulho negativo · Bio-Cultivadora = Bio-Contrabandista com `w_instab` 0 · Inspetor = Engenheiro, recusa Radiação > 0 e peça roubada · Novato = Fazendeiro com `s_defeito` 0, recusa Radiação ou Vivo > 50 · Cientista = Colecionador com Radiação e Gravidade reforçadas e +30% em anomalia · Revendedor = Engenheiro com Magnetismo reforçado.
- **P2. Atributo no cartão.** Bipolar: `round((v + 100) * 5)`, de 0 a 1000 com 500 = zero. Os de 0 a 100: `round(v * 10)`.
- **P3. Sem `tanh` nem potência no motor.** Atributos em décimos inteiros, multiplicadores em décimos de milésimo, `tanh`/potência/`exp` por tabela inteira com interpolação, raiz inteira por Newton. Os 10 exemplos viram teste, com tolerância de 1 crédito.
- **P4. Osciloscópio** = modo do Estetoscópio, liberado como upgrade. A barra continua com 5 ferramentas.
- **P5. Setor no preço.** `preço de venda * lucro[setor]` e `preço da sucata * custo[setor]`, aplicados depois da fórmula.
- **P6. `ValorLocal`** = fórmula sem comprador: `m_cli = 1`, `m_nov = 1`, `s_defeito = 1`, `s_limpo = 1`.
- **P7. Desafio** em `?d=<Base62>`, com cabeçalho do SCRAPBIN (`magic = 0xC`) e os campos de sobras do D3.
- **P8. Campo `escola`** em `Peca`, com 5 ids: `INDUSTRIAL`, `ORGANICA`, `ALIENIGENA`, `ANCESTRAL`, `PIRATA`.
- **P9. Nomes em inglês:** léxico em [idiomas.md](tecnico/idiomas.md).
