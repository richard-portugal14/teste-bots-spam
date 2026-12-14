"""Schemas de entrada e saída da API."""

from datetime import datetime
import re

from pydantic import BaseModel, ConfigDict, EmailStr, Field, HttpUrl, field_validator, model_validator

from app.domain.models import ContactStatus


class CompanyCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=200)
    domain: str | None = Field(default=None, max_length=255)
    website: HttpUrl | None = None
    industry: str | None = Field(default=None, max_length=120)
    notes: str | None = Field(default=None, max_length=5000)

    @field_validator("name")
    @classmethod
    def trim_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("O nome não pode estar vazio.")
        return value

    @field_validator("domain")
    @classmethod
    def validate_domain(cls, value: str | None) -> str | None:
        if value is None:
            return value
        normalized = value.strip().casefold().rstrip(".")
        for prefix in ("https://", "http://"):
            if normalized.startswith(prefix):
                normalized = normalized[len(prefix):]
        if normalized.startswith("www."):
            normalized = normalized[4:]
        host = normalized.split("/")[0]
        label = r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?"
        if len(host) > 253 or not re.fullmatch(rf"{label}(?:\.{label})+", host):
            raise ValueError("Informe um domínio válido, como empresa.com.br.")
        return value


class CompanyUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=200)
    domain: str | None = Field(default=None, max_length=255)
    website: HttpUrl | None = None
    industry: str | None = Field(default=None, max_length=120)
    notes: str | None = Field(default=None, max_length=5000)

    @model_validator(mode="after")
    def reject_null_name(self):
        if "name" in self.model_fields_set and self.name is None:
            raise ValueError("O nome não pode ser nulo.")
        return self

    @field_validator("name")
    @classmethod
    def trim_optional_name(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("O nome não pode estar vazio.")
        return value


class CompanyRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    domain: str | None
    website: str | None
    industry: str | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class ContactCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    company_id: int = Field(gt=0)
    name: str = Field(min_length=1, max_length=200)
    email: EmailStr
    title: str | None = Field(default=None, max_length=160)

    @field_validator("name")
    @classmethod
    def trim_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("O nome não pode estar vazio.")
        return value


class ContactUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    company_id: int | None = Field(default=None, gt=0)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    email: EmailStr | None = None
    title: str | None = Field(default=None, max_length=160)

    @model_validator(mode="after")
    def reject_null_required_fields(self):
        for field in ("company_id", "name", "email"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} não pode ser nulo.")
        return self

    @field_validator("name")
    @classmethod
    def trim_optional_name(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("O nome não pode estar vazio.")
        return value


class SuppressionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    reason: str | None = Field(default=None, max_length=500)


class ContactRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    company_id: int
    company: CompanyRead
    name: str
    email: EmailStr
    title: str | None
    status: ContactStatus
    block_reason: str | None
    created_at: datetime
    updated_at: datetime
