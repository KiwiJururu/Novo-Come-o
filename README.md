# Novo Começo — site de RPG

Projeto estático pronto para GitHub Pages.

## Como testar localmente

Abra `index.html` no navegador e escolha um jogador pelo painel do mestre.
Para os jogadores, envie apenas o link individual deles.

## Links dos jogadores

- Gabriel: `players/gabriel.html`
- Caua: `players/caua.html`
- Lucas: `players/lucas.html`
- Otavio: `players/otavio.html`
- Felipe: `players/felipe.html`
- Eduardo: `players/eduardo.html`
- Wendel: `players/wendel.html?chave=me-escolha-wendel`

## Alterações desta versão

- Tela inicial alterada para: `Você ouve um chamado.` / `Você o atende?` com botão `sim`.
- Música de fundo reduzida, som de digitação aumentado e confirmação reduzida.
- Final dos jogadores comuns e do Eduardo agora mostra apenas o PNG estático, sem frase extra.
- Na imagem final do Eduardo, os X permanecem vermelhos.
- Todas as respostas do Diabo aparecem em vermelho; o `???` permanece em cor normal.
- Adicionados glitches/efeitos sutis extras durante a experiência.
- Corrigida a caixa de resposta: agora ela aparece corretamente e dá para digitar.
- O texto principal não fica mais dentro de uma caixa; só as palavras aparecem sobre a tela.
- A resposta do jogador tem uma caixa própria, separada.
- O som das letras agora é gerado pelo navegador e sincronizado com cada caractere, então não continua tocando depois do fim do texto.
- Wendel agora possui o nome `???` na sequência de nomes.
- A página do Eduardo continua sem música em nenhum momento.
- A página do Wendel continua usando a música final desde o início.

## Regras especiais aplicadas

- Eduardo é o apagado: sem música em nenhum momento; Patrick aparece bugado; imagem final específica.
- Wendel é o possuído: Juan aparece em vermelho, `???` aparece como interferência, há flashes do Diabo, música final desde a tela inicial e tela final vermelha.
- A página do Wendel exige uma chave básica pelo link. Isso não é segurança real de servidor, mas impede acesso casual.
- Todas as páginas têm uso único básico por navegador/dispositivo usando `localStorage`.

## Receber respostas remotamente

O arquivo `config.js` já está configurado com o endpoint informado. Se quiser trocar depois, altere:

```js
formEndpoint: "https://formsubmit.co/SEU_EMAIL_AQUI"
```

Depois de publicar, faça um teste de envio e confirme o e-mail de ativação do FormSubmit, caso ele peça.
Mesmo com envio remoto, as respostas também ficam salvas localmente no navegador do jogador.

## Fonte

O CSS procura por:

```text
assets/fonts/DTM-Mono.otf
```

A fonte não é incluída no pacote final. Coloque manualmente o arquivo nessa pasta antes de subir para o GitHub se quiser usar a fonte pixelada exata. Sem ela, o navegador usa uma fonte mono reserva.

## Resetar uso único para teste

Em cada página, depois que uma resposta é enviada, aparece um botão de reset local. Isso serve só para teste antes de mandar aos jogadores.

## Previews em texto

Abra `previews/textos.html` para conferir as frases sem animações.
