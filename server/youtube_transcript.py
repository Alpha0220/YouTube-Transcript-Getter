#!/usr/bin/env python3
"""
YouTube Transcript API wrapper for Node.js backend
This script is called from the Node.js server to fetch transcripts
"""
import sys
import json
from youtube_transcript_api import YouTubeTranscriptApi
from youtube_transcript_api._errors import (
    TranscriptsDisabled,
    NoTranscriptFound,
    VideoUnavailable,
    NotTranslatable,
    TranslationLanguageNotAvailable,
    YouTubeRequestFailed
)

def fetch_transcript(video_id, languages=None):
    """
    Fetch transcript for a given video ID
    
    Args:
        video_id: YouTube video ID (not URL)
        languages: List of language codes in priority order (e.g., ['en', 'de'])
    
    Returns:
        JSON string with transcript data or error
    """
    try:
        ytt_api = YouTubeTranscriptApi()
        
        if languages:
            # Fetch with specific languages
            fetched_transcript = ytt_api.fetch(video_id, languages=languages)
        else:
            # Default fetch (will try English first)
            fetched_transcript = ytt_api.fetch(video_id)
        
        # Convert to raw data (list of dicts)
        transcript_data = fetched_transcript.to_raw_data()
        
        return json.dumps({
            "success": True,
            "transcript": transcript_data
        })
    
    except TranscriptsDisabled:
        return json.dumps({
            "success": False,
            "error": "Transcripts are disabled for this video"
        })
    except NoTranscriptFound:
        return json.dumps({
            "success": False,
            "error": "No transcript found in the requested language(s)"
        })
    except VideoUnavailable:
        return json.dumps({
            "success": False,
            "error": "Video is unavailable"
        })
    except YouTubeRequestFailed as e:
        return json.dumps({
            "success": False,
            "error": f"YouTube request failed: {str(e)}"
        })
    except Exception as e:
        return json.dumps({
            "success": False,
            "error": f"An error occurred: {str(e)}"
        })

def list_transcripts(video_id):
    """
    List all available transcripts for a video
    
    Args:
        video_id: YouTube video ID
    
    Returns:
        JSON string with available transcripts or error
    """
    try:
        ytt_api = YouTubeTranscriptApi()
        transcript_list = ytt_api.list(video_id)
        
        transcripts = []
        for transcript in transcript_list:
            transcripts.append({
                "language": transcript.language,
                "language_code": transcript.language_code,
                "is_generated": transcript.is_generated,
                "is_translatable": transcript.is_translatable
            })
        
        return json.dumps({
            "success": True,
            "transcripts": transcripts
        })
    
    except Exception as e:
        return json.dumps({
            "success": False,
            "error": f"An error occurred: {str(e)}"
        })

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(json.dumps({
            "success": False,
            "error": "Usage: python youtube_transcript.py <command> <video_id> [languages]"
        }))
        sys.exit(1)
    
    command = sys.argv[1]
    video_id = sys.argv[2]
    
    if command == "fetch":
        languages = None
        if len(sys.argv) > 3:
            languages = sys.argv[3].split(",")
        result = fetch_transcript(video_id, languages)
        print(result)
    
    elif command == "list":
        result = list_transcripts(video_id)
        print(result)
    
    else:
        print(json.dumps({
            "success": False,
            "error": f"Unknown command: {command}"
        }))
        sys.exit(1)
