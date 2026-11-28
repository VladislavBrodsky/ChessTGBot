"""Weekly GRAM tournament settlements; allow tournament-prize GRAM credits.

Ordinary GRAM credits stay capped at 0.1-1 GRAM. Only source_kind
'tournament_prize' may carry 1-300 GRAM (the 1st-place prize).

Revision ID: a9d3e5f7b1c2
Revises: f7c3e1a9b5d2
"""
from alembic import op
import sqlalchemy as sa

revision = "a9d3e5f7b1c2"
down_revision = "f7c3e1a9b5d2"
branch_labels = None
depends_on = None

NEW_CHECK = (
    "(source_kind <> 'tournament_prize' AND amount_nano >= 100000000 AND amount_nano <= 1000000000)"
    " OR (source_kind = 'tournament_prize' AND amount_nano >= 1000000000 AND amount_nano <= 300000000000)"
)
OLD_CHECK = "amount_nano >= 100000000 AND amount_nano <= 1000000000"


def upgrade():
    op.create_table(
        "weekly_tournaments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("week_start", sa.DateTime(), nullable=False),
        sa.Column("week_end", sa.DateTime(), nullable=False),
        sa.Column("status", sa.String(24), nullable=False),
        sa.Column("winners_json", sa.Text(), nullable=False),
        sa.Column("settled_at", sa.DateTime(), nullable=False),
        sa.Column("decided_at", sa.DateTime(), nullable=True),
        sa.Column("decided_by", sa.BigInteger(), nullable=True),
        sa.UniqueConstraint("week_start", name="uq_weekly_tournaments_week_start"),
    )
    op.create_index("ix_weekly_tournaments_week_start", "weekly_tournaments", ["week_start"])
    with op.batch_alter_table("gram_rewards") as batch:
        batch.drop_constraint("ck_gram_reward_amount", type_="check")
        batch.create_check_constraint("ck_gram_reward_amount", NEW_CHECK)


def downgrade():
    with op.batch_alter_table("gram_rewards") as batch:
        batch.drop_constraint("ck_gram_reward_amount", type_="check")
        batch.create_check_constraint("ck_gram_reward_amount", OLD_CHECK)
    op.drop_index("ix_weekly_tournaments_week_start", table_name="weekly_tournaments")
    op.drop_table("weekly_tournaments")
