import base64, json, os, sys, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
key = os.environ["GEMINI_API_KEY"]
# usage: GEMINI_API_KEY=... python3 make-poses.py <work-dir>   (writes <work-dir>/tali/*.png and <work-dir>/tala/*.png)
# Each pose is an edit of the approved "happy" picture (docs/brand/<who>-happy.png); then run cutout.py on each folder.
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
S = sys.argv[1]
os.makedirs(f"{S}/tali", exist_ok=True); os.makedirs(f"{S}/tala", exist_ok=True)
POSES = {
 "excited": "very excited: eyes sparkling and wide, big open-mouth grin, both fists raised near the chest in a happy shake, a few yellow sparkle marks around",
 "curious": "curious: head tilted slightly, one eyebrow raised, small interested smile, one finger raised near the chin, a yellow question mark floating beside the head",
 "thinking": "thinking: eyes looking up and to the side, hand on chin, lips pressed in a small thoughtful line, a speech-less thought bubble with three dots floating above",
 "surprised": "surprised: eyes very wide, eyebrows high, mouth in a small round O, both hands raised slightly open, a few yellow burst marks beside the head",
 "confident": "confident: calm proud smirk, chin slightly up, arms crossed in front of the chest (sitting behind the laptop), one yellow sparkle",
 "focused": "focused: eyebrows slightly lowered, eyes on the laptop screen, lips closed in concentration, both hands typing, no spark marks",
 "coding": "coding: looking at the laptop with a content smile, both hands typing fast, small floating yellow code symbols like </> and {} above the laptop",
 "learning": "learning: happily reading a thick open book held in both hands in front of the chest, eyes looking at the book, gentle smile, a yellow lightbulb mark above the head",
 "explaining": "explaining: friendly mouth open mid-sentence, one hand raised with index finger up making a point, the other hand open, looking at the viewer",
 "teaching": "teaching: standing-style confident presenter, one hand holding a small pointer stick toward the upper-left where a small whiteboard with a simple chart is drawn, warm smile",
 "celebrating": "celebrating: both arms thrown up high, huge joyful open-mouth smile, eyes closed in happiness, colourful confetti pieces and yellow stars all around",
 "encouraging": "encouraging: warm gentle smile, one hand giving a thumbs up toward the viewer, the other hand on the laptop, a small yellow heart-shaped spark",
 "supportive": "supportive: soft kind smile, head slightly tilted, both hands held open and forward in a caring gesture, a small yellow heart beside the head",
 "determined": "determined: eyebrows firm, confident small grin, one fist clenched and raised in front of the chest, a small yellow flame mark",
 "tired": "tired: half-closed heavy eyes, small yawn with hand over mouth, slumped shoulders, small dark circles under eyes, a few blue-purple 'zzz' letters drifting up, a steaming mug",
 "confused": "confused: eyebrows tilted up in the middle, mouth a small wavy line, one hand scratching the back of the head, a few yellow-and-purple question marks floating around",
 "proud": "proud: eyes closed in a satisfied smile, chest slightly out, one hand placed on chest, a small gold star badge floating beside the head",
 "inspired": "inspired: bright wide eyes looking up, joyful open smile, one hand pointing upward, a glowing yellow lightbulb with rays above the head",
 "accomplished": "accomplished: big satisfied smile, holding up a small golden trophy in one hand, yellow sparkle marks around, a green check mark floating beside the laptop",
}
DESC = {
 "tali": ("Tali, a young man with short wavy purple hair, round glasses and a violet hoodie with white drawstrings", "tali"),
 "tala": ("Tala, a young woman with long wavy purple hair, round glasses, a violet hoodie with white drawstrings and ONE pair of purple headphones resting around her neck (nothing on top of her head)", "tala"),
}
def run(args):
    who, name = args
    out = f"{S}/{who}/{name}.png"
    if os.path.exists(out): return who, name, "skip"
    who_desc, ref = DESC[who]
    prompt = f"""The attached image is the approved mascot artwork of {who_desc}. Redraw the SAME character in the SAME art style, line weight, shading, colour palette, scene (open laptop at left with the small logo tile on its lid, small potted plant, white mug, desk) and the same framing/scale/position. Keep the face, hair, glasses, outfit, laptop logo, plant and mug identical in design.
CHANGE only the emotion and pose: {POSES[name]}.
Keep the character, laptop, plant and mug in the same place and size as the reference, with the character filling the frame the same way. Background: perfectly flat solid pure white (#FFFFFF), no shadow, no gradient. Square 1:1, nothing cropped, no text or labels."""
    d = base64.b64encode(open(f"{ROOT}/docs/brand/{ref}-happy.png","rb").read()).decode()
    body = {"contents":[{"parts":[{"text":prompt},{"inline_data":{"mime_type":"image/png","data":d}}]}],
      "generationConfig":{"responseModalities":["IMAGE"],"imageConfig":{"aspectRatio":"1:1"}}}
    for attempt in range(3):
        try:
            req = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-image:generateContent",
                data=json.dumps(body).encode(), headers={"x-goog-api-key":key,"Content-Type":"application/json"})
            r = json.load(urllib.request.urlopen(req, timeout=240))
            for p in r["candidates"][0]["content"]["parts"]:
                x = p.get("inlineData") or p.get("inline_data")
                if x:
                    open(out,"wb").write(base64.b64decode(x["data"])); return who, name, "ok"
            err = "no image"
        except Exception as e:
            err = str(e)[:80]
        time.sleep(4)
    return who, name, "FAILED " + err
jobs = [(w,n) for w in ("tali","tala") for n in POSES]
with ThreadPoolExecutor(6) as ex:
    for who,name,st in ex.map(run, jobs): print(who, name, st, flush=True)
