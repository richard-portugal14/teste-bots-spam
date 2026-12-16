# Interface web

Frontend estático em HTML semântico, CSS modular e JavaScript nativo. A seção Empresas permite cadastrar, consultar, editar e excluir usando a API atual; a exclusão é bloqueada quando há contatos vinculados. A seção Contatos e três indicadores do dashboard consultam a API. Pesquisas, mensagens, execução, envios e respostas continuam sem integração porque não há endpoints para essas operações.

## Visualizar localmente

Inicie o backend e o frontend em dois terminais separados.

Terminal 1 — backend:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -e ".[dev]"
python -m uvicorn app.main:app --reload
```

Terminal 2 — frontend, a partir da raiz do projeto:

```powershell
py -m http.server 8080 --directory frontend
```

Abra `http://localhost:8080`. A API usa `http://127.0.0.1:8000/api/v1`; o FastAPI permite CORS somente para `localhost:8080` e `127.0.0.1:8080`. A documentação OpenAPI interativa fica em `http://127.0.0.1:8000/docs`.

## Testes do cliente HTTP

```powershell
cd frontend
node --test tests/api.test.mjs tests/dashboard.test.mjs
```

## Arquivos

- `index.html`: estrutura semântica, navegação e seções da aplicação.
- `assets/css/tokens.css`: paleta, medidas e tokens visuais.
- `assets/css/base.css`: tipografia, elementos básicos, foco e acessibilidade.
- `assets/css/layout.css`: sidebar, cabeçalho, conteúdo e estrutura da página.
- `assets/css/components.css`: cards, tabelas, avisos e estados vazios.
- `assets/css/responsive.css`: adaptações para tablet e celular.
- `assets/js/api.js`: cliente HTTP, tratamento de erros e paginação da API.
- `assets/js/dashboard.js`: carregamento dos indicadores e registros recentes.
- `assets/js/directories.js`: CRUD visual de empresas, mais carregamento, busca e filtro de contatos.
- `assets/js/app.js`: navegação entre seções e carregamento de dados ao abrir cada seção.
- `tests/api.test.mjs`: testes do cliente HTTP sem dependências externas.
