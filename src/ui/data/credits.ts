/**
 * Credits and attributions for every stream. Each stream appends its own section here (or sends the
 * UI stream a line); the full licence texts come from public/data/ui/licences.json (tools/ui/credits.ts).
 * Sources checked 2026-11-26: DATA_SOURCES.md, public/fonts/LICENSES.md, docs/AUDIO_SOURCES.md (audio
 * branch), tools/characters (characters branch), the narrative content notes.
 */
export interface CreditSection { title: string; lines: { role?: string; text: string; href?: string }[] }

export const CREDITS: CreditSection[] = [
  { title: 'Tenderloin \'74', lines: [
    { text: 'An open-world story set in Manhattan\'s Tenderloin, summer 1974.' },
    { text: 'Every business, brand, vehicle make, newspaper and person in the game is invented. Real places appear as they stood in 1974.' },
  ] },
  { title: 'Data sources', lines: [
    { role: 'Streets, landmarks, subway entrances', text: 'Map data © OpenStreetMap contributors, available under the Open Database License (ODbL 1.0).', href: 'https://www.openstreetmap.org/copyright' },
    { role: 'Building footprints and heights', text: 'NYC Building Footprints, NYC Office of Technology & Innovation, NYC Open Data (terms of use).', href: 'https://opendata.cityofnewyork.us/overview/#termsofuse' },
    { role: 'Year built, land use', text: 'PLUTO, NYC Department of City Planning, NYC Open Data (terms of use).' },
    { role: 'Shorelines and boroughs (map zoom-out)', text: 'Borough Boundaries, NYC Department of City Planning, NYC Open Data (terms of use); New Jersey county outlines, U.S. Census Bureau cartographic boundary files (public domain).' },
    { role: 'Terrain', text: 'Derived from the footprint dataset\'s ground elevations (NAVD88).' },
    { role: '1974 corrections', text: 'Buildings dated against three sources; towers built after 1974 replaced by period stand-ins (docs/PERIOD_AUDIT.md).' },
  ] },
  { title: 'Period reference', lines: [
    { text: 'DOCUMERICA (US Environmental Protection Agency, 1971–1977), US National Archives. Public domain.', href: 'https://catalog.archives.gov/' },
  ] },
  // Characters (licence obligation, oversight 9.3): mirrors src/characters/credits.ts CHARACTER_CREDITS_HTML, which
  // characters keep; tests/credits.test.ts fails if a "title" by author there is missing here. Register: docs/licenses/ASSETS.md.
  { title: 'Characters', lines: [
    { role: 'Bodies, garments and hair', text: 'MakeHuman community assets (makehumancommunity.org), CC0 unless noted below.', href: 'http://www.makehumancommunity.org' },
    { role: 'Garments', text: 'By MargaretToigo (MRT) and Namuhekam. CC0.' },
    { role: '"Winter coat" by punkduck', text: 'CC BY 3.0, modified (refitted, recolored).', href: 'https://creativecommons.org/licenses/by/3.0/' },
    { role: '"Elvs Male Shirt w/tie tucked1" by Elvaerwyn', text: 'MakeHuman community asset 1799. CC BY, modified (refitted, recolored, combined into the patrol uniform).', href: 'https://creativecommons.org/licenses/by/4.0/' },
    { role: 'Faces', text: 'ICT-FaceKit, © 2020 USC Institute for Creative Technologies, MIT License. Microsoft Rocketbox avatars and motion capture, © Microsoft Corporation, MIT License.' },
    { role: 'Movement', text: 'The 100STYLE Dataset, Ian Mason, CC BY 4.0. Open Motion Project by ACCAD / The Ohio State University, CC BY 3.0. Both retargeted and modified; the authors do not endorse this game.' },
    { role: 'Animation', text: 'Quaternius Universal Animation Library. CC0.' },
    { role: 'Captured walks', text: 'The 100STYLE Dataset, Ian Mason. CC BY 4.0, modified (retargeted and edited).', href: 'https://creativecommons.org/licenses/by/4.0/' },
    { role: 'Cloth detail', text: 'Poly Haven fabric scans. CC0.' },
    { text: 'The authors do not endorse this game.' },
  ] },
  { title: 'Interiors and vehicles', lines: [
    { role: 'Furniture and props', text: 'Poly Haven models by Kirill Sannikov, Kuutti Siitonen, Aron Łyczek, Ulan Cabanilla, Luca B, Fernando Quinn, Josh Dean, Maximilian Schuster, Mateusz Sadek, MP, Serhii Khromov, Yann Kervran, Antanas Kep, John Hutcheson, JN_3DPRINTINGNERD, Niklas, James Ray Cock, Rob Tuytel and Rico Cilliers. CC0, credited as a courtesy.', href: 'https://polyhaven.com' },
    { role: 'Surfaces', text: 'ambientCG (Lennart Demes and contributors) and Poly Haven textures. CC0, credited as a courtesy.', href: 'https://ambientcg.com' },
  ] },
  { title: 'Sound', lines: [
    { text: 'Most of what you hear is synthesized by code in this project (docs/AUDIO_SOURCES.md).' },
    { role: 'Car engines', text: 'Recordings by inspire153, romanholtwick and dudebrobrodude on Freesound, cut and re-voiced. CC0, credited as a courtesy.', href: 'https://freesound.org' },
    { role: 'Street recordings', text: 'Field recordings from Freesound, CC0; each recordist is listed in docs/licenses/ASSETS.md.' },
    { role: 'Voices', text: 'Rendered from our own script with the Kokoro-82M speech model (Apache License 2.0) and eSpeak NG at build time; only the audio ships.' },
  ] },
  { title: 'Type', lines: [
    { role: 'TeX Gyre Heros, Heros Cn, Schola, Cursor', text: 'Copyright 2006, 2009 B. Jackowski and J. M. Nowacki on behalf of TeX users groups (GUST e-foundry). GUST Font License. Shipped as renamed subsets ("T74 …").' },
    { role: 'Libre Franklin', text: 'Copyright 2020 The Libre Franklin Project Authors. SIL Open Font License 1.1.' },
    { role: 'Patrick Hand, Caveat, Cedarville Cursive', text: 'The Pocketbook hands. Copyright their authors. SIL Open Font License 1.1.' },
  ] },
  { title: 'Software', lines: [
    { role: 'three.js', text: 'Copyright © 2010–2026 three.js authors. MIT License.' },
    { role: 'Rapier physics', text: 'By Dimforge. Apache License 2.0.' },
    { role: 'Basis Universal transcoder', text: 'Copyright Binomial LLC. Apache License 2.0.' },
  ] },
  { title: 'Made with', lines: [
    { text: 'Engine and city, narrative, simulation, vehicles, characters, interiors, gameplay, audio, and UI & cinematics workstreams.' },
  ] },
];
