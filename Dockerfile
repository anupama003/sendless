FROM python:3.12-slim
WORKDIR /app
COPY pyproject.toml README.md ./
COPY src ./src
RUN pip install --no-cache-dir .
ENV SENDLESS_DB=/data/sendless.db
RUN mkdir -p /data
EXPOSE 8000
CMD ["sh", "-c", "uvicorn --factory sendless.web:app_from_env --host 0.0.0.0 --port ${PORT:-8000}"]
