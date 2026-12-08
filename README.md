# API Center SEFAZ — protótipo

Página única (index.html), sem build e sem servidor. Os dados são fictícios.

## Publicar na Vercel

**Opção A — pelo GitHub (sem instalar nada)**
1. Crie um repositório no GitHub (ex.: `api-center-sefaz`) e envie os arquivos desta pasta em "Add file > Upload files".
2. Em https://vercel.com/new, entre com o GitHub, escolha o repositório e clique em Deploy.
3. Framework Preset: Other. Não precisa de comando de build.

**Opção B — pelo terminal (precisa do Node instalado)**
1. Abra o terminal nesta pasta.
2. Rode `npx vercel` e faça o login quando o navegador abrir.
3. Rode `npx vercel --prod` para gerar o link final.
