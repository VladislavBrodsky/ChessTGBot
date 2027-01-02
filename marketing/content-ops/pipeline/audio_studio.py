"""Studio voice-over, procedural dark tech-house beat, and broadcast FFmpeg mastering for Chess Shorts.

Supports:
1. Voice-over:
   - ElevenLabs (`ELEVENLABS_API_KEY`) when configured
   - OpenAI TTS (`OPENAI_API_KEY`) when configured
   - macOS `say` (`Daniel (English (UK))` / `Reed (English (US))`) as zero-dependency local fallback
2. Procedural 122 BPM stereo dark minimal tech-house beat (warm sub-bass, crisp offbeat hats, atmospheric plucks).
3. Broadcast FFmpeg mastering: frame-accurate `adelay` placement, vocal EQ + compression, `sidechaincompress`
   ducking of music under speech, smooth fade-out, and EBU R128 `-14 LUFS` loudness normalization (48 kHz AAC).
"""
from __future__ import annotations

import array
import asyncio
import hashlib
import json
import logging
import math
import os
import re
import shutil
import subprocess
import tempfile
import wave
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import requests

logger = logging.getLogger("audio_studio")

SAMPLE_RATE = 48_000
AUDIO_FADE = 1.5
VOICE_LEAD = 0.18
FRAME_TAIL = 0.40
ELEVENLABS_BASE = "https://api.elevenlabs.io/v1"
DEFAULT_ELEVENLABS_VOICE = "nPczCjzI2devNBz1zQrb"  # Brian — warm deep documentary narrator
DEFAULT_EDGE_VOICE = "en-US-ChristopherNeural"      # Authority / News / Novel broadcast narrator
DEFAULT_EDGE_FALLBACK_VOICE = "en-US-BrianMultilingualNeural"
DEFAULT_EDGE_RATE = "+0%"
DEFAULT_EDGE_PITCH = "-3Hz"
TTS_CACHE_VERSION = "vo-v3"

# Spoken pronunciation fixes for chess terms, player names, openings, time controls, and brand handles.
# Applied strictly to the TTS input text; DISPLAY_RESTORE maps phonetic spellings back for clean subtitles.
_PRONUNCIATION_RULES: List[Tuple[str, str]] = [
    # Brand & handles (longest first)
    (r"(?i)web3chess\.online/academy", "Web Three Chess dot online slash academy"),
    (r"(?i)web3chess\.online/wagers", "Web Three Chess dot online slash wagers"),
    (r"(?i)web3chess\.online", "Web Three Chess dot online"),
    (r"(?i)web3chess\s+dot\s+online", "Web Three Chess dot online"),
    (r"(?i)\bweb3chess\b", "Web Three Chess"),
    (r"(?i)@?chess_matbot\b", "chess underscore mat-bot"),
    (r"(?i)\bchess\s+underscore\s+matbot\b", "chess underscore mat-bot"),
    (r"(?i)@?chesshub_chat\b", "chess hub chat"),
    # Time controls & formats
    (r"\b(\d+)\+(\d+)\b", r"\1 plus \2"),
    (r"\b60s\b", "sixty seconds"),
    (r"\b3-min\b", "three minute"),
    (r"\b5-min\b", "five minute"),
    (r"\b10-min\b", "ten minute"),
    # Chess acronyms & ratings
    (r"(?i)\bElo\b", "Ee-loh"),
    (r"\bFIDE\b", "FEE-day"),
    (r"\bPvP\b", "P-V-P"),
    (r"\bUSDT\b", "U-S-D-T"),
    (r"\bGM\b", "Grandmaster"),
    (r"\bIM\b", "International Master"),
    # Classic chess terms frequently mispronounced by TTS
    (r"(?i)\bzugzwang\b", "tsoog-tsvahng"),
    (r"(?i)\bfianchetto\b", "fee-an-KET-oh"),
    (r"(?i)\ben passant\b", "on pah-sahn"),
    (r"(?i)\bzwischenzug\b", "TSVISH-en-tsoog"),
    (r"(?i)\bluft\b", "looft"),
    (r"(?i)\bdesperado\b", "des-per-AH-doh"),
    (r"(?i)\bj'adoube\b", "zhah-DOOB"),
    # Openings & grandmasters
    (r"(?i)\bPhilidor('?s)?\b", r"FIL-ih-dor\1"),
    (r"(?i)\bPetroff\b", "PET-rov"),
    (r"(?i)\bAlapin\b", "AL-uh-pin"),
    (r"(?i)\bCaro[- ]Kann\b", "KAR-oh KAHN"),
    (r"(?i)\bSicilian\b", "sih-SIL-yun"),
    (r"(?i)\bAlekhine('?s)?\b", r"AL-eh-kine\1"),
    (r"(?i)\bCapablanca\b", "kah-pah-BLAHN-kah"),
    (r"(?i)\bKasparov('?s)?\b", r"kas-PAR-ov\1"),
    (r"(?i)\bCarlsen('?s)?\b", r"CARL-sen\1"),
    (r"(?i)\bNakamura\b", "nah-kah-MOO-rah"),
    (r"(?i)\bCaruana\b", "kah-roo-AH-nah"),
    (r"(?i)\bFirouzja\b", "fih-ROOZ-yah"),
    (r"(?i)\bGukesh\b", "goo-KESH"),
    (r"(?i)\bPraggnanandhaa\b", "prahg-nah-NAHN-dah"),
    (r"(?i)\bNepomniachtchi\b", "neh-pom-NEE-aht-chee"),
    (r"(?i)\bSmyslov\b", "SMISS-lov"),
    (r"(?i)\bMorphy('?s)?\b", r"MOR-fee\1"),
    (r"(?i)\bTraxler\b", "TRAX-ler"),
    (r"(?i)\bAnastasia('?s)?\b", r"an-uh-STAY-zhuh\1"),
    (r"(?i)\bLucena\b", "loo-SAY-nuh"),
    (r"(?i)\bStockfish\b", "Stock-fish"),
    # Square coordinates: prevent "a2".."a8" being read as the article "uh two"
    (r"\b([a-h])([1-8])\b", lambda m: f"{m.group(1).upper()}-{m.group(2)}"),
]

_DISPLAY_RESTORE: Dict[str, str] = {
    "ee-loh": "Elo",
    "fee-day": "FIDE",
    "p-v-p": "PvP",
    "u-s-d-t": "USDT",
    "tsoog-tsvahng": "zugzwang",
    "fee-an-ket-oh": "fianchetto",
    "tsvish-en-tsoog": "zwischenzug",
    "looft": "luft",
    "des-per-ah-doh": "desperado",
    "fil-ih-dor": "Philidor",
    "pet-rov": "Petroff",
    "al-uh-pin": "Alapin",
    "al-eh-kine": "Alekhine",
    "kah-pah-blahn-kah": "Capablanca",
    "kas-par-ov": "Kasparov",
    "carl-sen": "Carlsen",
    "nah-kah-moo-rah": "Nakamura",
    "kah-roo-ah-nah": "Caruana",
    "fih-rooz-yah": "Firouzja",
    "goo-kesh": "Gukesh",
    "prahg-nah-nahn-dah": "Praggnanandhaa",
    "neh-pom-nee-aht-chee": "Nepomniachtchi",
    "smiss-lov": "Smyslov",
    "mor-fee": "Morphy",
    "trax-ler": "Traxler",
    "an-uh-stay-zhuh": "Anastasia",
    "loo-say-nuh": "Lucena",
    "stock-fish": "Stockfish",
    "mat-bot": "matbot",
}


def pronounce_for_tts(text: str) -> str:
    """Applies chess, player, brand, and coordinate pronunciation rules for natural spoken narration."""
    out = re.sub(r"\s+", " ", (text or "")).strip()
    if not out:
        return ""
    for pattern, repl in _PRONUNCIATION_RULES:
        out = re.sub(pattern, repl, out)
    # Give slight breathing room after sentence-ending punctuation & chess commas
    out = re.sub(r"\s*—\s*", ", ", out)
    return re.sub(r"\s+", " ", out).strip()


def _display_token(token: str) -> str:
    """Maps phonetic TTS tokens back to crisp written spelling for burned-in subtitles."""
    t = str(token or "")
    # Square names like "E-4" -> "e4"
    m_sq = re.fullmatch(r"([A-Ha-h])-([1-8])([.,!?;:]?)", t)
    if m_sq:
        return f"{m_sq.group(1).lower()}{m_sq.group(2)}{m_sq.group(3)}"
    m_word = re.fullmatch(r"([A-Za-z-]+)([.,!?;:]?)", t)
    if m_word:
        stem, punct = m_word.groups()
        restored = _DISPLAY_RESTORE.get(stem.lower())
        if restored:
            return f"{restored}{punct}"
    return t


def get_ffmpeg_bin() -> str:
    """Finds ffmpeg binary from FFMPEG_BIN, PATH, or imageio-ffmpeg."""
    env_bin = os.getenv("FFMPEG_BIN")
    if env_bin and Path(env_bin).exists():
        return env_bin
    for cand in ("/opt/homebrew/bin/ffmpeg", "/usr/local/bin/ffmpeg", "/usr/bin/ffmpeg"):
        if Path(cand).exists():
            return cand
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"


def probe_duration(audio_path: Path) -> float:
    """Returns duration in seconds of an audio file using wave or ffmpeg."""
    if audio_path.suffix.lower() == ".wav":
        try:
            with wave.open(str(audio_path), "rb") as wf:
                frames = wf.getnframes()
                rate = wf.getframerate()
                if rate > 0:
                    return frames / float(rate)
        except Exception:
            pass
    ffmpeg = get_ffmpeg_bin()
    res = subprocess.run([ffmpeg, "-i", str(audio_path)], capture_output=True, text=True)
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", res.stderr or "")
    if m:
        h, mn, s = int(m.group(1)), int(m.group(2)), float(m.group(3))
        return h * 3600 + mn * 60 + s
    return 0.0


def _synthesize_edge_tts(
    text: str,
    out_mp3: Path,
    voice: Optional[str] = None,
    rate: Optional[str] = None,
    pitch: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Synthesizes neural speech via Microsoft Edge TTS and captures word boundary timestamps."""
    import edge_tts

    selected_voice = voice or os.getenv("EDGE_TTS_VOICE", DEFAULT_EDGE_VOICE)
    selected_rate = rate or os.getenv("EDGE_TTS_RATE", DEFAULT_EDGE_RATE)
    selected_pitch = pitch or os.getenv("EDGE_TTS_PITCH", DEFAULT_EDGE_PITCH)
    words: List[Dict[str, Any]] = []

    async def _run() -> None:
        comm = edge_tts.Communicate(text, selected_voice, rate=selected_rate, pitch=selected_pitch)
        audio_chunks: List[bytes] = []
        async for chunk in comm.stream():
            ctype = chunk.get("type")
            if ctype == "audio":
                audio_chunks.append(chunk["data"])
            elif ctype == "WordBoundary":
                start_s = float(chunk["offset"]) / 10_000_000.0
                dur_s = float(chunk["duration"]) / 10_000_000.0
                words.append({
                    "text": _display_token(chunk["text"]),
                    "start": round(start_s, 3),
                    "end": round(start_s + max(0.08, dur_s), 3),
                })
        out_mp3.write_bytes(b"".join(audio_chunks))

    asyncio.run(_run())
    return words


def synthesize_tts(
    text: str,
    out_wav: Path,
    cache_dir: Optional[Path] = None,
    allow_offline_fallback: Optional[bool] = None,
) -> Tuple[Path, str, List[Dict[str, Any]]]:
    """Synthesizes studio narration to 48kHz stereo WAV. Returns (wav_path, provider_name, word_timings)."""
    if allow_offline_fallback is None:
        allow_offline_fallback = os.getenv("W3_ALLOW_MACOS_SAY", "0") == "1"
    spoken = pronounce_for_tts(text)
    eleven_key = (os.getenv("ELEVENLABS_API_KEY") or "").strip()
    openai_key = (os.getenv("OPENAI_API_KEY") or "").strip()
    primary_voice = os.getenv("EDGE_TTS_VOICE", DEFAULT_EDGE_VOICE)
    fallback_voice = os.getenv("EDGE_TTS_FALLBACK_VOICE", DEFAULT_EDGE_FALLBACK_VOICE)
    edge_rate = os.getenv("EDGE_TTS_RATE", DEFAULT_EDGE_RATE)
    edge_pitch = os.getenv("EDGE_TTS_PITCH", DEFAULT_EDGE_PITCH)

    if cache_dir:
        cache_dir.mkdir(parents=True, exist_ok=True)
        cache_sig = "|".join([
            TTS_CACHE_VERSION,
            "eleven" if eleven_key else ("openai" if openai_key else "edge"),
            os.getenv("ELEVENLABS_VOICE_ID", DEFAULT_ELEVENLABS_VOICE) if eleven_key else (
                os.getenv("OPENAI_TTS_VOICE", "onyx") if openai_key else f"{primary_voice}:{edge_rate}:{edge_pitch}"
            ),
            spoken,
        ])
        digest = hashlib.sha1(cache_sig.encode()).hexdigest()[:14]
        cached = cache_dir / f"{TTS_CACHE_VERSION}-{digest}.wav"
        words_file = cache_dir / f"{TTS_CACHE_VERSION}-{digest}.words.json"
        if cached.exists() and cached.stat().st_size > 1000:
            saved_words = json.loads(words_file.read_text()) if words_file.exists() else []
            return cached, "cache", saved_words
    else:
        cached = out_wav
        words_file = out_wav.with_suffix(".words.json")

    ffmpeg = get_ffmpeg_bin()

    if eleven_key:
        voice_id = (os.getenv("ELEVENLABS_VOICE_ID") or DEFAULT_ELEVENLABS_VOICE).strip()
        resp = requests.post(
            f"{ELEVENLABS_BASE}/text-to-speech/{voice_id}",
            headers={"xi-api-key": eleven_key, "Content-Type": "application/json"},
            json={
                "text": spoken,
                "model_id": os.getenv("ELEVENLABS_MODEL_ID", "eleven_multilingual_v2"),
                "voice_settings": {"stability": 0.50, "similarity_boost": 0.82, "style": 0.30, "use_speaker_boost": True},
            },
            timeout=30,
        )
        if resp.ok:
            mp3_tmp = cached.with_suffix(".mp3")
            mp3_tmp.write_bytes(resp.content)
            subprocess.run(
                [ffmpeg, "-y", "-i", str(mp3_tmp), "-ar", str(SAMPLE_RATE), "-ac", "2", str(cached)],
                check=True, capture_output=True,
            )
            mp3_tmp.unlink(missing_ok=True)
            return cached, "elevenlabs", []
        logger.warning("ElevenLabs TTS failed (%s), falling back", resp.status_code)

    if openai_key:
        resp = requests.post(
            "https://api.openai.com/v1/audio/speech",
            headers={"Authorization": f"Bearer {openai_key}", "Content-Type": "application/json"},
            json={
                "model": "gpt-4o-mini-tts",
                "voice": os.getenv("OPENAI_TTS_VOICE", "onyx"),
                "instructions": "Speak like a composed, authoritative chess broadcast narrator. Crisp diction, natural pauses before checkmate reveals, zero hype.",
                "input": spoken,
                "speed": 1.02,
            },
            timeout=30,
        )
        if resp.ok:
            mp3_tmp = cached.with_suffix(".mp3")
            mp3_tmp.write_bytes(resp.content)
            subprocess.run(
                [ffmpeg, "-y", "-i", str(mp3_tmp), "-ar", str(SAMPLE_RATE), "-ac", "2", str(cached)],
                check=True, capture_output=True,
            )
            mp3_tmp.unlink(missing_ok=True)
            return cached, "openai", []
        logger.warning("OpenAI TTS failed (%s), falling back", resp.status_code)

    # Neural Edge TTS (broadcast narrator + exact word boundaries, zero API key required)
    mp3_tmp = cached.with_suffix(".mp3")
    last_edge_err: Optional[Exception] = None
    for attempt in range(1, 5):
        chosen_voice = primary_voice if attempt <= 2 else fallback_voice
        try:
            words = _synthesize_edge_tts(spoken, mp3_tmp, voice=chosen_voice, rate=edge_rate, pitch=edge_pitch)
            if mp3_tmp.exists() and mp3_tmp.stat().st_size > 500:
                subprocess.run(
                    [ffmpeg, "-y", "-i", str(mp3_tmp), "-ar", str(SAMPLE_RATE), "-ac", "2", str(cached)],
                    check=True, capture_output=True,
                )
                mp3_tmp.unlink(missing_ok=True)
                words_file.write_text(json.dumps(words))
                return cached, "edge_tts", words
        except Exception as exc:
            last_edge_err = exc
            mp3_tmp.unlink(missing_ok=True)
            if attempt < 4:
                import time as _time
                _time.sleep(0.8 * attempt)

    err_name = type(last_edge_err).__name__ if last_edge_err else "EmptyAudio"
    if not allow_offline_fallback:
        raise RuntimeError(
            f"Neural TTS failed after 4 Edge TTS attempts ({err_name}) and offline macOS say fallback is disabled"
        )
    logger.warning(
        "Edge TTS failed after 4 attempts (%s), falling back to uncached macOS say (W3_ALLOW_MACOS_SAY=1)",
        err_name,
    )

    # Zero-dependency macOS `say` offline fallback — write to out_wav, NEVER poison cache_dir
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    aiff_tmp = out_wav.with_suffix(".aiff")
    voice = os.getenv("MACOS_TTS_VOICE", "Daniel (English (UK))")
    rate = os.getenv("MACOS_TTS_RATE", "182")
    try:
        subprocess.run(["say", "-v", voice, "-r", rate, "-o", str(aiff_tmp), clean], check=True, capture_output=True)
    except subprocess.CalledProcessError:
        subprocess.run(["say", "-r", rate, "-o", str(aiff_tmp), clean], check=True, capture_output=True)

    subprocess.run(
        [ffmpeg, "-y", "-i", str(aiff_tmp), "-ar", str(SAMPLE_RATE), "-ac", "2", str(out_wav)],
        check=True, capture_output=True,
    )
    aiff_tmp.unlink(missing_ok=True)
    return out_wav, "macos_say", []


def generate_procedural_beat(duration_s: float, out_wav: Path, bpm: int = 122) -> Path:
    """Generates a stereo 122 BPM dark minimal tech-house instrumental beat with sub-bass, hats, and synth plucks."""
    total_samples = int(math.ceil(duration_s * SAMPLE_RATE))
    beat_s = 60.0 / bpm
    step_s = beat_s / 4.0  # 16th-note grid

    # A-minor dark chord progression (root frequencies in Hz)
    bass_notes = [55.0, 55.0, 65.41, 49.0]  # A1, A1, C2, G1
    pluck_notes = [440.0, 523.25, 659.25, 493.88, 392.0]  # A4, C5, E5, B4, G4

    buf = array.array("h")
    rng_state = 0x12345678

    for i in range(total_samples):
        t = i / SAMPLE_RATE
        step_idx = int(t / step_s)
        step_t = t - (step_idx * step_s)
        bar_idx = (step_idx // 16) % len(bass_notes)
        sixteenth = step_idx % 16

        # 1. Punchy 4-on-the-floor kick on steps 0, 4, 8, 12
        kick = 0.0
        if sixteenth % 4 == 0 and step_t < 0.18:
            pitch_env = 48.0 + 115.0 * math.exp(-step_t * 38.0)
            amp_env = math.exp(-step_t * 16.0)
            kick = 0.55 * amp_env * math.sin(2.0 * math.pi * pitch_env * step_t)

        # 2. Warm rolling sub-bass on off-beats & syncopation
        sub = 0.0
        if sixteenth in (2, 3, 6, 10, 11, 14):
            f_bass = bass_notes[bar_idx]
            env = math.exp(-step_t * 9.0) * min(1.0, step_t / 0.008)
            sub = 0.28 * env * (0.75 * math.sin(2.0 * math.pi * f_bass * t) + 0.25 * math.sin(4.0 * math.pi * f_bass * t))

        # 3. Crisp offbeat hi-hats (deterministic PRNG noise)
        rng_state = (1664525 * rng_state + 1013904223) & 0xFFFFFFFF
        noise = ((rng_state >> 16) / 32768.0) - 1.0
        hat = 0.0
        if sixteenth % 4 == 2 and step_t < 0.06:
            hat = 0.14 * math.exp(-step_t * 55.0) * noise
        elif sixteenth % 2 == 1 and step_t < 0.025:
            hat = 0.05 * math.exp(-step_t * 90.0) * noise

        # 4. Subtle dark atmospheric synth pluck on selected 16ths
        pluck_l = 0.0
        pluck_r = 0.0
        if sixteenth in (0, 6, 12) and step_t < 0.22:
            p_freq = pluck_notes[(step_idx // 3) % len(pluck_notes)]
            p_env = math.exp(-step_t * 12.0) * min(1.0, step_t / 0.005)
            tone = math.sin(2.0 * math.pi * p_freq * t) + 0.3 * math.sin(3.0 * math.pi * p_freq * t)
            pluck_l = 0.10 * p_env * tone
            pluck_r = 0.10 * p_env * math.sin(2.0 * math.pi * (p_freq * 1.003) * t)

        left = max(-0.95, min(0.95, kick + sub + hat * 0.9 + pluck_l))
        right = max(-0.95, min(0.95, kick + sub + hat * 1.1 + pluck_r))
        buf.append(int(left * 32767))
        buf.append(int(right * 32767))

    out_wav.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(buf.tobytes())
    return out_wav


def split_subtitle_cues(
    text: str,
    start_s: float,
    speech_dur_s: float,
    max_words: int = 4,
) -> List[Dict[str, Any]]:
    """Splits a narration line into punchy 2-4 word subtitle cues weighted by character count."""
    words = re.sub(r"\s+", " ", text).strip().split()
    if not words:
        return []
    chunks: List[List[str]] = []
    cur: List[str] = []
    for w in words:
        cur.append(w)
        # Break early on punctuation or max_words
        if len(cur) >= max_words or (len(cur) >= 2 and w.endswith((",", ".", "!", "?", ":", "—"))):
            chunks.append(cur)
            cur = []
    if cur:
        chunks.append(cur)

    weights = [max(3, sum(len(w) for w in c)) for c in chunks]
    total_w = sum(weights)
    cues: List[Dict[str, Any]] = []
    cursor = start_s
    for c, w in zip(chunks, weights):
        dur = speech_dur_s * (w / total_w)
        cues.append({
            "start": round(cursor, 3),
            "end": round(cursor + dur, 3),
            "text": " ".join(c),
        })
        cursor += dur
    return cues


def cues_from_word_timings(
    word_timings: List[Dict[str, Any]],
    offset_s: float,
    max_words: int = 3,
) -> List[Dict[str, Any]]:
    """Groups exact Edge TTS WordBoundary timings into punchy 2-3 word Shorts subtitle cues."""
    if not word_timings:
        return []
    cues: List[Dict[str, Any]] = []
    cur: List[Dict[str, Any]] = []
    for wt in word_timings:
        cur.append({
            "text": wt["text"],
            "start": round(offset_s + wt["start"], 3),
            "end": round(offset_s + wt["end"], 3),
        })
        if len(cur) >= max_words or (len(cur) >= 2 and str(wt["text"]).endswith((",", ".", "!", "?", ":", "—"))):
            cues.append({
                "start": cur[0]["start"],
                "end": cur[-1]["end"],
                "text": " ".join(w["text"] for w in cur),
                "words": cur,
            })
            cur = []
    if cur:
        cues.append({
            "start": cur[0]["start"],
            "end": cur[-1]["end"],
            "text": " ".join(w["text"] for w in cur),
            "words": cur,
        })
    return cues


def generate_chess_sfx(kind: str, out_wav: Path) -> Path:
    """Synthesizes crisp tactile wooden chess move click, clock tick, or checkmate harmonic chime."""
    dur = 0.08 if kind == "tick" else (0.25 if kind == "move" else 0.75)
    n_samples = int(dur * SAMPLE_RATE)
    buf = array.array("h")
    for i in range(n_samples):
        t = i / SAMPLE_RATE
        if kind == "tick":
            # Crisp mechanical blitz-clock tick
            env = math.exp(-t * 85.0) * min(1.0, t / 0.002)
            val = 0.42 * env * (
                0.65 * math.sin(2.0 * math.pi * 2350.0 * t)
                + 0.35 * math.sin(2.0 * math.pi * 1180.0 * t)
            )
        elif kind == "move":
            # Tactile wooden board thud + crisp click
            thud = 0.65 * math.exp(-t * 48.0) * math.sin(2.0 * math.pi * 165.0 * t)
            click = 0.35 * math.exp(-t * 140.0) * math.sin(2.0 * math.pi * 920.0 * t)
            val = thud + click
        else:
            # Checkmate resonant power chord (A4 + E5 + A5)
            env = math.exp(-t * 4.5) * min(1.0, t / 0.008)
            val = 0.32 * env * (
                math.sin(2.0 * math.pi * 440.0 * t)
                + 0.6 * math.sin(2.0 * math.pi * 659.25 * t)
                + 0.4 * math.sin(2.0 * math.pi * 880.0 * t)
            )
        sample = max(-32767, min(32767, int(val * 32767)))
        buf.append(sample)
        buf.append(sample)
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(buf.tobytes())
    return out_wav


def master_audio_track(
    scenes: List[Dict[str, Any]],
    out_m4a: Path,
    cache_dir: Optional[Path] = None,
) -> Dict[str, Any]:
    """Synthesizes voice-over per scene, extends scene durations if needed, mixes with sidechain-ducked beat.

    Returns dict with:
        audio_path: Path to mastered .m4a
        scenes: updated scenes list with exact `duration`, `start`, `end`, and `subtitles`
        total_duration: float
        tts_provider: str
    """
    ffmpeg = get_ffmpeg_bin()
    work_dir = Path(tempfile.mkdtemp(prefix="w3c_audio_"))
    vo_files: List[Tuple[Path, float, float]] = []  # (wav_path, delay_ms, dur_s)
    sfx_files: List[Tuple[Path, float]] = []  # (wav_path, delay_ms)
    subtitles: List[Dict[str, Any]] = []
    tts_provider = "none"

    move_sfx = generate_chess_sfx("move", work_dir / "sfx_move.wav")
    mate_sfx = generate_chess_sfx("mate", work_dir / "sfx_mate.wav")
    tick_sfx = generate_chess_sfx("tick", work_dir / "sfx_tick.wav")

    cursor_s = 0.0
    updated_scenes: List[Dict[str, Any]] = []
    for idx, sc in enumerate(scenes):
        sc_copy = dict(sc)
        narration = (sc_copy.get("narration") or "").strip()
        min_dur = float(sc_copy.get("min_duration", 3.5))
        if sc_copy.get("kind") == "move":
            sfx_files.append((move_sfx, (cursor_s + 0.22) * 1000.0))
        elif sc_copy.get("kind") == "mate":
            sfx_files.append((mate_sfx, (cursor_s + 0.22) * 1000.0))
        elif sc_copy.get("kind") == "countdown":
            for tick_offset in (0.05, 1.05, 2.05):
                sfx_files.append((tick_sfx, (cursor_s + tick_offset) * 1000.0))
        if sc_copy.get("low_time") and sc_copy.get("kind") not in ("cta", "countdown"):
            sfx_files.append((tick_sfx, (cursor_s + 0.05) * 1000.0))

        if narration:
            vo_wav, provider, word_timings = synthesize_tts(narration, work_dir / f"vo_{idx}.wav", cache_dir=cache_dir)
            tts_provider = provider
            vo_dur = probe_duration(vo_wav)
            scene_dur = max(min_dur, VOICE_LEAD + vo_dur + FRAME_TAIL)
            vo_start = cursor_s + VOICE_LEAD
            vo_files.append((vo_wav, vo_start * 1000.0, vo_dur))
            if word_timings:
                subtitles.extend(cues_from_word_timings(word_timings, vo_start))
            else:
                subtitles.extend(split_subtitle_cues(narration, vo_start, vo_dur))
        else:
            scene_dur = min_dur

        sc_copy["start"] = round(cursor_s, 3)
        sc_copy["duration"] = round(scene_dur, 3)
        sc_copy["end"] = round(cursor_s + scene_dur, 3)
        updated_scenes.append(sc_copy)
        cursor_s += scene_dur

    total_duration = round(cursor_s, 3)
    beat_wav = generate_procedural_beat(total_duration + 0.5, work_dir / "beat.wav")

    # Build ffmpeg filter_complex: place voice clips + chess SFX at exact timestamps, sidechain-duck beat, master to -14 LUFS
    cmd = [ffmpeg, "-y", "-i", str(beat_wav)]
    for vf, _, _ in vo_files:
        cmd.extend(["-i", str(vf)])
    sfx_start_idx = 1 + len(vo_files)
    for sf, _ in sfx_files:
        cmd.extend(["-i", str(sf)])

    if vo_files:
        delayed_labels = []
        filter_parts = []
        for idx, (_, delay_ms, _) in enumerate(vo_files, start=1):
            d_int = int(round(delay_ms))
            lbl = f"v{idx}"
            filter_parts.append(f"[{idx}:a]adelay={d_int}|{d_int},apad=whole_dur={total_duration}[{lbl}]")
            delayed_labels.append(f"[{lbl}]")

        if len(delayed_labels) == 1:
            filter_parts.append(f"{delayed_labels[0]}anull[vo_raw]")
        else:
            filter_parts.append(f"{''.join(delayed_labels)}amix=inputs={len(delayed_labels)}:normalize=0[vo_raw]")

        # Broadcast radio vocal chain: chest warmth, mud cut, crisp presence, gentle de-ess,
        # smooth leveling compression, and peak limiter before EBU R128 loudness normalization.
        filter_parts.append(
            "[vo_raw]highpass=f=75,"
            "equalizer=f=185:t=q:w=1.1:g=2.2,"
            "equalizer=f=380:t=q:w=1.5:g=-1.8,"
            "equalizer=f=3000:t=q:w=1.2:g=2.0,"
            "equalizer=f=6800:t=q:w=2.0:g=-2.5,"
            "acompressor=threshold=-20dB:ratio=2.8:attack=8:release=90:makeup=1.5,"
            "alimiter=limit=0.92,volume=1.25[vo_clean]"
        )
        filter_parts.append("[vo_clean]asplit=2[vo_sc][vo_mix]")
        fade_start = max(0.0, total_duration - AUDIO_FADE)
        filter_parts.append(
            f"[0:a]atrim=0:{total_duration},lowpass=f=3200,volume=0.22,afade=t=out:st={fade_start:.2f}:d={AUDIO_FADE}[beat_trim]"
        )
        filter_parts.append(
            "[beat_trim][vo_sc]sidechaincompress=threshold=0.025:ratio=7:attack=12:release=260[beat_ducked]"
        )
        mix_inputs = ["[beat_ducked]", "[vo_mix]"]
        if sfx_files:
            sfx_labels = []
            for s_i, (_, s_delay_ms) in enumerate(sfx_files, start=sfx_start_idx):
                sd_int = int(round(s_delay_ms))
                slbl = f"s{s_i}"
                filter_parts.append(f"[{s_i}:a]adelay={sd_int}|{sd_int},volume=0.65,apad=whole_dur={total_duration}[{slbl}]")
                sfx_labels.append(f"[{slbl}]")
            if len(sfx_labels) == 1:
                filter_parts.append(f"{sfx_labels[0]}anull[sfx_mix]")
            else:
                filter_parts.append(f"{''.join(sfx_labels)}amix=inputs={len(sfx_labels)}:normalize=0[sfx_mix]")
            mix_inputs.append("[sfx_mix]")
        filter_parts.append(
            f"{''.join(mix_inputs)}amix=inputs={len(mix_inputs)}:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[outa]"
        )
        filter_complex = ";".join(filter_parts)
    else:
        fade_start = max(0.0, total_duration - AUDIO_FADE)
        filter_complex = (
            f"[0:a]atrim=0:{total_duration},volume=0.55,afade=t=out:st={fade_start:.2f}:d={AUDIO_FADE},"
            "loudnorm=I=-14:TP=-1.5:LRA=11[outa]"
        )

    out_m4a.parent.mkdir(parents=True, exist_ok=True)
    cmd.extend([
        "-filter_complex", filter_complex,
        "-map", "[outa]",
        "-c:a", "aac", "-b:a", "192k", "-ar", str(SAMPLE_RATE), "-ac", "2",
        "-t", f"{total_duration:.3f}",
        str(out_m4a),
    ])
    try:
        subprocess.run(cmd, check=True, capture_output=True)
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)

    return {
        "audio_path": out_m4a,
        "scenes": updated_scenes,
        "subtitles": subtitles,
        "total_duration": total_duration,
        "tts_provider": tts_provider,
    }
