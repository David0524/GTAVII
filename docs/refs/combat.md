# References: fights, falls, shooting, reloading, arrests, foot chases

Gameplay, 24 December. What real people do, with where each figure comes from, and how our own movements compare.
**What this list lacks:** I read papers, talks and articles. I cannot watch moving film, so the footage rows below say what the footage is and who has
measured it; nobody here has compared a clip frame by frame with it yet. The movement chat should do that before a clip is called finished.
Two sites refused to be read (CMAJ, Lucky Gunner), so their figures come from search summaries and are marked (s).

## Sources

| # | Source, date, licence | What it shows | Used for |
|---|---|---|---|
| 1 | [Dinu and Louis, boxers' punches](https://pmc.ncbi.nlm.nih.gov/articles/PMC7739747), 2020, CC BY | Hand speed: cross 8.1 m/s, hook 8.9 to 11.2, uppercut 7.3 to 10.2 (junior to elite). The cross starts at the feet: lead foot lifts, rear leg drives. The elbow gives most of a cross, the shoulder most of a hook | Ours (`punch_light`, `punch_heavy`) play on the upper body only: the feet do nothing |
| 2 | [Liu et al., lead straight punch](https://pmc.ncbi.nlm.nih.gov/articles/PMC9798280/), 2022, CC BY | Peak 6.3 to 7.2 m/s, but 4.9 to 5.6 at contact: the fist is already slowing. Shoulder, elbow, wrist speed up and brake one after the other | Where in the clip contact belongs |
| 3 | [Six punch types, 15 amateurs](https://core.ac.uk/download/189160975.pdf) (s) | From the first movement to contact a jab takes about 405 ms, the shortest of six | Our wind-up |
| 4 | [Bruggeman, 59 filmed street fights](https://arxiv.org/html/2501.00027v3), 2026, CC BY-NC-ND | 2 to 9 people, 3.6 on average; bursts of violence of 0.3 to 36 s, pauses from nothing to 95 s | Fights come in bursts with standing off between |
| 5 | [Lindegaard et al., 99 surveillance clips](https://doi.org/10.1177/19485506211042683), 2022, CC BY | In 86 of 99 street conflicts at least one bystander stepped in | Ours cower or walk past |
| 6 | [Robinovitch et al., 2,388 filmed falls](https://pmc.ncbi.nlm.nih.gov/articles/PMC9729006), 2022, not open. Mean age 84: use directions, not strength | Hands or arms go out in 79% of forward landings, 71% sideways, 46% backward; the body turns on the way down in 57% of forward falls | Falls onto the front and side |
| 7 | [Shishov et al., falls measured from video](https://pmc.ncbi.nlm.nih.gov/articles/PMC8544843), 2021, CC BY | Young adults: the head drops 1.1 m and travels 1.0 m; 3.0 m/s down at most; turning up to 415° a second | Check for a fall clip |
| 8 | [Hsiao and Robinovitch 1998, as cited here](https://pmc.ncbi.nlm.nih.gov/articles/PMC6262780) (s) | About 700 ms from losing balance to the ground; the body starts to save itself after some 300 ms; wrist and hip land 38 ms apart | Fall timing |
| 9 | [Force Science sprint study](https://www.police1.com/officer-safety/articles/new-sprint-study-are-you-prepared-for-this-offender-speed-VxoBi64qUopP0oZU), 2013, all rights reserved | From standing: first step a third of a second, then one every quarter; just over 13 mph (5.8 m/s) by the fifth stride; strides grow from 3 to 5 feet. Turn and first step about 1/3 s | How a chase begins |
| 10 | [Police draw times](https://www.policemag.com/articles/rethinking-reaction-time) (s) | 1.5 to 1.7 s from the signal to the first aimed shot out of a holster | Cops' draw |
| 11 | [Revolver reloads: Lucky Gunner](https://www.luckygunner.com/lounge/speed-strip-revolver-reload/), [Ammoland](https://www.ammoland.com/2024/11/speed-strips-vs-speedloaders-keeping-revolver-fight/), [American Rifleman](https://www.americanrifleman.org/content/rapid-reloads-for-revolvers/) (s) | Speedloader 3.5 to 5 s, five rounds from a strip about 9 s, loose rounds slower still, and usual with police until the 1970s | Revolver reload |
| 12 | [Mattson, "A Second Shot", GDC 2024](https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Mattson_Derek_ASecondShot_Notes.pdf) | Why a gun feels right: "almost entirely hit reactions". Hit shapes that bend with the spine; the thigh split so that a knee shot counts; a shot that just missed is judged by where the aim was some frames earlier | Hit reactions first; the aim's memory |
| 13 | [Melee AI of The Last of Us Part II, GDC 2021 report](https://gamedeveloper.com/design/how-naughty-dog-defined-melee-attacks-and-behaviors-in-i-the-last-of-us-part-ii-i-) | Longer tells before a blow than in the older game; hit frame, tracking and safe moments are marks on the clip; each opponent has a place to be | Attack timing kept with the clip |
| 14 | [Rugby tackles in motion capture](https://pmc.ncbi.nlm.nih.gov/articles/PMC8184906) and a [review](https://eprints.whiterose.ac.uk/175304/1/3D%20Biomechanics%20of%20Rugby%20Tackle%20Techniques%20to%20Inform%20Future%20Rugby%20Research%20Practice%20a%20Systematic%20Review.pdf) (s) | The hips and trunk bend before contact; nothing on tackles from behind was found | Our tackle |

Footage of real movement, to be watched and timed by whoever makes the clips; for study, nothing of it may ship:
[NTU CCTV-Fights](https://rose1.ntu.edu.sg/dataset/cctvFights/) (1,000 real fights with the fight marked by frame, for research on request);
[The Police Tapes](https://wikipedia.com/wiki/The_Police_Tapes) (44th Precinct, Bronx, filmed 1976: arrests, how cops of the time stood and held people);
[NYPD surveillance films 1960 to 1980](https://a860-collectionguides.nyc.gov/repositories/2/resources/43) (Municipal Archives: how crowds moved). Behaviour only: the speed of old film has to be checked first.

## Ours beside it (read from the code and the clips, set 3)

| Movement | Real | Ours | |
|---|---|---|---|
| Player's quick punch, start to contact | about 0.4 s | 0.13 s | three times too fast; nobody can move that quickly from standing. Wanted for the feel of the button: then the clip has to begin already loaded, not from hanging arms |
| Opponent's quick punch | about 0.4 s | 0.38 s | right |
| Fall backward | about 0.7 s to the ground | clip of 0.90 s | right, if he lands by 0.7 s and settles after |
| Pushed forward at a walk (`shove_run`) | hands out in 4 of 5 | clip of 1.35 s | hands to be checked in a film |
| Revolver reload | 4 s with a loader, 9 s and more with loose rounds | 2.4 s snub, 2.6 s patrol revolver | much too fast. Every gun plays one clip, a magazine pistol's, 1.67 s; opponents play none, they only say it |
| Bystanders | one steps in at 86 of 99 | none does | story fights could have a man who pulls them apart |

## The worst first (sent to the movement chat, 24 December)

1. **Fists from nowhere.** There is no guard among the clips, so Teddy fights out of his standing or walking pose: arms hanging, feet side by side, then a hand is out. Needs a guard he takes up when a fight begins, steps with the lead foot, and a blow that starts in the rear foot (1, 2).
2. **The man who is hit.** `Hit_Chest` is 0.33 s and `Hit_Head` 0.43 s whatever hit him and from where. Needs directions, a step to catch himself, and time (12).
3. **Revolver reload** with a magazine pistol's clip, and none at all for opponents. Needs: swing out, tip up and eject, rounds in two at a time, close (11).
4. **The tackle.** Two bodies that do not hold each other: hips down and arms round before contact, both go down as one (14).
5. **Getting up** in one clip from the back (2.4 s) and one from the front (2.3 s), the same for the fit, the old and the beaten; a beaten man goes over his side and a knee and holds what hurts.
6. **Recoil** differs by gun, but only the gun is thrown back; the arms follow the grip and the trunk stays still. No measured angles were found; film of a gun held in one and in two hands is wanted.
7. **Standing off.** Between blows nobody circles, backs away or shoves (4).
8. **Arrest.** Hands up, and the game cuts away; there is no clip of turning a man round, taking his wrists, or walking him to the car.
