# Bilheteria concorrente

Projeto final de Paradigmas de Linguagens de Programação. Enunciado completo no Blackboard.

Os arquivos de `src/` que vocês escrevem já existem, vazios; o `tipos.ts` e o `servidor.ts` vêm prontos. O que vai em cada um está no passo
indicado do enunciado:

| Arquivo | Passo do enunciado |
| :--- | :--- |
| `src/tipos.ts` (pronto) | 1: os tipos |
| `src/regras.ts` | 2: meia-entrada |
| `src/preco.ts` | 3: preço (funcional) |
| `src/dominio.ts` | 4: evento e erros (orientado a objetos) |
| `src/bilheteria.ts` | 5: a venda, onde a concorrência aparece |
| `src/servidor.ts` (pronto) e `src/main.ts` | 6: ligar o servidor |

Não alterem `src/pagamento.ts`, `src/servidor.ts`, `src/bench.ts` nem `testes/`: a correção usa os originais.

Para começar, sigam o `GUIA.md`. Depois dele, os comandos são:

```bash
npm install
npm test          # correção automática: mostra os pontos
npm start         # serviço em http://localhost:3000
npm run bench     # com o serviço no ar: 200 pedidos simultâneos no evento 1, dois por poltrona
```

Exemplo de pedido:

```bash
curl -X POST localhost:3000/reservas -H 'Content-Type: application/json' \
  -d '{"eventoId":1,"ingressos":[{"nome":"Ana","idade":20,"estudante":true,"pcd":false,"poltrona":7}]}'
```

---

## Preencham (avaliado no vídeo)

**Link do vídeo:** https://youtu.be/d-dRUvaUlOk

### Integrantes

| Nome | Usuário do GitHub | Parte principal |
| :--- | :--- | :--- |
| Guilherme Arnaud | guilhermearnaud | Projeto completo (`regras.ts`, `preco.ts`, `dominio.ts`, `bilheteria.ts`, `main.ts`) |

### Decisões

1. **Concorrência.** Como vocês garantem que duas pessoas não ficam com a mesma poltrona? Onde estava o
   `await` perigoso?
   > O `await` perigoso está na chamada da operadora de pagamento (`await comTempoLimite(this.#pagar(total), ...)`), pois é o ponto em que a execução da função `reservar` é suspensa e o Event Loop do Node.js passa a atender outras requisições simultaneamente. Garantimos que duas pessoas nunca fiquem com a mesma poltrona marcando-as como vendidas (`evento.reservar(poltronas)`) **antes** desse `await`. Como todo o trecho anterior ao primeiro `await` roda de forma síncrona e ininterrupta na single-thread do Node, a primeira requisição reserva a poltrona imediatamente na memória e as demais que disputam o mesmo assento recebem `PoltronaOcupadaErro` (409) antes mesmo de qualquer cobrança ser iniciada. Se o pagamento falhar ou estourar o tempo limite, o bloco `catch` libera as poltronas com `evento.liberar(poltronas)`.

2. **OO.** O que o `Evento` esconde e por quê? Por que o `reservar` é tudo ou nada? Por que os erros são uma hierarquia de classes?
   > * **Encapsulamento:** O `Evento` esconde a lista de poltronas vendidas no campo privado `#vendidas`, expondo apenas a quantidade restante pelo getter `disponivel`. Isso impede que código externo modifique o estado interno diretamente ou burle as validações de negócio.
   > * **Tudo ou nada:** Em pedidos com múltiplos ingressos (como uma família comprando junta), validar todas as poltronas antes de marcar qualquer uma evita estados inconsistentes de compra parcial — se uma poltrona estiver ocupada ou inválida, nenhuma outra é bloqueada.
   > * **Hierarquia de erros:** Criar `ErroDeNegocio` com subclasses específicas (`DadosInvalidosErro`, `NaoEncontradoErro`, `PoltronaOcupadaErro`, `PagamentoErro`) permite que cada exceção carregue seu próprio status HTTP (`400`, `404`, `409`, `502`). Assim, o middleware do Express no `servidor.ts` trata qualquer erro de domínio de forma uniforme com `erro instanceof ErroDeNegocio` sem precisar de cadeias de `if/else`.

3. **Funcional.** O que ganhamos com `preco.ts` puro? Como vocês testariam ele sem subir o servidor?
   > Com funções puras e imutabilidade (`const`, `map` e `reduce`, sem mutar entradas nem depender de estado externo), o cálculo de valores é totalmente determinístico: para as mesmas entradas, o retorno é sempre o mesmo, sem efeitos colaterais ou risco de condições de corrida durante vendas concorrentes. Para testá-lo sem subir o servidor, basta importar `valorDoIngresso`, `aplicarTaxa`, `montarIngressos` e `calcularTotal` diretamente em um script ou suíte de testes unitários passando arrays de objetos simulados e verificando os valores retornados.

4. **Se fosse em outro paradigma.** Escolham uma das partes e expliquem como ficaria em outro
   paradigma, e se ficaria melhor ou pior.
   > Se o módulo de preços (`preco.ts`) fosse escrito no paradigma **imperativo/procedural**, usaríamos laços `for`, variáveis acumuladoras mutáveis (`let total = 0`) e `push` em um array auxiliar para montar os ingressos. Ficaria pior em legibilidade e manutenção: o código ficaria mais verboso, misturaria o controle de iteração com a regra de negócio e abriria margem para mutações acidentais nos objetos originais do pedido.

5. **Concorrente × paralelo.** O Node roda o JavaScript numa linha só: os pedidos de vocês são
   concorrentes, não paralelos. O que mudaria se a venda rodasse em vários núcleos ao mesmo tempo?
   > No Node.js single-thread, a concorrência funciona de forma cooperativa: apenas um trecho síncrono executa por vez, então ler e atualizar `#vendidas` antes do `await` é naturalmente atômico. Se a venda rodasse em paralelo em múltiplos núcleos (com threads compartilhando memória), duas threads poderiam ler `#vendidas` simultaneamente, ver a mesma poltrona livre ao mesmo tempo e ambas reservá-la (condição de corrida / *race condition*). Para evitar isso em paralelo, precisaríamos de mecanismos explícitos de sincronização, como locks/mutexes na seção crítica ou transações atômicas em um banco de dados externo.

### Resultados do bench

| Cenário | Pedidos | Tempo (ms) | Vendidos | Poltrona ocupada | Falha de pagamento |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Padrão (`main.ts`) | 200 | 224 | 85 | 100 | 15 |

O bench ocupa as poltronas do evento 1: para rodar de novo, parem o `npm start` (Ctrl+C) e subam outra
vez.

O que os números mostram: Os 200 pedidos simultâneos foram processados em apenas 224 ms (892 pedidos/s) graças à execução assíncrona não bloqueante: enquanto um pedido aguarda os ~80 ms da operadora de pagamento no `await`, o Node.js atende os demais em paralelo de I/O (se fossem sequenciais, os 100 pagamentos levariam cerca de 8.000 ms). Das 200 requisições (duas disputando cada uma das 100 poltronas), exatamente 100 foram recusadas imediatamente com status `409` (poltrona ocupada), 85 foram concluídas com sucesso (`201`) e 15 falharam no pagamento (`502`). Ao final, o evento 1 ficou com exatamente 15 poltronas disponíveis (`85 + 15 = 100`), comprovando que nenhuma poltrona foi vendida duas vezes e que todas as poltronas de pagamentos recusados foram devolvidas corretamente.