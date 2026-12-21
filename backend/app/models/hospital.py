"""Hospital, Role, and User models with tenant isolation."""

from __future__ import annotations

import uuid
from typing import Any

from sqlalchemy import JSON, Boolean, ForeignKey, Index, String, Text, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class Hospital(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "hospitals"

    name: Mapped[str] = mapped_column(String(200), nullable=False)
    code: Mapped[str] = mapped_column(String(40), nullable=False, unique=True, index=True)
    city: Mapped[str] = mapped_column(String(120), nullable=False, default="Bengaluru")
    state: Mapped[str] = mapped_column(String(120), nullable=False, default="Karnataka")
    contact_email: Mapped[str] = mapped_column(String(255), nullable=False)
    contact_phone: Mapped[str] = mapped_column(String(32), nullable=False)
    timezone: Mapped[str] = mapped_column(String(64), nullable=False, default="Asia/Kolkata")
    workflow_policies: Mapped[dict[str, Any]] = mapped_column(
        JSON,
        nullable=False,
        default=lambda: {
            "require_approval_for_reschedule": True,
            "require_approval_for_financial_aid": True,
            "auto_escalate_red_flag_symptoms": True,
            "max_outreach_attempts": 3,
            "follow_up_interval_hours": 24,
            "supported_languages": ["en", "hi", "kn", "ta"],
            "emergency_helpline": "+91-80-4000-1080",
            "approved_assistance_programs": [
                {
                    "code": "HOSP_CHARITY_FUND",
                    "name": "Hospital Diagnostic Subsidy Program",
                    "description": "Up to 50% fee subsidy for eligible post-discharge diagnostic panels upon coordinator verification.",
                    "requires_coordinator_approval": True,
                },
                {
                    "code": "AYUSHMAN_VERIFY",
                    "name": "Government Scheme / Insurance Pre-Verification",
                    "description": "Care coordinator assists with PM-JAY / state scheme eligibility verification for outpatient diagnostics.",
                    "requires_coordinator_approval": True,
                },
                {
                    "code": "INSTALLMENT_PLAN",
                    "name": "Zero-Interest Split Payment Plan",
                    "description": "Splits diagnostic charges into 2–3 installments after billing desk review.",
                    "requires_coordinator_approval": True,
                },
            ],
        },
    )
    notification_preferences: Mapped[dict[str, Any]] = mapped_column(
        JSON,
        nullable=False,
        default=lambda: {
            "urgent_escalation_sms": True,
            "urgent_escalation_email": True,
            "daily_digest_enabled": True,
            "approval_queue_alerts": True,
        },
    )
    integration_config: Mapped[dict[str, Any]] = mapped_column(
        JSON,
        nullable=False,
        default=lambda: {
            "provider": "kipps_ai",
            "whatsapp_business_number": "+91-80-5550-0100",
            "webhook_configured": False,
            "template_namespace": "jeevansetu_post_discharge",
        },
    )
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    users: Mapped[list["User"]] = relationship("User", back_populates="hospital")


class Role(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "roles"

    name: Mapped[str] = mapped_column(String(64), nullable=False, unique=True, index=True)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    permissions: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)

    users: Mapped[list["User"]] = relationship("User", back_populates="role")


class User(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "users"
    __table_args__ = (
        UniqueConstraint("hospital_id", "email", name="uq_users_hospital_email"),
        Index("ix_users_hospital_role", "hospital_id", "role_id"),
    )

    hospital_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("hospitals.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    role_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("roles.id", ondelete="RESTRICT"),
        nullable=False,
    )
    email: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(160), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    department: Mapped[str] = mapped_column(String(120), nullable=False, default="Care Coordination")
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    hospital: Mapped["Hospital"] = relationship("Hospital", back_populates="users")
    role: Mapped["Role"] = relationship("Role", back_populates="users")
