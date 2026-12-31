from alembic import command


def test_models_match_the_migrations(db, alembic_config):
    """Fails when a model was changed without creating a migration."""
    command.check(alembic_config)
