FROM python:3.12-slim

COPY --from=ghcr.io/astral-sh/uv:0.11.6 /uv /bin/uv

# ogr2ogr loads all_bounds_new
RUN apt-get update && apt-get install -y --no-install-recommends gdal-bin && rm -rf /var/lib/apt/lists/*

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
