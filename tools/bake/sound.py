"""Makes the looping recordings in assets/sound.

    python3 -I sound.py <sources dir> <out dir> [name ...]

Each entry of LOOPS names a source file (assets/CREDITS.md says where they
come from), the seconds to use, a high-pass to take out rumble, and the bit
rate. The end of the piece is cross-faded into its beginning, all are brought
to one loudness, and the file holds the loop with PAD seconds of itself
wrapped round at both ends, so that the silence an encoder adds is never
heard. Needs ffmpeg and numpy.
"""
import json, os, subprocess, sys
import numpy as np

SR, PAD, FADE = 44100, 0.25, 2.5
#        name: (file, start, seconds, high-pass Hz, stereo, kbit/s)
LOOPS = {
    'wind-leaves': ('01-wind-trees/aporee_37592_43037', 36, 36, 60, True, 96),
    'wind-open': ('02-wind-plain/aporee_14377_16731', 41, 36, 90, True, 96),
    'wind-cold': ('14-winter-wind/aporee_59166_67894', 16, 36, 60, True, 96),
    'birds-field': ('03-meadow-birds/aporee_38588_44101', 290, 48, 700, True, 96),
    'birds-wood': ('04-dawn-chorus/aporee_64073_73890', 36, 48, 700, True, 96),
    'birds-warm': ('16-savanna-tropical/aporee_33795_38875', 441, 48, 300, True, 80),
    'gulls': ('15-gulls-coast/aporee_12919_15140', 105, 40, 700, False, 64),
    'surf': ('05-ocean-surf/aporee_54709_62567', 39, 40, 40, True, 96),
    'lap': ('06-lake-lapping/aporee_57020_65220', 135, 32, 100, False, 64),
    'stream': ('07-stream/nps-romo-blackcanyon', 235, 26, 60, False, 64),
    'falls': ('08-waterfall/aporee_57160_65424', 224, 26, 40, False, 72),
    'rain': ('09-rain-steady/aporee_68550_79418', 7, 30, 60, True, 96),
    'downpour': ('10-thunderstorm/aporee_64692_74671', 31, 30, 60, True, 96),
    'crickets': ('11-crickets/aporee_65622_75786', 12, 32, 700, True, 80),
    'frogs': ('12-frogs/aporee_45956_52199', 119, 32, 200, False, 64),
    'city': ('13-city-distant/aporee_59227_67974', 341, 40, 40, True, 80),
}
#        claps: (file, [(start, seconds), ...])
CLAPS = {'thunder': [('10-thunderstorm/aporee_41798_47650', a, b) for a, b in ((60.5, 9), (88.5, 9), (132.5, 13), (333.5, 13))]}


def read(folder, hp=0):
    path = [os.path.join(folder, f) for f in sorted(os.listdir(folder)) if f.startswith('audio.')][0]
    af = ['-af', 'highpass=f=%d' % hp] if hp else []
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, *af, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def loud(x):
    """RMS after a rough ear weighting: lows count for less."""
    f = np.fft.rfftfreq(len(x), 1 / SR); w = (f / 300) ** 2 / (1 + (f / 300) ** 2) / np.sqrt(1 + (f / 9000) ** 4)
    y = np.fft.irfft(np.fft.rfft(x, axis=0) * w[:, None], n=len(x), axis=0)
    return np.sqrt((y ** 2).mean())


def level(x, target=0.06):
    x = x * target / max(loud(x), 1e-6)
    lim = 0.7                                 # a bird next to the microphone is not let through whole
    return np.where(np.abs(x) > lim, np.sign(x) * (lim + (1 - lim) * np.tanh((np.abs(x) - lim) / (1 - lim))), x)


def write(x, path, stereo, kb):
    if not stereo: x = x.mean(1, keepdims=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', str(x.shape[1]), '-ar', str(SR), '-i', '-', '-map_metadata', '-1',
                    '-c:a', 'libmp3lame', '-b:a', '%dk' % kb, path], input=x.astype(np.float32).tobytes(), check=True)


def main(src, out, only):
    os.makedirs(out, exist_ok=True)
    sheet = os.path.join(out, 'sound.json'); info = json.load(open(sheet)) if os.path.exists(sheet) else {}
    for name, (f, start, secs, hp, stereo, kb) in LOOPS.items():
        if only and name not in only: continue
        x = read(os.path.join(src, f), hp); a, n, k = int(start * SR), int(secs * SR), int(FADE * SR)
        x = x[a:a + n + k]; assert len(x) == n + k, (name, 'is too short', len(x) / SR)
        t = np.linspace(0, np.pi / 2, k)[:, None]
        body = x[:n].copy(); body[:k] = x[:k] * np.sin(t) + x[n:] * np.cos(t)
        body = level(body); p = int(PAD * SR)
        write(np.concatenate([body[-p:], body, body[:p]]), os.path.join(out, name + '.mp3'), stereo, kb)
        info[name] = {'pad': PAD, 'loop': round(n / SR, 3)}
        print(name, os.path.getsize(os.path.join(out, name + '.mp3')) // 1024, 'KB')
    for name, cuts in CLAPS.items():
        if only and name not in only: continue
        parts, at, now = [], [], 0.3
        parts.append(np.zeros((int(now * SR), 2), np.float32))
        for f, start, secs in cuts:
            x = read(os.path.join(src, f), 25)[int(start * SR):int((start + secs) * SR)]
            k = int(.02 * SR); x[:k] *= np.linspace(0, 1, k)[:, None]
            k = int(min(3, secs * .5) * SR); x[-k:] *= (np.linspace(1, 0, k) ** 2)[:, None]
            x *= .8 / np.abs(x).max()
            at.append([round(now, 2), round(len(x) / SR, 2)]); parts += [x, np.zeros((int(.3 * SR), 2), np.float32)]; now += len(x) / SR + .3
        write(np.concatenate(parts), os.path.join(out, name + '.mp3'), False, 80)
        info[name] = {'at': at}
        print(name, os.path.getsize(os.path.join(out, name + '.mp3')) // 1024, 'KB')
    json.dump(info, open(sheet, 'w'), separators=(',', ':'), sort_keys=True)


if __name__ == '__main__': main(sys.argv[1], sys.argv[2], sys.argv[3:])
