"""make_activity_discipline_optional

Revision ID: 67b101f357c5
Revises: 84bddbd4dccb
Create Date: 2026-04-21 13:31:42.065061

"""
from alembic import op
import sqlalchemy as sa
import sqlmodel


# revision identifiers, used by Alembic.
revision = '67b101f357c5'
down_revision = '84bddbd4dccb'
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("activity") as batch_op:
        batch_op.alter_column("discipline_id", existing_type=sa.INTEGER(), nullable=True)


def downgrade() -> None:
    with op.batch_alter_table("activity") as batch_op:
        batch_op.alter_column("discipline_id", existing_type=sa.INTEGER(), nullable=False)
