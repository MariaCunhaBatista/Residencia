import glob, os
src = sorted(glob.glob('src/*'), key=lambda f: [int(''.join(c for c in os.path.basename(f).split('-')[0] if c.isdigit()) or 0), os.path.basename(f)])
css = '\n'.join(open(f).read() for f in src if f.endswith('.css'))
html = '\n'.join(open(f).read() for f in src if f.endswith('.html'))
js = '\n'.join(open(f).read() for f in src if f.endswith('.js'))
pagina = f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Rota · Triagem de processos · SEFAZ</title>
<meta name="description" content="Rota: serviço do API Center para triagem e encaminhamento de processos administrativos da SEFAZ. Protótipo com dados fictícios.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<script>try{{var t=localStorage.getItem("tema");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t;}}catch(e){{}}</script>
<style>
{css}
</style>
</head>
<body>
{html}
<script>
(() => {{
"use strict";
{js}
}})();
</script>
</body>
</html>
'''
open('index.html','w').write(pagina)
print(len(pagina), 'bytes;', pagina.count('\n'), 'linhas;', [os.path.basename(f) for f in src])
