"""The two short greetings (just a hello and the name) the welcome plays when the learner taps "Hear Tali" / "Hear Tala": bundled in the app
(assets/audio/), so the choice of coach can be heard with no connection and before any lesson audio is hosted.
Same voices as the lessons (`COMPANIONS` in src/features/companion/lib/companions.ts).

  .venv/bin/python coach-samples.py
"""
from pathlib import Path

from kokoro_onnx import Kokoro

from generate import DEFAULT_SPEED, HERE, speak, to_m4a

SAMPLES = {
    'tali': ('am_puck', "Hey there! I'm Tali! So excited to meet you!"),
    'tala': ('af_heart', "Hey there! I'm Tala! So excited to meet you!"),
}
# Livelier than the lessons: a touch faster, since Kokoro has no emotion control (the energy comes from short, excited sentences).
SPEED = 1.2
OUT = HERE.parent.parent / 'assets' / 'audio'

kokoro = Kokoro(str(HERE / 'models' / 'kokoro-v1.0.onnx'), str(HERE / 'models' / 'voices-v1.0.bin'))
for name, (voice, text) in SAMPLES.items():
    target = OUT / f'coach-{name}.m4a'
    to_m4a(speak(kokoro, text, voice, SPEED), target)
    print(target, target.stat().st_size // 1024, 'KB')
