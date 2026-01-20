"""
Local offline TTS helper using pyttsx3.
Generates an MP3 file for given text at a specified destination path.

Note: pyttsx3 saves to WAV by default on some platforms. This helper will attempt to
save to WAV then convert to MP3 if ffmpeg is available. For simplicity, on Windows
pyttsx3 should be able to save to an audio file; if not, we keep WAV output.
"""
import os
import uuid
import pyttsx3
from typing import Tuple

def synthesize_text_to_file(text: str, dest_path: str) -> Tuple[bool, str]:
    """
    Synthesize `text` and write to dest_path (path should end with .mp3 or .wav).
    Returns (success, path).
    """
    # ensure directory exists
    os.makedirs(os.path.dirname(dest_path), exist_ok=True)
    engine = pyttsx3.init()
    # Optionally adjust voice/rate here:
    # voices = engine.getProperty('voices'); engine.setProperty('voice', voices[0].id)
    # engine.setProperty('rate', 150)
    # pyttsx3 may not directly support mp3 on all systems. We'll use a temp wav and rename if necessary.
    temp_wav = dest_path if dest_path.lower().endswith('.wav') else dest_path + '.wav'
    engine.save_to_file(text, temp_wav)
    engine.runAndWait()
    # If user requested .mp3 and ffmpeg is available, convert wav->mp3, otherwise keep wav.
    if dest_path.lower().endswith('.mp3'):
        # try to convert using ffmpeg if installed
        try:
            import subprocess
            mp3_path = dest_path
            subprocess.run(['ffmpeg', '-y', '-i', temp_wav, mp3_path], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            # remove temp wav
            if os.path.exists(temp_wav) and temp_wav != mp3_path:
                try: os.remove(temp_wav)
                except: pass
            return True, mp3_path
        except Exception:
            # conversion failed or ffmpeg not available -> return wav path
            return True, temp_wav
    return True, temp_wav
