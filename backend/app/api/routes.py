"""Endpoints HTTP para empresas, contatos e supressões."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_db
from app.domain.models import ContactStatus, SuppressionType
from app.repositories.repository import Repository
from app.schemas.crm import (
    CompanyCreate, CompanyRead, CompanyUpdate, ContactCreate, ContactRead,
    ContactUpdate, SuppressionRequest,
)
from app.services import crm

router = APIRouter()
Db = Annotated[Session, Depends(get_db)]


def translate_error(error: Exception) -> HTTPException:
    if isinstance(error, crm.NotFoundError):
        return HTTPException(status_code=404, detail=str(error))
    if isinstance(error, crm.ConflictError):
        return HTTPException(status_code=409, detail=str(error))
    if isinstance(error, crm.SuppressedContactError):
        return HTTPException(status_code=422, detail=str(error))
    raise error


@router.post("/companies", response_model=CompanyRead, status_code=status.HTTP_201_CREATED, tags=["Empresas"])
def create_company(payload: CompanyCreate, db: Db):
    try:
        return crm.create_company(db, payload.model_dump(mode="json"))
    except (crm.NotFoundError, crm.ConflictError) as exc:
        raise translate_error(exc) from exc


@router.get("/companies", response_model=list[CompanyRead], tags=["Empresas"])
def list_companies(db: Db, offset: int = Query(0, ge=0), limit: int = Query(100, ge=1, le=500)):
    return Repository(db).companies(offset, limit)


@router.get("/companies/{company_id}", response_model=CompanyRead, tags=["Empresas"])
def get_company(company_id: int, db: Db):
    company = Repository(db).company(company_id)
    if company is None:
        raise HTTPException(status_code=404, detail="Empresa não encontrada.")
    return company


@router.patch("/companies/{company_id}", response_model=CompanyRead, tags=["Empresas"])
def patch_company(company_id: int, payload: CompanyUpdate, db: Db):
    try:
        return crm.update_company(db, company_id, payload.model_dump(mode="json", exclude_unset=True))
    except (crm.NotFoundError, crm.ConflictError) as exc:
        raise translate_error(exc) from exc


@router.delete("/companies/{company_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["Empresas"])
def delete_company(company_id: int, db: Db):
    try:
        crm.delete_company(db, company_id)
    except (crm.NotFoundError, crm.ConflictError) as exc:
        raise translate_error(exc) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/contacts", response_model=ContactRead, status_code=status.HTTP_201_CREATED, tags=["Contatos"])
def create_contact(payload: ContactCreate, db: Db):
    try:
        return crm.create_contact(db, payload.model_dump(mode="json"))
    except (crm.NotFoundError, crm.ConflictError) as exc:
        raise translate_error(exc) from exc


@router.get("/contacts", response_model=list[ContactRead], tags=["Contatos"])
def list_contacts(
    db: Db,
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    status_filter: ContactStatus | None = Query(default=None, alias="status"),
):
    return Repository(db).contacts(offset, limit, status_filter)


@router.get("/contacts/{contact_id}", response_model=ContactRead, tags=["Contatos"])
def get_contact(contact_id: int, db: Db):
    contact = Repository(db).contact(contact_id)
    if contact is None:
        raise HTTPException(status_code=404, detail="Contato não encontrado.")
    return contact


@router.patch("/contacts/{contact_id}", response_model=ContactRead, tags=["Contatos"])
def patch_contact(contact_id: int, payload: ContactUpdate, db: Db):
    try:
        return crm.update_contact(db, contact_id, payload.model_dump(mode="json", exclude_unset=True))
    except (crm.NotFoundError, crm.ConflictError, crm.SuppressedContactError) as exc:
        raise translate_error(exc) from exc


@router.post("/contacts/{contact_id}/block", response_model=ContactRead, tags=["Contatos"])
def block_contact(contact_id: int, payload: SuppressionRequest, db: Db):
    try:
        return crm.suppress_contact(db, contact_id, SuppressionType.BLOCK, payload.reason)
    except crm.NotFoundError as exc:
        raise translate_error(exc) from exc


@router.post("/contacts/{contact_id}/unsubscribe", response_model=ContactRead, tags=["Contatos"])
def unsubscribe_contact(contact_id: int, payload: SuppressionRequest, db: Db):
    try:
        return crm.suppress_contact(db, contact_id, SuppressionType.UNSUBSCRIBE, payload.reason)
    except crm.NotFoundError as exc:
        raise translate_error(exc) from exc

