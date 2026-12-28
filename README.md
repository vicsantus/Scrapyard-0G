# Scrapyard 0G

Simulador 2D em pixel art de ferro-velho espacial. Desmonte sucata à mão, guarde as sobras, junte pedaços de coisas diferentes, ligue para ver o que virou e venda para quem valoriza aquilo. Roda no navegador e no celular, offline e sem servidor.

O [plano](docs/PLANO.md) tem 6 etapas até o protótipo. As três primeiras estão feitas: as decisões, a base do projeto (menu, idiomas, save, backup e uma bancada vazia) e o motor, que por enquanto só roda no terminal. Endereço: <https://vicsantus.github.io/Scrapyard-0G/>.

## Rodar

Precisa do Node 24.

```bash
npm install
npm run dev
```

`npm test` roda os testes do código e `npm run e2e` os do navegador, com o Chrome instalado.

Para montar uma engenhoca no terminal e ver nome, reações e preço, dê os números das peças. Sem números, sai a lista das 24.

```bash
npm run ligar -- 11 14 18
```

## Onde está cada coisa

| Pasta | O que tem |
|---|---|
| [AGENTS.md](AGENTS.md) | Índice por assunto. Comece por aqui; as IAs também |
| [docs/regras/](docs/regras/visao.md) | O jogo decidido: 27 arquivos curtos, um por assunto |
| [docs/regras/divergencias.md](docs/regras/divergencias.md) | Conflitos resolvidos, o que falta definir e propostas para aprovar |
| `src/`, `test/`, `e2e/`, `tools/` | O jogo, os testes em Node, os testes no navegador e o motor no terminal |
| [docs/etapas/](docs/etapas/etapa1/plano.md) | O plano aprovado de cada etapa e, na 1, o script que prova os números |
| [docs/pesquisa/](docs/pesquisa/) | Os 4 dossiês completos, com fórmulas em LaTeX e imagens transcritas. Congelados |
| [docs/ideias/](docs/ideias/) | Conversas, GDD v0.1, os 100 nomes e as ideias futuras |
| `docs/originais/` | Os `.docx` e o `.pdf`, só no computador (fora do Git) |
