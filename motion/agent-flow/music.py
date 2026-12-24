# Original soft ambient bed, synthesised from scratch (no samples, no licensing issues).
# python3 music.py  ->  out/music.wav
import json, wave
import numpy as np

SR = 44100
total = sum(s['dur'] for s in json.load(open('script.json'))['scenes'])
N = int(total * SR)
mix = np.zeros((N, 2))
rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def add(start, sig, pan=0.0, gain=1.0):
    a = int(start * SR)
    if a >= N: return
    sig = sig[:N - a] * gain
    mix[a:a + len(sig), 0] += sig * np.cos((pan + 1) * np.pi / 4)
    mix[a:a + len(sig), 1] += sig * np.sin((pan + 1) * np.pi / 4)

def pad(midi, dur):
    t = np.arange(int(dur * SR)) / SR
    f = hz(midi)
    s = sum(np.sin(2 * np.pi * f * d * t) for d in (1, 1.003, 0.997)) / 3 + 0.18 * np.sin(2 * np.pi * 2 * f * t)
    env = np.minimum(1, t / 2.2) * np.minimum(1, (dur - t) / 2.2)
    return s * env

def bell(midi, dur=2.6):
    t = np.arange(int(dur * SR)) / SR
    f = hz(midi)
    s = np.sin(2 * np.pi * f * t + 0.8 * np.exp(-4 * t) * np.sin(2 * np.pi * 2 * f * t))
    return s * np.exp(-2.2 * t) * np.minimum(1, t / 0.012)

# Cmaj9 - Am9 - Fmaj9 - G6, 8 seconds each
chords = [([48, 55, 64, 71, 74], [72, 76, 79, 83]), ([45, 52, 60, 67, 71], [69, 72, 76, 79]),
          ([41, 48, 57, 64, 67], [69, 72, 77, 81]), ([43, 50, 59, 64, 69], [71, 74, 76, 79])]
BAR = 8.0
for k in range(int(np.ceil(total / BAR))):
    notes, top = chords[k % 4]
    t0 = k * BAR
    for i, m in enumerate(notes):
        add(t0, pad(m, BAR + 2.0), pan=(i - 2) * 0.3, gain=0.16 if i else 0.22)
    for j, step in enumerate([0, 1.5, 3.0, 4.0, 5.5, 6.5]):
        add(t0 + step, bell(top[(j * 3 + k) % 4]), pan=rng.uniform(-0.6, 0.6), gain=0.085)

# simple stereo echo for space
wet = mix.copy()
for delay, g, swap in [(0.31, 0.32, True), (0.53, 0.22, False), (0.83, 0.14, True)]:
    d = int(delay * SR)
    wet[d:] += (mix[:-d, ::-1] if swap else mix[:-d]) * g

fade = np.minimum(1, np.arange(N) / (2.0 * SR)) * np.minimum(1, (N - np.arange(N)) / (3.5 * SR))
wet *= fade[:, None]
wet *= 0.7 / np.abs(wet).max()
with wave.open('out/music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((wet * 32767).astype('<i2').tobytes())
print('music', round(total, 1), 's')
