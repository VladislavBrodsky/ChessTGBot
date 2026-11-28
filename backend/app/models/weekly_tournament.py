"""Weekly GRAM tournament settlements awaiting (or past) owner approval.

Standings are derived from game_history, so only the settlement is stored:
one row per closed week, frozen when the week ends. Prizes are credited only
after an admin taps Approve in the bot; the GRAM ledger's unique source_key
(`weekly:<week_start>:<rank>`) keeps a double tap from paying twice.
"""
from datetime import datetime, timezone

from sqlalchemy import BigInteger, DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class WeeklyTournament(Base):
    __tablename__ = "weekly_tournaments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    week_start: Mapped[datetime] = mapped_column(DateTime, nullable=False, unique=True, index=True)
    week_end: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    # awaiting_approval -> paying -> paid | rejected
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="awaiting_approval")
    # JSON list of {"rank", "user_id", "telegram_id", "name", "score", "wins", "games", "amount_nano"}
    winners_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    settled_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    decided_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    decided_by: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
