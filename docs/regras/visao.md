# Scrapyard 0G: visão do jogo

Simulador 2D em pixel art de ferro-velho espacial. Você desmonta sucata à mão, guarda as sobras, junta pedaços de coisas diferentes, liga para ver o que virou e vende.

**Fantasia:** dominar um ofício manual no espaço. Reconhecer peça boa pelo som, peso e aparência, achar tesouro em lixo e fazer engenhocas únicas com sobras improváveis.
**Estética:** "used future", sujo, industrial e esquisito.
**Plataforma:** computador e celular, com a mesma importância. PWA offline no GitHub Pages, sem servidor.

## Pilares

1. **Trabalho com as mãos.** A bancada é o coração; o resto existe para dar sentido a ela.
2. **Você vê antes de medir.** A peça mostra o que é; a ferramenta só confirma o número.
3. **O erro fica na peça.** Solda torta e gambiarra ficam visíveis e mexem no preço. Montagem que falha não some: funde em uma peça nova.
4. **Nada se perde, tudo tem memória.** Toda sobra lembra de onde veio. Toda invenção pode virar peça de outra.
5. **Longevidade sem servidor.** Metas de vários dias, descoberta e troca por link e imagem.

## Ciclo do dia

Balcão e leilões → desmonte → prateleira → montagem livre → ligar e descobrir → avaliar e vender (ou expor na vitrine) → **Fechar oficina**.

## Ciclo de semanas e meses

[Megaprojetos](metas/megaprojetos.md) · [Crises de Setor](metas/crises.md) · [Relíquias](metas/reliquias.md) · [Manual e Vitrine](metas/manual-vitrine.md) · [Prestígio](metas/prestigio-tempo.md) · [Eventos e cartões](social/eventos-desafios.md)

## Decisões de Victor

| Data | Decisão |
|---|---|
| 26/12/2026 | Simulador, com trabalho manual como centro e **todas** as outras ideias em volta |
| 26/12/2026 | Pixel art 2D; sobras montam coisas novas, no espírito do Quimera de Bolso |
| 26/12/2026 | Encaixe à mão, com 12 atributos em valores numéricos |
| 26/12/2026 | Montagem que falha vira outra coisa, nunca some |
| 26/12/2026 | Clientes às vezes vendem algo valioso sem saber |
| 27/12/2026 | Sem servidor: GitHub Pages, navegador e celular |
| 27/12/2026 | Nome oficial: **Scrapyard 0G** |
| 27/12/2026 | Primeiro protótipo com os **6 objetos e 24 peças** |
| 27/12/2026 | O dia acaba no botão **"Fechar oficina"**; 1 dia = 1 turno |
| 27/12/2026 | **Jogável no computador também**, como o Politia |
| 27/12/2026 | **Retrato e paisagem** no celular |
| 27/12/2026 | Cartão de Sucata leva o **resumo da peça**, sem re-simular a montagem |
| 27/12/2026 | **Vários idiomas** desde a base; português primeiro, inglês já incluído |
| 27/12/2026 | Conflito entre dossiês: vale o especialista ([divergencias.md](divergencias.md)) |
| 27/12/2026 | Etapa 1 fechada: valores do motor, das 24 peças e dos defeitos aprovados |
| 27/12/2026 | Reação nova **R26, Fumaça em Órbita** |
| 27/12/2026 | Bancada de **8×6 blocos** em todo aparelho; em pé, faixa da prateleira mais gaveta (a gaveta saiu em 28/12) |
| 27/12/2026 | Barra de 4 ferramentas: chave e polidor fixos, e um botão troca as outras duas |
| 27/12/2026 | Peça fundida deixa instável a montagem que a usar |
| 27/12/2026 | **Várias partidas**, cada uma com o nome da oficina; um save por partida, sem voltar a um ponto anterior |
| 27/12/2026 | **Backup de uma partida por vez**, em arquivo ou código |
| 27/12/2026 | Instalado no Android, o jogo ocupa a **tela inteira** |
| 27/12/2026 | Trocar de idioma **recarrega** a página |
| 27/12/2026 | Testes em navegador com **Playwright** a cada push |
| 28/12/2026 | Prateleira **sempre à vista**, 6 colunas em todo aparelho, sem gaveta (troca a faixa mais gaveta de 27/12) |
| 28/12/2026 | Peça soldada se separa com **Arrancar**, que deixa marca dos dois lados |
| 28/12/2026 | Criação estável mostra o laudo, e o jogador escolhe guardar ou desligar. Fusão não tem volta |
| 28/12/2026 | Cordão de solda até 2 blocos, arame até 4 |
| 29/12/2026 | A bancada tem **dois lados**, Desmontar e Montar |
| 29/12/2026 | Objetos em ordem, da Pistola ao Cofre; o liberado volta sem limite. A prateleira começa vazia |
| 29/12/2026 | Tesouro: marca na peça e valor-base × 1.5. Réplica vale metade |
| 29/12/2026 | O jogador escolhe entre 3 ponteiras |
| 29/12/2026 | Uma opção, "Segurar em vez de arrastar", cobre todos os gestos |
| 29/12/2026 | A arte entra na etapa 5, vista reta de cima. Som continua na 6 |
| 29/12/2026 | A arte é desenhada com a skill [pixels-for-ai](https://github.com/vicsantus/pixels-for-ai), sem assinar o PixelLab. As 4 peças da Pistola, do teste grátis, ficam |
| 29/12/2026 | Criação guardada aparece feita das peças dela, em miniatura |
| 30/12/2026 | Montar e ligar é divertido: o projeto segue. Mais objetos (uns 30) ficam para depois do protótipo |
| 30/12/2026 | Só a peça em foco soa. Música gerada por código, calma, com volume próprio |
| 30/12/2026 | **Guia passo a passo**, que trava o resto e desfaz o erro; depois, uma lição na primeira vez de cada gesto |
| 30/12/2026 | No celular, o corte amplia a linha antes. Só o Cortador |
| 30/12/2026 | A vibração começa desligada, e o som, ligado |
| 30/12/2026 | A etapa 6 fecha com iPhone, Safari e Edge reais pendentes |

## Primeiro protótipo (só a bancada)

Plano em 6 etapas: [PLANO.md](../PLANO.md).

Prova que é gostoso encaixar e descobrir. Entra:

- os 6 objetos e 24 peças do [catálogo](conteudo/catalogo-pecas.md);
- prateleira com memória de origem;
- arrastar, girar, encaixar e soldar à mão;
- ligar: propagação, reações, fusão, nome e laudo;
- textos já por chave, em português e inglês.

Fica fora: clientes, pátio, crises, social e história.

## Fases futuras

Fazem parte do jogo, mas **depois da bancada**, e ainda não têm regra nem número. A arquitetura não deve impedi-las. Texto completo em [ideias-futuras.md](../ideias/ideias-futuras.md).

- **Buscar:** guincho com combustível e massa; pátio visto de cima.
- **Preparar:** descontaminação; bancada de testes elétrica.
- **Transformar:** prensa e fundição, com pureza da liga.
- **Manter:** energia e oxigênio limitados; ferramentas que se desgastam.
- **Negócio:** mercado que reage a guerras; leilão às cegas; papelada verdadeira ou falsa; fiscalização surpresa; funcionários com manias.
- **História:** nave dos sonhos restaurada ao longo do jogo; caixas-pretas; IA de nave que vira funcionária.

---
Origem: [GDD v0.1](../ideias/gdd-v0.1.md) · [conversa com o Claude](../ideias/conversa-claude.md) · [conversa com o Gemini](../ideias/conversa-gemini.md)
