#!/bin/bash
# Setup Python virtual environment for YouTube Transcript API

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    echo "Creating Python virtual environment..."
    python3.11 -m venv venv
fi

# Install dependencies
echo "Installing Python dependencies..."
venv/bin/pip install --no-cache-dir -r requirements.txt

echo "Python environment setup complete!"
