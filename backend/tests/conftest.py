import pytest
from fastapi.testclient import TestClient

from app.main import create_app


@pytest.fixture
def client(tmp_path):
    database_url = f"sqlite:///{(tmp_path / 'test.db').as_posix()}"
    app = create_app(database_url)
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def company(client):
    response = client.post("/api/v1/companies", json={"name": "Ateliê Exemplo", "domain": "www.exemplo.com.br"})
    assert response.status_code == 201
    return response.json()


@pytest.fixture
def contact_payload(company):
    return {"company_id": company["id"], "name": "Pessoa Exemplo", "email": "Contato@Exemplo.com.br", "title": "Compras"}
