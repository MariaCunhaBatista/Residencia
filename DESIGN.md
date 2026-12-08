# Rota · Design system

Serviço do API Center para triagem e encaminhamento de processos administrativos da SEFAZ.

## Princípios
- A sofisticação vem da organização, não de enfeites. Painéis brancos com borda de 1px, sombra mínima e nada de gradiente, vidro ou ícone decorativo.
- A cor tem significado. O azul institucional identifica a marca e as ações, as cores semânticas indicam estados e as cores de setor aparecem só em marcadores pequenos.
- A automação apoia, mas não decide sozinha abaixo do limite. A interface sempre separa a sugestão do sistema da decisão humana.
- Funções simuladas são identificadas na própria interface: dados fictícios, entradas simuladas, autenticação, envio de arquivo e integração.

## Tokens (`src/1-tokens.css`)
| Grupo | Valores |
|---|---|
| Marca | azul institucional #14283F · secundário #294B6A · interação #356D9B |
| Superfícies | fundo #F3F5F7 · superfície #FFFFFF · borda #DFE4EA |
| Texto | principal #202B38 · secundário #5E6B7B |
| Semânticas | sucesso #247A62 · atenção #B87A24 · erro #B44848 · informação #3976A8, cada uma com variantes de fundo e de texto que atendem ao contraste AA |
| Setores | Administrativo #4F5D95 · Compras e Contratos #2F7A73 · Fiscal #9A6424 · Cadastro #84497A |
| Tipografia | IBM Plex Sans (interface) · IBM Plex Mono (somente números de protocolo) |
| Escala de texto | título de página 18 a 22 · seção 16 · corpo 14 · rótulo 13 · metadado 12 · indicador 28 |
| Espaço | múltiplos de 4: 4, 8, 12, 16, 20, 24, 32, 40, 48 |
| Raios | 4px em controles e etiquetas · 6px em painéis · 8px em diálogos |
| Movimento | 120 a 180 ms, só para dar retorno de estado; respeita a preferência de movimento reduzido |

## Linguagem de estados
| Situação | Etiqueta |
|---|---|
| Aguardando revisão humana | atenção, com ícone de pessoa |
| Pendente de documentação | erro suave, com ícone de documento |
| Encaminhado | informação, com seta |
| Concluído | sucesso, com marca de verificação |

Prioridade: Alta (seta para cima), Média (sinal de igual), Normal (traço). O ícone e o texto aparecem sempre; a cor nunca é o único indicador.

Índice de confiança: valor, barra com marca do limite vigente e texto explicando se é suficiente ou se exige revisão. É a proporção dos termos reconhecidos que aponta para o setor sugerido, não uma probabilidade estatística de acerto.

## Arquitetura do código
Fontes em `src/`, unidas em um único `index.html` por `build.py` (`python3 build.py`):
1. `1-tokens.css`, `2-base-componentes.css`, `3-layout-telas.css`: tokens, componentes compartilhados e telas.
2. `4-corpo.html`: estrutura (área interna, consulta pública, acesso).
3. `5-dados.js`: setores, palavras-chave, documentos, critérios de prioridade e dados fictícios.
4. `6-motor.js`: classificação em funções puras, sem acesso à interface.
5. `7-estado.js`: estado e operações. Toda mudança gera registro de auditoria.
6. `8-ui.js`: componentes de interface (etiquetas, índice, diálogo, avisos).
7. `9a`, `9b`, `9c`: telas.
8. `10-app.js`: navegação, shell, simulação de entradas e inicialização.

## Limitações conhecidas (sem backend)
- Os dados existem apenas na memória da aba. Recarregar a página volta ao estado inicial.
- A auditoria não é imutável nem persistente.
- Autenticação, envio de arquivo e integração com o API Center são simulados e sinalizados como tal.
- Não existe a situação "Em atendimento", porque o fluxo atual não tem a ação de iniciar o atendimento. Os setores mostram os processos "na fila".
