#!/usr/bin/env python3
"""Voice and retime the corrected Perilvote native review masters; never publish."""
import argparse, hashlib, json, math, os, shutil, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
import soundfile as sf
from kokoro import KPipeline
import torch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from render_art_v2 import ff, validate, loudnorm
from art_v2 import audio

FPS=30
SR=24000
VOICE="am_onyx"
SPEED=1.05
BASE_RUN=48013529251

def report(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")

def norm(text):
    return "".join(c.casefold() for c in text if c.isalnum())

def timecode(t,ass=False):
    factor=100 if ass else 1000
    n=round(max(0,t)*factor)
    h,r=divmod(n,3600*factor);m,r=divmod(r,60*factor);s,f=divmod(r,factor)
    return f"{h}:{m:02}:{s:02}.{f:02}" if ass else f"{h:02}:{m:02}:{s:02},{f:03}"

def synthesize(lines,dest):
    torch.set_num_threads(min(4,os.cpu_count() or 2))
    pipe=KPipeline(lang_code="a",device="cpu")
    clips=[]; words=[]; starts=[]; line_records=[]; offset=0; failures=[]
    for i,line in enumerate(lines):
        starts.append(offset/SR)
        chunks=[]; units=[]; local=0
        for result in pipe(line,voice=VOICE,speed=SPEED,split_pattern=None):
            if result.audio is None: raise ValueError(f"No Kokoro audio at line {i+1}")
            data=result.audio.detach().cpu().numpy().reshape(-1).astype(np.float32)
            chunks.append(data)
            for tok in result.tokens or []:
                s=getattr(tok,"start_ts",None);e=getattr(tok,"end_ts",None);text=norm(tok.text)
                if text:
                    if s is None or e is None or e<s:
                        failures.append(f"No valid Kokoro interval for {tok.text!r}, line {i+1}")
                    else: units.append((text,local/SR+float(s),local/SR+float(e)))
            local+=len(data)
        if not chunks: raise ValueError(f"Empty Kokoro output at line {i+1}")
        wav=np.concatenate(chunks)
        if not np.isfinite(wav).all() or np.max(np.abs(wav))<.001: raise ValueError("Invalid synthesized signal")
        original=[w for w in line.split() if norm(w)]
        a="".join(norm(w) for w in original);b="".join(u[0] for u in units)
        if a!=b: failures.append(f"Kokoro token text differs from original line {i+1}: {a!r} != {b!r}")
        else:
            spans=[];cursor=0
            for u,s,e in units:
                spans.append((cursor,cursor+len(u),s,e));cursor+=len(u)
            cursor=0;last=0.
            for word in original:
                end=cursor+len(norm(word))
                relevant=[v for v in spans if v[0]<end and v[1]>cursor]
                if not relevant:
                    failures.append(f"Missing token for {word!r}");break
                s=max(0,relevant[0][2],last);e=min(len(wav)/SR,relevant[-1][3])
                if e<=s:
                    failures.append(f"Invalid token interval for {word!r}");break
                words.append({"w":word,"s":round(offset/SR+s,4),"e":round(offset/SR+e,4),"line":i})
                cursor=end;last=e
        line_records.append({"line":i,"text":line,"start":offset/SR,"duration":len(wav)/SR})
        clips.append(wav);offset+=len(wav)
        gap=round(SR*(.20 if i==0 else .12))
        if i<len(lines)-1:
            clips.append(np.zeros(gap,dtype=np.float32));offset+=gap
    result=np.concatenate(clips)
    sf.write(dest/"voice.wav",result,SR,subtype="PCM_16")
    report(dest/"line-timing.json",line_records)
    if failures:
        report(dest/"alignment-errors.json",failures)
        raise ValueError("Voice generated, but token coverage failed; do not deliver unverified captions: "+"; ".join(failures))
    report(dest/"word-timing.json",words)
    return words,starts,len(result)/SR

def captions(words,dest):
    with (dest/"subtitles.srt").open("w",encoding="utf-8") as f:
        for i,w in enumerate(words,1):
            f.write(f"{i}\n{timecode(w['s'])} --> {timecode(w['e'])}\n{w['w']}\n\n")
    header="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Caption,DejaVu Sans,58,&H00EFF5F5,&H00EFF5F5,&H00141110,&H00141110,-1,0,0,0,100,100,0,0,1,4,0,2,110,110,410,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    groups=[]
    for w in words:
        if not groups or groups[-1][-1]["line"]!=w["line"] or len(groups[-1])>=3 or sum(len(x["w"])+1 for x in groups[-1])+len(w["w"])>23:
            groups.append([])
        groups[-1].append(w)
    with (dest/"subtitles.ass").open("w",encoding="utf-8") as f:
        f.write(header)
        for group in groups:
            for i,active in enumerate(group):
                text=[]
                for j,w in enumerate(group):
                    part=w["w"].replace("{","(").replace("}",")").replace("\\","/")
                    if i==j:
                        part=r"{\c&H303BFF&\fscx92\fscy92\t(0,55,\fscx108\fscy108)\t(55,145,\fscx100\fscy100)}"+part+r"{\rCaption}"
                    text.append(part)
                f.write(f"Dialogue: 0,{timecode(active['s'],True)},{timecode(active['e'],True)},Caption,,0,0,0,,{' '.join(text)}\n")

def retime(source,old_scene,starts,duration,dest):
    old=old_scene["shots"]
    if len(starts)!=len(old)-1: raise ValueError("Narration line/shot count mismatch")
    new=[round(t*FPS) for t in starts]+[(duration-7)*FPS,duration*FPS]
    if new[0]!=0 or any(b<=a for a,b in zip(new,new[1:])): raise ValueError("Invalid retimed boundaries")
    filters=[];retimed=[];cues=[]
    for i,shot in enumerate(old):
        a,b=math.ceil(shot["start"]*FPS-1e-6),math.ceil(shot["end"]*FPS-1e-6)
        n=new[i+1]-new[i];factor=n/(b-a)
        if not .25<=factor<=4: raise ValueError(f"Extreme retiming ratio in shot {i+1}: {factor:.2f}")
        filters.append(f"[0:v]trim=start_frame={a}:end_frame={b},setpts=(PTS-STARTPTS)*{factor:.12f},fps=30,tpad=stop_mode=clone:stop_duration=0.2,trim=end_frame={n},setpts=PTS-STARTPTS[v{i}]")
        updated=dict(shot);updated.update(start=new[i]/FPS,end=new[i+1]/FPS)
        updated["sound"]=[{**c,"at":min((n-1)/FPS,c["at"]*factor)} for c in shot.get("sound",[])]
        cues.extend((updated["start"]+c["at"],c["cue"]) for c in updated["sound"])
        retimed.append(updated)
    filters.append("".join(f"[v{i}]" for i in range(len(old)))+f"concat=n={len(old)}:v=1:a=0,setsar=1,format=yuv420p[v]")
    ff("-v","error","-y","-filter_complex_threads",2,"-i",source,"-filter_complex",";".join(filters),"-map","[v]","-an","-r",FPS,"-c:v","libx264","-preset","veryfast","-crf",17,"-threads",4,"-color_range","tv","-movflags","+faststart",dest)
    probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0","-show_entries","stream=nb_frames","-of","json",str(dest)]))
    if int(probe["streams"][0]["nb_frames"])!=duration*FPS: raise ValueError("Incorrect retimed video frame count")
    return {**old_scene,"duration":duration,"shots":retimed},cues

def mix(video,dest,duration):
    # Materialize the padded narration before branching it into the mixer.
    # Streaming apad/asplit into sidechaincompress can end the first amix
    # input early; PV51 reproduced 44.849 s from a 46 s source mix.
    # Do not pad the final mixed audio with silence or weaken validation.
    master=dest/"voiced-clean.mp4"
    samples=round(duration*48000)
    def require_samples(path):
        with sf.SoundFile(path) as f:
            if f.samplerate!=48000 or f.channels!=2 or len(f)!=samples:
                raise ValueError(f"{path.name}: expected {samples} stereo frames at 48 kHz, got {len(f)} frames, {f.channels}ch, {f.samplerate}Hz")
    require_samples(dest/"music.wav")
    require_samples(dest/"effects.wav")
    with tempfile.TemporaryDirectory(prefix="pv-mix-") as directory:
        padded=Path(directory)/"voice-padded.wav"
        mixed=Path(directory)/"mixed.wav"
        ff("-v","error","-y","-i",dest/"voice.wav","-af",
           f"aresample=48000,aformat=channel_layouts=stereo,acompressor=threshold=.10:ratio=3:attack=5:release=100:makeup=1.4,apad=whole_len={samples},atrim=end_sample={samples}",
           "-c:a","pcm_f32le",padded)
        require_samples(padded)
        graph=("[0:a]volume=.38[m];[1:a]volume=.8[e];[2:a]asplit=2[v][side];"
               "[m][side]sidechaincompress=threshold=.035:ratio=3:attack=20:release=260[duck];"
               "[duck][e][v]amix=inputs=3:duration=longest:normalize=0[a]")
        ff("-v","error","-y","-i",dest/"music.wav","-i",dest/"effects.wav","-i",padded,
           "-filter_complex",graph,"-map","[a]","-c:a","pcm_f32le",mixed)
        require_samples(mixed)
        # Additional AAC headroom: final decoded peak must still be <= -1 dBTP.
        target="loudnorm=I=-14:TP=-2.3:LRA=9"
        dry=loudnorm(ff("-i",mixed,"-af",target+":print_format=json","-f","null","-",capture=True).stderr)
        measured=":".join(f"{key}={dry[src]}" for key,src in {"measured_I":"input_i","measured_TP":"input_tp","measured_LRA":"input_lra","measured_thresh":"input_thresh","offset":"target_offset"}.items())
        report(dest/"mix-analysis.json",dry)
        ff("-v","error","-y","-i",video,"-i",mixed,"-af",f"{target}:{measured}:linear=true",
           "-map","0:v:0","-map","1:a:0","-c:v","copy","-c:a","aac","-b:a","192k","-ar",48000,"-ac",2,
           "-t",duration,"-movflags","+faststart",master)
    return master

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("input",type=Path);p.add_argument("output",type=Path);p.add_argument("--episode",type=int,required=True)
    a=p.parse_args()
    matches=list(a.input.rglob("episode.json"))
    if len(matches)!=1: raise ValueError("Expected one corrected episode package")
    src=matches[0].parent
    ep=json.loads(matches[0].read_text(encoding="utf-8"))
    if ep["source_number"]!=a.episode or ep["brand"]!="perilvote": raise ValueError("Source identity mismatch")
    scene=json.loads((src/"scene.json").read_text(encoding="utf-8"))
    if scene["decision"]!=ep["decision"] or scene["duration"]-scene["shots"][-1]["start"]!=7: raise ValueError("Decision contract failed")
    lines=[x for x in ep["narration"].splitlines() if x.strip()]
    if "\n".join(lines)!="\n".join(s["caption"]["text"] for s in scene["shots"][:-1]): raise ValueError("Narration differs from authored scene coverage")
    dest=a.output/ep["episode_id"];dest.mkdir(parents=True,exist_ok=False)
    for name in ("episode.json","narration.txt","kokoro-script.json","script-original.txt","asset-registry.json","editorial.json"):
        if (src/name).is_file():shutil.copyfile(src/name,dest/name)
    report(dest/"voice-configuration.json",{"model":"Kokoro-82M v1.0 via kokoro==0.9.4","voice":VOICE,"speed":SPEED,"source":"model-derived token intervals; not independently acoustically aligned","narration_sha256":hashlib.sha256(ep["narration"].encode()).hexdigest(),"base_visual_run":BASE_RUN})
    words,starts,voice_seconds=synthesize(lines,dest)
    if [w["w"] for w in words]!=[w for w in ep["narration"].split() if norm(w)]:raise ValueError("Original narration word coverage failed")
    duration=math.ceil(voice_seconds+.25)+7
    if words[-1]["e"]>duration-7:raise ValueError("Captions overlap the decision")
    captions(words,dest)
    with tempfile.TemporaryDirectory(prefix="pv-voice-") as temp:
        raw=Path(temp)/"retimed.mp4"
        retimed,cues=retime(src/f"{ep['episode_id']}_Clean.mp4",scene,starts,duration,raw)
        report(dest/"scene.json",retimed)
        audio.stems("perilvote",dest,duration,scene_cues=cues)
        master=mix(raw,dest,duration)
        final=dest/f"{ep['episode_id']}.mp4"
        ass=Path(temp)/"captions.ass";shutil.copyfile(dest/"subtitles.ass",ass)
        ff("-v","error","-y","-filter_threads",2,"-i",master,"-vf",f"ass='{ass}'","-map","0:v:0","-map","0:a:0","-c:v","libx264","-crf",18,"-preset","veryfast","-threads",4,"-pix_fmt","yuv420p","-color_range","tv","-c:a","copy","-movflags","+faststart",final)
        cleanqa=dest/"clean-qa";cleanqa.mkdir()
        validate(master,cleanqa,duration);validate(final,dest,duration)
    metadata=json.loads((src/f"{ep['episode_id']}.json").read_text(encoding="utf-8"))
    metadata.update(approved=False,status="voiced_review_pending_visual_approval",duration_seconds=duration,voice_in_preview=True,caption_timing="Kokoro model token intervals",narrator=VOICE,narrator_speed=SPEED,soundtrack="original temporary substitute; approved reference unavailable")
    report(dest/f"{ep['episode_id']}.json",metadata)
    report(dest/"quality.json",{"technical":"passed","exact_script_word_coverage":True,"choices_preserved":True,"final_vote_seconds":7,"voice_seconds":voice_seconds,"duration":duration,"narration":"Kokoro","caption_timing":"model token intervals, not independent acoustic alignment","source_visual_review":"corrected native review run 48013529251; unapproved","retimed_visual_review":"pending","soundtrack":"temporary original substitute","approved":False,"publishing":"not attempted"})
    print(f"PASS {ep['episode_id']} {duration}s, {len(words)} model-timed words",flush=True)

if __name__=="__main__":
    main()
