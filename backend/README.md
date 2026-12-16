# Backend

Serviço FastAPI local para cadastro de empresas e contatos. Rotas (`app/api`), validação (`app/schemas`), regras (`app/services`), repositórios (`app/repositories`) e persistência (`app/db`) ficam separados, conforme [a arquitetura](../docs/architecture.md).

## Executar

Requer Python 3.11 ou superior.

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -e ".[dev]"
python -m uvicorn app.main:app --reload
```

A API estará em `http://127.0.0.1:8000`; a documentação interativa fica em `/docs` e o schema em `/openapi.json`. O SQLite é criado em `backend/data/fashion_lead_hunter.db`. `DATABASE_URL` pode apontar para outro SQLite local. Veja `.env.example` para a configuração não secreta do caminho.

Para uso com o frontend local, o CORS permite requisições GET, POST, PATCH e DELETE das origens `http://localhost:8080` e `http://127.0.0.1:8080`.

## Testes

```powershell
python -m pytest
```

Os testes usam SQLite temporário. Nenhuma credencial é necessária ou armazenada no código.
