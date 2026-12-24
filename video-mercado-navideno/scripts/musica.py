"""
Banda sonora original sintetizada para el vídeo del Mercado Navideño.
Arreglos propios de villancicos tradicionales de dominio público:
  - Intro original (arpegios de celesta)
  - "Jingle Bells" (J. L. Pierpont, 1857)
  - "Deck the Halls" (tradicional galés)
  - "We Wish You a Merry Christmas" (tradicional inglés)
  - Final: "Jingle Bells" (reprise)
Duración: 180 s exactos. Salida: public/musica.wav

Uso:  python3 scripts/musica.py
"""
import numpy as np
from scipy.signal import butter, lfilter, fftconvolve
import wave, re, os

SR = 44100
TOTAL = 180.0
rng = np.random.default_rng(7)
L = np.zeros(int(SR * (TOTAL + 4)))
R = np.zeros_like(L)

NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(name):
    m = re.match(r'([A-G])([#b]?)(-?\d)', name)
    n = NOTE[m.group(1)] + (1 if m.group(2) == '#' else -1 if m.group(2) == 'b' else 0)
    return 12 * (int(m.group(3)) + 1) + n


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def add(sig, t0, pan=0.0, gain=1.0):
    i = int(t0 * SR)
    if i >= len(L):
        return
    sig = sig[: len(L) - i]
    lg = np.cos((pan + 1) * np.pi / 4) * gain
    rg = np.sin((pan + 1) * np.pi / 4) * gain
    L[i:i + len(sig)] += sig * lg
    R[i:i + len(sig)] += sig * rg


def tvec(sec):
    return np.arange(int(sec * SR)) / SR


def attack(t, a=0.003):
    return np.clip(t / a, 0, 1)


# ---------------- Instrumentos ----------------

def celesta(f, dur, vel=1.0):
    t = tvec(max(dur, 0.2) + 2.2)
    parts = [(1, 1.0, 1.5), (2, 0.32, 0.7), (3, 0.12, 0.4), (4.07, 0.07, 0.25), (6.2, 0.03, 0.12)]
    s = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / tau) for k, a, tau in parts)
    rel = np.where(t > dur + 0.25, np.exp(-(t - dur - 0.25) / 0.5), 1.0)
    return s * attack(t) * rel * vel * 0.30


def glock(f, dur, vel=1.0):
    t = tvec(2.0)
    parts = [(1, 1.0, 1.1), (2.76, 0.22, 0.35), (5.40, 0.09, 0.18), (8.93, 0.04, 0.08)]
    s = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / tau) for k, a, tau in parts)
    return s * attack(t, 0.001) * vel * 0.18


def musicbox(f, dur, vel=1.0):
    t = tvec(1.8)
    parts = [(1, 1.0, 0.9), (3.0, 0.18, 0.25), (5.03, 0.08, 0.1), (2.0, 0.15, 0.4)]
    s = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / tau) for k, a, tau in parts)
    return s * attack(t, 0.001) * vel * 0.22


def bass(f, dur, vel=1.0):
    t = tvec(dur + 0.15)
    s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
    env = attack(t, 0.006) * np.exp(-t / 0.55)
    env *= np.where(t > dur, np.exp(-(t - dur) / 0.04), 1.0)
    return s * env * vel * 0.32


def epiano(freqs, dur, vel=1.0):
    t = tvec(dur + 0.6)
    s = np.zeros_like(t)
    for f in freqs:
        s += (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) * np.exp(-t / 0.3)
              + 0.05 * np.sin(2 * np.pi * f * 7 * t) * np.exp(-t / 0.04))
    env = attack(t, 0.004) * np.exp(-t / 0.7)
    env *= np.where(t > dur, np.exp(-(t - dur) / 0.12), 1.0)
    return s * env * vel * 0.07


_lp_pad = butter(2, 1500 / (SR / 2), 'low')


def pad(freqs, dur, vel=1.0, seed=0):
    t = tvec(dur + 1.2)
    r = np.random.default_rng(seed)
    s = np.zeros_like(t)
    for f in freqs:
        for det in (-0.004, 0.0, 0.0045):
            ph = r.uniform(0, 2 * np.pi)
            ff = f * (1 + det)
            for k in range(1, 9):
                s += np.sin(2 * np.pi * ff * k * t + ph * k) / k
    s = lfilter(*_lp_pad, s)
    env = np.clip(t / 0.8, 0, 1) * np.where(t > dur, np.exp(-(t - dur) / 0.45), 1.0)
    return s * env * vel * 0.010


_bp_bell = butter(2, [5500 / (SR / 2), 13000 / (SR / 2)], 'band')


def sleigh(vel=1.0):
    t = tvec(0.3)
    s = np.zeros_like(t)
    for _ in range(7):
        off = int(rng.uniform(0, 0.025) * SR)
        n = rng.standard_normal(len(t) - off) * np.exp(-np.arange(len(t) - off) / SR / rng.uniform(0.03, 0.07))
        s[off:] += n
    s = lfilter(*_bp_bell, s)
    return s * vel * 0.05


def kick(vel=1.0):
    t = tvec(0.35)
    f = 45 + 70 * np.exp(-t / 0.03)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t / 0.13) * attack(t, 0.002) * vel * 0.35


_bp_brush = butter(2, [400 / (SR / 2), 5000 / (SR / 2)], 'band')


def brush(vel=1.0):
    t = tvec(0.25)
    n = lfilter(*_bp_brush, rng.standard_normal(len(t)))
    return n * np.exp(-t / 0.07) * attack(t, 0.004) * vel * 0.10


def triangle(vel=1.0):
    t = tvec(2.5)
    s = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / tau) for f, a, tau in [(2650, 1, 1.0), (7120, 0.4, 0.5), (9800, 0.2, 0.3)])
    return s * attack(t, 0.001) * vel * 0.05


_hp = butter(2, 800 / (SR / 2), 'high')


def riser(sec, vel=1.0):
    t = tvec(sec)
    n = lfilter(*_hp, rng.standard_normal(len(t)))
    shimmer = sum(np.sin(2 * np.pi * (f0 * (1 + t / sec)) * t) for f0 in (1046.5, 1318.5, 1568))
    env = (t / sec) ** 2.2
    return (n * 0.05 + shimmer * 0.03) * env * vel


# ---------------- Utilidades musicales ----------------

CH = {'': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'm7': [0, 3, 7, 10], 'maj7': [0, 4, 7, 11],
      'sus4': [0, 5, 7], '6': [0, 4, 7, 9]}


def chord(sym, octave=3):
    m = re.match(r'([A-G][#b]?)(.*)', sym)
    root = midi(m.group(1) + str(octave))
    return root, [root + i for i in CH[m.group(2)]]


def voicing(sym):
    """voicing cerrado alrededor de G3-E4"""
    root, notes = chord(sym, 3)
    out = []
    for n in notes:
        while n < midi('F3'):
            n += 12
        while n > midi('E4'):
            n -= 12
        out.append(n)
    return sorted(out)


def parse_mel(s):
    """'E4:1 R:0.5 G4:1.5' -> [(beat, dur, midi|None)]"""
    out, b = [], 0.0
    for tok in s.split():
        n, d = tok.split(':')
        d = float(d)
        out.append((b, d, None if n == 'R' else midi(n)))
        b += d
    return out, b


SCALE = [0, 2, 4, 5, 7, 9, 11]


def third_below(m):
    """tercera diatónica inferior en Do mayor"""
    pc, octv = m % 12, m // 12
    if pc not in SCALE:
        return m - 3
    i = SCALE.index(pc) - 2
    return octv * 12 + SCALE[i % 7] - (12 if i < 0 else 0)


def play_mel(mel, t0, spb, inst, vel=1.0, transpose=0, pan=0.0, gain=1.0, harm=False):
    for b, d, m in mel:
        if m is None:
            continue
        if harm:
            m = third_below(m)
        add(inst(hz(m + transpose), d * spb, vel), t0 + b * spb, pan, gain)


# ======================================================================
# S0  INTRO  0–16 s  (120 bpm, 8 compases)
# ======================================================================
spb = 0.5
t0 = 0.0
intro_ch = ['C', 'Am', 'F', 'G', 'C', 'Am', 'Dm7', 'G7']
for bar, sym in enumerate(intro_ch):
    tb = t0 + bar * 4 * spb
    v = voicing(sym)
    add(pad([hz(n) for n in v], 4 * spb, 0.6 + 0.05 * bar, seed=bar), tb, 0, 1.0)
    root, _ = chord(sym, 2)
    if bar >= 2:
        add(bass(hz(root), 3.5 * spb, 0.6), tb, 0)
    # arpegio de celesta en corcheas
    tones = [n + 12 for n in v]
    patt = [tones[0], tones[1], tones[2], tones[0] + 12, tones[1] + 12, tones[0] + 12, tones[2], tones[1]]
    for i, n in enumerate(patt):
        vel = 0.45 + 0.4 * (bar / 7) + (0.12 if i % 2 == 0 else 0)
        add(celesta(hz(n), spb * 0.5, vel), tb + i * spb / 2, 0.15 * np.sin(i), 0.9)
# carrerilla de glockenspiel y riser hacia Jingle Bells
run = ['C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6']
for i, n in enumerate(run):
    add(glock(hz(midi(n)), 0.2, 0.8), 15.0 + i * 0.125, -0.3)
add(riser(2.0, 0.8), 14.0)
add(triangle(1.0), 16.0, 0.4)

# ======================================================================
# Bloque Jingle Bells (estribillo, 16 compases)
# ======================================================================
JB = parse_mel(
    'E4:1 E4:1 E4:2  E4:1 E4:1 E4:2  E4:1 G4:1 C4:1.5 D4:0.5  E4:4 '
    'F4:1 F4:1 F4:1.5 F4:0.5  F4:1 E4:1 E4:1 E4:0.5 E4:0.5  E4:1 D4:1 D4:1 E4:1  D4:2 G4:2 '
    'E4:1 E4:1 E4:2  E4:1 E4:1 E4:2  E4:1 G4:1 C4:1.5 D4:0.5  E4:4 '
    'F4:1 F4:1 F4:1.5 F4:0.5  F4:1 E4:1 E4:1 E4:0.5 E4:0.5  G4:1 G4:1 F4:1 D4:1  C4:4')[0]
JB_CH = ['C', 'C', 'C', 'C', 'F', 'C', 'D7', 'G7', 'C', 'C', 'C', 'C', 'F', 'C', 'G7', 'C']


def jingle_block(t0, spb, big=False, final=False):
    play_mel(JB, t0, spb, celesta, 1.0, 12, 0, 1.1)
    play_mel(JB, t0, spb, glock, 0.55 if big else 0.35, 24, -0.35)
    if big:
        play_mel(JB, t0, spb, musicbox, 0.5, 12, 0.35)
    for bar, sym in enumerate(JB_CH):
        tb = t0 + bar * 4 * spb
        root, _ = chord(sym, 2)
        fifth = root + 7 if root + 7 <= midi('G2') else root - 5
        last = final and bar == 15
        if last:
            add(bass(hz(root), 4 * spb, 0.9), tb)
            add(pad([hz(n) for n in voicing(sym)], 4 * spb, 0.9, seed=99), tb)
            add(epiano([hz(n) for n in voicing(sym)], 4 * spb, 1.0), tb)
            add(kick(1.0), tb)
            add(triangle(1.2), tb, 0.3)
            for i, n in enumerate(['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7']):
                add(glock(hz(midi(n)), 0.3, 0.7), tb + 0.4 + i * 0.07, -0.2 + 0.07 * i)
            continue
        for beat in range(4):
            tt = tb + beat * spb
            add(bass(hz(root if beat % 2 == 0 else fifth), 0.9 * spb, 0.85), tt)
            if beat % 2 == 1:
                add(epiano([hz(n) for n in voicing(sym)], 0.45 * spb, 0.9), tt, 0.1)
                add(brush(0.8 if big else 0.6), tt, 0.1)
            else:
                add(kick(0.8 if big else 0.6), tt)
            # cascabeles en corcheas
            add(sleigh(1.0 if beat % 2 == 1 else 0.7), tt, 0.45)
            add(sleigh(0.45), tt + spb / 2, 0.45)
        if big:
            add(pad([hz(n) for n in voicing(sym)], 4 * spb, 0.5, seed=bar + 40), tb)


jingle_block(16.0, 0.5)  # 16 → 48 s

# ======================================================================
# S2  DECK THE HALLS  48–112 s (2 pasadas de 16 compases)
# ======================================================================
A = 'G4:1.5 F4:0.5 E4:1 D4:1  C4:1 D4:1 E4:1 C4:1  D4:0.5 E4:0.5 F4:0.5 D4:0.5 E4:1.5 D4:0.5  C4:1 B3:1 C4:2 '
B = 'D4:1.5 E4:0.5 F4:1 D4:1  E4:1.5 F4:0.5 G4:1 D4:1  E4:0.5 F#4:0.5 G4:1 A4:0.5 B4:0.5 C5:1  B4:1 A4:1 G4:2 '
C = 'G4:1.5 F4:0.5 E4:1 D4:1  C4:1 D4:1 E4:1 C4:1  A4:0.5 A4:0.5 A4:0.5 A4:0.5 G4:1.5 F4:0.5  E4:1 D4:1 C4:2 '
DECK = parse_mel(A + A + B + C)[0]
cA = [['C'] * 4, ['F', 'F', 'C', 'C'], ['G7', 'G7', 'C', 'C'], ['C', 'G7', 'C', 'C']]
cB = [['Dm', 'Dm', 'G7', 'G7'], ['C', 'C', 'G', 'G'], ['Am', 'D7', 'G', 'Am'], ['D7', 'D7', 'G', 'G']]
cC = [['C'] * 4, ['F', 'F', 'C', 'C'], ['F', 'F', 'C', 'G7'], ['C', 'G7', 'C', 'C']]
DECK_CH = cA + cA + cB + cC


def deck_block(t0, spb, big):
    play_mel(DECK, t0, spb, celesta, 1.0, 12, 0, 1.1)
    if big:
        play_mel(DECK, t0, spb, glock, 0.5, 24, -0.35)
        # segunda voz a una tercera baja (diatónica aprox.)
        play_mel(DECK, t0, spb, musicbox, 0.45, 12, 0.35, harm=True)
    for bar, beats in enumerate(DECK_CH):
        tb = t0 + bar * 4 * spb
        for beat, sym in enumerate(beats):
            tt = tb + beat * spb
            root, _ = chord(sym, 2)
            add(bass(hz(root if beat % 2 == 0 else root + 7 if root + 7 <= midi('A2') else root - 5), 0.9 * spb, 0.8), tt)
            if beat in (1, 3):
                add(epiano([hz(n) for n in voicing(sym)], 0.5 * spb, 0.85 if big else 0.7), tt, -0.1)
            add(sleigh(0.8 if beat % 2 else 0.5), tt, 0.45)
            if big:
                add(sleigh(0.35), tt + spb / 2, 0.45)
                if beat % 2 == 0:
                    add(kick(0.55), tt)
                else:
                    add(brush(0.6), tt, 0.1)
        add(pad([hz(n) for n in voicing(beats[0])], 4 * spb, 0.55 if big else 0.4, seed=200 + bar), tb)


deck_block(48.0, 0.5, False)
add(triangle(1.0), 80.0, -0.3)
deck_block(80.0, 0.5, True)

# ======================================================================
# S3  WE WISH YOU A MERRY CHRISTMAS  112–148 s (3/4, negra = 150)
# ======================================================================
spb3 = 0.4
bar3 = 3 * spb3
t3 = 112.0
WW = parse_mel(
    'C5:1 C5:0.5 D5:0.5 C5:0.5 B4:0.5  A4:1 A4:1 A4:1  D5:1 D5:0.5 E5:0.5 D5:0.5 C5:0.5  B4:1 G4:1 G4:1 '
    'E5:1 E5:0.5 F5:0.5 E5:0.5 D5:0.5  C5:1 A4:1 G4:0.5 G4:0.5  A4:1 D5:1 B4:1  C5:2')[0]
WW_CH = ['C', 'F', 'D7', 'G', 'C', 'F', ['D7', 'G7', 'G7'], 'C']

add(triangle(1.0), t3, 0.3)
# 2 compases de introducción (vals)
for bar in range(2):
    tb = t3 + bar * bar3
    add(bass(hz(midi('C2')), spb3, 0.8), tb)
    for b in (1, 2):
        add(epiano([hz(n) for n in voicing('C')], 0.6 * spb3, 0.8), tb + b * spb3, 0.1)
        add(sleigh(0.7), tb + b * spb3, 0.45)
for verse in range(3):
    vs = t3 + (2 + verse * 8) * bar3
    # anacrusa (G4) en el último pulso del compás anterior
    inst_main = [celesta, musicbox, celesta][verse]
    add(inst_main(hz(midi('G4')), spb3, 0.9), vs - spb3, 0)
    play_mel(WW, vs, spb3, inst_main, 1.0, 0, 0, 1.15)
    if verse >= 1:
        play_mel(WW, vs, spb3, glock, 0.45, 12, -0.35)
    if verse == 2:
        play_mel(WW, vs, spb3, musicbox, 0.4, -12, 0.35)
    for bar, sym in enumerate(WW_CH):
        tb = vs + bar * bar3
        syms = sym if isinstance(sym, list) else [sym] * 3
        root, _ = chord(syms[0], 2)
        add(bass(hz(root), 0.95 * spb3, 0.85), tb)
        if verse >= 1:
            add(kick(0.5), tb)
        for b in (1, 2):
            add(epiano([hz(n) for n in voicing(syms[b])], 0.6 * spb3, 0.85), tb + b * spb3, 0.1)
            add(sleigh(0.75 if b == 1 else 0.55), tb + b * spb3, 0.45)
        add(sleigh(0.4), tb, 0.45)
        if verse == 2:
            add(pad([hz(n) for n in voicing(syms[0])], bar3, 0.5, seed=300 + bar), tb)
# 4 compases puente (F – Dm – G – G7) hacia el final
br = t3 + 26 * bar3
for i, sym in enumerate(['F', 'Dm', 'Gsus4', 'G7']):
    tb = br + i * bar3
    root, _ = chord(sym, 2)
    add(bass(hz(root), bar3 * 0.95, 0.8), tb)
    add(pad([hz(n) for n in voicing(sym)], bar3, 0.7, seed=400 + i), tb)
    for b in range(3):
        add(celesta(hz(voicing(sym)[b % len(voicing(sym))] + 12), spb3, 0.6), tb + b * spb3, 0.2)
add(riser(2.4, 0.9), 148.0 - 2.4)

# ======================================================================
# S4  FINAL — Jingle Bells (reprise) 148–180 s
# ======================================================================
add(triangle(1.2), 148.0, 0.3)
jingle_block(148.0, 0.5, big=True, final=True)

# ---------------- Mezcla, reverb y máster ----------------
n = int(SR * TOTAL)
L, R = L[: n + SR * 3], R[: n + SR * 3]
ir_t = tvec(2.4)
irL = rng.standard_normal(len(ir_t)) * np.exp(-ir_t / 0.55)
irR = rng.standard_normal(len(ir_t)) * np.exp(-ir_t / 0.55)
lp = butter(1, 6000 / (SR / 2), 'low')
irL, irR = lfilter(*lp, irL), lfilter(*lp, irR)
irL /= np.sqrt(np.sum(irL ** 2)); irR /= np.sqrt(np.sum(irR ** 2))
wetL = fftconvolve(L, irL)[: len(L)]
wetR = fftconvolve(R, irR)[: len(R)]
mixL = L + 0.28 * wetL
mixR = R + 0.28 * wetR
mixL, mixR = mixL[:n], mixR[:n]
# fundido final suave en el último segundo
fade = np.ones(n)
fl = int(1.2 * SR)
fade[-fl:] = np.linspace(1, 0, fl) ** 1.5
fade[: int(0.05 * SR)] = np.linspace(0, 1, int(0.05 * SR))
mixL *= fade; mixR *= fade
peak = max(np.max(np.abs(mixL)), np.max(np.abs(mixR)))
mixL = np.tanh(mixL / peak * 1.15) / np.tanh(1.15) * 0.89
mixR = np.tanh(mixR / peak * 1.15) / np.tanh(1.15) * 0.89
out = np.stack([mixL, mixR], axis=1)
pcm = (out * 32767).astype(np.int16)
os.makedirs(os.path.join(os.path.dirname(__file__), '..', 'public'), exist_ok=True)
path = os.path.join(os.path.dirname(__file__), '..', 'public', 'musica.wav')
with wave.open(path, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print('OK', path, f'{n / SR:.2f}s')
