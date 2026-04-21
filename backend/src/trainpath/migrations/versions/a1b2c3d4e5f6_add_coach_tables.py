"""add_coach_tables

Revision ID: a1b2c3d4e5f6
Revises: 84bddbd4dccb, 67b101f357c5
Create Date: 2026-04-21

"""
from alembic import op
import sqlalchemy as sa


revision = 'a1b2c3d4e5f6'
down_revision = ('84bddbd4dccb', '67b101f357c5')
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'coachmessage',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('event_id', sa.Integer(), nullable=False),
        sa.Column('role', sa.String(), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_coachmessage_event_id'), 'coachmessage', ['event_id'], unique=False)

    op.create_table(
        'coachmemory',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('event_id', sa.Integer(), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_coachmemory_event_id'), 'coachmemory', ['event_id'], unique=True)


def downgrade() -> None:
    op.drop_index(op.f('ix_coachmemory_event_id'), table_name='coachmemory')
    op.drop_table('coachmemory')
    op.drop_index(op.f('ix_coachmessage_event_id'), table_name='coachmessage')
    op.drop_table('coachmessage')
