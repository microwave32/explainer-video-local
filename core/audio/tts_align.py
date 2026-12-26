"""English Kokoro narration with local weights and phrase-level captions."""
import argparse, json, os, re, wave
from pathlib import Path
import numpy as np

def stamp(seconds):
    minutes, ms = divmod(round(seconds*1000),60000)
    return f"{minutes//60:02}:{minutes%60:02}:{ms//1000:02},{ms%1000:03}"

def render(args, model):
    voice = os.environ.get("KOKORO_VOICE","af_heart")
    lines = json.loads(Path(args.lines_file).read_text(encoding="utf8")) if args.lines_file else [{"at":0,"text":args.text}]
    rate = 24000
    chunks, cues, pos = [], [], 0
    for line in lines:
        start = round(float(line["at"])*rate)
        if start < pos or start > rate*1800:
            raise ValueError("Narration overlaps or starts outside 30 minutes. Adjust scene timing.")
        chunks.append(np.zeros(start-pos,dtype=np.float32))
        pos = start
        for phrase in re.split(r"(?<=[.!?])\s+",line["text"].strip()):
            if not phrase: continue
            samples, sr = model.create(phrase,voice=voice,speed=1.0,lang="en-us")
            if sr != rate or not len(samples): raise ValueError("Invalid Kokoro output")
            chunks.append(samples)
            words = phrase.split()
            for i in range(0,len(words),7):
                def at(j):
                    return stamp(args.srt_offset+(pos+len(samples)*min(j,len(words))/len(words))/rate)
                cues.append(f"{len(cues)+1}\n{at(i)} --> {at(i+7)}\n"+" ".join(words[i:i+7])+"\n")
            pos += len(samples)
    if not cues or (args.film_duration and pos/rate+args.srt_offset > args.film_duration):
        raise ValueError("Empty narration or speech runs past the scene. Extend the film or shorten the script.")
    with wave.open(args.out_wav,"wb") as out:
        out.setparams((1,2,rate,0,"NONE","NONE"))
        out.writeframes((np.clip(np.concatenate(chunks),-1,1)*32767).astype("<i2").tobytes())
    Path(args.out_srt).write_text("\n".join(cues),encoding="utf8")
    print(json.dumps(dict(engine="kokoro",voice=voice,cues=len(cues),duration=pos/rate)))

if __name__ == "__main__":
    p=argparse.ArgumentParser()
    for key in ("text","lines-file","lang","out-wav","out-srt"):
        p.add_argument("--"+key)
    p.add_argument("--srt-offset",type=float,default=0)
    p.add_argument("--film-duration",type=float)
    args=p.parse_args()
    if not (args.lang or "en").lower().startswith("en"): p.error("Use English narration or --no-voice")
    from kokoro_onnx import Kokoro
    root=Path(__file__).resolve().parents[2]/"models"
    render(args,Kokoro(str(root/"kokoro-v1.0.int8.onnx"),str(root/"voices-v1.0.bin")))
