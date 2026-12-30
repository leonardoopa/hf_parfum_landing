FROM node:26-slim AS frontend
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.13-slim
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never
WORKDIR /app
COPY --from=ghcr.io/astral-sh/uv:0.14.0 /uv /usr/local/bin/uv
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-dev
COPY backend/hf ./hf
COPY backend/seed ./seed
COPY --from=frontend /frontend/dist ./frontend

RUN useradd --uid 10001 --no-create-home hf && mkdir /dados && chown hf /dados
USER hf
ENV PATH=/app/.venv/bin:$PATH \
    PYTHONUNBUFFERED=1 \
    HF_PRODUCAO=true \
    HF_DADOS=/dados \
    HF_BANCO=sqlite:////dados/hf.db \
    HF_FRONTEND=/app/frontend
VOLUME /dados
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/saude', timeout=4)"]
# Sem registro de acesso, para não gravar endereços. Quem decide em qual proxy confiar é o site.
CMD ["uvicorn", "--factory", "hf.app:criar_app_do_ambiente", "--host", "0.0.0.0", "--port", "8000", "--no-access-log", "--no-proxy-headers"]
