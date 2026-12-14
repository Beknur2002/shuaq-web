# Скачивает плоские SVG Microsoft Fluent Emoji (MIT) в public/emoji. Запуск: python3 scripts/fluent-emoji.py public/emoji emojis.json map.json
# emojis.json — список эмодзи из исходников; map.json — результат для src/emojiFiles.ts.
import json, sys, os, unicodedata, urllib.request, urllib.parse
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
emojis = json.load(open(sys.argv[2]))
OVR = {'👕':'t-shirt','👟':'running shoe','🧩':'puzzle piece','🙋':'person raising hand','⏸':'pause button','➕':'plus','🏃':'person running',
 '🛝':'playground slide','🫧':'bubbles','👩‍⚕':'woman health worker','🗣':'speaking head','👊':'oncoming fist','🙅':'person gesturing no',
 '🙈':'see-no-evil monkey','🐾':'paw prints','🚦':'vertical traffic light','👚':'womans clothes','🙌':'raising hands','👆':'backhand index pointing up',
 '▶':'play button','🕯':'candle','🐠':'tropical fish','❔':'white question mark','📘':'blue book','🐕':'dog','🐎':'horse','🐫':'two-hump camel',
 '🐇':'rabbit','🚂':'locomotive','✈':'airplane','🚲':'bicycle','⛵':'sailboat','🥛':'glass of milk','🛏':'bed','✂':'scissors','🔪':'kitchen knife',
 '🛋':'couch and lamp','☀':'sun','🌷':'tulip','🌰':'chestnut','🏊':'person swimming','🍽':'fork and knife with plate','🚗':'automobile','🐈':'cat',
 '😊':'smiling face with smiling eyes','⏱':'stopwatch','👋':'waving hand','✋':'raised hand','🤝':'handshake','🥣':'bowl with spoon','🩺':'stethoscope',
 '⏳':'hourglass not done','🧻':'roll of paper','🧺':'basket','🔊':'speaker high volume','🏁':'chequered flag','💨':'dashing away','🪸':'coral',
 '🎯':'bullseye','💬':'speech balloon','🏠':'house','🐓':'rooster','🐑':'ewe','🐟':'fish','🐦':'bird','🍎':'red apple','🥕':'carrot','🧀':'cheese wedge',
 '⚽':'soccer ball','📦':'package','🥤':'cup with straw','🥄':'spoon','🎧':'headphone','🌳':'deciduous tree','🌱':'seedling','🌙':'crescent moon',
 '📖':'open book','🛁':'bathtub','🚽':'toilet','📺':'television','🚀':'rocket','✨':'sparkles','🧨':'firecracker','🚪':'door','🧼':'soap','🚿':'shower',
 '🪥':'toothbrush','🧴':'lotion bottle','💦':'sweat droplets','👖':'jeans','🧦':'socks','🧥':'coat','🧢':'billed cap','🔥':'fire','🌿':'herb',
 '🦩':'flamingo','🐢':'turtle','🐻':'bear','🐸':'frog','🪢':'knot','📚':'books','🧱':'brick','🟢':'green circle','🟡':'yellow circle','🔴':'red circle',
 '🏥':'hospital','🪑':'chair','🍲':'pot of food','💥':'collision','🙂':'slightly smiling face','😮':'face with open mouth','😶':'face without mouth',
 '😤':'face with steam from nose','😣':'persevering face','😐':'neutral face','😁':'beaming face with smiling eyes','😨':'fearful face','😴':'sleeping face',
 '🌅':'sunrise','🧸':'teddy bear','🤗':'hugging face','⭐':'star','💧':'droplet','🚰':'potable water','🍌':'banana','🍞':'bread',
 '🐄':'cow','🦆':'duck','🚌':'bus','🎨':'artist palette','😌':'relieved face','😢':'crying face','😠':'angry face','📦':'package','🌰':'chestnut'}
def get(u):
    with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent':'shuaq-build/1.0'}), timeout=30) as r: return r.read()
mapping, fails = {}, []
for e in emojis:
    name = OVR.get(e) or unicodedata.name(e[0]).lower()
    folder = name[0].upper() + name[1:]
    base = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/' + urllib.parse.quote(folder)
    snake = name.replace(' ', '_').replace('’', '').replace(':', '')
    fn = '-'.join(f'{ord(c):x}' for c in e) + '.svg'
    ok = False
    for p in [f'/Flat/{snake}_flat.svg', f'/Default/Flat/{snake}_flat_default.svg']:
        try:
            data = get(base + p)
            if b'<script' in data.lower(): raise ValueError('script in svg')
            open(os.path.join(OUT, fn), 'wb').write(data); ok = True; break
        except Exception:
            pass
    if ok: mapping[e] = fn
    else: fails.append((e, name))
json.dump(mapping, open(sys.argv[3], 'w'), ensure_ascii=False, indent=0)
print(len(mapping), 'ok; fails:', fails)
