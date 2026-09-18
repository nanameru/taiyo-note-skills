FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 USE_FILE_SESSION=1 NOTE_MCP_DATA_DIR=/tmp/note-session
WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY server.py image_input.py body_upload.py ./
EXPOSE 8080
CMD ["python","server.py"]
