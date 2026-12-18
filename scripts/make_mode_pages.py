# Round 287: one plain, readable page per sleep mode, for people searching for what they're going through.
import html, json, os

OUT = "/app/frontend/public/modes"
SITE = "https://eigengrau.life"
H = html.escape
CARD_ALT = "eigengrau: A quiet place for nights when you can't sleep."
NHS_SLEEP = ("sleep problems", "https://www.nhs.uk/every-mind-matters/mental-health-issues/sleep/")
CHARITIES = [
    ("The Sleep Charity", "https://thesleepcharity.org.uk/", "advice for children, young people and adults, and a National Sleep Helpline."),
    ("Mind", "https://www.mind.org.uk/", "information and support so no one has to face a mental health problem alone."),
    ("Sleep Action", "https://sleepaction.org/", "practical sleep support for children, families and the people who care for them."),
    ("The Sleep Society", "https://www.sleepsociety.org.uk/", "research and education into sleep and sleep disorders."),
]

MODES = [
    dict(id="eigengrau", slug="eigengrau", name="Eigengrau", search="the grey you see in the dark",
         lede="Lying awake in a pitch-black room and noticing the dark isn't really black? Seeing a soft, grainy grey when you close your eyes?",
         what="Eigengrau (German for \"intrinsic grey\") is the dark grey your eyes and brain see when there is no light at all. It is completely normal: even in total darkness the eye keeps sending faint signals, which look like a fine, shifting grain.",
         feel="Lying awake, the grain can seem to swirl, pulse or form faint patterns, and the longer you stare the more you notice it. It can feel strange on a sleepless night, but it is simply your own vision at rest.",
         mode="The Eigengrau mode is a calm, grainy dark with quiet music, a gentle place to rest your eyes when you can't sleep.",
         nhs=NHS_SLEEP),
    dict(id="eyelid", slug="eyelid-hallucinations", name="Eyelid Hallucinations", search="seeing pictures when you close your eyes",
         lede="Seeing pictures, patterns, faces or whole scenes when you close your eyes at night? Images behind your eyelids that won't go away?",
         what="Many people see shapes, colours, faces or detailed pictures behind closed eyelids, especially when tired or drifting towards sleep. This kind of closed-eye imagery is common and usually harmless.",
         feel="The images can be vivid and hard to switch off, and they can make it harder to settle. They often fade as you fall asleep or open your eyes.",
         mode="The Eyelid Hallucinations mode shows slow, detailed paintings drifting in the dark, as if seen behind closed eyes.",
         nhs=("hallucinations", "https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/hallucinations-hearing-voices/")),
    dict(id="dream", slug="insomnia", name="Insomnia", search="can't sleep, awake at 3am",
         lede="Can't sleep? Can't switch off? Awake at 3am again, or lying in bed for hours before you drop off?",
         what="Insomnia means regularly having trouble falling asleep, staying asleep, or waking too early and not getting back to sleep, so you feel tired the next day. It is very common and often linked to stress, worry, noise, caffeine, alcohol, shift work or health problems.",
         feel="Long nights of watching the clock, a racing mind, and then tiredness, irritability and trouble concentrating in the day.",
         mode="The Insomnia mode fills the grey behind your eyelids with slow, shifting dark yellow shapes, company for a long night.",
         tips=["Go to bed and get up at the same times, even at weekends.", "Keep the bedroom dark, quiet and cool, and put screens away before bed.", "Cut down on caffeine and alcohol, especially later in the day.", "If you can't sleep, get up and do something calm, then go back to bed when sleepy."],
         nhs=("insomnia", "https://www.nhs.uk/conditions/insomnia/")),
    dict(id="paralysis", slug="sleep-paralysis", name="Sleep Paralysis", search="woke up and couldn't move",
         lede="Woke up and couldn't move or speak? Felt a presence in the room, or pressure on your chest?",
         what="Sleep paralysis is being awake but briefly unable to move or speak, as you fall asleep or wake up. It happens when part of the brain is still in dream (REM) sleep. It is not dangerous and usually passes within seconds to a couple of minutes.",
         feel="It can be frightening: many people sense someone or something nearby, see shapes, hear noises or feel pressure on the chest. Knowing what it is can make it less scary.",
         mode="The Sleep Paralysis mode is a still, dark room where something keeps quietly changing.",
         tips=["Try to get regular, enough sleep: being overtired makes it more likely.", "Some people find it eases if they focus on moving a finger or toe."],
         nhs=("sleep paralysis", "https://www.nhs.uk/conditions/sleep-paralysis/")),
    dict(id="hypnagogic", slug="hypnagogic-hallucinations", name="Hypnagogic Hallucinations", search="hearing bangs or voices as you fall asleep",
         lede="Hearing bangs, voices, your name, doors slamming or buzzing just as you fall asleep? Seeing shapes or people on the edge of sleep?",
         what="Hypnagogic hallucinations are sounds, sights or feelings that seem real, happening as you drift off to sleep. They are common, especially when tired, and are usually harmless.",
         feel="They can jolt you awake and leave your heart racing, wondering if something really happened.",
         mode="The Hypnagogic Hallucinations mode is a black room on the edge of sleep, with bangs, slamming doors and fuzz.",
         nhs=("hallucinations", "https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/hallucinations-hearing-voices/")),
    dict(id="exploding", slug="exploding-head-syndrome", name="Exploding Head Syndrome", search="loud bang in your head as you fall asleep",
         lede="Heard a loud bang, crash or explosion inside your head as you drifted off, but nobody else heard it?",
         what="Exploding head syndrome is hearing a sudden, loud noise (like a bang, a cymbal crash or a gunshot) that only you hear, as you fall asleep or wake up. Despite the name it is painless and harmless.",
         feel="It can wake you with a start and a racing heart, and sometimes a flash of light. Many people worry it means something serious; it usually doesn't.",
         mode="The Exploding Head Syndrome mode is total darkness, then a sudden burst, kept safe for light-sensitive eyes.",
         nhs=NHS_SLEEP),
    dict(id="pruritus", slug="nocturnal-pruritus", name="Nocturnal Pruritus", search="itchy skin at night",
         lede="Itchy skin at night that keeps you awake? Itching that gets worse as soon as you get into bed?",
         what="Nocturnal pruritus means itching that is worse at night. Skin can feel itchier at night for many reasons, including dry skin, eczema, heat, and the body's natural night-time rhythms.",
         feel="Scratching in the dark, struggling to settle, and broken sleep.",
         mode="The Nocturnal Pruritus mode shows tiny dots wriggling under the skin of the dark.",
         tips=["Keep the bedroom cool and use light bedding.", "Moisturise dry skin and avoid hot baths just before bed."],
         nhs=("itchy skin", "https://www.nhs.uk/symptoms/itchy-skin/")),
    dict(id="parasomnia", slug="parasomnia", name="Parasomnia", search="restless nights, talking or moving in your sleep",
         lede="Talking, moving, walking or waking suddenly in your sleep? Restless, broken nights?",
         what="Parasomnias are unusual things that happen while you sleep or as you wake, such as sleep talking, sleepwalking, night terrors or confused waking. They are common in children and also happen in adults.",
         feel="You might wake up confused, or hear from others about things you did and don't remember.",
         mode="The Parasomnia mode is a restless dark where the screen shakes and sleep never quite comes.",
         nhs=("sleepwalking", "https://www.nhs.uk/conditions/sleepwalking/")),
    dict(id="phosphenes", slug="phosphenes", name="Phosphenes", search="seeing flashes of light with your eyes closed",
         lede="Seeing flashes, sparks, colours or light with your eyes closed, or in a dark room?",
         what="Phosphenes are lights you see without light coming into the eye, for example when you rub your eyes or lie in the dark. They are usually normal. New or sudden flashes or floaters, especially with a shadow or curtain over your vision, need urgent advice.",
         feel="Curtains closed, eyes closed, yet it feels like light is everywhere.",
         mode="The Phosphenes mode is soft light behind closed eyes in the dead of night.",
         urgent="If you suddenly see new flashes or floaters, or a dark shadow in your vision, get advice the same day from an optician, NHS 111 or A&E.",
         nhs=("floaters and flashes", "https://www.nhs.uk/symptoms/floaters-and-flashes-in-the-eyes/")),
    dict(id="apnoea", slug="sleep-apnoea", name="Sleep Apnoea", search="waking up gasping for air",
         lede="Waking up gasping or choking? Loud snoring, or told you stop breathing in your sleep? Tired all day however long you sleep?",
         what="Sleep apnoea is when your breathing stops and starts while you sleep. The most common kind, obstructive sleep apnoea, happens when the throat relaxes and blocks the airway. It can be treated, so it is worth seeing a GP if you think you have it.",
         feel="Gasping awake, a dry mouth or headache in the morning, and feeling exhausted in the day.",
         mode="The Sleep Apnoea mode is silence, then a sudden gasp for air.",
         urgent="If you think you have sleep apnoea, see a GP. Do not drive if you feel very sleepy.",
         nhs=("sleep apnoea", "https://www.nhs.uk/conditions/sleep-apnoea/")),
    dict(id="rbd", slug="rem-sleep-behaviour-disorder", name="RBD", search="REM sleep behaviour disorder, acting out dreams",
         lede="Kicking, punching, shouting or falling out of bed in your sleep? Acting out your dreams?",
         what="REM sleep behaviour disorder (RBD) is when the body moves during dream (REM) sleep instead of staying still, so people act out their dreams. It can cause injuries, so it is worth seeing a GP about.",
         feel="Sudden jolts and movements in the night, sometimes remembered as a vivid dream.",
         mode="The RBD mode shows the body acting out its dreams in big, sudden jolts.",
         urgent="If you or a partner are getting hurt at night, see a GP, and make the bedroom safer in the meantime.",
         nhs=("night terrors and nightmares", "https://www.nhs.uk/conditions/night-terrors/")),
    dict(id="distraction", slug="distraction", name="Distraction", search="background noise to help you fall asleep",
         lede="Mind racing in a silent room? Sometimes you just need a distraction to let your brain flip into sleep.",
         what="Gentle, steady background sound gives a busy mind something easy to rest on, and it softens sudden noises that might wake you. Many people fall asleep more easily to rain, a fan or the murmur of a café than to silence.",
         feel="The room is too quiet, every thought feels loud, and sleep keeps slipping away.",
         mode="The Distraction mode is a slowly shifting mix of everyday background noises: rain on a window, a soft café murmur, distant traffic and a fan hum, all made by the site itself, over a calm rainy window.",
         tips=["Keep the sound low and steady, quieter than a normal conversation.", "Use a sleep countdown so the sound fades out once you are asleep."],
         nhs=("how to get to sleep", "https://www.nhs.uk/live-well/sleep-and-tiredness/how-to-get-to-sleep/")),
]

# Round 296: the wakened (morning) modes get pages too
MORNING = [
    dict(id="morning", slug="good-morning", name="good morning", search="made it through a sleepless night",
         lede="Awake all night and finally seeing the light come up? Made it to morning after hardly any sleep?",
         what="After a bad night, the first daylight can feel like relief. Morning light also helps reset your body clock, which can make the next night a little easier.",
         feel="Tired but hopeful, glad the long night is over.",
         mode="The good morning mode is light coming back, warm and hopeful.",
         tips=["Get outside or open the curtains for some daylight early in the day.", "Try not to nap for long, and keep caffeine to the morning."],
         nhs=("sleep and tiredness", "https://www.nhs.uk/live-well/sleep-and-tiredness/")),
    dict(id="stillwater", slug="still-water", name="still water", search="calm sunrise to start the day",
         lede="Looking for a calm, quiet start after a restless night? Something slow and gentle to look at as the day begins?",
         what="A few slow, quiet minutes in the morning can help you settle before the day starts, especially after poor sleep.",
         feel="Still, slow and peaceful, like a sunrise over water.",
         mode="The still water mode is a slow sunrise over still water, to ease into the day.",
         nhs=("sleep and tiredness", "https://www.nhs.uk/live-well/sleep-and-tiredness/")),
    dict(id="hypnopompia", slug="hypnopompia", name="Hypnopompia", search="seeing things as you wake up",
         lede="Seeing shapes, faces, spiders or figures in the room just as you wake up? Hearing things that fade once you are fully awake?",
         what="Hypnopompic hallucinations are sights, sounds or feelings that seem real as you are waking up. They are the waking-up twin of hypnagogic hallucinations, common and usually harmless, and they fade within moments.",
         feel="A startling moment between dreaming and waking, then the real room comes back.",
         mode="The Hypnopompia mode shows dream shapes dissolving into a real room.",
         nhs=("hallucinations", "https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/hallucinations-hearing-voices/")),
    dict(id="inertia", slug="sleep-inertia", name="Sleep Inertia", search="groggy and confused after waking up",
         lede="Groggy, heavy and confused after waking up? Hard to think straight for the first part of the morning?",
         what="Sleep inertia is the grogginess you feel just after waking, while the brain is still coming out of sleep. It usually wears off within 15 to 30 minutes, though it can last longer after poor sleep.",
         feel="Blurred, slow and heavy, slowly coming into focus.",
         mode="The Sleep Inertia mode is a blurred morning that slowly comes into focus.",
         tips=["Get daylight and move about a little soon after waking.", "Keep regular wake-up times, even at weekends."],
         urgent="If you feel very sleepy, wait before driving or using machinery.",
         nhs=("tiredness and fatigue", "https://www.nhs.uk/conditions/tiredness-and-fatigue/")),
    dict(id="chorus", slug="dawn-chorus", name="Dawn Chorus", search="awake when the birds start singing",
         lede="Still awake when the birds start singing? Woken at 4am by the dawn chorus?",
         what="The dawn chorus is birds singing as the light begins, often starting well before sunrise in spring and summer. For people lying awake it can be the sign that the night is nearly over.",
         feel="One bird, then another, until the whole sky sings.",
         mode="The Dawn Chorus mode is one bird, then another, until the whole sky sings.",
         tips=["If early light or birdsong wakes you, blackout curtains or earplugs may help."],
         nhs=("how to get to sleep", "https://www.nhs.uk/live-well/sleep-and-tiredness/how-to-get-to-sleep/")),
    dict(id="madeit", slug="you-made-it", name="You Made It", search="no sleep at all last night",
         lede="Didn't sleep at all last night? Facing a whole day after no sleep?",
         what="A night with no sleep is hard, but one bad night on its own is not dangerous. Be kind to yourself today, and if sleepless nights keep happening, talk to your GP.",
         feel="Exhausted, wired and a little proud to have got through it.",
         mode="You Made It is for mornings after no sleep at all. You got through it.",
         tips=["Keep the day gentle, and avoid driving if you feel very sleepy.", "Try to go to bed at your usual time tonight rather than very early."],
         nhs=("why lack of sleep is bad for your health", "https://www.nhs.uk/live-well/sleep-and-tiredness/why-lack-of-sleep-is-bad-for-your-health/")),
]

STYLE = """body{margin:0;background:#16161d;color:#d4d4dc;font-family:Georgia,"Times New Roman",serif;line-height:1.65}
main{max-width:44rem;margin:0 auto;padding:3.5rem 1.5rem 5rem}
h1{font-weight:400;font-size:2.3rem;letter-spacing:.04em;margin:0 0 .3rem;color:#f1efe8}
.kicker{margin:0 0 1.2rem;color:#9a9aa6;font-size:.95rem;letter-spacing:.06em}
h2{font-weight:400;font-size:1.05rem;letter-spacing:.12em;text-transform:uppercase;margin:2.4rem 0 .8rem;color:#fde68a}
p{margin:0 0 .8rem}ul{padding-left:1.2rem}li{margin:0 0 .45rem}
a{color:#fde68a;text-underline-offset:3px}
.lede{font-size:1.2rem;color:#ecebe4}
.support{border:1px solid rgba(253,230,138,.35);border-radius:.8rem;padding:.4rem 1.2rem 1rem;margin:2rem 0}
.support h2{margin-top:1rem}.nhs{font-size:1.1rem}
.charities{list-style:none;padding:0}
.try{display:inline-block;margin-top:.4rem;padding:.6rem 1.1rem;border:1px solid rgba(253,230,138,.5);border-radius:999px;text-decoration:none}
.others{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:.4rem 1.2rem}
footer{margin-top:3rem;font-size:.9rem;color:#9a9aa6}
@media (max-width:640px){main{padding-top:2.2rem}h1{font-size:1.8rem}}"""


def page(m):
    url = f"{SITE}/modes/{m['slug']}.html"
    title = f"{m['name']}: {m['search']} | Eigengrau"
    desc = f"{m['lede']} {m['what'].split('. ')[0]}. NHS advice and sleep charity links."
    nhs_name, nhs_url = m["nhs"]
    tips = "".join(f"<li>{H(t)}</li>" for t in m.get("tips", []))
    tips_html = f"<h2>Things that may help</h2><ul>{tips}</ul>" if tips else ""
    urgent = f"<p><strong>{H(m['urgent'])}</strong></p>" if m.get("urgent") else ""
    link = lambda group: "".join(f'<li><a href="/modes/{o["slug"]}.html">{H(o["name"])}</a></li>' for o in group if o is not m)
    charities = "".join(f'<li><a href="{u}" rel="noopener">{H(n)}</a>: {H(t)}</li>' for n, u, t in CHARITIES)
    ld = json.dumps({"@context": "https://schema.org", "@type": "WebPage", "name": title, "description": desc, "url": url,
                     "isPartOf": {"@type": "WebSite", "name": "Eigengrau", "url": SITE + "/"}})
    return f"""<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>{H(title)}</title>
<meta name="description" content="{H(desc)}" />
<link rel="canonical" href="{url}" />
<meta property="og:type" content="article" />
<meta property="og:title" content="{H(title)}" />
<meta property="og:description" content="{H(desc)}" />
<meta property="og:url" content="{url}" />
<meta property="og:image" content="{SITE}/og-image.jpg?v=354" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="{H(CARD_ALT)}" />
<meta property="og:site_name" content="Eigengrau" />
<meta property="og:locale" content="en_GB" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="{H(title)}" />
<meta name="twitter:description" content="{H(desc)}" />
<meta name="twitter:image" content="{SITE}/og-image.jpg?v=354" />
<meta name="twitter:image:alt" content="{H(CARD_ALT)}" />
<meta name="theme-color" content="#16161d" />
<link rel="icon" href="/favicon.ico?v=354" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=354" />
<script type="application/ld+json">{ld}</script>
<style>{STYLE}</style>
</head>
<body>
<main data-testid="mode-page-{m['slug']}">
<!-- Generated by /app/scripts/make_mode_pages.py (Round 287). Edit the script, not this file. -->
<h1>{H(m['name'])}</h1>
<p class="kicker">{H(m['search'])}</p>
<p class="lede">{H(m['lede'])}</p>
<p>You are not alone. This page explains what is happening in plain words, with trusted NHS advice and sleep charities close by.</p>
<section class="support" aria-labelledby="help"><h2 id="help">Help and support</h2>
<p class="nhs"><a href="{nhs_url}" rel="noopener" data-testid="mode-page-nhs-link">NHS advice on {H(nhs_name)}</a></p>
<p>If this is affecting your life, speak to your GP. In an emergency call 999, or 111 for urgent advice.</p>
<ul class="charities">{charities}</ul></section>
<h2>What it is</h2><p>{H(m['what'])}</p>{urgent}
<h2>What it can feel like</h2><p>{H(m['feel'])}</p>
{tips_html}
<h2>The {H(m['name'])} mode</h2>
<p>Eigengrau is a peaceful, and atmospheric experience for those who cannot sleep. {H(m['mode'])}</p>
<p><a class="try" href="/?mode={m['id']}" data-testid="mode-page-open-link">Open the {H(m['name'])} mode</a></p>
<p>Eigengrau is an artistic experience, not medical advice. Some modes use flashing light (never more than 3 flashes per second) and sudden sounds.</p>
<h2>Sleepless modes</h2><ul class="others">{link(MODES)}</ul>
<h2>Sunrise modes</h2><ul class="others">{link(MORNING)}</ul>
<footer><a href="/">Eigengrau</a> · a voluntary sleep health portal, free, with no advertising · <a href="/privacy.html">privacy</a> · <a href="/support.html">support</a></footer>
</main>
</body>
</html>
"""


os.makedirs(OUT, exist_ok=True)
for m in MODES + MORNING:
    with open(f"{OUT}/{m['slug']}.html", "w") as f:
        f.write(page(m))
print("pages:", len(MODES + MORNING))
