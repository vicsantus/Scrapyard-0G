# Tesouros, dilemas e memória do estoque

Como esconder valor sem virar loteria, o que acontece ao contar ou calar, e como a prateleira lembra de tudo.

## Regra 2+1

Todo objeto com tesouro ou pegadinha mostra, ainda no balcão, **2 pistas de superfície** (dá para ver ou ouvir) e **1 confirmação por ferramenta**, sempre determinística. Perder um tesouro é consequência de pressa ou desatenção, nunca de sorteio. A pressa vem da fila e da impaciência do cliente. Os 6 tesouros do protótipo, um por objeto, estão em [desmonte.md](desmonte.md).

## Os 10 arquétipos

| # | Arquétipo | Pistas de superfície | Confirmação | Dilema ou consequência |
|---|---|---|---|---|
| 1 | Contrabando no Fundo Falso (escondido no interior) | Um parafuso desalinhado ou de escola diferente na tampa traseira + som de chocalho abafado ao mover o objeto na bancada. | Balança (massa incompatível com o material) + Estetoscópio (som oco deslocado para um canto). | Comprar barato e extrair o segredo escondido vs. avisar o cliente ingênuo (ou lidar com o dono original rastreando a carga depois). |
| 2 | Liga Rara sob Tinta ou Ferrugem (camuflagem) | Um único pixel de brilho metálico anômalo numa quina descascada + textura de pintura fosca aplicada às pressas sobre relevos finos. | Lupa (revela camadas de tinta sobre liga nobre) + Balança (densidade superior à sucata comum); Polimento expõe o brasão. | Se polir ainda na frente do cliente, ele percebe e triplica o preço pedido; comprar "no escuro" exige confiar na leitura da lupa e da balança. |
| 3 | Anomalia que Desperta ao Consertar | Peça vendida como "morta" exibe micro-faísca esporádica de 1 px a cada 4 segundos + zumbido subliminar quando perto de outra peça energizada. | Contador Geiger (pulso energético latente oscilando) + Termômetro (leve calor residual inexplicável). | Vender como sucata inerte dá trocados; investir tempo limpando e energizando desperta uma peça rara de alto valor (ou ativa um perigo de bancada). |
| 4 | Fragmento de Conjunto Espalhado (set cross-client) | Brasão cortado ao meio na borda do sprite (ex.: numeração I/III) + socket assimétrico único que não casa com módulos comuns. | Lupa (lê a numeração de série e o emblema da frota/dinastia) + Estetoscópio (ressoa em uníssono se aproximado de outro fragmento do mesmo set no estoque). | Exige disciplina de estoque (travar com pino e recusar boas ofertas avulsas) até reunir as partes trazidas por clientes diferentes em dias distantes, multiplicando o preço final. |
| 5 | Réplica Falsificada / Sucata Maquiada | Brilho exagerado para a idade alegada + cheiro leve de solvente/tinta fresca (partícula sutil de Fedor). | Lupa (expõe logótipo errado, rebite torto ou solda moderna sob ferrugem falsa) + Balança (leve demais para a liga anunciada). | Desmascarar o blefe aumenta respeito no setor e derruba o preço; acusar um vendedor honesto por engano gera queda imediata de reputação. |
| 6 | IA ou Memória Presa Querendo Ficar Ligada | Pixel de LED piscando em cadência não aleatória (quase código Morse) + leve calor constante na carcaça desligada. | Estetoscópio (bipes modulados/sussurro eletrônico rítmico) + Contador Geiger (dreno contínuo de Energia negativa -60 para permanecer ativa). | Desmontar rende um chip caro, mas apaga a consciência; soldá-la numa engenhoca com fonte positiva mantém a IA ativa, destravando dicas de avaliação ou compradores excêntricos. |
| 7 | Peça Roubada / Rastreada pela Fiscalização | Placa de série lixada recentemente (risco prateado brilhante destoando da sujeira) + micro-ping periódico detectável. | Lupa (confirma raspagem recente/código no boletim diário de itens procurados) + Contador Geiger (pico rítmico de transponder). | Paga-se baratíssimo por ela, mas cada peça "quente" no estoque aumenta a chance de batida fiscal, obrigando a escondê-la, pagar multa ou denunciar o vendedor. |
| 8 | Organismo Dormente em Carcaça Mecânica | Condensação de gotas (Umidade) e leve calor (+30) brotando de um equipamento metálico frio + tremor irregular discreto de 1 px. | Estetoscópio (respiração lenta e úmida lá dentro) + Termômetro (pico térmico localizado no centro). | Abrir com cortador térmico mata o espécime e gera sujeira fétida; abrir a frio e acalmar revela uma peça simbiótica viva de alto valor. |
| 9 | Armadilha de Sucateiro (Booby-Trap) | Fio pirata tensionado cruzando a fresta da tampa + filete fino de Fumaça química escapando ao inclinar o objeto. | Lupa (mostra pino de mola/capacitor ligado ao parafuso principal) + Contador Geiger (pico elétrico armado na carcaça). | Desarmar exige cortar o fio-gatilho lateral antes de tocar nos parafusos; detectar ainda no balcão permite enquadrar o cliente pirata e exigir desconto pesado (ou expulsá-lo). |
| 10 | Herança Sentimental Disfarçada | Arranhão artesanal de nome ou desenho afetivo escondido sob sujeira lateral + som abafado de compartimento macio ao agitar. | Lupa (revela gravação pessoal e cápsula/foto intacta sem valor comercial de mercado). | Valor técnico baixo na sucata, mas proteger a peça até o retorno do dono original ou familiar dias depois gera recompensa narrativa, bônus de fama e favores permanentes. |

Exemplos do GDD para inspirar: rádio mudo com a última gravação de uma nave desaparecida; pedra rara dentro de pistola de plasma velha; casco lendário sob tinta comum; robô doméstico que se lembra de ter sido guarda-costas de um rei; quinquilharias de clientes diferentes que formam um mapa.

## Dilema no balcão (segredo descoberto antes da compra)

1. **Avisar o cliente:** o preço sobe na hora, ou ele paga só o serviço de extração. A Reputação Ética cresce; dias depois ele volta com amigos, lotes raros ou desconto.
2. **Calar e pagar preço de sucata:** lucro alto agora. A procedência fica gravada na peça; se o dono ou um conhecido a reconhecer (principalmente exposta sem alterar marcas), cobra reparação ou suja sua fama.
3. **Peça roubada:** recusar ou denunciar à Fiscalização Portuária (baixa a suspeita, dá salvo-conduto) ou comprar barato e esconder em compartimento blindado antes da inspeção.

## Memória do estoque

- **Nenhum texto permanente sobre as peças.** A história aparece no sprite: solda torta, tinta descascada, fita azul.
- Passar o mouse ou segurar por **0.35 s** mostra uma etiqueta de barbante com 3 glifos: objeto de origem · cliente · dia (ex.: Rádio · Eco-9 · D3). Até existir o balcão (etapa 4), a etiqueta traz por escrito o nome, o objeto e o dia, ou "Feita de: ..." numa criação, e os atributos em três níveis: baixo, médio e alto. O lado negativo tem nome próprio: Frio, Dreno, Empuxo. O número exato é das ferramentas de inspeção. Depois, um segundo toque abre uma linha: "Retirada do Rádio Eco-9 do velho Kael — Dia 3".
- O estoque é um painel magnético livre: o jogador agrupa como quiser, sem pastas. São vagas em 6 colunas; soltar em vaga ocupada troca as duas. A vaga continua da peça enquanto ela está na bancada.
- **Pino de trava** evita vender ou usar por engano. Fica no botão da etiqueta: peça travada não sai da prateleira.
- A prateleira começa vazia. As peças vêm do [desmonte](desmonte.md).
- **Previsto para a 7D:** a prateleira vira uma estação da oficina, e quem fica à vista na Bancada, no Balcão e no Escritório é a **mochila**, de 36 espaços. O pino de trava vale nas duas. As peças também passam a vir da área de sucata ([ferro-velho.md](../mundo/ferro-velho.md)).
- Ao vender uma criação, clientes comentam se reconhecem a origem de uma peça.

## Pátio vivo (regras do GDD, ainda sem números)

É da etapa 15, e só vale para o que fica **do lado de fora**. Na prateleira e na mochila nada reage com nada.

Bateria perto de ímã descarrega; tanque no sol incha; peça viva perto de radiação sofre mutação (esta tem curva em [prestigio-tempo.md](../metas/prestigio-tempo.md)).

---
Origem: [tesouros](../../pesquisa/2-bancada/1.3-tesouros-ocultos.md) · [arquétipos](../../pesquisa/2-bancada/3-escolas-e-pegadinhas.md) · [estoque](../../pesquisa/2-bancada/1.4-memoria-de-estoque.md)
