"""add_condition_id_to_products

Revision ID: 1923d77eb23e
Revises: add_movement_tracking_enhancements
Create Date: 2026-04-01 12:07:19.019203

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '1923d77eb23e'
down_revision: Union[str, Sequence[str], None] = 'add_movement_tracking_enhancements'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Add is_active to conditions table
    op.add_column('conditions', sa.Column('is_active', sa.Boolean(), nullable=True, server_default=sa.text('1')))
    op.create_index('ix_conditions_is_active', 'conditions', ['is_active'], unique=False)
    
    # Add condition_id to products table
    op.add_column('products', sa.Column('condition_id', sa.Integer(), nullable=True))
    op.create_foreign_key('fk_products_condition', 'products', 'conditions', ['condition_id'], ['id'])


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint('fk_products_condition', 'products', type_='foreignkey')
    op.drop_column('products', 'condition_id')
    
    op.drop_index('ix_conditions_is_active', table_name='conditions')
    op.drop_column('conditions', 'is_active')
