# Interface web

Frontend estático em HTML semântico, CSS modular e JavaScript nativo. Não usa bibliotecas externas e ainda não se conecta à API; os indicadores e listas mostram estados vazios em vez de resultados simulados. As seções de pesquisa, mensagens, execução e histórico são apenas estrutura visual.

## Visualizar localmente

Na raiz do projeto, inicie um servidor estático:

```powershell
py -m http.server 8080 --directory frontend
```

Abra `http://localhost:8080` no navegador. Também é possível abrir `index.html` diretamente, mas o servidor local é recomendado para carregar corretamente os módulos JavaScript.

## Arquivos

- `index.html`: estrutura semântica, navegação e seções da aplicação.
- `assets/css/tokens.css`: paleta, medidas e tokens visuais.
- `assets/css/base.css`: tipografia, elementos básicos, foco e acessibilidade.
- `assets/css/layout.css`: sidebar, cabeçalho, conteúdo e estrutura da página.
- `assets/css/components.css`: cards, tabelas, avisos e estados vazios.
- `assets/css/responsive.css`: adaptações para tablet e celular.
- `assets/js/app.js`: navegação entre seções e menu móvel, sem chamadas de API.
