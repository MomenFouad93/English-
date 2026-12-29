# Course spec: spoken English with an Arabic-speaking instructor

Learner: Egyptian engineer, understands English well, freezes when he must SPEAK. Listens in the car. The course must make HIM talk more than half of the time.
An instructor (warm, direct, Egyptian colloquial, like a good private teacher, not a news reader) explains in Arabic, then gives an Arabic sentence and the learner says it in English in a silent gap, before hearing the model.

One file per level: `content/course/l<N>.json`
```
{
 "n":1, "title":"Yourself and your day", "ar":"نفسك ويومك",
 "can":["أقدر ..." x4],                       what he can do after the level (short, Egyptian Arabic)
 "lessons":[ LESSON x5 ],
 "exam":{
   "ar":["2-3 spoken Arabic sentences: what to do in the video"],
   "q":"The task in English, spoken by the examiner, 1-2 sentences",
   "sec":75,                                   60 to 120, grows with level
   "points":["..." x5],                        Arabic checklist he uses while watching his own video. Observable facts, e.g. "بدأت من غير ما أسكت أكتر من ثانيتين", "استخدمت جملتين على الأقل من الليفل"
   "follow":["English follow-up question" x3],
   "model":["English sentence" x5-8]           a natural spoken answer
 }
}
LESSON = {
 "id":"l1-1", "title":"Introduce yourself", "ar":"قدّم نفسك",
 "intro":["..."],     3-4 Arabic sentences: what we talk about today, why it matters in his real life, what to focus on. Vary the openings between lessons.
 "warm":{"ar":"Arabic: asks him to answer in any English he has, no preparation","en":"A simple English question","sec":12..20},
 "teach":[ 4 x {
    "p":"One complete, natural, useful English sentence or fixed phrase that carries the pattern (4-10 words)",
    "ex":["1-3 Arabic sentences: when we use it, how it feels, and the mistake Arabic speakers make. Teacher talk, concrete."],
    "drills":[ 3 x {"ar":"Arabic sentence to say in English, natural Egyptian","en":"The English, same pattern, new content, 5-12 words"} ]   easy to harder, about HIS life or work
 }],
 "talk":{"who":"Sara, a colleague from France","sex":"f|m","set":["1-2 Arabic sentences: where are you, who is this, what do you want"],
    "lines":[ ["T","English line of the other person"], ["Y","Arabic: what to say now (قوله إن ... / اسألها عن ...)","Natural English model"], ... ]},   4-6 exchanges, starts with T, ends well, reuses the lesson's patterns
 "free":{"ar":["Arabic: 1-2 sentences, talk alone about ..."],"en":"The question in English","sec":40,"use":["phrase" x3],"model":["English sentence" x4-6]},
 "end":["2-3 Arabic sentences: what he should keep, and one tiny real task for today (say it to a colleague, in a meeting, to himself)"]
}
```

Hard rules
- Arabic: Egyptian colloquial, simple spelling, NO Latin letters and NO digits anywhere in Arabic fields (write numbers and names of tools in Arabic words/letters: "تيمز", "باور بوينت", "الساعة تلاتة"). Never read English words inside Arabic: say "الجملة دي" and let the English clip play right after. Each Arabic sentence max 22 words; it will be read by a text-to-speech voice. Address him as masculine "إنت". No religion or politics jokes, no alcohol, no dating.
- Arabic "ar" in drills is the MEANING in natural Egyptian, unambiguous enough that the English is the obvious answer. If a specific phrase is wanted, the Arabic must lead to it.
- English: natural current international spoken English, contractions, correct. Numbers in words. No em dashes, straight quotes only, no emojis, no brackets.
- True explanations only. Do not invent grammar rules. Do not over-explain grammar terms.
- Every drill must be answerable with the pattern just taught. New vocabulary in a drill max one word, and it should be common.
- Real life content: Egypt, family, traffic, food, factory, colleagues abroad. Each lesson has its own angle; no repeated drill sentences across the level.
- No real company or person names.
- Difficulty rises lesson by lesson: level 1 about A2+/B1, level 4 about B1+, level 8 about B2+/C1.
