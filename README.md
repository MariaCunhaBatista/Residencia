# Rota · Triagem de processos SEFAZ

Serviço do API Center que recebe os requerimentos da SEFAZ, analisa o texto, sugere o setor (Administrativo, Compras e Contratos, Fiscal ou Cadastro), define a prioridade, confere os documentos e envia para revisão humana quando o índice de confiança fica abaixo de 60%.

Protótipo navegável com dados fictícios e sem backend: os dados ficam só na memória do navegador.

- `index.html`: página publicada, gerada a partir de `src/` com `python3 build.py`.
- `src/`: código-fonte organizado em tokens, componentes, regras de negócio, estado e telas.
- `DESIGN.md`: design system, padrões de estado e limitações conhecidas.

## Publicar na Vercel
Importe o repositório em vercel.com/new e escolha o Framework Preset "Other", sem comando de build.
