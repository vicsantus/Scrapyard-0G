# Prompts do dossiê 5

Pesquisa do plano final, dividida em dois pedidos. Victor roda no Gemini Deep Research. O resultado entra em `docs/pesquisa/5-mundo-real/`, e o que valer passa para `docs/regras/`.

| Prompt | Precisa chegar | Para quê |
|---|---|---|
| **5A, mundo real** | antes da etapa 8 | papelada, perigos, ligas, leilão, mercado, funcionários, caixas-pretas |
| **5B, objetos novos** | antes da etapa 9 | os 28 objetos e as peças deles. Rode depois do 5A: a tabela de perigos dele vai colada no fim do 5B |

Atualizado em 01/01/2027: pátio por onde se anda, 20 clientes, 28 objetos e Nível tecnológico.

Exporte como **Google Docs ou .docx**. No PDF da outra vez, 16 linhas saíram cortadas na margem.

## Prompt 5A: mundo real (antes da etapa 8)

```text
Atue como pesquisador de engenharia aeroespacial, desmanche industrial, direito espacial e marítimo, e game design. Produza o "Dossiê 5A: Mundo real do ferro-velho espacial" para um jogo que já existe e está em desenvolvimento.

CONTEXTO DO JOGO (não mude nada disto)
- Simulador 2D em pixel art de ferro-velho espacial, visto de cima, para navegador e celular, sem servidor. O jogador é um astronauta que anda por um pátio de sucata e pela oficina: cata peças estragadas no chão, compra sucata de clientes, desmonta à mão, guarda as peças, monta engenhocas, liga para ver o que viraram e vende a clientes no balcão.
- Tom: "used future", sujo, industrial e esquisito. Há tecnologia alienígena e peças vivas, mas os perigos e os materiais partem de algo real.
- Cada peça tem 2 ou 3 atributos fortes. De -100 a +100: Temperatura, Energia, Gravidade. De 0 a 100: Radiação, Umidade, Fumaça, Barulho, Brilho, Magnetismo, Vibração, Fedor, Vivo.
- 5 ferramentas de inspeção: Termômetro, Contador Geiger (com sonda eletromagnética), Estetoscópio, Lupa, Balança.
- Gestos que já existem: desparafusar, cortar costura, soltar fios e pinos na ordem certa, girar válvula, erguer núcleo quente, acalmar peça viva, polir, soldar.
- 9 marcas permanentes que um erro deixa: solda torta, ponta chamuscada, risco de lixa, parafuso espanado, risco de corte, mancha de têmpera, válvula empenada, gambiarra, cicatriz necrosada.
- 8 clientes prontos: caminhoneiro, colecionadora, contrabandista, bio-cultivadora, inspetor, novato, cientista, revendedor. Serão 20.
- Uma criação com energia alta e instável vira "Bomba": não explode na oficina, mas muda quem compra e o que acontece depois.
- Regras fixas: errar deixa marca e nunca destrói nada; o tempo real nunca pune; não há falência, só dívida; todo segredo tem 2 pistas visíveis e 1 confirmação por ferramenta.

COMO RESPONDER
- Marque cada afirmação como [FATO], com link da fonte, ou [INVENÇÃO], quando for ideia sua para o jogo. Não misture as duas na mesma frase.
- Se não achar fonte, escreva "não encontrei". Diga quando um número for estimativa.
- Não proponha motor, linguagem, servidor nem troca das regras acima. Se discordar de uma, diga numa seção separada no fim.
- Prefira tabelas. As tabelas do fim importam mais que o texto: se faltar espaço, encurte o texto.

BLOCO 1. Anatomia e perigos reais
1.1 Subsistemas de satélites, estágios de foguete, estações e cargueiros: o que são, como se degradam no espaço, como se reconhece o estado deles por fora.
1.2 Perigos ao abrir sucata: soldagem a frio no vácuo, tanques pressurizados, hidrazina e tetróxido de nitrogênio, amônia de refrigeração, baterias em fuga térmica, capacitores carregados, fontes radioativas (RTG), berílio, fibras e poeira.
1.3 Para cada perigo: o sinal que se vê, ouve ou mede antes; o procedimento real de descontaminação, em ordem; o que acontece se a ordem for trocada.
1.4 Fungos e bactérias achados em estações reais (Mir, ISS): onde crescem, o que corroem, como se limpa.

BLOCO 2. Diagnóstico e reparo
2.1 Como um técnico acha defeito em motor, bomba, fonte e placa por tensão, temperatura, vibração e som.
2.2 Conserto real de placa queimada, funilaria (desamassar por dentro), afinação de motor, abertura de cofre por manipulação e adaptação entre conectores incompatíveis: passos, erro comum e marca que o erro deixa.
2.3 Desgaste de ferramentas de corte, solda, broca e lixa: o que gasta, como se percebe, como se recupera.

BLOCO 3. Pátio, prensa e fundição
3.1 Operação de Alang, Aliaga e Chittagong: compra por LDT, inventário, descontaminação, revenda, corte, separação, fundição. Fluxo de caixa e gargalos.
3.2 Separação de ligas: o que contamina o quê, quanto a mistura derruba o preço, testes baratos para identificar metal (ímã, faísca, densidade, cor).
3.3 Materiais valiosos de sucata espacial, com ordem de grandeza de preço.
3.4 Materiais que não podem ficar guardados juntos, e o motivo.
3.5 Consumo de energia e de oxigênio de cada tarefa de oficina, em proporção entre elas.

BLOCO 4. Buscar o destroço
4.1 Aproximação, parar a rotação, prender e rebocar: o que decide o combustível, em linguagem simples, e uma fórmula simplificada só com + - × ÷.
4.2 Síndrome de Kessler, órbitas cemitério e pontos de Lagrange como lugares de onde vem a sucata.

BLOCO 5. Lei, papelada e negócio
5.1 "No cure, no pay" do direito marítimo contra o Tratado do Espaço de 1967: quem é dono da sucata e que brechas isso abre.
5.2 Documentos reais de um ferro-velho e de um desmanche: como cada um é, como é falsificado e como o fiscal percebe.
5.3 Programas públicos reais que doam ou subsidiam sucata para reciclagem. No jogo, o governo dá a primeira sucata de graça a quem abre uma oficina; preciso de nomes, regras e burocracia plausíveis.
5.4 O que mexe no preço da sucata: guerra, embargo, fim de fabricação, acidente. Um caso histórico para cada, com a variação aproximada.
5.5 Leilão de lote fechado (contêiner, depósito, alfândega): regras, o que se pode ver antes, comportamento dos rivais, erro comum de quem começa.

BLOCO 6. Gente e história
6.1 Perfis de trabalhadores de desmanche, manias de ofício, dívida com a companhia, superstições de navio e de estação.
6.2 Caixas-pretas: o que guardam, quem tem direito, dilemas éticos reais de quem achou gravações.
6.3 Casos reais de restauração longa de nave, avião ou navio, peça por peça: etapas, o que faltou, como terminou.

BLOCO 7. Referências de jogos, só nestes pontos
Hardspace: Shipbreaker, Ostranauts, Papers Please, Dealer's Life, Recettear, Potion Craft, Dave the Diver, Stardew Valley. Para cada tema, diga o que funcionou, o que os jogadores criticaram e a fonte: dívida sem fim de jogo; ferramenta que gasta; ajudante que faz o repetido sem tirar a graça; reputação com vários caminhos; finais diferentes; fiscalização surpresa.

ENTREGAS (o que mais importa)
A. 15 perigos: perigo | sinal antes | ferramenta | procedimento em até 4 passos | marca se errar (use uma das 9 sempre que couber) | atributo afetado.
B. 15 sintomas: sintoma | som descrito | leitura de tensão, temperatura e vibração | defeito | conserto.
C. 12 ligas ou metais: como identificar | contaminante | perda de preço | uso.
D. 8 documentos: verdadeiro | sinal de falsificação | consequência.
E. 12 eventos de mercado: causa | o que sobe | o que cai | duração em dias de jogo.
F. 8 funcionários: ofício | mania | o que faz bem | que marca deixa.
G. 10 caixas-pretas: o que há na gravação, em 2 frases | quem quer | o dilema.
H. Glossário com 30 termos, em português e em inglês.
```

## Prompt 5B: os 28 objetos (antes da etapa 9, depois do 5A)

```text
Atue como designer de conteúdo de jogos com conhecimento de engenharia aeroespacial e industrial. Produza o "Dossiê 5B: 28 objetos novos para desmontar" para um jogo que já existe e está em desenvolvimento. Vou colar no fim a tabela de perigos do Dossiê 5A: use os perigos dela.

CONTEXTO DO JOGO (não mude nada disto)
- Simulador 2D em pixel art de ferro-velho espacial. O jogador compra um objeto, ou o acha no pátio, desmonta à mão, guarda as peças e monta engenhocas com elas. Na bancada, a vista é reta, de cima.
- Tom: "used future", sujo, industrial e esquisito. Há tecnologia alienígena e peças vivas, mas cada objeto parte de um equipamento real.
- Todo objeto tem 4 peças. Cada peça tem 2 ou 3 atributos fortes, com valor absoluto de 30 a 95.
- Atributos com sinal, de -100 a +100: Temperatura (frio/quente), Energia (suga/gera), Gravidade (repele/puxa). De 0 a 100, sem sinal: Radiação, Umidade, Fumaça, Barulho, Brilho, Magnetismo, Vibração, Fedor, Vivo.
- Nível tecnológico, de 0 a 100: o quanto a peça é avançada. É separado dos 2 ou 3 atributos fortes, não reage com nada e pesa no preço. Mede avanço, e não idade: uma relíquia pode ser alta.
- 5 escolas de quem fabricou: Industrial Humano, Biotecnologia Orgânica, Alta Tecnologia Alienígena, Relíquia Ancestral, Sucata Pirata. Um objeto costuma misturar escolas.
- 6 origens: orbital, pirata, colônia, corporação, sonda, cargueiro.
- O que pode prender uma peça: parafuso (sextavado, fenda-cruz ou tri-lobado), costura de solda, fios em ordem, pinos em diagonal, válvula, núcleo quente, peça viva, crosta.
- Trabalhos novos, que só existem a partir de certo lote: cofre por cliques, placa queimada e motor para afinar valem do Lote A em diante; chapa amassada e adaptador, só do Lote B em diante. Nenhum objeto do Lote A pode usar chapa amassada nem adaptador.
- 5 ferramentas de inspeção: Termômetro, Contador Geiger, Estetoscópio, Lupa, Balança.
- 10 tipos de segredo: contrabando no fundo falso, liga rara sob tinta, anomalia que desperta ao consertar, fragmento de conjunto, réplica falsa, IA presa, peça roubada, organismo dormente, armadilha, herança sentimental.
- Regras fixas: errar deixa marca na peça e nunca destrói; todo segredo tem 2 pistas visíveis e 1 ferramenta que confirma, nunca sorte.

O QUE JÁ EXISTE (não repita os objetos; pode reutilizar as peças)
1. Pistola de Plasma: Cano Colimador Rachado (60 créditos; Temperatura +75, Brilho 65, Fumaça 40) · Célula de Plasma Vazando (140; Energia +90, Temperatura +85, Radiação 55) · Empunhadura Remendada c/ Fita (25; Vibração 45, Fedor 35) · Bobina de Gatilho Magnético (55; Magnetismo 70, Barulho 50)
2. Rádio Mudo: Antena Espiral Oxigenada (45; Magnetismo 60, Energia -35) · Válvula de Áudio Ressonante (90; Barulho 80, Vibração 70, Brilho 35) · Caixa-Preta de Memória Presa (120; Energia -60, Temperatura +35, Barulho 45) · Carcaça Estanque Úmida (30; Umidade 75, Fedor 50)
3. Geladeira Orbital: Serpentina Criogênica (80; Temperatura -85, Umidade 80) · Compressor de Pistão Solto (50; Barulho 85, Vibração 90, Energia -55) · Estabilizador de Estase Prismático (150; Gravidade -80, Temperatura -50, Brilho 70) · Bandeja de Dreno Bolorenta (25; Umidade 90, Fedor 85, Vivo 30)
4. Drone Agrícola: Rotor de Levitação Descalibrado (75; Gravidade -65, Barulho 75, Vibração 65) · Lâmpada UV de Cultivo (110; Brilho 95, Radiação 40, Energia -45) · Bulbo de Esporos Simbióticos (65; Vivo 70, Umidade 65, Fedor 60) · Tanque de Spray Adulterado (35; Fumaça 85, Fedor 75, Gravidade -70)
5. Motor Orgânico: Ventrículo de Combustão Viva (130; Vivo 95, Temperatura +65, Vibração 80) · Glândula Bio-Voltaica (120; Energia +85, Brilho 60, Vivo 65) · Brânquia Exaustora Entupida (45; Fumaça 75, Umidade 70, Fedor 90) · Válvula de Alívio Improvisada (30; Barulho 70, Gravidade -60, Temperatura +45)
6. Cofre Selado: Placa de Obsidiana Densa (130; Gravidade +90, Radiação 65) · Fechadura Harmônica de Bronze (110; Magnetismo 85, Barulho 55, Vibração 40) · Núcleo Isótopo Precursor (220; Radiação 95, Energia +95, Temperatura +80) · Selo Criostático de Contenção (140; Temperatura -70, Gravidade +70, Magnetismo 65)

ENTREGA: 28 objetos, em 4 lotes de 7, nesta ordem
- Lote A: frio, umidade e lixo comum.
- Lote B: magnetismo, gravidade e coisas vivas.
- Lote C: radiação, calor e silêncio.
- Lote D: fumaça, contrabando e anomalias.
Se não couber tudo, entregue o Lote A completo, depois o B, e assim por diante. Nunca resuma um lote para caber outro.

Para cada objeto: nome em português e em inglês | equipamento real em que se inspira, com link | escola principal | por que virou sucata | as 4 peças | perigo ao abrir | ordem segura de desmonte, dizendo o que prende cada peça | o que acontece se a ordem for trocada.

Para cada peça nova: nome em português e em inglês | escola | origem | 2 ou 3 atributos, com sinal em Temperatura, Energia e Gravidade | nível tecnológico de 0 a 100 | valor de 20 a 220 créditos | forma em blocos, de 1×1 a 2×2 | tomadas: Energia, Fluido ou comum | se é blindada ou isolante | como mostra os atributos na aparência e no som | um segredo próprio, com o tipo, 2 pistas visíveis e a ferramenta que confirma.

Regras das peças
- Cada lote tem 28 vagas: cerca de 20 são de peças novas e 8 de peças repetidas. A repetida vem da lista acima, do mesmo lote ou de um lote anterior, nunca de um posterior. Diga de onde veio.
- Nenhum objeto pode ter as 4 peças repetidas.
- Dê preferência ao que falta hoje: Fumaça, Radiação, Magnetismo, Vivo, Gravidade positiva, Temperatura negativa e Energia positiva.
- Nenhuma peça nova pode ter os mesmos atributos fortes de outra, com valores parecidos.

No fim, entregue uma tabela única com todas as peças novas, umas 80, e uma contagem de quantas têm cada atributo, cada escola e cada faixa de nível tecnológico (0 a 33, 34 a 66, 67 a 100). Dê também o nível tecnológico das 24 peças que já existem.

TABELA DE PERIGOS DO DOSSIÊ 5A:
[cole aqui a entrega A]
```
