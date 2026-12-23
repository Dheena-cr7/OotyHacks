FROM python:3.13-slim
WORKDIR /srv
COPY api-requirements.txt .
RUN pip install --no-cache-dir -r api-requirements.txt
COPY . .
USER 10001
CMD ["uvicorn","server:app","--host","0.0.0.0","--port","8000"]
