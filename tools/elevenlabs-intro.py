#!/usr/bin/env python3
"""Generate the approved DIOBLO narration for internal testing, never at runtime.

Uses Python's standard library, plus ffprobe to enforce seven-second shot slots.
No credentials are written to output, embedded in URLs, or included in errors.
"""
import argparse
import datetime
import hashlib
import json
import math
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
API = 'https://api.elevenlabs.io'
MODEL = 'eleven_multilingual_v2'
FORMAT = 'mp3_44100_128'
MAX_CLIP_SECONDS = 6.65
TEXTS = [
    'Di bawah Kraton, pusaka menjaga batas antara manusia dan roh.',
    'Namun sesuatu telah meracuni kekuatannya. Kini, yang tersegel mulai terbangun.',
    'Dari lorong tanpa fajar, mereka memanggil nama orang hidup.',
    'Seorang pahlawan melangkah sendiri. Dari balik gerbang, pusaka itu memanggil.',
    'Turunlah ke Loka Kadhaton. Bawa keberanianmu. Di sini, kematian adalah akhir.',
]
TOTAL_CHARACTERS = sum(map(len, TEXTS))


class PipelineError(Exception):
    pass


def read_key(env_file=None):
    key = os.environ.get('ELEVENLABS_API_KEY', '').strip()
    if not key and env_file:
        # Parse only this specific assignment. Never execute or import dotenv files.
        try:
            for line in Path(env_file).expanduser().read_text().splitlines():
                match = re.match(r'^\s*(?:export\s+)?ELEVENLABS_API_KEY\s*=\s*(.*?)\s*$', line)
                if match:
                    key = match.group(1).strip().strip('\"\'')
        except OSError:
            raise PipelineError('Cannot read the specified local environment file.') from None
    if not key:
        raise PipelineError('ELEVENLABS_API_KEY is not configured. Set it locally; do not paste it into chat or commit it.')
    if '\n' in key or '\r' in key:
        raise PipelineError('The configured API key contains an invalid newline.')
    return key


def api_request(key, path, data=None):
    body = json.dumps(data, ensure_ascii=False).encode('utf-8') if data is not None else None
    request = urllib.request.Request(API + path, data=body, headers={
        'xi-api-key': key,
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg' if data is not None else 'application/json',
        'User-Agent': 'DIOBLO-internal-narration/1',
    })
    try:
        with urllib.request.urlopen(request, timeout=90) as response:
            if data is not None:
                content_type = response.headers.get('Content-Type', '').split(';')[0]
                if content_type not in ('audio/mpeg', 'audio/mp3', 'application/octet-stream'):
                    raise PipelineError('The speech endpoint did not return audio. No file was accepted.')
                return response.read()
            return json.load(response)
    except urllib.error.HTTPError as err:
        # API response bodies can contain account information; do not print them.
        hints = {401: 'Check the API key.', 403: 'Check key scopes and voice/model access.',
                 402: 'Insufficient credits or plan access.', 422: 'The service rejected the generation parameters.',
                 429: 'Rate or quota limit reached. No automatic retry was made.'}
        raise PipelineError('ElevenLabs HTTP ' + str(err.code) + '. ' + hints.get(err.code, 'No automatic retry was made.')) from None
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError):
        raise PipelineError('ElevenLabs connection or response failed. No automatic retry was made.') from None


def subscription_summary(subscription):
    used = subscription.get('character_count')
    limit = subscription.get('character_limit')
    if not isinstance(used, int) or isinstance(used, bool) or not isinstance(limit, int) or isinstance(limit, bool):
        raise PipelineError('Cannot verify the account credit allowance; generation is blocked.')
    if used < 0 or limit < 0:
        raise PipelineError('Invalid account credit allowance; generation is blocked.')
    return {'tier': subscription.get('tier', 'unknown'), 'remaining_credits': max(0, limit-used),
            'script_characters': TOTAL_CHARACTERS}


def check_quota(key, count):
    summary = subscription_summary(api_request(key, '/v1/user/subscription'))
    if summary['tier'] != 'free':
        raise PipelineError('This helper is scoped to the approved Free-plan internal test. The account is not on Free; review that change before generating.')
    if summary['remaining_credits'] < count:
        raise PipelineError('Not enough included credits for the requested clips. This helper will not use overage or upgrade the account.')
    return summary


def voice_summary(voice):
    labels = voice.get('labels') or {}
    return {'voice_id': voice.get('voice_id'), 'name': voice.get('name'),
            'gender': labels.get('gender'), 'age': labels.get('age'),
            'accent': labels.get('accent'), 'language': labels.get('language'),
            'category': voice.get('category')}


def duration(path):
    result = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                             '-of', 'default=noprint_wrappers=1:nokey=1', str(path)],
                            capture_output=True, text=True, timeout=20)
    try:
        value = float(result.stdout.strip())
    except ValueError:
        raise PipelineError('ffprobe could not decode the generated audio.') from None
    if result.returncode or not math.isfinite(value) or value <= 0:
        raise PipelineError('The generated audio has an invalid duration.')
    return value


def generate(args, key):
    if not args.confirm_internal_test:
        raise PipelineError('Generation consumes credits. Use --confirm-internal-test after selecting the voice.')
    if not args.voice_id or not re.fullmatch(r'[A-Za-z0-9_-]{1,100}', args.voice_id):
        raise PipelineError('Specify a valid --voice-id from the read-only voices command.')
    if not shutil.which('ffprobe'):
        raise PipelineError('ffprobe is required to validate narration length before accepting files.')
    out = ROOT / 'assets' / 'cinematic' / 'narration'
    selected = [args.shot] if args.shot else list(range(1, 6))
    names = ['01.mp3', '02.mp3', '03.mp3', '04-pahlawan-imam.mp3', '05.mp3']
    targets = [out / names[number-1] for number in selected]
    if not args.replace and any(path.exists() for path in targets):
        raise PipelineError('A target clip already exists. Review it before using --replace; no credits were consumed.')
    quota = check_quota(key, sum(len(TEXTS[i-1]) for i in selected))
    voice = api_request(key, '/v1/voices/' + urllib.parse.quote(args.voice_id, safe=''))
    if voice.get('category') not in ('premade', 'generated', 'default'):
        raise PipelineError('Select a premade or originally designed synthetic voice; this prototype does not use voice clones.')
    tiers = voice.get('available_for_tiers') or []
    if tiers and 'free' not in tiers:
        raise PipelineError('This voice is not available on the Free plan.')
    sharing = voice.get('sharing') or {}
    if sharing.get('free_users_allowed') is False:
        raise PipelineError('This voice disallows Free-plan use.')
    if sharing.get('rate') not in (None, 0, 0.0, '0'):
        raise PipelineError('This voice has a custom rate; select a standard-rate voice for this bounded test.')
    out.mkdir(parents=True, exist_ok=True)
    metadata_path = out / 'metadata.json'
    metadata = {'schema': 1, 'provider': 'ElevenLabs', 'model': MODEL,
                'voice_id': args.voice_id, 'language': 'id', 'use': 'internal-noncommercial-test',
                'plan_at_generation': quota['tier'], 'commercial_license': False,
                'pronunciation_reviewed': False, 'clips': {}}
    if metadata_path.exists():
        previous = json.loads(metadata_path.read_text())
        if previous.get('voice_id') != args.voice_id or previous.get('model') != MODEL:
            if args.shot:
                raise PipelineError('Cannot mix narration voices/models. Generate a complete replacement set instead.')
        else:
            metadata['clips'] = previous.get('clips', {})
    for number, target in zip(selected, targets):
        # Check again before every paid-in-credits request. Never fall back to overage.
        check_quota(key, len(TEXTS[number-1]))
        data = api_request(key, '/v1/text-to-speech/' + args.voice_id + '?output_format=' + FORMAT, {
            'text': TEXTS[number-1], 'model_id': MODEL,
            # multilingual_v2 does not support language_code; Indonesian text selects it.
            'voice_settings': {'stability': 0.7, 'similarity_boost': 0.75, 'style': 0.15,
                               'use_speaker_boost': True, 'speed': args.speed},
            'seed': 3500 + number,
        })
        with tempfile.NamedTemporaryFile(suffix='.mp3', dir=out, delete=False) as temp:
            temp.write(data)
            temporary = Path(temp.name)
        try:
            seconds = duration(temporary)
            if seconds > MAX_CLIP_SECONDS:
                review = out / '_review'
                review.mkdir(exist_ok=True)
                review_file = review / f'{number:02}-{datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")}.mp3'
                temporary.replace(review_file)
                raise PipelineError(f'Clip {number:02} is {seconds:.2f}s, exceeding {MAX_CLIP_SECONDS}s. Saved under _review; listen and adjust speed before regenerating. Generation stopped to conserve credits.')
            temporary.replace(target)
            metadata['clips'][f'{number:02}'] = {'file': target.name, 'text': TEXTS[number-1],
                'duration_seconds': round(seconds, 3), 'sha256': hashlib.sha256(data).hexdigest(),
                'speed': args.speed, 'generated_at': datetime.datetime.now(datetime.timezone.utc).isoformat()}
            metadata['complete'] = all((out / names[i-1]).exists() and f'{i:02}' in metadata['clips'] for i in range(1, 6))
            temp_metadata = out / 'metadata.json.tmp'
            temp_metadata.write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + '\n')
            temp_metadata.replace(metadata_path)
            print(f'Accepted {target.name}: {seconds:.2f}s')
        finally:
            temporary.unlink(missing_ok=True)
    print('Narration files generated for internal testing. Pronunciation review is still required; not licensed for commercial release.')


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['dry-run', 'check', 'voices', 'generate'])
    parser.add_argument('--env-file', help='Optional local secret file; reads only ELEVENLABS_API_KEY.')
    parser.add_argument('--voice-id', default=os.environ.get('ELEVENLABS_VOICE_ID'))
    parser.add_argument('--confirm-internal-test', action='store_true')
    parser.add_argument('--shot', type=int, choices=range(1, 6), help='Regenerate only a selected shot.')
    parser.add_argument('--replace', action='store_true', help='Explicitly replace selected existing narration files.')
    parser.add_argument('--speed', type=float, default=0.95, help='Narration speed, 0.7 to 1.2 (default 0.95).')
    args = parser.parse_args(argv)
    if not 0.7 <= args.speed <= 1.2:
        raise PipelineError('Speed must be between 0.7 and 1.2.')
    if args.command == 'dry-run':
        print(json.dumps({'model': MODEL, 'format': FORMAT, 'script_characters': TOTAL_CHARACTERS,
                          'max_clip_seconds': MAX_CLIP_SECONDS,
                          'clips': [{'file': f'{i:02}.mp3', 'text': text, 'characters': len(text)}
                                    for i, text in enumerate(TEXTS, 1)]}, ensure_ascii=False, indent=2))
        return
    key = read_key(args.env_file)
    if args.command == 'check':
        print(json.dumps(subscription_summary(api_request(key, '/v1/user/subscription'))))
    elif args.command == 'voices':
        voices = api_request(key, '/v2/voices?' + urllib.parse.urlencode({'gender': 'male', 'page_size': 100}))
        print(json.dumps({'voices': [voice_summary(v) for v in voices.get('voices', [])],
                          'has_more': bool(voices.get('has_more'))}, ensure_ascii=False, indent=2))
    else:
        generate(args, key)


if __name__ == '__main__':
    try:
        main()
    except (PipelineError, OSError, subprocess.SubprocessError, ValueError) as error:
        # No traceback: request objects or secret configuration must not leak.
        message = str(error) if isinstance(error, PipelineError) else 'Local narration processing failed; inspect inputs and permissions.'
        print('Error: ' + message, file=sys.stderr)
        sys.exit(1)
