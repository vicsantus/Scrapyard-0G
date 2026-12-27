# Ferro-Velho Espacial (Título Provisório) — Documento Base de Design (GDD v0.1)

## 1. Visão Geral

**Gênero:** Simulador tátil 2D de ferro-velho espacial, desmanche, garimpo e engenharia combinatória emergente.
**Estética:** Pixel art 2D ("Used Future" / ficção científica suja, industrial e esquisita).
**Plataforma e Distribuição:** Web + Mobile como PWA offline-first hospedado no GitHub Pages (100% client-side, sem servidor).
**Fantasia Central:** Dominar um ofício manual no espaço — reconhecer peças boas pelo som, peso e visual, garimpar tesouros escondidos em lixo espacial e transformar sobras improváveis em engenhocas únicas.

### Pilares de Design
1. **Trabalho com as mãos:** A bancada é o coração do jogo. Inspecionar, desmontar, soldar e testar exigem atenção e criam domínio real do ofício.
2. **Você vê antes de medir:** Sinais de propriedades e tesouros ocultos aparecem direto na pixel art e no áudio; ferramentas confirmam os números exatos.
3. **O erro fica na peça (e alimenta o infinito):** Solda torta, parafuso espanado e gambiarra permanecem visíveis e afetam preço/reputação. Montagens que dão errado não somem — fundem-se em uma nova peça anômala.
4. **Nada se perde, tudo tem memória:** Toda sobra vai para a prateleira lembrando de onde veio. Qualquer invenção pode ser usada recursivamente como peça de outra.
5. **Longevidade sem servidor:** Metas procedurais de vários dias, descoberta orgânica e compartilhamento assíncrono via seeds UTC, links e cartões exportáveis.

---

## 2. Loops de Jogo

### Core Loop (Sessão / Dia de Trabalho)
1. **Balcão e Leilões:** Clientes trazem sucata duvidosa (ou contêineres vão a leilão às cegas). O jogador inspeciona pistas sutis, negocia e decide se avisa o cliente sobre tesouros ocultos ou paga barato.
2. **Desmonte Manual:** Abrir cascos, soltar parafusos de padrões diferentes por espécie, seguir fios, extrair núcleos sensíveis e acalmar peças vivas.
3. **Estoque com Memória:** Guardar sobras organizadas na prateleira com histórico de origem (linhagem).
4. **Bancada de Montagem Livre:** Arrastar, girar, encaixar e soldar sobras de origens diferentes à mão.
5. **Teste e Descoberta:** Ligar a invenção para observar propagação de propriedades, reações emergentes — ou fusão de erro em uma nova peça esquisita.
6. **Avaliação e Venda:** Receber laudo detalhado (peças + função + reações + raridade + acabamento) e escolher o comprador certo (ou aposentar a criação na vitrine).

### Meta Loop (Semanas e Meses)
* Cumprir **Megaprojetos em Árvore** e **Crises de Setor** procedurais.
* Reunir **Relíquias Fragmentadas** espalhadas ao longo de semanas.
* Preencher o **Manual de Oficina** descobrindo reações, fusões e códigos alienígenas.
* Montar a **Vitrine Funcional** com criações permanentes que dão bônus à oficina.
* Migrar para setores orbitais mais difíceis levando uma **Mala Limitada** com suas peças favoritas.

---

## 3. Motor de Propriedades, Reações e Composição Recursiva

### Os 12 Atributos
Cada peça carrega **2 a 3 propriedades fortes** (evitando aspecto de planilha). A complexidade nasce das interações entre vizinhas.

| Tipo | Atributo | Escala | Polos / Comportamento |
| :--- | :--- | :--- | :--- |
| Bipolar | **Temperatura** | `-100` a `+100` | Congela ↔ Derrete |
| Bipolar | **Energia** | `-100` a `+100` | Suga ↔ Gera |
| Bipolar | **Gravidade** | `-100` a `+100` | Repele ↔ Puxa |
| Unipolar | **Radiação** | `0` a `100` | Brilho leve → Bateria → Risco biológico |
| Unipolar | **Umidade** | `0` a `100` | Úmido → Gotejante → Encharcado |
| Unipolar | **Fumaça** | `0` a `100` | Névoa → Fumaça densa → Asfixiante |
| Unipolar | **Barulho** | `0` a `100` | Zumbido → Ronco → Ensurdecedor |
| Unipolar | **Brilho** | `0` a `100` | Fosforescente → Luminária → Cegante |
| Unipolar | **Magnetismo** | `0` a `100` | Atração leve → Descarrega baterias → Arranca metais |
| Unipolar | **Vibração** | `0` a `100` | Tremor → Solta parafusos → Ressonância destrutiva |
| Unipolar | **Fedor** | `0` a `100` | Mofo → Químico → Insuportável (mas raro para alguns alienígenas) |
| Unipolar | **Vivo** | `0` a `100` | Esporos → Pulsante → Orgânico reativo |

### Regras de Interação
* **Propagação Espacial:** Propriedades afetam peças vizinhas com decaimento por distância. A ordem e o arranjo do encaixe mudam o resultado final.
* **Limiares (Thresholds):** O número muda a natureza do efeito, não apenas a força (ex.: Radiação 10 = brilho decorativo; 50 = fonte de energia; 90 = perigo que espanta clientes comuns e atrai colecionadores extremos).
* **Reações Emergentes (exemplos):**
  * Calor + Umidade → Vapor (gera empuxo/pressão).
  * Umidade + Energia → Curto-circuito.
  * Radiação + Vivo → Mutação (a peça ganha propriedade nova).
  * Gravidade + Fumaça → Fumaça em órbita ao redor da peça.
  * Frio + Energia → Supercondutor (dobra rendimento energético).
* **Fusão de Erro ("Vira Outra Coisa"):** Quando uma montagem entra em colapso ao ligar, as peças se fundem em um novo resto anômalo com propriedades condensadas e linhagem preservada, voltando para a prateleira.
* **Recursividade:** Qualquer invenção montada pode ser guardada e usada posteriormente como subpeça de uma criação maior.

---

## 4. Trabalho Manual na Bancada e Tesouros Ocultos

### Ferramentas de Medição e Ofício
* **Inspeção:** Termômetro, Contador Geiger, Lupa, Estetoscópio, Balança.
* **Desmonte e Reparo:** Chaves de encaixes variados por fabricante/espécie, cortador de solda, pinça de eletrônica, maçarico/soldador, lixa/polidor, fita e arame (gambiarra com prazo de validade).

### Micro-Interações (Mouse e Toque)
* **Abrir:** Parafusos que espanam se forçados; corte seguindo costura sem perfurar canos atrás; cofres por clique sonoro.
* **Extrair:** Chicotes de cabos com códigos de cores por espécie alienígena; extração reta de núcleos térmicos; acalmar peças vivas que contraem.
* **Restaurar e Improvisar:** Velocidade da mão define a qualidade do cordão de solda; polimento revela brasões originais; ajuste auditivo de válvulas; adaptadores improvisados entre padrões incompatíveis.

### Tesouros Ocultos Justos (Sem Loteria)
Sempre existem pistas observáveis (peso incompatível, parafuso fora de padrão, zumbido, tinta encobrindo liga rara, leitura estranha no Geiger):
* **No interior:** Rádio mudo guardando a última gravação de uma nave desaparecida; pedra rara dentro de pistola de plasma velha.
* **Na superfície:** Casco lendário escondido sob tinta comum.
* **No conserto:** Robô doméstico que recupera memória de guarda-costas real ao ligar.
* **No conjunto:** Quinquilharias de clientes diferentes que se encaixam num mapa ou relíquia.
* **Pegadinhas:** Réplica falsificada vendida como relíquia; peça roubada/rastreada que atrai a fiscalização.
* **Dilema Ético:** Avisar o cliente sobre o tesouro (ganho de reputação/fidelidade) ou comprar barato calado (lucro imediato com risco de ele descobrir depois).

---

## 5. Motor de Avaliação, Mercado e Compradores

O valor nunca é apenas a soma das peças (evitando o exploit de empilhar itens caros). O laudo explica cada parcela para ensinar o jogador:

```text
EXEMPLO DE LAUDO — GELADEIRA DE FUMAÇA ORBITAL
Peças separadas            120
Função: refrigera          +80
Reação: fumaça em órbita  +150
Peça rara: núcleo antigo  +200
Solda torta                -30
------------------------------
Valor de referência        520
```

* **Detecção de Função:** O motor reconhece utilidade emergente a partir do vetor final de atributos e reações.
* **Saturação por Repetição (Novelty Decay):** Vender criações muito parecidas em sequência derruba o valor, incentivando experimentação contínua.
* **Nomeação Procedural:** Combina função + reação dominante + origem/anomalia de forma expressiva.
* **Afinidade de Compradores:** Cada perfil multiplica o preço conforme suas preferências — inclusive pagando mais por "defeitos" (ex.: fazendeiro valoriza frio/estabilidade; pirata valoriza instabilidade/dano; colecionador paga fortuna por linhagem rara e anomalias; alienígena extremófilo compra radiação alta).
* **Pátio Vivo:** Regras ambientais de armazenagem (bateria perto de ímã descarrega; tanque no sol incha; peças vivas perto de radiação sofrem mutação).

---

## 6. Metas Procedurais e Retenção de Meses

1. **Megaprojetos em Árvore:** Contratos de vários dias divididos em 3–5 subsistemas com restrições combinadas, incentivando composição recursiva e fusão proposital de peças.
2. **Crises de Setor:** Temporadas procedurais (7–15 dias de jogo) que alteram ofertas de sucata, preços e perigos, evoluindo conforme a ação ou omissão do jogador.
3. **Relíquias Fragmentadas:** 4–6 fragmentos de um artefato espalhados ao longo de semanas com assinaturas identificáveis na inspeção.
4. **Manual de Oficina:** Caderno incompleto que se preenche ao descobrir reações, fusões inéditas, códigos de fiação e anomalias.
5. **Vitrine Funcional:** Espaço para aposentar 4–6 criações favoritas que concedem efeitos passivos reais à bancada conforme seus atributos.
6. **Pós-Venda em Tempo Real (Anti-FOMO):** Entregas orbitais, mutações lentas e retorno de clientes (furiosos por gambiarras ou gratos trazendo sucata rara) baseados no relógio local entre sessões, sem punir ausências.
7. **Prestígio de Mala Limitada:** Migrar para setores orbitais mais hostis e lucrativos recomeçando dinheiro/ferramentas, mas levando uma caixa fechada com 5 peças favoritas (com histórico preservado).

---

## 7. Camada "Online" 100% Sem Servidor (Client-Side)

* **Eventos Diários/Semanais por Seed UTC:** Todo jogador que abre o PWA na mesma data recebe o mesmo *Leilão do Dia*, *Contêiner Misterioso* e *Desafio de Bancada*, permitindo comparar resultados fora do jogo.
* **Cartão de Sucata (Troca Assíncrona):** Exportar qualquer peça ou invenção como card em pixel art com código/QR embutido (resistente à compressão do WhatsApp/Discord). Ao importar, um viajante aparece no balcão oferecendo a peça com a linhagem preservada (*"Forjado na oficina de X · 2 donos atrás"*), precificada localmente pelo motor de avaliação para não quebrar a economia.
* **Desafios por URL (`?desafio=...`):** Link direto contendo um conjunto fixo de sobras para amigos competirem pela melhor criação com o mesmo material.

---

## 8. Escopo do Primeiro Protótipo Jogável (MVP da Bancada)

Antes de construir pátio, crises ou camada social, validar o núcleo tátil em um rascunho jogável que rode bem no celular e no navegador:
* **3 a 6 objetos desmontáveis** gerando ~12 a 24 peças modulares com 2–3 atributos fortes cada.
* **Prateleira com memória de origem** das peças extraídas.
* **Bancada 2D em pixel art:** arrastar, girar, encaixar e soldar à mão.
* **Botão de ligar:** cálculo de propagação entre vizinhas, reações emergentes, fusão em nova peça quando falhar, nome procedural e laudo detalhado de avaliação.

---

## 9. Mapa dos Dossiês de Pesquisa do Projeto

* `01-motor-reacoes-economia.md` — Propagação espacial, limiares, fusão de erros, recursividade, motor de avaliação anti-exploit e gramática de nomes. *(Concluído)*
* `02-bancada-pixelart-conteudo.md` — Micro-interações 2D, tesouros ocultos justos, engenharia de pixel art modular sem distorção, 5 escolas de engenharia e catálogo inicial de 24 peças.
* `03-metas-retencao-social-offline.md` — Megaprojetos em árvore, crises de setor, relíquias fragmentadas, manual de oficina, vitrine funcional, prestígio e design social sem servidor.
* `04-arquitetura-pwa-serializacao.md` — PWA offline-first no GitHub Pages, persistência segura no iOS/Android, PRNG multi-camada, serialização de Cartão de Sucata resistente a mensageiros e performance em Canvas 2D.