FROM python:3.12-slim

COPY --from=ghcr.io/astral-sh/uv:0.11.6 /uv /bin/uv

# ogr2ogr loads all_bounds_new
# pg_dump must match the server's PostgreSQL 18
# Debian's own client is older, so it comes from the PostgreSQL apt repository
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl gdal-bin \
  && install -d /usr/share/postgresql-common/pgdg \
  && curl -fsSo /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc https://www.postgresql.org/media/keys/ACCC4CF8.asc \
  && echo "deb [signed-by=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc] https://apt.postgresql.org/pub/repos/apt $(. /etc/os-release && echo "$VERSION_CODENAME")-pgdg main" \
    > /etc/apt/sources.list.d/pgdg.list \
  && apt-get update \
  && apt-get install -y --no-install-recommends postgresql-client-18 \
  && rm -rf /var/lib/apt/lists/*

# Disable output buffer
# The build log then streams to docker logs and Loki
ENV PYTHONUNBUFFERED=1
# Use the image's Python, never a downloaded one
ENV UV_PYTHON_DOWNLOADS=never

WORKDIR /app
RUN useradd --system app

# Install the locked dependencies
COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --frozen --no-dev
ENV PATH=/app/.venv/bin:$PATH

COPY boundaries.py sources.yaml ./
COPY sql ./sql

USER app
ENTRYPOINT ["python", "boundaries.py"]
