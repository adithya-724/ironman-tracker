"""add_strava_token

Revision ID: 84bddbd4dccb
Revises: 1cb610cfb2e6
Create Date: 2026-04-21 11:17:17.123879

"""
from alembic import op
import sqlalchemy as sa
import sqlmodel


# revision identifiers, used by Alembic.
revision = '84bddbd4dccb'
down_revision = '1cb610cfb2e6'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'stravatoken',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('athlete_id', sa.Integer(), nullable=False),
        sa.Column('access_token', sa.String(), nullable=False),
        sa.Column('refresh_token', sa.String(), nullable=False),
        sa.Column('expires_at', sa.Integer(), nullable=False),
        sa.Column('scope', sa.String(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_stravatoken_athlete_id'), 'stravatoken', ['athlete_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_stravatoken_athlete_id'), table_name='stravatoken')
    op.drop_table('stravatoken')
