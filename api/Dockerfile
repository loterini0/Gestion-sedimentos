FROM python:3.13-slim
WORKDIR /app
COPY api/catalogo.py api/catalogo.py
COPY public/j2-data public/j2-data
ENV BIND_HOST=0.0.0.0 PORT=8080 PYTHONUNBUFFERED=1
USER 10001
EXPOSE 8080
CMD ["python", "api/catalogo.py"]
