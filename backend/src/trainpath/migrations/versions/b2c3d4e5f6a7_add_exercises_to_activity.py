"""add_exercises_to_activity

Revision ID: b2c3d4e5f6a7
Revises: a1b2c3d4e5f6
Create Date: 2026-04-22

"""
from alembic import op
import sqlalchemy as sa


revision = 'b2c3d4e5f6a7'
down_revision = 'a1b2c3d4e5f6'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('activity', sa.Column('exercises', sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column('activity', 'exercises')
