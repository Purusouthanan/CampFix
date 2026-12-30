"""Idempotent seed script for initial Admin account, categories, and campus locations.

Run from backend/:
    python -m scripts.seed
"""
from sqlalchemy import select

from app.core.config import settings
from app.core.security import hash_password
from app.database import SessionLocal
from app.models import Category, Location, User

DEFAULT_CATEGORIES = [
    ("Electrical", "Power outlets, switches, fans, lighting, and wiring issues."),
    ("Plumbing", "Water leakage, taps, washrooms, and pipeline issues."),
    ("Furniture", "Damaged desks, chairs, doors, windows, and cabinets."),
    ("Equipment", "Projectors, smart boards, audio systems, and lab equipment."),
    ("Network", "Wi-Fi access points, Ethernet ports, and connectivity failures."),
]

DEFAULT_LOCATIONS = [
    ("Block A", "Ground", "Room 101"),
    ("Block A", "Floor 1", "Room 104"),
    ("Block A", "Floor 2", "Room 204"),
    ("Block B", "Ground", "Seminar Hall"),
    ("Block B", "Floor 1", "Computer Lab 1"),
    ("Block B", "Floor 2", "Washroom West"),
    ("Library", "Ground", "Reading Area"),
]


def seed() -> None:
    db = SessionLocal()
    try:
        # 1. Categories
        for name, description in DEFAULT_CATEGORIES:
            exists = db.scalar(select(Category).where(Category.name == name))
            if not exists:
                db.add(Category(name=name, description=description, is_active=True))

        # 2. Locations
        for building, floor, room_number in DEFAULT_LOCATIONS:
            exists = db.scalar(
                select(Location).where(
                    Location.building == building,
                    Location.floor == floor,
                    Location.room_number == room_number,
                )
            )
            if not exists:
                db.add(
                    Location(
                        building=building,
                        floor=floor,
                        room_number=room_number,
                        is_active=True,
                    )
                )

        # 3. Initial Admin user (only if SEED_ADMIN_PASSWORD is provided)
        admin_email = settings.SEED_ADMIN_EMAIL.strip().lower()
        if settings.SEED_ADMIN_PASSWORD:
            existing_admin = db.scalar(select(User).where(User.email == admin_email))
            if not existing_admin:
                db.add(
                    User(
                        full_name=settings.SEED_ADMIN_NAME,
                        email=admin_email,
                        password_hash=hash_password(settings.SEED_ADMIN_PASSWORD),
                        role="admin",
                        department="Administration",
                        is_active=True,
                    )
                )

        db.commit()
        print("Seed completed successfully.")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
