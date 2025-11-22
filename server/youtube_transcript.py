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
    TooManyRequests,
    NotTranslatable,
    TranslationLanguageNotAvailable,
    CookiePathInvalid,
    CookiesInvalid,
    FailedToCreateConsentCookie,
    NoTranscriptAvailable,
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
        if languages:
            transcript_list = YouTubeTranscriptApi.list_transcripts(video_id)
            # Try to find transcript in requested languages
            transcript = None
            for lang in languages:
                try:
                    transcript = transcript_list.find_transcript([lang])
                    break
                except NoTranscriptFound:
                    continue
            
            if transcript is None:
                raise NoTranscriptFound(video_id, languages, transcript_list)
            
            transcript_data = transcript.fetch()
        else:
            # Default to English
            transcript_data = YouTubeTranscriptApi.get_transcript(video_id)
        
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
    except TooManyRequests:
        return json.dumps({
            "success": False,
            "error": "Too many requests. Please try again later"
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
        transcript_list = YouTubeTranscriptApi.list_transcripts(video_id)
        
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
