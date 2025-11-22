# Python Environment Setup

This project requires Python 3.11 and the youtube-transcript-api library.

## Automatic Setup

Run the setup script:

```bash
./setup-python.sh
```

## Manual Setup

If the automatic setup doesn't work, follow these steps:

1. Create a virtual environment:
```bash
python3.11 -m venv venv
```

2. Install dependencies:
```bash
venv/bin/pip install --no-cache-dir -r requirements.txt
```

## Verifying the Setup

Test that the Python script works:

```bash
venv/bin/python server/youtube_transcript.py list "dQw4w9WgXcQ"
```

You should see a JSON response with available transcript languages.
