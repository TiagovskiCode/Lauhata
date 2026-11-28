# Lauhata Beach Escape: auditoria premium e correções (29 de novembro de 2026)

Âmbito: o site completo, em inglês e português (25 páginas). O trabalho seguiu o pedido "Premium Design & Experience Overhaul".

Nada foi publicado, nem há commit ou push. As alterações estão só no diretório de trabalho e não há dependências novas.

---

## 1. Resultados da auditoria (por impacto)

O site já estava num estado avançado. As rondas anteriores (fases 1–3, refinamento cinematográfico, fases A–E e correção de bugs) já tinham tratado as fundações:
- um sistema de design único (`src/assets/css/lauhata.css`), com tokens de cor, tipo, raios e easing;
- duas famílias tipográficas próprias (Instrument Serif e Inter Tight, alojadas no site);
- ementa com carrinho e encomenda por WhatsApp;
- pedidos de mesa, de quarto e de evento;
- galeria com lightbox, EN/PT completos, SEO e Open Graph.

Esta auditoria olhou para a experiência real, com capturas de ecrã de cada página em computador (1440 px) e telemóvel (390 px). Também usou medições automáticas de contraste, tamanho das imagens, sobreposições, erros e fluxos. O que encontrou, por ordem de impacto:

| # | Problema | Onde | Impacto |
|---|---|---|---|
| 1 | O vídeo de drone acabava com uma dissolução de 1,5 s (dupla exposição), um fotograma repetido e um salto ao recomeçar. Também arrancava a metade da velocidade. | Início, herói | Alto: primeira impressão |
| 2 | Os "6 motivos" ocupavam quase dois ecrãs de azul escuro no telemóvel, logo a seguir ao herói. | Início, telemóvel | Alto: primeira impressão no telemóvel |
| 3 | O botão "voltar ao topo" ficava por cima dos botões "+ Add" da ementa e dos campos do lado direito. | Todas as páginas, telemóvel | Alto: tapava a ação principal da página comercial |
| 4 | Cerca de 140 px vazios entre cada categoria da ementa. A ementa parecia dispersa e longa. | Restaurante | Médio |
| 5 | A foto das ruínas de Aipelo, em largura total, era servida a 1080 px num ecrã de 1440–1920 px, por isso aparecia desfocada. | Descobrir Liquiçá | Médio |
| 6 | As categorias da ementa no telemóvel tinham contraste 3,3:1, abaixo do mínimo WCAG AA. | Restaurante, telemóvel/tablet | Médio: acessibilidade |
| 7 | O ecrã de carregamento ficava visível no mínimo 1,9 s, mais tempo do que a página precisava. | Primeira página da visita | Médio: performance percebida |
| 8 | "Um dia no Lauhata" pedia três ecrãs de scroll para três refeições. | Início, computador | Baixo |

**Verificado e sem problemas:**
- nenhuma página passa da margem do ecrã;
- nenhuma imagem partida e nenhuma sem alt;
- zero erros de JavaScript;
- títulos (24–68 caracteres) e descrições (115–157) em todas as páginas;
- um único h1 por página;
- `lang` correto (en / pt-PT), com canonical e hreflang;
- Open Graph com imagem 1200×630;
- `sitemap.xml` e `robots.txt`, com a página de agradecimento fora do índice;
- foco visível com teclado;
- movimento reduzido respeitado;
- feedback ao adicionar um prato (botão "Added", contador do carrinho e aviso para leitores de ecrã);
- o pedido nunca é apresentado como reserva confirmada.

## 2. O que foi alterado

| Área | Alteração | Ficheiros |
|---|---|---|
| Vídeo do herói | O filme toca uma vez, à velocidade natural, e para no plano largo da costa, antes da dissolução (`FILM_END = 13.25`). O controlo passa a "play"; carregar volta à fotografia inicial e o filme recomeça. Só arranca depois de o ecrã de carregamento subir. O critério de "ligação lenta" passou a ser só 2G, porque a estimativa "3G" do browser é instável. | `src/assets/js/main.js`, `src/pages.mjs` (sem `loop`) |
| Filme da galeria | Repete com um corte limpo antes da dissolução. | `main.js` |
| Ecrã de carregamento | Aparece uma vez por visita, na primeira página. A barra acompanha o que a página precisa (fotografia do herói, fontes, carregamento). Dura no mínimo 0,8 s desde a primeira pintura e no máximo 3 s. Sobe como uma cortina em 0,8 s; com movimento reduzido, só faz fade. | `src/layout.mjs`, CSS |
| Seis motivos (telemóvel) | Duas colunas compactas: 667 px de altura em vez de ~1400. | CSS |
| Ementa | Menos espaço entre categorias. As etiquetas das categorias no telemóvel passam a cumprir AA. | CSS |
| Voltar ao topo | Mostrado só a partir de 700 px de largura. Nos telemóveis já existe a barra de ações em baixo e o gesto do próprio telefone. | CSS |
| Descobrir Liquiçá | A foto em largura total pede a resolução certa (`sizes="100vw"`): 1600–2000 px em vez de 1080. | `src/pages.mjs` |
| Um dia no Lauhata | Scroll fixado de 300svh para 250svh. | CSS |
| Testes | Atualizados para o comportamento novo: ecrã de carregamento em todas as páginas com o limite de 3 s, e filme sem `loop` que para antes do fim do ficheiro. | `tests/site.test.mjs` |

Todas as alterações de CSS estão em blocos identificados no fim de `lauhata.css` ("Loading screen", "Premium overhaul (29 Nov)").

## 3. Funcionalidades preservadas (testadas depois das alterações)

- **Encomenda:**
  - os pratos com opções obrigatórias bloqueiam sem escolha;
  - quantidades e total funcionam;
  - remover do carrinho funciona;
  - o nome é obrigatório;
  - a mensagem de WhatsApp sai correta ("to eat at the restaurant").
- **Pesquisa na ementa:** "prawn" mostra 5 pratos; sem filtro, aparecem os 53.
- **Pedido de mesa (PT):** valida a data e gera a mensagem.
- **Pedido de quarto:** gera a mensagem com as noites calculadas.
- **Pedido de evento (EN):** abre o WhatsApp com a mensagem completa.
- **Formulário de contacto (PT):** valida e abre o WhatsApp.
- **Galeria:** a lightbox abre, navega em ciclo (1 → 18), fecha, e o foco volta à miniatura.
- **Menu do telemóvel:** abre, mostra 11 ligações e fecha.
- **Vídeo do herói:** toca, aparece e não repete.

## 4. Conteúdo que o cliente tem de enviar (por prioridade)

**Fotografias** (ver também `docs/FOTOGRAFIAS.md` e `docs/FOTOS-PRATOS.md`):

1. **Interior dos dois quartos.** É a maior lacuna: hoje só há fotos do exterior, com nota.
   - Fotos pedidas: plano geral a partir da porta, a cama, a casa de banho e a vista.
   - Formato: horizontal 3:2 para os cartões e o carrossel; vertical 4:5 para o telemóvel.
2. **Restaurante:**
   - mesas postas, de dia e ao pôr do sol (16:9 e 3:2);
   - a grelha ou a cozinha;
   - 8 a 10 pratos (4:3, de cima e a 45°).
3. **Pessoas:** Carlos e a equipa, com autorização (4:5).
4. **Praia ao nível do chão** com as mesas, e a entrada com a placa (16:9).
5. **Forte de Maubara e centro de Liquiçá.** Hoje são fotos do Wikimedia Commons, assinaladas como ilustrativas.

**Informação:**

- E-mail.
- Tipos de pedido do restaurante: no local, takeaway ou entrega. Hoje o site diz "no local, sem entrega nem takeaway".
- Horas de check-in e check-out, e horário da receção.
- Tempo de viagem desde Díli.
- Redes sociais e link da página de avaliações.
- **Por confirmar:**
  - se há ar condicionado;
  - a capacidade do Queen & Single Room com crianças;
  - os preços das 6 pizzas;
  - se o pequeno-almoço está incluído no preço.
- **Lista de bebidas com preços reais.** Os 14 preços estimados continuam escondidos (`showSamples` desligado) e não aparecem no site.

## 5. Limitações conhecidas

- O mapa da Google só carrega quando há rede: em testes sem internet fica uma caixa vazia.
- O vídeo só toca em computador (1024 px ou mais, com rato ou trackpad). No telemóvel fica a fotografia, por decisão de performance.
- A ordem dos lugares em "Descobrir Liquiçá" vem das coordenadas nos dados. Convém confirmar no terreno as coordenadas das ruínas de Aipelo.
- A página inicial continua longa: 12 secções, cerca de 11 900 px em computador. A ordem e as secções foram escolhidas pelo Tiago em rondas anteriores, por isso não foram cortadas. Sugestões:
  - juntar "What Lauhata offers" à secção dos quartos;
  - tirar as perguntas frequentes da página inicial, porque já existem em Contactos.

## 6. Resultados de build e testes

- `npm test`: build, 62/62 testes e verificação de links (24 páginas, 2433 ligações internas, 0 partidas).
- Varredura de 25 páginas × 9 tamanhos (320, 360, 390, 430, 820, 1024, 1280, 1440 e 1920 px). Procura:
  - transbordo lateral;
  - elementos fora do ecrã;
  - imagens partidas ou sem alt;
  - erros de JS;
  - conteúdo escondido;
  - alvos de toque pequenos;
  - botões sem nome;
  - ids duplicados;
  - botões flutuantes sobrepostos.
- Resultado da varredura: ver o resumo final.
- Pré-lançamento: 0 bloqueios e 15 avisos. Os avisos são todos conteúdo do cliente (secção 4).

## 7. Passos finais antes da entrega

1. Receber e integrar as fotografias dos quartos (secção 4.1) e confirmar os dados pendentes.
2. Rever o site num telemóvel real (iOS e Android) e num computador, em inglês e português.
3. Testar uma encomenda e um pedido reais com o número de WhatsApp do Lauhata.
4. Com a aprovação do Tiago, fazer o commit, o push e a publicação no GitHub Pages.
