# Content spec for "Say Again" (spoken work-English trainer)

Learner: Egyptian senior maintenance/automation engineer in a pharmaceutical plant. Intermediate-upper. He UNDERSTANDS most English but
cannot recall words fast when speaking in meetings. He practises while driving: audio plays a cue, he says the phrase aloud, then hears it.

Each pack is a JSON file `packs/<id>.json`:
{"id":"meetings","title":"Run the meeting","ar":"إدارة الاجتماع","items":[ITEM x 20]}

ITEM = {
 "p":  the target phrase. A reusable spoken CHUNK of 2-7 words, not a single dictionary word. Natural international business English.
       No "..." , no slashes, no brackets, no placeholders like "something/sb". Must be sayable on its own. e.g. "push the meeting back"
 "ar": natural short Arabic meaning, Egyptian-friendly, no diacritics. e.g. "نأجل الاجتماع لوقت بعد كده"
 "cue": ONE short spoken English sentence (max 14 words) that makes him recall p WITHOUT containing p's key words.
        It describes the situation. e.g. "You want to move the meeting to a later time."
 "s":  one natural example sentence, 8-16 words, containing p EXACTLY (same words, same order, case-insensitive),
       realistic for a pharma plant / engineering / corporate setting. Split into 2 or 3 breath groups with " | ".
       e.g. "Can we push the meeting back | to Thursday afternoon?"
 "n":  optional, max 14 words: a usage tip or the typical mistake of Arabic speakers. e.g. "Not 'postpone the meeting back'." Give one for about half of the items.
}
Rules: valid JSON, straight quotes/apostrophes only, no emojis, no em dashes. Numbers in p, cue and s written as words
(e.g. "ninety percent", not 90%). Spell acronyms he would say as letters normally (GMP, KPI, PLC, OEE). No company names, no real people.
No duplicates inside or across packs. Vary sentence openings. Order items from most useful to less. British or American both fine, spelling American.
Every "s" must make sense read aloud by a text-to-speech voice. Every "p" must be something people really say in 2026 offices, not textbook English.
