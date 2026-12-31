# Page for the native readers

Tenderloin '74 is a crime game set in Manhattan in the summer of 1974. Everybody in it is an adult. None of the foreign-language text below has been checked by a native speaker. Please read your language's section and mark each line: **right**, **wrong** (with the right version), or **right, but nobody would have written it in 1974 New York**.

Shops, banks and people are invented. A name that belongs to a real business you know is worth telling us too.

`narrative/tools/native_readers.py --check` fails if Korean or Greek lettering in the game's content isn't on this page.

## Korean

### Signs and papers

| Text | Where the player sees it | What it should mean | Question |
|---|---|---|---|
| 한양집 | Sign of the restaurant Hanyang House, W 32nd St | "Hanyang House": Hanyang is the old name of Seoul, 집 as in a homely restaurant | Natural as a restaurant name? |
| 한국어 교실 | Poster for Saturday classes at the restaurant | "Korean language class" | For grown-up learners: is another word better? |
| 계 — 일요일 | Mrs. Baek's note by the phone, and a card on the restaurant's back room door | "Kye, Sunday": the savings club meets on Sunday | Would she write it this short? |
| 도매 | Price list of a wig wholesaler | "Wholesale" | – |
| 달빛은행 · 서울 | Wall calendar given out by an invented bank | "Moonlight Bank, Seoul" | Believable as a bank? Is there a real one? |
| 1974년 6월 | The same calendar | "June 1974" | – |
| 해마루 | Sign of a handbag wholesaler, W 29th St, with HAEMARU TRADING | An invented name, meant as "sun ridge" | Does it say that? Does it sound like a firm of 1974 or like one of today? |
| 인삼 | Sign of a ginseng shop, W 32nd St, with BAEKDUSAN GINSENG | "Ginseng" | Would a sign in 1974 have used 人蔘 instead? |

### Names and words in Latin letters

| Text | Meant as | Question |
|---|---|---|
| Jung-ho Baek, Mi-sook Baek | Husband and wife, wig importers | Right for their age? She keeps his family name because English speakers call her Mrs. Baek. |
| Noh Bok-soon ("Mrs. Noh") | Cook, left Pyongyang in December 1950 | Right for a woman from the North of that age? |
| kye | The savings club: twelve families, one pot | Is "kye" how it was written then, or "gye", "keh"? |
| Haemaru, Baekdusan, Hanyang | As above | Spelling right for 1974? |

### Food and customs (written in English)

- Menu, 1974 prices: cold noodles $2.25, grilled short ribs $3.95, beef soup with rice $1.85, mung bean pancake $1.25, barley tea 15¢. Small dishes come free and are refilled. Anything missing or wrong?
- Mrs. Noh wants dark buckwheat for the cold noodles of Pyongyang. She tastes them: "Yes." Then: "No. It was colder there. We ate it in winter, on the warm floor, with the door open." Is that true to the memory?
- She says of cheap noodles: "Here they sell me spaghetti." And of the flour: "If it's white, it's a lie."
- Mrs. Baek gives a guest ox-bone soup before asking any question: "Soup first. Ox bones, all night on the fire. Then you talk."
- She serves scorched rice in hot water: "It's for family. Family doesn't pay. Family washes the bowls."
- "Nobody robs twelve Korean grandmothers."
- Please read the scenes of both Baeks and Mrs. Noh in full for tone (`m10_baek`, `m16_baeks`, `m23_mi_sook`, `m30_baeks`, `m31_kye`, `m31_rice`, `side_buckwheat_*`, `side_the_pot_*` in `content/dialogue`). They speak English to everyone. Are they people, or a cliché?

## Tagalog

Only one text in the game is in Tagalog. Nobody speaks it.

| Text | Where | What it should mean | Question |
|---|---|---|---|
| TINDAHAN NI ALING NENA | Sign of a grocery, 532 Ninth Avenue | "Aling Nena's store" | It is a very common shop name. Too common, like a joke, or just right? |

In English, for the same reader: the small print under it, "RICE · DRIED FISH · CALAMANSI WHEN WE CAN"; and the sign of a butcher with Filipino customers at 533, LONG KNIFE MEATS, "PORK CUT THE WAY YOUR MOTHER SAID". Is "long knife" harmless?

## Spanish (Puerto Rican, New York)

| Text | Who or where | What it should mean | Question |
|---|---|---|---|
| Mijo | Carmen to her grown son Teddy, often | "My son" | From a mother born in Mayagüez, or would she say "mi'jo", "nene", "papi"? |
| viejitos | Teddy, about the hotel's old residents | "Dear old people" | – |
| por favor; Hola, Ma | Teddy | – | Natural in his English? |
| caldero, pegao, pernil, arroz con pollo | Carmen's kitchen | Rice pot, crust of the rice, roast pork, chicken and rice | – |
| Ay; ¡Ay, despacio!; cariño; ¡Hola!; mami | Neighbors | "Oh"; "Slowly!"; "dear"; "Hello!"; "mami" to a grown woman | – |
| Doña Inés | A neighbor in a chair | Respectful for an old woman | – |
| ¡Mira, mira!; ¡Cuidado!; Buenas tardes | Chelsea street talk | "Look, look!"; "Careful!"; "Good afternoon" | – |
| AQUÍ VIVIMOS | Sign at the housing march | "We live here" | Would a tenants' march have written this? |
| ¡Radio Caribe Nueva York! … ¡todo el mundo a bailar! | Radio host | "Everybody dance!" | – |
| Saludos … ¡Respeto! | Radio host | "Greetings … Respect!" | – |
| Se fue la luz … ¡No se apaga! | Radio host, in the brownout | "The power went out … It doesn't go off!" | – |
| Mamá, te quiero | Radio host | "Mama, I love you" | – |
| BODEGA LA ESQUINA · CAFÉ · CERVEZA FRÍA | Grocery | "The Corner. Coffee, cold beer" | – |
| BODEGA MI PRIMO · CAFE · CERVEZA · VELAS | Grocery | "My Cousin. Coffee, beer, candles" | Accents left off on purpose, as on many hand-painted signs. |
| LA BUENA HORA · BODEGA · CERVEZA FRIA | Grocery | "The Good Hour" | The same. |
| SE HABLA DE TODO | Card in a grocery window | A joke on "se habla español": "We talk about everything here" | Does the joke work? |
| CAFE CON LECHE | Card in a grocery window | Coffee with milk | – |
| DISCOS RITMO ALTO; LO ÚLTIMO DE LA ISLA | Record shop, W 42nd St | "High Rhythm Records"; "The latest from the island" | – |
| La Perla de Cantón | Cuban-Chinese lunch counter | "The Pearl of Canton" | – |

Songs and bands on the radio, all invented: Calle Treinta y Uno; El Hombre del Sobre ("The Man with the Envelope"); Boogaloo en la Ocho; Máquina de Coser ("Sewing Machine"); Bolero para Carmen; La Ciudad Sin Plata ("The City without Money"); Orquesta Brisa Nueva, Tito Almeyda y su Conjunto, Los Hermanos Quintero, Celia Rubio, Trio Malecón, Johnny Pabón Sextet. These recordings are finished, so only a real mistake would be changed.

## Greek

| Text | Who or where | What it should mean | Question |
|---|---|---|---|
| ΚΑΦΕΝΕΙΟ ΚΑΣΤΟΡΙΑ | Sign of the furriers' coffeehouse | "Coffeehouse Kastoria" | – |
| ΧΟΡΟΣ | Poster for a dance of the Kastorian Society, August 15 | "Dance" | A dance on the day of the Dormition itself: possible, or the evening before? |
| Kyrie Varelas | A widow to Nick | "Mr. Varelas", as an address | Would she say "Kyrie Varela"? |
| Niko, Nikos | Friends and his wife to Nick | – | When does each use which? |
| tavli | Board game in the coffeehouse | Backgammon | – |

Nick invents proverbs that begin "In Kastoria we say". They are his own jokes and not real sayings: "the beaver doesn't ask who wears the coat"; "a promise is a coat with no lining"; "a signature is a small fence". Is any of them close to a real one, or offensive?

His wife Eleni keeps the fast before August 15, and on the last evening says: "The fast ends tonight. Tomorrow we eat, Nikos. Both of us. At one table." Right?

## Italian (Ninth Avenue shop signs)

FORNO SANTORELLA (bakery), LATTICINI MARZOLINA (fresh cheese), SALUMERIA BONACORTE (cured meat, sandwiches), PANETTERIA ALBADORO (bakery), SFOGLIATELLE (pastry). The family names are invented. Any wrong word for the trade?
