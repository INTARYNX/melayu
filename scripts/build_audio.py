# -*- coding: utf-8 -*-
"""Génère les sons du site (mots, dialogues, textes, exemples) avec les voix neuronales malaises de Microsoft, via edge-tts.

Les phrases viennent de data/audio-list.json, écrit par `node scripts/build.mjs`. Relancer ne refait que ce qui a changé :
audio/index.json garde, par fichier, l'empreinte « voix|texte ». Voix : A = Yasmin (femme), B = Osman (homme) ;
C = Gadis (femme) et D = Ardi (homme), voix indonésiennes, pour le malais de Sarawak.
Service en ligne non officiel : les MP3 sont produits ici, jamais appelés depuis le navigateur du visiteur (voir audio/NOTICE.txt).

    python scripts/build_audio.py [--limit 300]        # avec edge-tts, soundfile et numpy installés
"""
import asyncio
import hashlib
import io
import json
import os
import sys

import edge_tts
import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio")
VOICES = {"A": "ms-MY-YasminNeural", "B": "ms-MY-OsmanNeural",
          "C": "id-ID-GadisNeural", "D": "id-ID-ArdiNeural"}      # C, D : malais de Sarawak (le « a » final y est un vrai [a])
RATE = "-8%"              # un peu plus lent que la parole courante : le site s'adresse à des débutants
TRIES, PARALLEL, TIMEOUT = 4, 6, 20
TARGET_RMS_DB, PEAK_MAX = -19.8, 0.89


def trim(wav, sr, pad_ms=80, tail_ms=150, floor=0.01):
    """Le service entoure chaque fichier de silence : on le retire, sinon le quiz attend."""
    loud = np.flatnonzero(np.abs(wav) > floor)
    return None if not len(loud) else wav[max(0, loud[0] - int(sr * pad_ms / 1000)): loud[-1] + int(sr * tail_ms / 1000)]


def normalize(wav):
    rms = float(np.sqrt(np.mean(wav[np.abs(wav) > 0.02] ** 2)))
    return wav * min(10 ** (TARGET_RMS_DB / 20) / rms, PEAK_MAX / float(np.abs(wav).max()))


async def fetch(text, voice):
    buf = bytearray()
    async for chunk in edge_tts.Communicate(text, voice, rate=RATE).stream():
        if chunk["type"] == "audio":
            buf += chunk["data"]
    if not buf:
        raise RuntimeError("aucun son")
    return bytes(buf)


async def make(item, sem):
    path = os.path.join(OUT, item["file"] + ".mp3")
    async with sem:
        for _ in range(TRIES):
            try:
                wav, sr = sf.read(io.BytesIO(await asyncio.wait_for(fetch(item["text"], VOICES[item["voice"]]), TIMEOUT)))
                wav = trim(wav, sr)
                if wav is None or len(wav) / sr < 0.15:
                    continue
                sf.write(path, normalize(wav).astype(np.float32), sr, format="MP3")
                return item, True
            except Exception:
                await asyncio.sleep(1)
        return item, False


async def main():
    with open(os.path.join(ROOT, "data", "audio-list.json"), encoding="utf-8") as f:
        items = json.load(f)
    index_path = os.path.join(OUT, "index.json")
    index = {}
    if os.path.exists(index_path):
        with open(index_path, encoding="utf-8") as f:
            index = json.load(f)
    for d in "wlte":
        os.makedirs(os.path.join(OUT, d), exist_ok=True)
    mark = lambda i: hashlib.sha1(f'{VOICES[i["voice"]]}|{RATE}|{i["text"]}'.encode()).hexdigest()[:12]
    todo = [i for i in items if index.get(i["file"]) != mark(i) or not os.path.exists(os.path.join(OUT, i["file"] + ".mp3"))]
    if "--limit" in sys.argv:
        todo = todo[: int(sys.argv[sys.argv.index("--limit") + 1])]
    sem = asyncio.Semaphore(PARALLEL)

    def save():
        with open(index_path, "w", encoding="utf-8", newline="\n") as f:
            json.dump(dict(sorted(index.items())), f, indent=0)
            f.write("\n")

    results = []
    for n in range(0, len(todo), 24):                                # par lots : une interruption ne perd que le lot en cours
        done = await asyncio.gather(*(make(i, sem) for i in todo[n: n + 24]))
        index.update({i["file"]: mark(i) for i, ok in done if ok})
        results += done
        save()
    wanted = {i["file"] for i in items}
    for gone in [f for f in index if f not in wanted]:               # phrase retirée des sources : son fichier aussi
        del index[gone]
        if os.path.exists(os.path.join(OUT, gone + ".mp3")):
            os.remove(os.path.join(OUT, gone + ".mp3"))
    save()
    failed = [i["file"] for i, ok in results if not ok]
    print(f"{len(results) - len(failed)} fichiers produits, {len(index)}/{len(items)} présents ; échecs : {', '.join(failed) or 'aucun'}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
