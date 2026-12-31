import { RoomPeople, ROOM_PEOPLE } from './characters/render/roomPeople';
import { FRONT } from './characters/render/roomLight';
import { personLight } from './interiors/runtime/peopleLight';
let roomPeople: RoomPeople | null = null;
import { HERO_BUILDINGS, HERO_GROUPS } from './world/exteriors/buildings';
import { NearEscapes } from './world/exteriors/escapeParts';
import { AirShot } from './world/AirShot';
import { charactersActors } from './cinematics/charactersActors';
import * as THREE from 'three/webgpu';
import './ui/theme.css';
import { bootUi } from './ui';
import type { UiHost, StreetRec } from './shared/uiHost';
import { Emitter, type UiEvents } from './shared/uiEvents';
import { installVertexBufferGuard } from './render/vertexBuffers';
import { viewRect } from './engine/viewRect';
import { createRenderer, webglForced } from './engine/renderer';
import { frameStateGuard } from './render/frameState';
import { installBuildBudget, staged } from './render/buildBudget';
import { keepShaders } from './render/keepShaders';
import { guardShaderOutputs } from './render/shaderOutputs';
import { applyLoss, type LossPhase } from './engine/graphicsLoss';
import { pictureOut } from './ui/screens/PictureOut';
import { frameBudget, installAsyncLinks } from './render/asyncLinks';
import { installShadowDepthOnly, shadowDepthOnlyStats } from './render/shadowDepthOnly';
import { installNodeBuildStats } from './render/nodeBuildStats';
import { installStillTables } from './render/stillTables';
import { PRESETS } from './engine/quality';
import { adapterFacts, benchVerdict, cacheKey, loadVerdict, median, pickTier, saveVerdict, SCALED_RES, to1080, ultraGates } from './engine/tier';
import { World } from './world/World';
import { loadSkyline } from './world/Skyline';
import { Fringe, type SkyBox } from './world/Fringe';
import { Atmosphere } from './world/Atmosphere';
import { FlyCamera } from './camera/FlyCamera';
import { ThirdPersonCamera } from './camera/ThirdPersonCamera'; // UI-written, engine-reviewed and owned (CAMERA_SPEC); replaces OrbitCamera
import { CameraDirector } from './camera/CameraDirector';
import { DebugHud, FrameStats } from './engine/debug/DebugHud';
import { unproject } from './shared/geo';
import { SIDEWALK_H } from './world/meshBuilder';
import { loadTerrain, heightAt, CURB_HEIGHT } from './shared/terrain';
import { Input, type ButtonAction } from './input/Input';
import { loadReport } from './engine/debug/LoadReport';
import { AdaptiveResolution } from './engine/AdaptiveResolution';
import { Parks } from './world/Parks';
import { StreetFurniture, subwayStairBoxes } from './world/StreetFurniture';
import { FLORA, floraMaterial } from './world/streets/flowerKit';
import { ironPaint } from './world/streets/ironPaint';
import { SignalHeads } from './world/SignalHeads';
import { createGameplay, prefetchGameplayContent, type GameplayGlue } from './engine/GameplayGlue';
import { Ladders, type LadderMark } from './engine/Ladders';
import { Elevators, elevatorBanks, wayByElevator, type ElevatorBank } from './engine/Elevators';
import { followStep } from './engine/companionFollow';
import { npcSeed } from './engine/npcSeed';
import { createEdgeLook, createTopView } from './engine/edgeLook';
import { SharedButton, carFirst } from './input/sharedButton';
import { createFightCam } from './engine/fightCam';
import { deadTurnsOf } from './ui/map/Route';
import { hurtBy } from './ui/hurtWords';
import { ahead, before, createTalkCuts, inTheWay, type Talker } from './engine/talkShot';
import { createTalkLight, liftSpeaker, roomSource } from './engine/talkLight';
import { held, MarchSigns, type Bearer } from './engine/marchSigns';
import { createMarchGlue, type MarchSim } from './engine/marchGlue';
import { landWaitS, RoomSight, waitForFloor, waitStep, type FloorWait } from './engine/floorWait';
import { skinOf } from './cinematics/faceLight';
import { createSweep } from './engine/sweep';
import { createInterval } from './engine/interval';
import { arrivalYaw, carTalk, driverTalk, eyeToEye, fightSide, firstPole, frameSide, hides, inFull, phoneSide } from './engine/sceneFrame';
import { FrameGuard } from './engine/FrameGuard';
import { bindRandomEvents, type RandomEventNotice } from './engine/RandomEventGlue';
/** narrative's trigger files (gameplay request 25): street encounters (enc_*), overheard talk (amb_*, grate_*, m01_*) */
const VEHICLE_ROLES = ((Object.values(import.meta.glob('/content/vehicle_roles.json', { eager: true, import: 'default' }))[0] as { roles?: Record<string, { class: string; model?: string; livery?: string; paint?: string; variant?: number }> } | undefined)?.roles ?? {});
const RELATIONSHIP_SEEDS = (Object.values(import.meta.glob('/content/relationship_seeds.json', { eager: true, import: 'default' }))[0] ?? {}) as { seeds?: Record<string, number> };
/** what the city says the day after (gameplay/meta/cityAnswers.ts) */
const AFTER_TALK = Object.values(import.meta.glob('/content/after_talk.json', { eager: true, import: 'default' }))[0];
const ROOMS_FILE = Object.values(import.meta.glob('/content/interiors.json', { eager: true, import: 'default' }))[0];
const FOOD_FILE = Object.values(import.meta.glob('/content/food.json', { eager: true, import: 'default' }))[0];
const ROOM_TALK = Object.values(import.meta.glob('/content/room_talk.json', { eager: true, import: 'default' }))[0];
type Overhear = import('./audio/dialogue/dialogue').DialogueSystem['overhear'];
const COMPANIONS = (Object.values(import.meta.glob('/content/companions.json', { eager: true, import: 'default' }))[0] ?? {}) as CompanionFile;
const SCENE_TRIGGERS = (Object.values(import.meta.glob('/content/cutscene_triggers.json', { eager: true, import: 'default' }))[0] as { triggers?: SceneTrigger[] } | undefined)?.triggers ?? [];
const besideHim = new CompanionTalk(COMPANIONS);
const DAYS_THAT_WAIT = (Object.values(import.meta.glob('/content/calendar.json', { eager: true, import: 'default' }))[0] as { waits?: Wait[] } | undefined)?.waits ?? [];
const NEXT_DAY = Object.values(import.meta.glob('/content/next_day.json', { eager: true, import: 'default' }))[0];
const TRIGGER_FILES = Object.values(import.meta.glob('/content/triggers/*.json', { eager: true, import: 'default' })) as unknown[];
import { nearestRest, isHome, CANT_REST, hoursUntil, bindSkips, fadeThrough, isBlack, type RestSpot } from './engine/Rest';
import { castEntries, speakerName } from './cinematics/content'; import { EXTRAS, partAt } from './cinematics/extras';
import { startFineTextures, fineStats, onNearFine, setFineBusy, loadTexture, setTextureCap } from './render/Textures';
import { ExteriorHeroes, floodlitOn, updateTower } from './world/ExteriorHeroes';
import { lightShaft } from './render/lightShaft';
import { crownLight } from './vegetation/crowns';
import { materialLibrary } from './render/MaterialLibrary';
import { lightPropsByVolume } from './render/irradianceVolume';
import { createCastPeds } from './engine/CastPeds';
import { RoomFood } from './food/RoomFood';
import { FOOD_PLACES } from './food/places';
import { SitMeal, MEAL, stoolBy, plateAt, mealShot, mealShotOut, cookLine, type Seat as MealSeat } from './engine/sitMeal';
import { createCombatantBodies } from './engine/CombatantBodies';
import { createCastBodies, type CastHandle } from './engine/CastBodies';
import { createCastStage, eyesOver, talkerOf, type StageBody } from './engine/CastStage';
import { streetSpots } from './engine/streetSpot';
import { isTelephone, onTheLine, RECEIVER } from './engine/onTheLine';
import { RoomTalk } from './engine/RoomTalk';
import { AfterTalk } from './engine/AfterTalk';
import { ShopTalk, isStaff, type Bark, type Look } from './engine/ShopTalk';
import { isDimNight } from './mission/activities';
import { paperFor, type NewsPage } from './engine/DailyPaper';
import { drawNumber } from './gameplay/economy/gambling';
import { NUMBER_MAX_STAKE } from './gameplay/economy';
import NEWS_JSON from '../content/newspapers.json';
import { HERO_CHILDREN, shopRoomName } from './interiors/heroChildren';
import { createMissionAgents } from './engine/MissionAgents';
import { createGunplayFx, gunplayLights } from './engine/GunplayFx';
import { itemThumb } from './render/itemThumb';
import { hasItemModel } from './render/itemModels';
import { doorWalk, findDoor } from './engine/DoorSteer';
import { thumbQueue } from './render/thumbQueue';
import { Storefronts } from './world/Storefronts';
import { HorseViews } from './vehicles/horse/HorseViews';
import M1_JSON from '../content/missions/dusk_on_broadway.json';
import { createGroundItems } from './engine/GroundItems';
import { createBurden, loadAt } from './engine/Burden';
import { FOOD_SCENES, serve, clear, type FoodScene } from './food/scenes';
import { clubOf, showBlow, showReload } from './engine/fightShow';
import { createCutsceneTrafficHold } from './engine/CutsceneTrafficHold';
import { applyHit, applyCover, type GameplayCover } from './characters/gameplayHooks';
import { createAudio } from './engine/AudioGlue';
import { createInteriors, useLightBlocks, type Interiors } from './interiors';
import { useCompressedRooms } from './interiors/runtime/roomTextures';
import { Driving, type SavedCar, parkedId } from './engine/Driving';
import { VendorCarts, CART_REACH, type VendorSim } from './engine/vendorCarts';
import { createMissions } from './engine/MissionGlue';
import { gameplayTouch } from './ui/touch/adapters';
import type { MissionRuntime, SavedMission } from './mission/MissionRuntime';
import { GpuPasses } from './engine/debug/GpuPasses';
import { warmClasses, warmProviders, registerWarmup, lateWarmProviders, warmPassStarted, ShadowWarmer, setShadowWarmer, queueShadowWarm } from './render/warmup';
import { Bench, type BenchCase } from './engine/debug/Bench';
import { FrameProfile } from './engine/debug/FrameProfile';
import { AutoQuality, ladder, rememberedLevel, ULTRA_RUNGS } from './engine/AutoQuality';
import { buildReport, mountReportButton, perfSamples } from './engine/debug/PerfReport';
import { Physics } from './physics/Physics';
import RAPIER from './shared/rapier';
import { G, groups } from './shared/physicsGroups';
import { PlayerController } from './player/PlayerController';
import { StandInBody, type PlayerBody } from './player/StandInBody';
import { Party } from './player/Party';
import { SaveManager } from './save/SaveManager';
import { registerSection, type SaveData } from './save/schema';
import { CompanionTalk, type CompanionFile } from './engine/companionTalk';
import { scenesAhead, type SceneTrigger } from './cinematics/triggers';
import { cutsceneCastIds } from './cinematics/content';
import { dayPasses, eveFor, type Wait } from './world/calendar';
import { calendar, nightHold, worldClock, clockLabel, tickClock, setTime, advance as advanceClock } from './world/Clock';
import { poleObstacles } from './world/streets/poleObstacles';
import { poleMaterial } from './world/streets/poleKit';
import { buildStreetLights, placeStreetLights, setStreetLightsOn, updateStreetLightShadows, setPoleShadowRadius, streetLightUniforms } from './world/StreetLights';
import { buildLampGrid, type Lamp } from './world/lampField';
import { vertexColor } from 'three/tsl';
import { PowerGrid, type PowerSave } from './world/PowerGrid';
import { applyLampLight, setLampGrid, setLampJitters, lampUniforms, lampIrradiance } from './render/lampLight';
import { groundSkyView } from './render/GroundMaterial';
import { wetU, WetMap } from './render/wetness';
import { weather, updateWeather, saveWeather, loadWeather, weatherParams, type WeatherSave } from './world/weather';
import { Rain } from './world/Rain';
import { evenRain, updateWetSurfaces, wetFloor, wetWall } from './render/wetSurfaces';
import { RainShelter } from './render/RainShelter';
import { StreetGlow } from './render/streetGlow';
import { Steam } from './render/Steam';
import { Spray } from './render/Spray';
import { attachCloudShade, blockShade, slide as cloudSlide, updateCloudShade } from './render/cloudShade';
import { STAND_OUT_CIRCLES } from './world/exteriors/fifth/standOut';
import { cloudCover, cloudsFor, dawnFogAt, hazeAt, heatAt, hotDay, mistAt, type Clouds } from './world/air';
import { attachHaze, updateGroundFog, updateHaze } from './render/haze';
import { heat } from './render/Shimmer';
import { Windblown } from './world/Windblown';
import { windiness } from './world/gusts';
import { setHairWind } from './characters/hair';
import { STEAM_VENTS } from './world/steamVents';
import { Lightning } from './render/Lightning';
import { storm, stormy, updateStorm } from './world/storm';
import { coverOf } from './engine/audioHooks';
import { airAt, climate, heatOf, holdClimate, updateClimate, wetAt } from './world/climate';
import { mirrorSky } from './render/WetReflections';
import { LampSpots, LAMP_SPOT_BUDGET } from './render/lampSpots';
import { Locator } from './world/Districts';
import { settings } from './settings/Settings';
import { facadeUniforms } from './render/FacadeMaterial';
import { PostFX, postUniforms } from './render/PostFX';
import { lookLevels, applyLook } from './render/look';
import { lookOf, type LookName } from './render/lookName';
import { BakedLight, bakedWeight } from './render/gi/BakedLight';
import { setBakedWeight } from './vegetation/gi';
import { wantsBake } from './render/gi/wantsBake';
import { setWetFloor, setWetSource } from './vegetation/wet';
import { Pigeons } from './wildlife/Pigeons';
import { leadHead } from './engine/warmLead';
import { keepWarm } from './render/keptWarm';
import { HOLD_MS, NEAR_M, NearStreet, streetLine } from './engine/nearStreet';
import { LensCars } from './engine/lensCars';
import { JumpCover } from './engine/jumpCover';
import { FirstPicture } from './engine/firstPicture';
import { CityEdge, laneSpot, type Spot } from './engine/cityEdge';
import { Simulation, type ArchetypeDef } from './sim';
import { DIMS as VEHICLE_DIMS } from './sim/traffic';
import { ContactShade, type Mover } from './render/gi/ContactShade';
import { createCharacterFactory, prefetchCharacterAssets, type CharacterFactory } from './characters';
import { MODEL_BY_ID } from './vehicles/models';
import { downWord, eaten } from './gameplay/items/edible';
import { shopDoors, onStreet, nearestDoor, nearestCounter, localArea, Greeter, refusal, closedSign, COUNTER_REACH, type LocalGoods, type ShopDoor } from './engine/ShopDoors';
import { variantOf } from './vehicles/assets';
import { PrebuildPool } from './characters/prebuild';
import { goodsTexCap } from './interiors/goodsAtlas';
import { createVehicleFactory, rackMesh, renderThumbnailBlob, addFireLight, CarLightPool, updateCarLights, setGroundLightLevel, setVehicleViewCamera, createStaticCar, setVehicleEnvironment, setVehicleEnvironmentIntensity, vehicleEnvironmentTexture, setVehicleShadowWarm } from './vehicles';

/**
 * URL parameters (all optional):
 *   quality=low|medium|high|ultra   webgl=1 (force WebGL2 backend)   hud=0|1   minimap=0   touch=1
 *   cam=x,y,z,yawDeg,pitchDeg        start in photo (free) camera at this pose (screenshot rig)
 *   at=x,z,headingDeg                start on foot at this point instead of the Flatiron spawn
 *   title=0                          skip the title screen (implied by cam= and at=)
 *   debug=1                          developer tools: the free-camera toggle (P) and its key hints
 *   sim=0                            no ambient traffic / pedestrians (sim=1 is the sim stream's debug view)
 */
type Mode = 'onfoot' | 'photo';

async function main() {
  if (new URLSearchParams(location.search).has('vehicles')) return void (await import('./vehicles/testlot/TestLot')).runTestLot(); // vehicles workstream test scene
  if (new URLSearchParams(location.search).has('characters')) { await (await import('./characters/test/CharactersTest')).runCharactersTest(); return; } // characters workstream test scene
  if (new URLSearchParams(location.search).has('interiors')) return void (await import('./interiors/test/testScene')).runInteriorsTest(); // interiors workstream test scene
  loadReport.mark('main');
  if (new URLSearchParams(location.search).has('gameplay')) return void (await import('./gameplay/scene/GameplayScene')).runGameplayScene(); // gameplay test scene (?gameplay=1)
  const params = new URLSearchParams(location.search);
  // street pool: Low 240, High 500 (perf gate, 10 Dec: 650 doubled crowd p95; the far-walker LOD brought the sim step
  // at 650 from 2.4 to 1.9 ms in Node, so perf can re-test it with ?peds=650)
  const streetPool = () => (quality.name === 'low' ? 240 : Math.max(100, Math.min(800, +(params.get('peds') ?? 500) || 500)));
  if (params.has('audio')) return void import('./audio/test/entry').then((m) => m.startAudioTest(params)); // audio workstream test scene / offline harness
  // tier selection (engine/tier.ts, plan section 2): ?quality=, then Settings, then auto (Ultra gates + cached benchmark verdict)
  const coarse = matchMedia('(pointer: coarse)').matches, presetSetting = String(settings.get('qualityPreset') ?? 'auto');
  const autoTier = !params.get('quality') && presetSetting === 'auto' && !coarse;
  const facts = autoTier ? await adapterFacts(webglForced()) : null;
  const buildId = (document.querySelector('script[type="module"][src]') as HTMLScriptElement | null)?.src.split('/').pop() ?? 'dev';
  const tierKey = facts ? cacheKey(facts.info, buildId) : '';
  const tier = pickTier({ url: params.get('quality'), preset: presetSetting, coarse, gatesFail: facts ? ultraGates(facts) : null, cached: facts && params.get('tierbench') !== '1' ? loadVerdict(tierKey) : null });
  if (params.get('tierbench') === '1' && tier.name === 'ultra') tier.bench = true; // ?tierbench=1: re-run the benchmark
  const quality = { ...PRESETS[tier.name] };
  ROOM_PEOPLE.on = params.has('roomlight') && params.get('roomlight') !== '0'; // people take their room's light; before any material is made. Off until its cost on Low is measured clearly under 2 % (oversight, 31 Dec)
  evenRain.on = params.has('wetlite') ? params.get('wetlite') !== '0' : quality.name === 'low'; // before any material is made
  // 9.4 gate (Low textures): exteriors' facade sets, the PBR material sets (2D and MaterialLibrary arrays) and vegetation's
  // maps load their 512 files at 256 on Low; sign lettering stays 512 (set before any load starts)
  if (quality.name === 'low' && params.get('texcap') !== '0') setTextureCap(256, ['textures/exteriors/', 'textures/materials/', 'textures/streets/cover_', 'vegetation/'], ['textures/exteriors/signs/']);
  const app = document.getElementById('app')!;
  const { renderer, backend } = await createRenderer(app, quality.pixelRatio, { timestamps: tier.bench });
  // P0 2026-12-17: in the main loop's render a new pipeline links without blocking (its object draws once linked, a frame
  // or a few later) instead of freezing the frame: the card, the warm passes, the opening and play alike. One-shot
  // renders elsewhere keep three's synchronous links. ?asynclink=hidden: only behind the title/veil/card and on warm
  // slices; ?asynclink=0: off
  const linkMode = params.get('asynclink') ?? 'loop';
  const links = installAsyncLinks(renderer, linkMode === '0' ? 'off' : 'scoped');
  // opaque materials draw depth-only shadow programs (vehicles 9bc7a67e6, renderer-wide; ?shadowcolor: three's own)
  installShadowDepthOnly(renderer);
  const still = params.get('stilltables') !== '0' ? installStillTables(renderer) : null; // unchanged position tables are not sent again
  const nodeBuilds = installNodeBuildStats(renderer);
  const frameState = frameStateGuard(renderer);
  // the Ultra ladder has its own rungs in front, so its remembered levels live under their own key (u1)
  const ultraLadder = quality.name === 'ultra' && (backend === 'webgpu' || params.get('ultrapost') === '1');
  const autoqKey = () => `${quality.name}|${backend}|${screen.width}x${screen.height}${ultraLadder ? '|u1' : ''}`;
  const prof = new FrameProfile();
  const vbGuard = new URLSearchParams(location.search).get('vbguard') === '0' ? { packed: -1, max: 8 } : installVertexBufferGuard(renderer, quality.name === 'ultra'); // WebGPU: meshes over 8 vertex buffers are interleaved (the 'floating heads' bug)
  loadReport.mark('renderer');
  // a device lost before boot gets as far as the handler further down (which may never happen: boot waits on the device)
  let lossWired = false;
  const showLoss = (reason: string) => void pictureOut({ on: () => () => undefined } as unknown as UiHost).show({ reason, saved: null });
  void (renderer as unknown as { backend?: { device?: { lost?: Promise<{ reason: string }> } } }).backend?.device?.lost?.then((i) => {
    setTimeout(() => { if (lossWired) return; lossWired = true; if (applyLoss('boot') === 'reload') location.reload(); else showLoss(`webgpu device lost (${i.reason})`); }, 1000);
  });
  // request 27: the run seed (sim + gameplay), carried on every bug report as __T74.seed; ?seed= to replay one
  const runSeed = Number(params.get('seed') ?? 1974) >>> 0;
  const adaptMode = () => params.get('adapt') ?? (lookLevels.adapt ? '2' : '0'), adaptOn = () => adaptMode() === '1' || adaptMode() === '2'; // ?adapt=1 (2: the sky left out): eye adaptation from the baked light, at most a stop (render/gi)
  const expMul = Number(params.get('exp') ?? 1) || 1; // ?exp=: exposure multiplier for look A/B
  const trackGpu = (params.get('hud') === '1' || params.get('gpu') === '1' || params.has('bench')) && params.get('gpu') !== '0';

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.15, 30000);
  let leadRoot: THREE.Object3D | null = null; // set each frame: the budget never puts the player off
  const isLead = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (o === leadRoot) return true; return false; };
  const shaderOutputs = guardShaderOutputs(renderer, (m) => console.warn(m)); // before the others wrap the same calls
  const kept = keepShaders(renderer, params.get('keepshaders') === '0' ? 0 : undefined);
  const builds = installBuildBudget(renderer, params.get('buildbudget') !== '0', undefined, (o) => (o.parent?.name === 'crowd' && !(o as THREE.Mesh & { isSkinnedMesh?: boolean }).isSkinnedMesh) || (!!leadRoot && isLead(o)), camera, params.get('budgetfast') !== '0'); // new shaders built per frame
  links.first = builds.wanted; // what the card waits for links first (engine/nearStreet.ts)
  links.setFocus(camera.position); // queued links go nearest-first from the main camera
  const cloudPin = (['clear', 'high', 'broken'] as const).find((c) => c === params.get('clouds')) ?? null; let clouds: Clouds | null = null; // ?clouds=clear|high|broken
  setVehicleViewCamera(camera); // vehicles' fade LOD switches by the render camera (not shadow or reflection passes)
  const atmosphere = new Atmosphere(scene);
  if (params.has('lampint')) lampUniforms.intensity.value = Number(params.get('lampint')); // boards: another lamp strength
  if (params.get('cloudshade') !== '0') attachCloudShade(atmosphere.sun, quality.name === 'low');
  // shadow-pass warm-up for objects made in play (PERF 9.4 car-enter: per-material Shadow Map setups); queueShadowWarm()
  // Low draws no shadows: nothing is queued (PERF heap diff 05e75c7f); nearest the camera first, staged cars before all
  const shadowWarm = new ShadowWarmer(scene, () => atmosphere.csm as unknown as { lights?: { shadow: { camera: THREE.Camera; needsUpdate: boolean } }[] } | null,
    4, () => renderer.shadowMap.enabled, () => camera.position);
  // vehicles e84a0355c: prepared (staged, 400 m under their spots) cars and the hero-mesh swap: the walk-up target, so first
  setShadowWarmer(shadowWarm); setVehicleShadowWarm((r: THREE.Object3D) => queueShadowWarm(r, true));
  if (params.has('ao')) facadeUniforms.aoStrength.value = Number(params.get('ao'));
  if (params.has('sun')) atmosphere.sunK = Number(params.get('sun')) || 1; // ?sun=<multiple of the shipped sun>, for A/B
  if (params.has('bounce')) atmosphere.bounceK = Number(params.get('bounce')) || 0; // ?bounce=0: the street-bounce fill off, for A/B
  // sky IBL: opt-in until verified against the look target; ?env=<intensity> (the raw sky is ~20x brighter than the fill)
  if (params.get('sky') !== 'analytic') { atmosphere.enableHdri(`${import.meta.env.BASE_URL}textures/sky/`, quality.name === 'low' && params.get('texcap') !== '0' ? 'low/' : ''); if (params.has('skyknee')) atmosphere.hdri!.knee = Number(params.get('skyknee')); } // ?sky=analytic: the old sky, for A/B
  if (params.get('air') !== '0') attachHaze(scene, quality.name !== 'low');
  if (atmosphere.hdri) { const h = atmosphere.hdri; mirrorSky.at = (d) => ({ rgb: h.radiance(d, false).rgb, amount: h.amount }); }
  atmosphere.envEnabled = params.has('env') && params.get('env') !== '0';
  if (atmosphere.envEnabled) atmosphere.envIntensity = Number(params.get('env')) || 0.05;
  // sun shadows: cascades with cached far ones (Ultra 4×4096 to 800 m, High 3 to 600 m, Medium 2 to 320 m); ?csm=0 = the old single 160 m map
  if (quality.shadows && params.get('shadows') !== '0') {
    // Ultra (plan row 7): 4 cascades at 4096 to 800 m; the far ones stay cached, so the cost is the near refit
    // the cascade count is compiled into every lit shader, so the ladder's "shadow maps 2048" rung can only shrink the maps
    // in play; a session that last landed at or past it starts with High's 3 cascades (AutoQuality.rememberedLevel)
    const ulLadder = ladder(!coarse, true), mapsRung = ulLadder.findIndex((l) => l.name === ULTRA_RUNGS.maps);
    const ulSmall = ultraLadder && params.get('autoq') !== '0' && rememberedLevel(autoqKey()) >= mapsRung;
    const ul = quality.name === 'ultra' && !ulSmall, hi = quality.name === 'high' || quality.name === 'ultra', csm = params.get('csm') !== '0';
    atmosphere.enableShadows(renderer, ul ? 4096 : hi ? 2048 : 1024, csm ? (ul ? 4 : hi ? 3 : 2) : 1, ul ? 800 : hi ? 600 : 320);
    if (atmosphere.csm && params.get('csmcache') === '0') atmosphere.csm.cachedFrom = 99; // stock CSM (every cascade every frame), for comparison
  }

  // baked indirect light (docs/BAKED_GI.md): replaces the sky fill and street bounce round Madison Square. Loaded before the
  // world's materials are made. ?gi=0, the film look or a missing bake: the old lights stay
  const giWanted = wantsBake(params, quality.name === 'low');
  const giStart = ((v) => (v.length >= 3 ? [v[0], v[2]] : [0, -40]) as [number, number])((params.get('cam') ?? '').split(',').map(Number)); // boot files round here first (the game starts at Madison Square; a save elsewhere loads its own as it goes)
  const [physics, , gi] = await Promise.all([Physics.create(), loadTerrain(), giWanted ? BakedLight.load(`${import.meta.env.BASE_URL}data/gi/`, atmosphere, ...giStart) : null]);
  const contact = (gi || lookOf(params) !== 'film') && params.get('contact') !== '0' ? new ContactShade() : null; // (Low has the HDR look without the bake: people stand on nothing there else)
  if (contact) scene.add(contact.mesh);
  if (gi) gi.fine = params.get('gifine') !== '0'; // the world waits for the boot files only; the full ones blend in while playing
  setWetSource(() => ({ wet: weather.wet, rain: weather.rain })); setWetFloor(wetFloor); // the park gets wet by the street's own state, and its paths mirror; before the park loads
  if (gi) { atmosphere.useBaked(gi.light); setBakedWeight(bakedWeight); /* vegetation drops its own stand-ins for sky light inside the block */ loadReport.mark(`baked light: ${gi.stats.downloadMB.toFixed(1)} MB, ${gi.stats.gpuMB.toFixed(0)} MB on the GPU, unpacked in ${gi.stats.unpackMs.toFixed(0)} ms`); }
  loadReport.mark('physics+terrain');
  const world = new World(quality);
  // interiors hookup: facades cut at doors and storefronts, plugs fill them until an interior streams in; ?cuts=0 off
  world.interiorCuts = params.get('cuts') !== '0';
  if (world.interiorCuts) facadeUniforms.storeScale.value = 0; // the shops' light comes from the plugs and interiors
  await world.load(); physics.expect(world.manifest.chunks);
  loadReport.mark('manifest');
  scene.add(world.root);
  // PBR step 2: material-library detail on the ground (asphalt, sidewalk) and facades (brick, brownstone, terra cotta, cast iron, tar roofs); streams in behind the title, ?pbr=0 off
  if (params.get('pbr') !== '0') {
    const lib = materialLibrary(renderer, quality.name as never);
    void Promise.all([world.groundMat.detail.load(renderer, quality.name as never), world.streetDecalMat.load(renderer, quality.name as never)]).then(() => loadReport.mark('pbr ground')).catch((e) => console.warn('[pbr] ground sets', e));
    // facades: 6 extra array fetches per wall pixel; off on Low (phones) until benched on the device, ?pbr=1 forces it
    if (quality.name !== 'low' || params.get('pbr') === '1') void world.buildingMat.pbr.load(lib).then(() => loadReport.mark('pbr facades')).catch((e) => console.warn('[pbr] facade sets', e));
  }
  world.onChunkReady.add((c) => physics.addChunk(c));
  world.onChunkUnload.add((k) => physics.removeChunk(k));
  world.fullRadius = physics.radius; // chunks keep lod0 + collider sources out to the collider radius (World.fullRadius)
  const base = import.meta.env.BASE_URL + 'data/';
  const [skyline, streets] = await Promise.all([
    loadSkyline(base + 'skyline.bin'),
    fetch(base + 'streets.json').then((r) => r.json() as Promise<StreetRec[]>),
  ]);
  scene.add(skyline);
  const fringe = params.get('fringe') === '0' ? null : new Fringe(skyline.userData.boxes as SkyBox[], quality.name === 'low'); if (fringe) scene.add(fringe.group); // the streets go on past the map's edge (?fringe=0: without, for timing)
  const streetLights = buildStreetLights(streets);
  if (params.has('poleshadow')) setPoleShadowRadius(Number(params.get('poleshadow')) || 0); // ?poleshadow=<m>: near- and mid-step poles within it cast (default 200, 0 = none)
  // vehicles request 18: the poles are solid (cars took the lamps' line straight through them). Ø 24 cm, 8 m tall, from the kerb top
  physics.addPosts(placeStreetLights(streets).map((p) => ({ x: p.x, y: p.y, z: p.z, r: 0.12, h: 8 })));
  physics.addStatic(subwayStairBoxes()); // exteriors 7(b): the BMT stair flights in the cut wells
  scene.add(streetLights);
  // the lamp field: world materials sum the four nearest lamps per fragment (streetlight pass; replaces the disc pools)
  // vegetation 3: the parks' acorn globes join the field (kind 2, dim and warm), after the street lamps so lamp ids
  // (lampSpots' exclusion) are unchanged; Parks or vegetation's ParkDressing draws the fixtures themselves
  let parkSpots: { x: number; z: number; r: number }[] = []; // trees, benches and park lamps
  const parkLamps: Lamp[] = await fetch(base + 'parks.json').then((r) => r.json()).then((d: { lamps?: number[][]; trees?: number[][]; benches?: number[][] }) => { parkSpots = [...(d.trees ?? []).map(([x, z]) => ({ x, z, r: 0.9 })), ...(d.benches ?? []).map(([x, z]) => ({ x, z, r: 0.9 })), ...(d.lamps ?? []).map(([x, z]) => ({ x, z, r: 0.3 }))]; return d; }).then((d) => (d.lamps ?? []).map(([x, z], i) => ({ x, y: heightAt(x, z) + CURB_HEIGHT + 3.85, z, ax: 0, az: 0, kind: 2 as const, jitter: ((i * 2654435761) >>> 0) / 4294967296 }))).catch(() => []);
  // lamps over a door that light who stands under them, where a scene of the story needs it: the painted glow on wall and walk (exteriors 2) lights nobody.
  // Hotel Pennsylvania, staff entrance on W 33rd: Claudette gets her turn there (M6)
  const doorLamps: Lamp[] = [[-576.3, -815.3, 3.2]].map(([x, z, up]) => ({ x, y: heightAt(x, z) + CURB_HEIGHT + up, z, ax: 0, az: 0, kind: 2 as const, jitter: 0.5 }));
  const outdoorLamps: Lamp[] = [...streetLights.userData.lamps, ...parkLamps, ...doorLamps];
  setLampGrid(buildLampGrid(outdoorLamps)); if (gi) { gi.lamps = outdoorLamps; poleMaterial().customProgramCacheKey = () => 'under-lamps'; } if (gi) gi.sunAt = (x, y, z, d) => physics.ray(x, y, z, d.x, d.y, d.z, 250) === null && crownLight(x, y, z, d) > 0.4; if (contact && (quality.name === 'high' || quality.name === 'ultra')) contact.sunAt = /* Low has no sun shadows, Medium's are too coarse for a person */ (x, y, z) => { const d = atmosphere.sunDir; return atmosphere.state.sunElevation > 1 && atmosphere.overcast < 0.5 && physics.ray(x, y, z, d.x, d.y, d.z, 250) === null; };
  // round 2: a few real spots on the nearest lamps so actors and cars catch lamp light (crossfaded out of the field)
  const wetMap = new WetMap(streets), rain = new Rain(quality), shelter = new RainShelter(world.root, heightAt), streetGlow = new StreetGlow(streetLights.userData.lamps); let rainOutside = 1, coverT = 0, coverBusy = false; scene.add(rain.object); const lightning = new Lightning(); scene.add(lightning.object); storm.pinned = params.get('storm') === '1';
  const windblown = new Windblown(streets as unknown as { p: number[]; w: number }[], quality.name === 'low' ? 8 : quality.name === 'medium' ? 16 : 26, () => storefronts.list); if (params.get('wind') !== '0') scene.add(windblown.object);
  weatherParams(params);
  const spray = new Spray(quality.name === 'low' ? 0 : quality.name === 'medium' ? 240 : 480); if (quality.name !== 'low') scene.add(spray.object);
  const steam = new Steam(streetLights.userData.lamps, quality.name === 'low' ? 1 : quality.name === 'medium' ? 2 : 4), steamCars: { x: number; y: number; z: number; yaw: number; speed: number }[] = []; steam.enabled = params.get('steam') !== '0';
  const sunRay = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }), sunBlocked = (x: number, y: number, z: number) => { Object.assign(sunRay.origin, { x, y, z }); const d = atmosphere.lightDir; Object.assign(sunRay.dir, { x: d.x, y: d.y, z: d.z }); return !!physics.world.castRay(sunRay, 400, true, RAPIER.QueryFilterFlags.ONLY_FIXED); };
  if (steam.enabled) { applyLampLight(steam.material, vertexColor()); scene.add(steam.object); physics.addPosts(Steam.posts()); }
  { const d = params.get('wetdark')?.split(',').map(Number); if (d && d.length === 2 && d.every((v) => v > 0 && v <= 1)) wetU.dark.value.set(d[0], d[1]); }
  // area power (M15, M18): lamps, windows, signs, signals and rooms of a zone; rooms and signals hear of it when they are there
  const allLamps: Lamp[] = [...streetLights.userData.lamps, ...parkLamps];
  const power = new PowerGrid({
    lamps: allLamps,
    lampsChanged: (ids) => { setLampJitters(ids, (i) => allLamps[i].jitter); streetLights.userData.jitters(ids); },
    signals: (r, on) => { const J = sim?.network?.g.junctions; if (J) for (const j of J) if (j.x >= r.x0 && j.x <= r.x1 && j.z >= r.z0 && j.z <= r.z1) sim!.setSignalPower({ x: j.x, z: j.z, radius: 0.5 }, on); },
    rooms: (r, st) => interiors?.setPower(`rect:${r.x0},${r.z0},${r.x1},${r.z1}`, st),
    sound: (r, st) => audioGlue?.audio.setPower(`${(r.x0 + r.x1) / 2},${(r.z0 + r.z1) / 2},${Math.sqrt(((r.x1 - r.x0) * (r.z1 - r.z0)) / Math.PI)}`, st),
  });
  if (gi) { gi.powerCuts = () => power.cuts(); gi.eyeOpen = () => power.adapted; } // a street without power throws no light back either
  const lampSpots = new LampSpots(scene, streetLights.userData.lamps, Number(params.get('lampspots') ?? LAMP_SPOT_BUDGET[quality.name as keyof typeof LAMP_SPOT_BUDGET] ?? 0));
  wetWall(world.buildingMat, { drink: 0.52, gloss: 0.15, runs: false }); // before the lamps: their light on it darkens too
  for (const m of [world.groundMat, world.groundDry, world.streetDecalMat, world.buildingMat, world.propMat]) applyLampLight(m as unknown as THREE.MeshStandardNodeMaterial, m === world.propMat ? vertexColor() : undefined);
  // exteriors hero-block hook (oversight 9.4): the slice's hero buildings replace their shells on every tier, at the
  // tier's LOD (Ultra 0, High/Medium 1, Low 2), plus the slice's road dressing; ?heroes=0 keeps the plain shells
  // interiors 9.4 (fba7a6f8): the shop-window goods atlas and street strip at 512 on Low / phones. Set here, before the
  // heroes, because their shop glass (shopRoomNode) can build the atlas before new Interiors() applies the same cap
  if (quality.name === 'low' || /Mobi|Android|iPhone|iPad/.test(navigator.userAgent)) goodsTexCap(512);
  if (params.get('heroes') !== '0') world.heroes = new ExteriorHeroes({
    lod: quality.name === 'ultra' ? 0 : quality.name === 'low' ? 2 : 1, shadows: quality.shadows,
    loadTexture: (b) => loadTexture(renderer, b, { quality: quality.name as never }),
    lampE: world.propMat.emissiveNode, lampAt: (n) => lampIrradiance(n).mul(1 / Math.PI), lightsOn: lampUniforms.on, parent: world.root, base, shown: (g) => builds.shown(g), hold: (g) => builds.hold(g),
  });
  /** a cutscene's view from the air draws the fronts whole (High and Ultra; ?airshot=0) */
  const airShot = (quality.name === 'high' || quality.name === 'ultra') && params.get('airshot') !== '0' ? new AirShot() : null;
  /** the kit's fire escapes as something to stand on within 60 m; escapes.ladders is what movement climbs (?escapes=0) */
  const escapes = world.heroes && params.get('escapes') !== '0' ? new NearEscapes(HERO_BUILDINGS, HERO_GROUPS, (b) => physics.addBoxes(b), (x, z) => heightAt(x, z) + CURB_HEIGHT) : null;
  registerWarmup('rain on the ground', (g) => world.ground.warm(g, world.root, scene));
  if (world.heroes) { const xh = world.heroes; registerWarmup('exteriors', (g, ctx) => xh.warm(g, ctx.signal)); }
  const parks = new Parks(quality);
  await parks.load(base + 'parks.json', renderer).catch((e) => console.warn('parks', e));
  scene.add(parks.root);
  const furniture = new StreetFurniture(quality);
  await furniture.load(base + 'furniture.json').catch((e) => console.warn('furniture', e));
  physics.addStatic(furniture.kiosks()); // 77 newsstands: he walked through them and the camera stood inside
  physics.addPosts(furniture.solids()); // stacked goods by the shop doors stop people and cars
  // curbstones, covers, patches and cellar doors come with the chunks; they keep clear of whatever stands on the sidewalk
  if (params.get('dress') !== '0') world.dressStreets(streets, [...furniture.obstacles(true), ...poleObstacles(placeStreetLights(streets), furniture.signPosts()).map((p) => ({ ...p, r: 0.3 })), ...parkSpots], furniture.marks());
  scene.add(furniture.root);
  // exteriors request 7: exteriors' street prop kits replace the primitive furniture (instanced per type, kit LOD and
  // material; the shared exteriors materials), once their materials resolve; ?propkits=0 keeps the primitives
  if (world.heroes && params.get('propkits') !== '0') {
    const xh = world.heroes;
    // the flower market's drawn heads and leaves are streets' own material; everything else is exteriors'
    let flora: Promise<THREE.Material> | null = null, iron: Promise<THREE.Material> | null = null; // painted and galvanized metal too: its rust is streets' own
    void furniture.useKits({ lod: xh.lod, close: params.has('nearprops') ? Number(params.get('nearprops')) || 0 : undefined /* ?nearprops=<m>: how close High draws the full model of street furniture; 0 as before 24 December */, material: (k) => (k === FLORA ? (flora ??= floraMaterial(renderer, quality.name as never)) : k === 'paint' ? (iron ??= Promise.resolve(ironPaint())) : xh.material(k)), materialWith: (k, f) => xh.materialWith(k, f) }).then((r) => {
      if (!r) return;
      loadReport.mark(`prop kits: ${r.types.length} types, ${r.draws} draws, ${r.tris} tris per set`);
      // their programs (instanced, per material) in the shared warm passes: one piece in each draw
      registerWarmup('propkits', (g) => furniture.warm(g));
    }).catch((e) => console.warn('[furniture] prop kits', e));
  }
  // storefront signs from the interiors index (facade pass); ?signs=0 hides them for A/B. Off the critical path.
  const storefronts = new Storefronts(quality.name as never);
  if (params.get('signs') !== '0') void storefronts.load(base + 'interiors/index.json').then(() => scene.add(storefronts.root)).catch((e) => console.warn('storefronts', e));
  loadReport.mark('streets+lights');
  void prefetchGameplayContent(); // network-only; resolves during the title (createGameplay awaits it after)
  void prefetchCharacterAssets(quality.name as never, import.meta.env.BASE_URL).catch(() => undefined); // HTTP cache only, overlaps the title (characters 07d8b6d)

  // ---------------------------------------------------------------- ambient sim (traffic, pedestrians, wildlife)
  // Loads in the background: the title and first frame never wait for lanes.bin. ?sim=1 keeps the sim
  // stream's own debug view (which runs its own Simulation), so the game's one is off there.
  const simOn = params.get('sim') !== '0' && params.get('sim') !== '1';
  const sim = simOn ? new Simulation({
    seed: runSeed, maxVehicles: Number(params.get('maxveh')) || (quality.name === 'low' ? 90 : 150), // ?maxveh=N: PERF A/B of sim's 9.4 ask (Low 110, High 220)
    maxPeds: streetPool(), // (High: see streetPool) sim 10: Low 90/240 (oversight: never empty in a screenshot); bench on the phone
    baseUrl: base, archetypes: Object.values(import.meta.glob('/content/npc_archetypes/*.json', { eager: true, import: 'default' }) as Record<string, ArchetypeDef>),
  }) : null;
  // sim's leaning peds: residential street windows on the facade grid (World.windowsNear), if sim takes a source
  (sim as unknown as { setWindowSource?(f: (x: number, z: number, r: number) => unknown[]): void } | null)?.setWindowSource?.((x, z, r) => world.windowsNear(x, z, r));
  // Horses (sim's loose horses, hansom cabs, mounted police; vehicles' Horse rig): drawn from sim.wildlife's horse
  // views, each bound to audio's hooves (audio 0486db79 bindHorse) while it exists. Rats aren't drawn yet.
  const horseViews = sim ? new HorseViews(scene, { quality: quality.name as never, tackOf: (v) => (/police/.test(v.state) ? 'police' : 'halter') as never }) : null;
  const pigeons = sim ? new Pigeons(quality.name as never) : null; if (pigeons) scene.add(pigeons.root); // vegetation: drawn from sim.wildlife's pigeons
  const horseAudio = new Map<number, () => void>();
  const syncHorses = (hdt: number) => {
    horseViews!.sync(sim!.wildlife as never, hdt, camera.position);
    const A = audioGlue?.audio as unknown as { bindHorse?(h: unknown): () => void } | undefined;
    for (const [id, e] of horseViews!.horses) if (!horseAudio.has(id) && A?.bindHorse) horseAudio.set(id, A.bindHorse(e.h));
    for (const [id, off] of horseAudio) if (!horseViews!.horses.has(id)) { off(); horseAudio.delete(id); }
  };
  // Everything that brings new materials (signals, traffic, bodies, crowd) waits for the title: their shader
  // compiles otherwise land on the title's critical path (load test 2026-11-27: title-ready 25 s, a 12 s
  // first-frame hitch). They load and compile while the player reads the menu; with no title, at once.
  let releaseAfterTitle!: () => void;
  const afterTitle = new Promise<void>((r) => { releaseAfterTitle = r; });
  onNearFine(() => loadReport.mark('near-textures-full'));
  let fineBuilds = 0; setFineBusy(() => { const n = builds.stats.builds, b = n !== fineBuilds || builds.skipped > 0; fineBuilds = n; return b; }); // no upload in a frame that builds shaders
  void afterTitle.then(startFineTextures); // the textures' full files behind the menu (render/fineTextures.ts)
  let simReady = false, simPaused = false;
  let signals: SignalHeads | null = null, sigBuf: Uint8Array = new Uint8Array(0);
  // Per-district density (oversight: busy blocks must read 1974-busy in view). The hook is an accept
  // probability, so this is budget-neutral: quiet residential districts thin out, leaving the pool
  // for Times Square, Herald Square and Broadway. Cached on a 25 m grid (the Locator is not free).
  const BUSY: Record<string, number> = { 'Times Square': 1, 'Herald Square': 1, Broadway: 1, 'Penn Station': 1, 'The Garment District': 0.95, 'Madison Square': 0.9, 'Bryant Park': 0.9, 'The Tenderloin': 0.85, 'The Fur District': 0.8, 'The Flower District': 0.8, Midtown: 0.85, Chelsea: 0.5, 'Murray Hill': 0.45, 'Kips Bay': 0.4, Gramercy: 0.4 };
  const densityCache = new Map<number, number>();
  const districtOf = new Locator(streets);
  sim?.setDensityHook((x, z, kind) => {
    const key = Math.floor(x / 25) * 100003 + Math.floor(z / 25);
    let m = densityCache.get(key);
    if (m === undefined) { m = BUSY[districtOf.district(x, z)] ?? 0.7; densityCache.set(key, m); }
    return kind === 'ped' ? m : Math.min(1, m + 0.15); // avenues carry through-traffic even past quiet blocks
  });
  let tellWalkers = () => {}; // what stands on the sidewalk, once the sim is in
  sim?.load().then(() => afterTitle).then(() => {
    if (!sim) return;
    // the sim's signal heads replace the OSM poles: every lit head is one the cars obey
    signals = new SignalHeads(sim.signalHeads()); scene.add(signals.root); furniture.signalGroup.visible = false;
    tellWalkers = () => sim.setObstacles([...furniture.obstacles(false), ...signals!.obstacles(), ...poleObstacles(placeStreetLights(streets), furniture.signPosts(), parkLamps), ...STAND_OUT_CIRCLES]); tellWalkers();
    (sim as unknown as { setKerbBlocks?(p: readonly { x: number; z: number }[]): void }).setKerbBlocks?.(STEAM_VENTS.filter((v) => v.kind === 'stack')); // nobody parks on a steam stack (sim 4de0c3f8)
    simReady = true; loadReport.mark('sim');
  }).catch((e) => console.warn('sim', e));
  // AI traffic: visual-only instanced cars fed from sim.vehicles. Real headlight spots only on High/Ultra:
  // every forward-lit material pays per light per fragment (the facades most of all); lower tiers keep the
  // emissive ground pools.
  let traffic: ReturnType<ReturnType<typeof createVehicleFactory>['createTrafficRenderer']> | null = null, carLights: CarLightPool | null = null;
  // Parked cars on every kerb (sim 5): the sim places them by its kerb rules (hydrants, bus stops, corners,
  // no-standing hours, street cleaning); a second, static traffic renderer draws them.
  type TrafficR = ReturnType<ReturnType<typeof createVehicleFactory>['createTrafficRenderer']>;
  let parked: TrafficR | null = null as TrafficR | null, parkedList: { id: number; vclass: string; variant: number; x: number; y: number; z: number; yaw: number; lights: number }[] = [];
  const parkedAt = { x: 1e9, z: 1e9, q: -1 };
  // player driving (engine/Driving.ts): created with the vehicle factory after the title
  let driving: Driving | null = null;
  /** mission companions walking with the player (MissionGlue companion) */
  const companions: { ch: ReturnType<CharacterFactory['spawn']>; vx: number; vz: number; slotH?: number; cast: CastHandle }[] = [];
  const staying = new Set<string>(); // those of them who wait where they are
  /** companions and givers, known to gameplay so they can be hurt (essential_died) */
  const castBodies = createCastBodies(() => (gp?.g ?? null) as never, (id) => missions?.castDied(id, speakerName(id)));
  /** released companions walking away; disposed once > 25 m off and out of frame (or after 30 s) */
  const leaving: { ch: ReturnType<CharacterFactory['spawn']>; t: number; dx?: number; dz?: number; down?: boolean }[] = [];
  /** somebody comes into the world anew: whoever of that name is still walking away is taken out first */
  const noTwin = (castId: string) => { for (let i = leaving.length - 1; i >= 0; i--) if (leaving[i].ch.object.name.startsWith(`character:${castId}:`)) { const w = leaving.splice(i, 1)[0]; w.ch.object.removeFromParent(); w.ch.dispose(); } };
  const leaveV = new THREE.Vector3();
  /** their cast ids, newest first (route call-outs are spoken by the passenger) */
  const companionCast: string[] = [];
  /** each companion spawn: asked/shown times (performance.now ms) or the error (the first-hour bot and perf read __T74.companionLog) */
  const companionLog: { id: string; asked: number; shown?: number; error?: string }[] = [];
  let missions: MissionRuntime | null = null;
  let savedMission: SavedMission | null = null;
  /** the height a loaded save stood at, until there is a floor there again (null: nothing to wait for) */
  let landY: number | null = null, landT = 0;
  let keepClearT = 0, keepClearKey = '';
  let randomEvents: ReturnType<typeof bindRandomEvents> | null = null;
  let randomT = 0;
  let parkedModelW: ((vclass: string, variant: number) => number | undefined) | null = null;
  // the arrival pass waits for vehicles' warm provider (vehicles 8b1ea442: all of its work behind the card)
  let vehiclesWarmRegistered = !sim, carts: VendorCarts | null = null; // carts: the street vendors' (?carts=0 leaves them out)
  if (sim) void afterTitle.then(async () => {
    const vf = createVehicleFactory({ quality: quality.name, renderer });
    parkedModelW = (vc, v) => { try { return MODEL_BY_ID.get(vf.resolve(vc as never, v).modelId)?.W; } catch { return undefined; } };
    await vf.ready.catch((e) => console.warn('[vehicles] ready', e));
    driving = new Driving({
      quality: quality.name, physics, scene, input, player, camera: director.gameplay as THREE.PerspectiveCamera, factory: vf, sim,
      gameplay: () => gp?.g ?? null, lead: () => party.activeId,
      parked: () => parkedList,
      attachAudio: (v, vclass) => audioGlue?.audio.attachVehicle({ id: v.id, rpm: () => v.rpm, load: () => v.load, speed: () => v.speed, position: () => { const p = v.object.position; return [p.x, p.y, p.z]; }, on: (t, cb) => v.on(t as never, cb), brake: () => (v.brakeLight ? v.physics.input.brake : 0), doorOpen: (seat) => v.doorOpen(seat) }, vclass),
      // seated (characters 396a88c): setSeat with the hip seat point starts the drive loop and places the root
      seat: (m, passenger) => { (body as unknown as { setSeat?: (m: THREE.Matrix4 | null, o?: { hip?: boolean; clip?: string }) => void }).setSeat?.(m, { hip: true, ...(passenger ? { clip: 'sit' } : {}) }); },
      wheel: (w, steer) => { (body as unknown as { setWheel?: (w: unknown, s: number) => void }).setWheel?.(w, steer); },
    });
    driving.onLeft = () => { outAt = performance.now(); carPrompt = null; orbit.snap(player.pos, player.heading); };
    if (params.get('carts') !== '0') carts = new VendorCarts(vf.createVendorProps(physics.world, scene), sim as unknown as VendorSim, {
      reach: CART_REACH[quality.name] ?? 125, ground: (x, z) => physics.ray(x, heightAt(x, z) + 0.75, z, 0, -1, 0, 1.5) !== null,
      game: () => gp?.g ?? null });
    traffic = vf.createTrafficRenderer(quality.name === 'low' ? 100 : 160);
    scene.add(traffic.object);
    // vehicles 15070a6b8: nearest parked cars as LOD0 (oversight P1). Not on WebGL without KHR_parallel_shader_compile
    // (9.4 HOLD, PERF b8db09f0): there the promotion's work stretched every blocking link of the New Game route, 2.6 s
    // of LINK_STATUS reads in all (max 57 ms) without it against 109 s (max 17 s) with it, a tiny 6k program taking
    // 11 s. Every hardware Chrome has the extension; software GL (SwiftShader) keeps the instanced parked cars.
    // ?parkedlod0=1|0 forces it either way.
    const be = (renderer as unknown as { backend: { isWebGPUBackend?: boolean; parallel?: unknown } }).backend;
    const parkedLod0 = params.get('parkedlod0') === '1' || (params.get('parkedlod0') !== '0' && (!!be.isWebGPUBackend || !!be.parallel));
    // the detailed double of a car coming near takes over once all of it has been drawn (staged)
    (traffic as unknown as { precompile?: (o: THREE.Object3D) => Promise<void> }).precompile = (o) => staged(o, builds, (f) => requestAnimationFrame(f));
    const pr = vf.createTrafficRenderer(quality.name === 'low' ? 160 : 400, { parked: parkedLod0 });
    scene.add(pr.object); parked = pr;
    // vehicles 23(b): a promoted parked car's programs compile in the frame's own render context (sliced by compileAsync)
    // before the promotion shows it; without post-processing the plain compile is the frame's context
    (pr as unknown as { precompile?: (o: THREE.Object3D) => Promise<void> }).precompile = async (o) => { let fx: PostFX | null = null; try { fx = postfx; } catch { /* declared further down main() */ }
      queueShadowWarm(o); // and its shadow-pass variants, a few meshes a frame (PERF 9.4: 33 Shadow Map setups on car-enter)
      await (fx
      ? fx.compileForFrame(renderer, o, camera, scene)
      : (() => { const v = o.visible; o.visible = true; try { return (renderer as unknown as { compileAsync(o: THREE.Object3D, c: THREE.Camera, s?: THREE.Scene): Promise<void> }).compileAsync(o, camera, scene).catch(() => undefined); } finally { o.visible = v; } })());
      await staged(o, builds, (f) => requestAnimationFrame(f)); };
    // vehicles 3a32c64a (request 15): cars reflect their own street-canyon panorama, on every tier
    try { setVehicleEnvironment(vehicleEnvironmentTexture(renderer)); } catch (e) { console.warn('[vehicles] reflection env', e); }
    // vehicles e2f369a4 (PERF request 1): one of each car program; registered late, so the next warm pass runs it alone
    // (vehicles 8b1ea442) the pass's abort signal goes through, so no provider work runs after the pass
    const vw = (vf as unknown as { warmup?(g: THREE.Group, o: { scene: THREE.Scene; shadows: boolean; signal?: AbortSignal }): () => void }).warmup;
    if (vw) registerWarmup('vehicles', (g, ctx) => vw.call(vf, g, { scene, shadows: false, signal: ctx.signal }));
  }).finally(() => { vehiclesWarmRegistered = true; });
  // ---------------------------------------------------------------- audio (wiring step 7); ?sound=0 leaves it out (?audio= is the audio test scene)
  const audioGlue = params.get('sound') === '0' ? null : createAudio({ quality: quality.name, streets, sim, gust: () => windblown.gust });
  // audio f2e41f7f: the bark banks of where play starts (the Flatiron prow: commuters, the garment blocks, Chelsea) load
  // during the title, so the first bark isn't the placeholder voice on a slow network (optional until that merge)
  void (audioGlue?.audio as unknown as { preloadBarks?(p: string[]): Promise<void> } | undefined)?.preloadBarks?.(['commuter', 'garment', 'chelsea'])?.catch?.(() => undefined);
  // Pedestrians: the characters crowd renderer, fed from sim.peds (created with the factory).
  let crowd: ReturnType<CharacterFactory['createCrowdRenderer']> | null = null;
  let combatants: ReturnType<typeof createCombatantBodies> | null = null;
  let castPeds: ReturnType<typeof createCastPeds> | null = null;
  /** witnesses with a name out on the street (sim id): back in the scene, he is off the street */
  const ranOut = new Map<number, string>();
  let clockWas: number | null = null;
  /** The walkable surface at (x, z): kerb top on a sidewalk, asphalt in the road. `heightAt + SIDEWALK_H` put things
   *  15 cm in the air over every road. A short ray from just above the kerb, under awnings and car roofs. */
  const surfaceAt = (x: number, z: number) => { const top = heightAt(x, z) + 0.75, d = physics.ray(x, top, z, 0, -1, 0, 1.5); return d === null ? heightAt(x, z) + SIDEWALK_H : top - d; };
  // the street under a cutscene's cast: the fixed city only (ground, kerbs, stoops), from knee height. surfaceAt also hits the
  // player's capsule and traffic, both hidden in a scene but still solid: Teddy stood 0.4 m up on the player, and Mayhew's feet
  // climbed an unseen car while he walked in the road
  const cineGround = (x: number, z: number) => {
    const h = heightAt(x, z), top = h + 0.6, F = RAPIER.QueryFilterFlags;
    const hit = physics.world.castRay(new RAPIER.Ray({ x, y: top, z }, { x: 0, y: -1, z: 0 }), 1.2, false, F.ONLY_FIXED | F.EXCLUDE_SENSORS, groups(G.PLAYER, G.WORLD));
    return hit ? top - hit.timeOfImpact : h + SIDEWALK_H;
  };
  let groundItems: ReturnType<typeof createGroundItems> | null = null;
  let gunFx: ReturnType<typeof createGunplayFx> | null = null, lightsOnLevel = 0;
  // gunplay's flash/fire lights join the scene now, before the first warm pass, so the light set never changes in play
  const fxLights = gunplayLights(scene, quality.name);
  // the car lights and the burning-car light too: made with the vehicle factory after the title, they changed the light set,
  // so every lit program the title warmed was linked again at New Game and once more at the first car (PERF 3b977d43)
  if (quality.name === 'high' || quality.name === 'ultra') carLights = new CarLightPool(scene, quality.name, false);
  addFireLight(scene);
  const vehEuler = new THREE.Euler();
  let beatPosts = false;
  const crowdFeed: NonNullable<typeof sim>['peds'][number][] = []; // street peds + interior occupants (their pose: sit/lie floor-root anchors), one array reused per frame
  let crowdDrawn: typeof crowdFeed = crowdFeed; // those of them who are in the picture
  afterTitle.then(() => createCharacterFactory({ quality: quality.name, renderer } as never)).then(async (f) => {
    chars = f;
    f.setShadowWarm?.(queueShadowWarm); // characters cb13781b: new bodies, near-ring Characters (incl. LOD 0 upgrades), crowd template meshes
    // shared warm-up (render/warmup.ts): characters spawn one of each material variant into the warm group
    // (built once and kept between the passes: they were built three times in one New Game, 25 Dec; render/keptWarm.ts)
    if (f.warmup) registerWarmup('characters', keepWarm((g) => f.warmup!(g)));
    void Promise.resolve(f.registerCast([...castEntries(), ...EXTRAS] as never)).catch(() => undefined).then(() => { castHeads = true; }); // narrative's cast sheets: supporting cast (Mayhew, Odessa...) built from their sheets, not random peds
    // narrative archetypes (palette, wardrobe, props): mission squads dress as what they are (CombatantBodies)
    void Promise.all(Object.values(import.meta.glob('/content/npc_archetypes/*.json', { import: 'default' })).map((l) => l()))
      .then((defs) => f.registerArchetypes(defs as never)).catch((e) => console.warn('[characters] archetypes', e));
    // feet and footstep surfaces: the real collision ground (kerbs, stoops), else the terrain
    f.setGround((x, z) => { const top = heightAt(x, z) + 2.5, d = physics.ray(x, top, z, 0, -1, 0, 4, player.collider); return { y: d === null ? heightAt(x, z) : top - d, surface: 'concrete' }; });
    const climate = () => { const h = worldClock.minutes / 60; f.setClimate({ heat: h > 11 && h < 18 ? 0.7 : 0.35, wetness: Math.max(Math.min(1, weather.rain * 1.5), weather.wet * 0.35) }); };
    climate(); setInterval(climate, 10_000);
    // The lead comes first, then the opening's cast: they are what the card waits for. Until 25 Dec all of them queued behind
    // the warm-up's nine people, built here for their programs alone; those come with the shared warm passes. The crowd's
    // programs are linked before it joins the scene, as ever: linking them inside a frame stalled it (20 s, software).
    if (sim) crowd = f.createCrowdRenderer(streetPool() + (quality.name === 'low' ? 10 : 40) + 4); // (street pool + interior occupants: OCC_BUDGET low 10 / high 40, + 4 for few-person bursts, sim ee4a8492)
    if (sim && crowd) { crowd.holdForPlay?.(); const S = sim as unknown as { bagDropped?(id: number, x: number, z: number): void }; (crowd as unknown as { onBag: unknown }).onBag = (id: number, x: number, z: number) => S.bagDropped?.(id, x, z); }
    const cr = crowd; if (cr) {
      const g = new THREE.Group(); g.add(cr.object);
      void Promise.race([(renderer as unknown as { compileAsync(s: THREE.Object3D, c: THREE.Camera, t?: THREE.Scene): Promise<void> }).compileAsync(g, camera, scene).catch(() => undefined),
        new Promise((r) => setTimeout(r, 15_000))]).then(() => { scene.add(cr.object); loadReport.mark('characters-shaders'); });
    } else loadReport.mark('characters-shaders');
    await leadHead(f, party.activeId);
    spawnLeadBody();
    loadReport.mark('characters');
  }).catch((e) => { charactersFailed(); loadReport.mark('characters-failed'); console.warn('characters', e); });
  /** seconds of play the player has been held for the street to load */
  let streetWait = 0;
  const simActors = [{ id: 'player', x: 0, z: 0, vx: 0, vz: 0, radius: 0.4, kind: 'player' as const }];

  // ---------------------------------------------------------------- input
  const input = new Input(renderer.domElement);
  // touch: the UI's TouchLayout (src/ui/touch) is built by createUi when input.isTouch
  if (input.isTouch || params.has('touch')) { input.isTouch = true; document.body.classList.add('touch'); }

  // ---------------------------------------------------------------- player + cameras
  const { spawn } = world.manifest;
  const at = params.get('at')?.split(',').map(Number);
  const start = at ? { x: at[0], z: at[1], heading: THREE.MathUtils.degToRad(at[2] ?? 0) } : spawn;
  const startY = heightAt(start.x, start.z) + SIDEWALK_H;
  const party = new Party({ x: start.x, y: startY, z: start.z, heading: start.heading });
  const player = new PlayerController(physics, start.x, startY, start.z, start.heading);
  // A fall hurts (gameplay's landed(): free up to 2.9 m, from about 14 m nobody gets up). Not while the street or a floor under him may still be on its way
  let letGoAt = 0; player.onFall = (drop) => { if (mode !== 'onfoot' || !gp || drop < 2.5 || performance.now() - letGoAt < 3000 || !physics.readyAround(player.pos.x, player.pos.z, world.manifest.chunkSize)) return; gp.g.landed(drop); };
  // The stand-in shows until the characters factory resolves (it loads in the background, never gating
  // the title), then the active lead's real body replaces it. Lead switches respawn the body.
  // never drawn here (?standin=1 shows it), except as the fallback when the characters cannot load (charactersFailed)
  let body: PlayerBody = new StandInBody(undefined, params.get('standin') === '1');
  // the weapon/aim half of the characters API (the stand-in has none of it)
  type ArmedBody = { setHeldWeapon(id: string | null): void; setAim(on: boolean, pitch: number): void; fire(): boolean; reload(): Promise<unknown>; melee(k: 'light' | 'heavy'): Promise<unknown>; setClimb(p: ReturnType<Ladders['update']>): void };
  let heldWeapon: string | null = null;
  // Engine heading 0 faces -Z; the characters' rest pose faces +Z (Character.ts). The stand-in uses the engine
  // convention. Without this the lead walked and aimed facing the camera (found at the aim smoke, 2026-12-02).
  const faceOffset = () => (body instanceof StandInBody ? 0 : Math.PI);
  const bodyLoco = () => { const l = player.loco(); return { ...l, heading: l.heading + faceOffset() }; };
  scene.add(body.object);
  let chars: CharacterFactory | null = null;
  /** the cast sheets' pool heads are in (Mayhew speaks with his own face, not the generated one) */
  let castHeads = false;
  /** the opening mission's named cast prebuilt behind the card (prebuildCast below) */
  let prebuilt: PrebuildPool<Awaited<ReturnType<CharacterFactory['spawnAsync']>>> | null = null;
  let prebuildIds: string[] = [];
  /** the opening mission's named people (its giver and escort) */
  const openingCast = () => { const m = M1_JSON as { start?: { who?: string }; objectives?: { who?: string }[] }; return [...new Set([m.start?.who, ...(m.objectives ?? []).map((o) => o.who)].filter((w): w is string => !!w && w.startsWith('char.')))]; };
  let titleCast = false; // asked for while he reads the menu, once
  /** the card's cap on waiting for the prebuild: wall clock from the first build's start (a starved poll doesn't stretch it) */
  const PREBUILD_CARD_MS = 20_000;
  /** the lead's real body has its pipelines compiled (it draws on its first frame, no stall, no capsule); and the
   *  factory failed for good (the gate then opens on the stand-in rather than hold the card forever) */
  let leadCompiled = false, charsFailed = false;
  const charactersFailed = () => { charsFailed = true; if (body instanceof StandInBody) body.setDrawn(true); }; // a capsule beats an invisible player
  /** oversight 2026-12-10: the red stand-in capsule was on screen 30 s into M1 on a slow device. UI holds the new game
   *  under its period card until this says the lead's real body and the cast are in (UI polls; 20 s ceiling there). */
  // oversight 2026-12-10 (346 s new game → play on 403194aa): the card waits for the LEAD truly drawn and the opening's
  // cast sheets, never the street crowd (it fades in after the opening starts). Each condition's first-true time is a
  // load mark (castReady:*), and while the card is held a line every 5 s names what is still false.
  let castPollT0 = 0, castLogT = 0, castWarmT0 = 0;
  const ARRIVAL_WARM_CARD_MS = Number(params.get('warmcard') ?? 12) * 1000;
  const castSeen = new Set<string>();
  const castMark = (k: string, v: boolean) => { if (v && !castSeen.has(k)) { castSeen.add(k); loadReport.mark(`castReady:${k}`); } };
  // nobody is let go over a half-drawn street (engine/nearStreet.ts; ?nearhold=<s>, 0 off)
  const SCENE_M = 200; // how far a scene's first shot waits for fronts
  const nearHold = params.has('nearhold') ? Number(params.get('nearhold')) * 1000 : HOLD_MS;
  // black while a jump (a load in play, a retry, the hospital, the subway) is not drawn yet (engine/jumpCover.ts; ?jumpcover=0)
  const cover = new JumpCover(() => document.querySelector<HTMLElement>('.t74-veil'), nearHold > 0 && params.get('jumpcover') !== '0', () => {
    const m = Math.floor(worldClock.minutes), h = Math.floor(m / 60) % 24, at = host.location();
    return { hour: `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'A.M.' : 'P.M.'}`, place: at.crossing || at.district || 'Manhattan' };
  });
  // the end of the walkable city, and the net under falling cars (engine/cityEdge.ts; ?edge=0: off, for looking at the streets beyond)
  const cityEdge = new CityEdge(), edgeOn = params.get('edge') !== '0';
  const cityEdgeFrame = (dt: number) => {
    const inCar = !!driving?.driving; if (!edgeOn || (!inCar && !player.active)) return;
    const P = player.pos, why = cityEdge.frame({ x: P.x, y: P.y, z: P.z, yaw: player.heading }, heightAt(P.x, P.z), inCar ? driving!.upright : player.grounded, inCar, dt);
    if (!why || (inCar && !driving!.car && why !== 'fall')) return; // (beside somebody who drives, it is his way)
    if (why === 'say') { const text = cityEdge.words(); uiEvents.emit('subtitle', { speaker: party.active.displayName, text, channel: 'scene', seconds: 3 }); return; }
    const clear = (r: number) => (s: Spot) => !sim?.vehicles.some((v) => Math.hypot(v.x - s.x, v.z - s.z) < r) && !driving?.cars.some((c) => c !== driving!.car && Math.hypot(c.v.object.position.x - s.x, c.v.object.position.z - s.z) < r);
    const lane = () => (sim?.network ? laneSpot(sim.network, P.x, P.z, why === 'turn', clear(inCar ? 8 : 4)) : null), trail = () => cityEdge.back(P, why, clear(inCar ? 7 : 2.5));
    const to = inCar && why === 'turn' ? lane() ?? trail() : trail() ?? lane();
    console.info(`[edge] ${why} at ${P.x.toFixed(0)}, ${P.z.toFixed(0)}${to ? ` -> ${to.x.toFixed(0)}, ${to.z.toFixed(0)}` : ': nowhere to go back to'}`);
    if (!to) return;
    if (inCar) driving!.putBack(to); else { player.teleport(to.x, surfaceAt(to.x, to.z) + 0.05, to.z, to.yaw); orbit.snap(player.pos, player.heading); }
  };
  const nearStreet = new NearStreet({ scene, camera, budget: builds, at: () => player.pos, coming: () => { const p = player.pos, n = world.progressNear(p.x, p.z, NEAR_M); return [...(n.ready < n.total ? ['blocks still loading'] : []), ...world.shellsNear(p.x, p.z, NEAR_M)]; }, holdMs: nearHold, frames: () => drawnFrames,
    people: () => [...(body instanceof StandInBody ? [] : [body.object]), ...(prebuilt?.bodies() ?? []).map((b) => b.object)] });
  nearStreet.stillHidden = (o) => o === body.object || !!prebuilt?.bodies().some((b) => b.object === o);
  /** what the lens takes in, for the fronts a scene waits for */
  const inView = () => { camera.updateMatrixWorld(); return new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem); };
  const firstPicture = new FirstPicture({ scene, camera, budget: builds });
  const nearMark = (why: string) => { const n = nearStreet.last; console.info(streetLine(why, n, fineStats)); loadReport.mark(`near-street ${why}: ${n.capped ? `held ${(n.heldMs / 1000).toFixed(1)} s, still missing ${n.missing.join(', ')}` : `complete, ${n.meshes} meshes, held ${(n.heldMs / 1000).toFixed(1)} s`}`); };
  const ROOM_CARD_MS = 30_000; let roomT0 = 0;
  const floorUnder = (y: number) => physics.ray(player.pos.x, y + 0.9, player.pos.z, 0, -1, 0, 1.4, player.collider) !== null;
  let cardStreet = false; // the street's yes at the card stands while UI asks on (it may still wait for the opening's own cast)
  /** the opening's cast stands, or has had its share of the wait, or nobody asked for one */
  const castIn = () => !prebuildIds.length && (!prebuilt?.size || prebuilt.settled || prebuilt.sinceStart > PREBUILD_CARD_MS);
  const castReady = () => {
    const built = !!chars && !(body instanceof StandInBody), lead = built && leadCompiled;
    castMark('factory', !!chars); castMark('lead-built', built); castMark('lead-drawn', lead); castMark('cast-heads', castHeads);
    const cr = (crowd as unknown as { readiness?(): { street: boolean; nearPending: number } } | null)?.readiness?.();
    castMark('crowd', !crowd || !cr || (cr.street && cr.nearPending === 0));   // logged only: the crowd does not hold the card
    if (charsFailed) { nearStreet.end(); return { ready: true, progress: 1, failed: true }; }   // never hold the card on a factory that will not come
    // the arrival warm pass runs behind the card once the lead is in (oversight 9.3: its hitch landed on the opening's
    // first shot); the card lifts when it has drawn
    if (lead && castIn() && castHeads && vehiclesWarmRegistered && !warmedArrival && !warm && !warmPending) { warmedArrival = true; startWarm('arrival'); }
    castMark('arrival-warm', arrivalWarmed);
    // ...and any late provider pass (vehicles registers after its factory) finishes under the card too (PERF f0202f49:
    // late vehicle passes of 0.4-1.4 s on visible opening frames)
    const warmIdle = !warm && !warmPending && !lateWarmProviders.size;
    const now = performance.now();
    // P0 2026-12-17 (live 3a883d02, "frozen on the 8:15 PM card"): on a slow GPU the warm passes alone held the card past
    // UI's 300 s ceiling (SwiftShader: 20 of ~60 slices in 240 s, each a 2-70 s task). The warm is an optimisation, never
    // a gate: once the lead is drawn and the cast is in, the passes get ARRIVAL_WARM_CARD_MS of card; past that the card
    // lifts and what is left goes on behind the next veil or compiles on first use (a hitch, not a frozen card).
    if (lead && castHeads && warmedArrival && !castWarmT0) castWarmT0 = now;
    const warmCapped = !!castWarmT0 && now - castWarmT0 > ARRIVAL_WARM_CARD_MS && !(arrivalWarmed && warmIdle && builds.skipped === 0);
    if (warmCapped) castMark(`warm-capped at ${ARRIVAL_WARM_CARD_MS / 1000} s (${warm ? `${warm.tag} ${Math.min(warm.next, warm.set.count)}/${warm.set.count} classes` : 'pass starting'})`, true);
    // the opening's named cast: start their builds once the factory and cast sheets are in; the card waits for them (20 s cap)
    if (prebuildIds.length && chars && castHeads) { for (const id of prebuildIds) prebuildCast(id); prebuildIds = []; }
    // past the cap the card lifts with builds still running: they finish (sliced) after play starts
    const preDone = !prebuilt || prebuilt.settled || Math.min(prebuilt.sinceStart, castPollT0 ? now - castPollT0 : 0) > PREBUILD_CARD_MS; // (from the card on: they may have begun at the menu)
    if (prebuilt?.size) castMark(prebuilt.settled ? 'cast-prebuilt' : `cast-prebuild capped at ${PREBUILD_CARD_MS / 1000} s`, preDone);
    if (lead && !cardStreet) nearStreet.begin(); // drawn whole from here, so that it is built while the other gates are still shut
    const ready0 = lead && castHeads && preDone && ((arrivalWarmed && warmIdle && builds.skipped === 0) || warmCapped); // skipped: the street in view is still being built
    // a save made upstairs or in a cellar: the card stays until that room is there (M17, M22: Continue in Nick's office opened on the bare city, seventy meters up). 30 s at most
    const upstairs = landY !== null && Math.abs(landY - surfaceAt(player.pos.x, player.pos.z)) > 1.5;
    if (!upstairs || !ready0) roomT0 = now; const roomed = !upstairs || floorUnder(landY!) || now - roomT0 > ROOM_CARD_MS;
    if (!ready0) cardStreet = false; else if (!cardStreet && nearStreet.done()) { cardStreet = true; nearMark('at the card'); }
    const ready = ready0 && roomed && cardStreet;
    if (!castPollT0) castPollT0 = now;
    if (ready) { castMark('ready', true); castWarmT0 = 0; } // the next hold (load, respawn) gets its own budget
    else if (now - castLogT > 5000) {
      castLogT = now;
      console.info(`[castReady] held ${((now - castPollT0) / 1000).toFixed(1)} s: factory ${!!chars} lead-built ${built} lead-drawn ${lead} cast-heads ${castHeads} arrival-warm ${arrivalWarmed} crowd ${cr ? JSON.stringify(cr) : 'n/a'}`);
    }
    const marks = new Set(loadReport.marks.map(([n]) => n));
    // the warm passes are the last stretch: their share moves with the classes drawn (and the budget), so a held card is
    // never a bar parked at 100 %
    const warmFrac = arrivalWarmed && warmIdle ? 1 : !castWarmT0 ? 0 : Math.max(warm && warm.tag === 'arrival' ? Math.min(1, warm.next / Math.max(1, warm.set.count)) : 0, Math.min(1, (now - castWarmT0) / ARRIVAL_WARM_CARD_MS));
    const progress = ready ? 1 : 0.8 * ((marks.has('sim') ? 0.25 : 0) + (chars ? 0.25 : 0) + (marks.has('characters-shaders') ? 0.2 : 0) + (built ? 0.1 : 0) + (lead ? 0.1 : 0) + (castHeads ? 0.1 : 0)) + 0.2 * warmFrac;
    return { ready, progress: Math.min(1, progress) };
  };
  let standInSeen = false, standInPhotoHidden = false;
  let lastUiState: string | null = null, handOver = '';
  /** spawnAsync (characters a66c3eba): the build runs in stages, each its own task, instead of one ~190 ms frame; the
   *  character joins the scene only when complete. Older factories: the sync spawn. Aborting disposes a build in flight. */
  type Spawned = Awaited<ReturnType<CharacterFactory['spawnAsync']>>;
  const spawnStaged = (desc: Parameters<CharacterFactory['spawn']>[1], signal: AbortSignal): Promise<Spawned> => {
    const f = chars! as CharacterFactory & { spawnAsync?: CharacterFactory['spawnAsync'] };
    return f.spawnAsync ? f.spawnAsync(scene, desc, { signal }) : Promise.resolve(f.spawn(scene, desc) as Spawned);
  };
  // the opening mission's named cast, built hidden behind the castReady card so they stand there when play starts (oversight:
  // Mayhew's first line played to an empty pavement for 12 s on High). companion()/spawnCast() take a prebuilt body first.
  // (src/characters/prebuild.ts: a request aborted after the build landed disposes it; unclaimed bodies go after 120 s of play,
  // or at once when a save is loaded)
  const prebuildCast = (castId: string) => {
    if (!chars) return;
    prebuilt ??= new PrebuildPool((id, signal) => spawnStaged({ seed: 11, hero: id }, signal).catch((err) => { if ((err as Error)?.name !== 'AbortError') console.error(`[characters] prebuild ${id} failed`, err); throw err; }));
    prebuilt.start(castId);
  };
  /** a prebuilt body for castId (taken: the next ask builds anew), else a staged build */
  const castBody = (castId: string, seed: number, signal: AbortSignal): Promise<Spawned> => prebuilt?.take(castId, signal) ?? spawnStaged(castId.startsWith('npc.') ? { seed: npcSeed(castId, seed), archetype: castId } : { seed, hero: castId }, signal);
  // (prebuilt exists only once castReady has run, which needs the UI: uiRef is set by then; ?. skips the arguments before)
  setInterval(() => prebuilt?.sweep(5000, uiRef.ui?.state === 'play'), 5000);
  let leadBuild: AbortController | null = null;
  const spawnLeadBody = () => {
    if (!chars) return;
    leadBuild?.abort(); const ac = leadBuild = new AbortController();
    // castReady waits on this: the card holds until the new lead is built, compiled and (if shown) drawn once
    // (oversight 2026-12-10, capsule at M1 start on SwiftShader). The old body stays meanwhile.
    leadCompiled = false;
    spawnStaged({ seed: 74, hero: party.activeId }, ac.signal).then((ch) => {
      if (ac.signal.aborted) { ch.object.removeFromParent(); ch.dispose(); return; }
      leadBuild = null;
      const old = body, vis = old.object.visible || standInPhotoHidden; standInPhotoHidden = false; // the stand-in was only hidden for a photo camera
      ch.on('footstep', (e) => audioGlue?.footstep(e));
      body = ch; heldWeapon = null; // the new body equips on the next frame
      // compileAsync skips meshes outside the frustum (the title camera looks elsewhere): culling off while it runs. When
      // the body is shown, the gate also wants one real draw of it (onAfterRender on its meshes)
      let drawn = false; const culled: [THREE.Object3D, boolean][] = [];
      ch.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) { culled.push([o, o.frustumCulled]); o.frustumCulled = false; const prev = o.onAfterRender; o.onAfterRender = function (...a) { drawn = true; o.onAfterRender = prev; prev.apply(this, a); }; } });
      void (renderer as unknown as { compileAsync(s: THREE.Object3D, c: THREE.Camera, t?: THREE.Scene): Promise<void> }).compileAsync(ch.object, camera, scene)
        .catch(() => undefined).then(() => {
          // culling stays off until the lead has drawn once: under the card the title camera looks elsewhere, and the card
          // waited for a draw only its own lifting allowed (gameplay fh14: lead-drawn 359.7 s, after ui:play; UI's 300 s
          // ceiling broke it). A draw that doesn't come within 3 s (renders held) settles on the compile alone.
          const t0 = performance.now();
          const settle = () => {
            if (body !== ch) { for (const [o, f] of culled) o.frustumCulled = f; return; }
            const late = performance.now() - t0 > 3000;
            if (drawn || !ch.object.visible || late) {
              for (const [o, f] of culled) o.frustumCulled = f;
              leadCompiled = true; loadReport.mark(drawn ? 'lead-compiled' : late ? 'lead-compiled (not drawn in 3 s)' : 'lead-compiled (hidden)');
            } else requestAnimationFrame(settle);
          };
          settle();
        });
      body.object.position.set(player.pos.x, player.pos.y, player.pos.z); body.object.rotation.y = player.heading + faceOffset(); body.object.visible = vis;
      old.object.removeFromParent(); old.dispose();
    }).catch((e) => { if ((e as Error)?.name !== 'AbortError') { console.warn('[characters] lead spawn', e); charactersFailed(); } });
  };
  // Gameplay cameras write into director.gameplay; the director owns the real camera (cutscene hand-off).
  const director = new CameraDirector(camera);
  const orbit = new ThirdPersonCamera(director.gameplay, input, physics, player.collider);
  const lensCars = new LensCars(); if (params.get('lenscars') !== '0') orbit.cars = lensCars; // (?lenscars=0: the lens goes through buses as before)
  orbit.indoors = (x, y, z) => !!insideWhere && !!interiors?.inside(x, y, z);
  let lensClose = false; orbit.onPlayerFade = (alpha) => { lensClose = alpha < 0.7; };
  const camTune = () => Object.assign(orbit.tune, { follow: settings.get('onFootFollow'), shake: settings.get('cameraShake'), reduceMotion: settings.get('reduceMotion'), mobile: document.body.classList.contains('touch') });
  camTune(); settings.subscribe(() => camTune());
  orbit.snap({ x: start.x, y: startY, z: start.z }, start.heading);
  const fly = new FlyCamera(director.gameplay, input);
  let mode: Mode = 'onfoot';
  const camParam = params.get('cam');
  // ?cam= holds its view (vehicles 2026-12-17: night boards lost the camera to the follow cam when the game started or a
  // save loaded under it): placing the player keeps photo mode while a ?cam view is held. ?camhold=0 gives it back
  const camHold = !!camParam && params.get('camhold') !== '0';
  if (camParam) {
    const [x, y0, z, yaw, pitch] = camParam.split(',').map(Number);
    const y = params.has('camrel') ? y0 + heightAt(x, z) + SIDEWALK_H : y0; // ?camrel=1: y is height above the ground
    fly.set(x, y, z, THREE.MathUtils.degToRad(yaw), THREE.MathUtils.degToRad(pitch || 0));
    mode = 'photo';
  }
  const setMode = (m: Mode) => {
    if (m === mode) return;
    if (m === 'photo') { const e = new THREE.Euler().setFromQuaternion(director.gameplay.quaternion, 'YXZ'); fly.set(director.gameplay.position.x, director.gameplay.position.y, director.gameplay.position.z, e.y, e.x); }
    else orbit.snap(player.pos, orbit.yaw);
    mode = m;
  };
  let jumpLatch = false;

  // ---------------------------------------------------------------- saves (local profiles; cloud later)
  /** the act gameplay was last told (random events, the phone): follows missions and loaded saves */
  let storyAct = 1;
  let narrativeState: SaveData['narrative'] = { act: 1, flags: {}, missions: {}, relationships: {} };
  if (world.heroes) world.heroes.floodlit = () => floodlitOn(worldClock.date, worldClock.minutes); // the Empire State's floodlights
  let streetLabel = '';
  /** one of the nights the lights are low, once the story has had its own */
  const dimTonight = () => String(narrativeState.missions['mission.brownout'] ?? '').startsWith('done') && isDimNight(worldClock.date, worldClock.minutes);
  /** where he is; in a car the sidewalk beside it (a save loaded in the traffic lane, or a drive that was never saved: quitting on one went a step back) */
  const storeActiveLead = () => { const a = party.active, c = driving?.driving ? driving.car?.v.object.position : null, s = c ? sim?.sidewalkSpot(c.x, c.z) : null; if (s) { a.at = { x: s.x, y: heightAt(s.x, s.z) + SIDEWALK_H, z: s.z, heading: player.heading }; return; } a.at = { x: player.pos.x, y: player.pos.y, z: player.pos.z, heading: player.heading }; };
  registerSection<WeatherSave | null>({ name: 'weather', version: 1, migrations: {}, empty: () => null });
  const saves = await SaveManager.create({
    snapshot: () => {
      storeActiveLead();
      const characters: SaveData['party']['characters'] = {};
      for (const [id, l] of party.leads) characters[id] = { money: l.money, inventory: [...l.inventory], wardrobe: l.wardrobe, at: { ...l.at } };
      return { world: { date: worldClock.date, minutes: worldClock.minutes, weather: worldClock.weather }, party: { activeCharacter: party.activeId, characters }, narrative: narrativeState };
    },
    label: () => `${streetLabel || 'Manhattan'} — ${clockLabel()}`,
    apply: (s) => {
      worldClock.date = s.world.date; worldClock.minutes = s.world.minutes; worldClock.weather = s.world.weather;
      for (const [id, c] of Object.entries(s.party.characters)) {
        const l = party.leads.get(id);
        if (l) Object.assign(l, { money: c.money, inventory: [...c.inventory], wardrobe: c.wardrobe, at: { ...c.at } });
        else party.leads.set(id, { id, displayName: id.replace(/^char\./, ''), ...c, inventory: [...c.inventory], at: { ...c.at } });
      }
      party.switchTo(s.party.activeCharacter); spawnLeadBody();
      narrativeState = s.narrative;
      savedMission = null; missions?.loaded(null); // the 'mission' section, restored after this, says where it was
      const a = party.active.at;
      player.teleport(a.x, a.y, a.z, a.heading); player.active = false; // re-activates once colliders exist there
      landY = a.y; landT = 0;
      orbit.snap(a, a.heading);
    },
  });
  saves.provideSection({ name: 'weather', capture: saveWeather, restore: (d) => loadWeather(d as WeatherSave | null, worldClock.weather) }); // (after the save's clock)
  // the running mission's objective; a save from before this section has none and starts its mission again
  saves.provideSection({ name: 'mission', capture: () => missions?.capture() ?? null, restore: (d) => { savedMission = d as SavedMission | null; missions?.loaded(savedMission); } });
  // the building he was in: a big one is fetched by its street doors, and in the middle of Penn Station they are 40 m off, so its floor never came (M32, Continue)
  let roomBack: string | null = null, roomAsked = -Infinity; registerSection<string | null>({ name: 'room', version: 1, migrations: {}, empty: () => null });
  saves.provideSection({ name: 'room', capture: () => insideWhere?.ids[0] ?? null, restore: (d) => { roomBack = typeof d === 'string' ? d : null; roomAsked = -Infinity; } });
  let carBack: SavedCar | null = null; registerSection<SavedCar | null>({ name: 'car', version: 1, migrations: {}, empty: () => null }); saves.provideSection({ name: 'car', capture: () => driving?.captureCar() ?? carBack, restore: (d) => { carBack = d as SavedCar | null; } });
  registerSection<PowerSave>({ name: 'power', version: 1, migrations: {}, empty: () => ({ zones: [] }) }); // (older saves: the lights are on)
  saves.provideSection({ name: 'power', capture: () => power.capture(), restore: (d) => power.restore(d as PowerSave) });
  // ---------------------------------------------------------------- gameplay core (wiring step 6)
  let gp: GameplayGlue | null = null;
  const pendingPay: [string, number][] = []; // mission pay before gameplay loaded (paid in on bind)
  // cash shown by UI: gameplay's wallet once it is up (cents → dollars), the party ledger before
  const cashOf = (lead: string, fallback: number) => gp ? (gp.g.inv.of(lead) as { money: number }).money / 100 : fallback;
  // ---------------------------------------------------------------- interiors (streamed within ~30 m of the player)
  /** every mission dialogue line as it ended (settleLine): the first-hour bot reads __T74.lines for held lines */
  const lineLog: { t: number; script: string; line: string; how: string; readingSecs: number; clipSecs?: number }[] = [];
  const cineBeams: import('./vehicles').LightCandidate[] = []; // a cutscene's lit cars (cutsceneProps state 'headlights')
  let cineFlags = new Set<string>(); // cutscene decor flags (cutsceneFlags), read by the interiors' story state
  let roomFood: RoomFood | null = null; const roomFrames = new Map<string, { ox: number; oy: number; oz: number; ux: number; uz: number; nx: number; nz: number }>();
  let interiors: Interiors | null = null, insideKind: string | null = null, insideKey: string | null = null, insideT = 0;
  // where the player is, for missions' enter_interior (hero id, tagged child unit, cell) and the child units of that build
  let insideWhere: { ids: string[]; units: string[] } | undefined;
  const unitsByBuild = new Map<string, string[]>();
  if (world.interiorCuts) void afterTitle.then(async () => {
    useLightBlocks(renderer);
    useCompressedRooms(renderer); // before the rooms' material is built
    const it = createInteriors({ quality: quality.name, content: { interiors: null, places: null },
      // engine request 9: glTF props lit by the cell's irradiance volume (interiors dcf6edee)
      lightProps: (cellMesh, vol) => lightPropsByVolume(cellMesh, vol),
      // window sun shafts (interiors 095c9a45; render/lightShaft.ts): High and Ultra. Gate = direct sun: the sun above the
      // horizon (eased over its first ~6 degrees) times the clear sky (Atmosphere.overcast eases over ~3 s)
      shafts: quality.name === 'high' || quality.name === 'ultra' ? {
        gate: () => THREE.MathUtils.clamp(atmosphere.state.sunElevation / 6, 0, 1) * (1 - atmosphere.overcast),
        make: (spec) => lightShaft(spec),
      } : undefined,
      // glTF props (interiors 07402fea): Medium and up for now; Low stays on the procedural props until PERF's heap gate passes
      propModels: quality.name !== 'low' && params.get('props') !== '0' });
    // hero interior occupancy (sim 8f27893b, interiors 58edfceb): the sim staffs and fills a built hero from its slots
    // and leaves by its street doors; the crowd renderer draws occupants with the street peds
    sim?.setInteriorTier(quality.name === 'low' ? 'low' : quality.name === 'medium' ? 'medium' : 'high');
    it.onDoor.add((e) => audioGlue?.door(e)); // audio 31
    it.onBuilt.add((id) => { try { sim?.interiorShown(id, it.slots(id) as never, it.streetDoors(id)); } catch (e) { guard.report('occupancy', e); } });
    it.onUnloaded.add((id) => sim?.interiorHidden(id));
    if (params.get('food') !== '0') { const rf = roomFood = new RoomFood(scene, (x, y, z, q) => it.lightAt(x, y, z, q), personLight, { low: quality.name === 'low', sky: atmosphere, shut: sunBlocked, look: (id) => it['live'].get(id)?.look }); it.onBuilt.add((id, b) => { rf.shown(id, b.frame, b.cells); roomFrames.set(id, b.frame); }); it.onUnloaded.add((id) => rf.hidden(id)); }   // food on the tables (src/food)
    it.onBuilt.add((id, b) => { world.setInteriorLive(id, true); unitsByBuild.set(id, [...new Set(b.cells.flatMap((c) => (c.unit ? [c.unit] : [])))]); });
    it.onUnloaded.add((id) => { world.setInteriorLive(id, false); unitsByBuild.delete(id); });
    // scenery cars on interiors' `vehicle_*` slots (Dukes' garage lift); interiors provides the body collider.
    // Model and look per slot role, from interiors' ask (2026-12-02); unknown roles are skipped.
    const SLOT_CARS: Record<string, { model: string; o: Record<string, unknown> }> = {
      vehicle_on_lift: { model: 'tiverton', o: { variant: 4, wheels: 'hanging', hoodOpen: 0.9, dirt: 0.85 } },
    };
    const slotCars = new Map<string, { dispose(): void }[]>();
    it.onBuilt.add((id) => {
      const cars = it.slots(id).filter((sl) => sl.role.startsWith('vehicle_') && SLOT_CARS[sl.role]).flatMap((sl) => {
        try { const c = SLOT_CARS[sl.role]; return [createStaticCar(scene, c.model, { x: sl.x, y: sl.y, z: sl.z, yaw: sl.yaw }, c.o as never)]; }
        catch (e) { console.warn('slot car', sl.role, e); return []; }
      });
      if (cars.length) slotCars.set(id, cars);
    });
    it.onUnloaded.add((id) => { for (const c of slotCars.get(id) ?? []) c.dispose(); slotCars.delete(id); });
    const phonesSeen = new Set<string>();
    it.onBuilt.add(() => {
      const g = gp?.g as unknown as { addReportPoint?(p: { id: string; kind: 'payphone'; x: number; z: number; broken: boolean; room?: string; y?: number }): void } | undefined;
      if (!g?.addReportPoint) return;
      for (const ph of it.payphones()) if (!phonesSeen.has(ph.id)) { phonesSeen.add(ph.id); g.addReportPoint({ id: ph.id, kind: 'payphone', x: ph.at[0], z: ph.at[1], broken: false, room: ph.interior, y: ph.y }); }
    });
    await it.ready;
    // story-state decor (interiors c25f4773, narrative foreshadow.json): flags and quest state from the narrative save
    it.setWorldState({
      // a cutscene's own decor flags (UI cutsceneFlags: cine.m02_crullers, cine.m22_lobby) ride on top, never saved
      flag: (id) => cineFlags.has(id) || !!(narrativeState.flags as Record<string, unknown>)[id],
      quest: (id) => { const st = String((narrativeState.missions as Record<string, string>)[id] ?? ''); return st.startsWith('done') ? 'done' : st === 'active' ? 'active' : 'unmet'; },
    });
    scene.add(it.object); interiors = it; power.tell(); loadReport.mark('interiors');
    // every shared interior program (cell/door, glass, sun patches; all tiers) in the shared warm passes (interiors 8c47f143;
    // perf 10 Dec: 1.3-2.1 s link at the first interior). Registered after the title pass, so a late pass picks it up
    registerWarmup('interiors', (g) => it.warmProvider(g));
  }).catch((e) => console.warn('interiors', e));
  void afterTitle.then(() => createGameplay({ quality: quality.name, seed: runSeed, physics, player, lead: () => party.activeId, camera, sim, saves })
    .then((x) => {
      gp = x; loadReport.mark('gameplay');
      // gameplay's skipped hours (sleep, wait, mission time, cab, gym) move the world clock (gameplay request 24)
      bindSkips(x.g.clock, advanceClock);
      // pocketbook (gameplay 2cb4c6d3): addresses and jobs get world x/z from the mission runtime's place resolver
      (x.g as unknown as { bindPlaces?(f: (r: string) => { x: number; z: number } | null): void }).bindPlaces?.((r) => missions?.resolve(r) ?? null);
      // prompts print the live bindings (GTA V keys: E interact, F car); gameplay asks per verb and device
      { const bind = () => (x.g as unknown as { bindKeyGlyphs?(f: (a: string, d: 'mouse' | 'pad' | 'touch') => string | null): void }).bindKeyGlyphs?.((a, d) => input.glyph(a === 'vehicle' ? 'vehicle' : 'use', d));
        bind(); settings.subscribe((_s, k) => { if (k === 'bindings' || k === 'controlPreset' || k === 'buttonPrompts') bind(); }); }
      // rounds into a physics car: its damage model resolves glass, tyres (a flat), radiator, engine, tank, lamps, holes
      x.g.on('impact', ((e: { point: [number, number, number]; id?: string; shooter?: string }) => {
        const m = /^veh:(.+?)(?::.*)?$/.exec(e.id ?? ''); if (!m) return;
        const o = driving?.cars.find((c) => c.v.id === m[1]);
        o?.v.applyHit({ type: 'bullet', point: { x: e.point[0], y: e.point[1], z: e.point[2] }, source: e.shooter ?? null } as never);
      }) as never);
      for (const [lead, cents] of pendingPay.splice(0)) if (cents >= 0) x.g.inv.addMoney(lead, cents, 'mission'); else x.g.inv.spend(lead, Math.min(-cents, x.g.inv.ensure(lead).money), 'mission');
      // combat HUD (UI a154c3e8): hits and notices with who's who resolved; the player's actor id is 'player'
      const actorPos = (id: string) => { const a = (x.g as unknown as { actors: Map<string, { pos(): [number, number, number] }> }).actors.get(id)?.pos(); return a ? { x: a[0], z: a[2] } : undefined; };
      x.g.healthSys.on('damaged', (e) => { const why = e.id === 'player' && e.result.dealt >= 1 ? hurtBy(e.input.type, !!driving?.driving) : undefined; if (why) uiEvents.emit('damage', { amount: e.result.dealt, why }); });
      x.g.on('hit', (e: { target: string; region: string; damage: number; killed?: boolean; downed?: boolean; shooter?: string; from?: [number, number, number] | null; dir?: [number, number, number]; heavy?: boolean }) => {
        const onPlayer = e.target === 'player'; if (e.shooter === 'player' && e.target.startsWith('ped:') && e.damage > 0) besideHim.hit(performance.now() / 1000);
        if (onPlayer && (e.heavy || e.downed || e.killed || e.damage >= 12)) ladders.knockOff(); // hit on a ladder: the hands come off
        // the lead flinches (characters 7ffa7f5): direction of travel picks front/back and the head snap
        if (onPlayer && (body as unknown as { blockImpact?: unknown }).blockImpact) applyHit(body as never, e as never);
        else if (onPlayer) (body as unknown as { hit?(r: string, o: { from?: THREE.Vector3; heavy?: boolean }): void }).hit?.(e.region, { from: e.dir ? new THREE.Vector3(...e.dir) : undefined, heavy: e.heavy });
        uiEvents.emit('hit', { target: e.target, region: e.region, damage: e.damage, killed: e.killed, downed: e.downed, byPlayer: e.shooter === 'player', onPlayer, from: !onPlayer ? undefined : e.from ? { x: e.from[0], z: e.from[2] } : e.shooter ? actorPos(e.shooter) : undefined }); // gameplay fd2c0dc carries from
      });
      x.g.on('melee', (e: { kind: string; id?: string; dir?: [number, number] }) => { if (e.kind === 'dodge' && e.id === 'player' && e.dir && !driving?.driving) player.lunge(Math.atan2(-e.dir[0], -e.dir[1]), Math.hypot(e.dir[0], e.dir[1]), 0.32, false); });
      x.g.on('notice', (e: { kind: string; target?: string; distance?: number; yaw?: number }) => {
        if (e.kind === 'lunge' && e.distance && e.yaw !== undefined && !driving?.driving) player.lunge(e.yaw, e.distance, 0.2); // melee lock-on step (gameplay adc969d5)
        if (e.kind === 'photoTaken' || e.kind === 'photoMissed') (audioGlue?.audio as unknown as { camera?(kind: 'slr' | 'instant'): void } | undefined)?.camera?.('slr'); // audio 26: a missed picture clicks too
        if (e.kind === 'photoTaken' || e.kind === 'photoMissed') uiEvents.emit('photo', { ok: e.kind === 'photoTaken', reason: (e as { why?: 'far' | 'frame' | 'blocked' }).why });
        if (e.kind === 'ate' || e.kind === 'drink') { const q = e as unknown as { item?: string; how?: 'eat' }, d = q.item ? x.g.reg.items.get(q.item) : null; if (d && q.how) uiEvents.emit('notify', { kind: 'toast', text: downWord(x.g.displayName(d.id, d.name), q.how) }); }
        if (e.kind === 'jammed' || e.kind === 'downed' || e.kind === 'spared' || e.kind === 'cleared' || e.kind === 'revived') uiEvents.emit('combatNotice', { kind: e.kind, onPlayer: e.target === undefined || e.target === 'player' });
      });
      x.g.melee.on('windup', (e) => { if (e.id === (x.g as unknown as { player: { id: string } | null }).player?.id) showBlow(body as never, clubOf(heldWeapon) ? 'heavy' : e.kind, e.duration); }); // the blow as the rules time it (opponents: CombatantBodies)
      x.g.on('shot', (e: { player?: boolean; jammed?: boolean }) => { if (e.player && !e.jammed) (body as Partial<ArmedBody>).fire?.(); }); // recoil on the player's body only
      // the one context button: "Go in" / "Knock" / "Locked" at interiors' doors (gameplay 15)
      const bindVehicles = () => driving ? x.g.bindVehicles(driving.binding as never) : setTimeout(bindVehicles, 1000);
      bindVehicles();
      // the mission runtime: givers on the context button, fail on wasted/arrested
      const bindMissions = () => {
        if (!missions) return void setTimeout(bindMissions, 1000);
        const M = missions;
        x.g.bindTalk({ nearestTalkable: (px, pz, r) => M.nearestTalkable(px, pz, r), talk: (id) => M.talk(id) });
        x.g.on('money', (e: { delta: number; reason?: string }) => { if (e.delta < 0 && /^(shop|vendor):/.test(e.reason ?? '')) besideHim.stop(performance.now() / 1000); });
        x.g.on('wasted', () => M.fail('Wasted')); x.g.on('arrested', () => M.fail('Arrested')); // the respawn itself is below, mission or not
        // stealth objectives: detected → the objective's onSpotted (fail unless it says otherwise); a bluff is
        // offered as a choice (talk your way out / give it up) until narrative scripts bluff dialogue
        // he goes for him: up to the man's back, both hands on it (characters' shove_run, the touch 0.2 s in), then two stumbling steps; a miss is the
        // same run with nobody at the end of it
        x.g.on('tackle', (e: { target: string | null; hit: boolean; run?: { yaw: number; touchIn: number; speed: number; after: number } }) => {
          if (driving?.driving) return; const r = e.run ?? { yaw: player.heading, touchIn: 0.2, speed: 4, after: 2 }, act = (n: string) => void (body as { play?(n: string, o?: object): Promise<void> }).play?.(n, { blendIn: 0.08 })?.catch?.(() => undefined);
          player.rushTo(r.yaw, r.speed, r.touchIn, e.hit ? r.after : r.speed * 0.6, e.hit ? 1.1 : 0.8, e.hit && e.target ? () => { const q = (x.g as unknown as { actors?: Map<string, { pos(): [number, number, number] }> }).actors?.get(e.target!)?.pos(); return q ? { x: q[0], z: q[2] } : null; } : null); tackleAct = { name: e.hit ? 'shove_run' : 'stumble', t: e.hit ? r.touchIn - 0.2 : r.touchIn, play: act };
        });
        x.g.on('notice', (e: { kind: string; target?: string }) => { if (e.kind !== 'tackleLanded' || !e.target) return; if (e.target === tackling.id) tackling.hit = true; if (e.target.startsWith('ped:')) (crowd as unknown as { pushedForward?(id: number): void } | null)?.pushedForward?.(Number(e.target.slice(4))); });
        x.g.on('stealth', (e: { kind: string; resolution?: string }) => {
          if (e.kind !== 'spotted') return;
          if (e.resolution === 'detected') M.fail('Spotted');
          else if (e.resolution === 'bluff') void new Promise<string>((resolve) => uiEvents.emit('choices', { prompt: 'Spotted.', choices: [{ id: 'bluff', text: 'Talk your way out' }, { id: 'run', text: 'Give it up' }], resolve }))
            .then((c) => (x.g as unknown as { resolveBluff?(ok: boolean): void }).resolveBluff?.(c === 'bluff')); // gameplay owns the odds
        });
        // narrative's trigger files (gameplay request 25): random encounters and overheard street talk
        const A = () => audioGlue?.audio as unknown as { dialogue?: { overhear?: Overhear; on?(t: string, cb: (e: { id: string }) => void): unknown } } | undefined;
        const triggered = new Set<string>();
        for (const f of TRIGGER_FILES) for (const a of ((f as { do?: { type: string; spec?: string }[] }).do ?? [])) if (a.type === 'encounter' && a.spec) triggered.add(a.spec);
        for (const id of triggered) M.triggered.add(id);
        const R = bindRandomEvents({
          g: x.g as never, files: TRIGGER_FILES,
          resolve: (r) => M.resolve(r),
          flag: (f) => !!(narrativeState.flags as Record<string, unknown>)[f],
          weather: () => worldClock.weather,
          listener: () => ({ x: player.pos.x, z: player.pos.z }),
          groundY: (px, pz) => surfaceAt(px, pz),
          beginEncounter: (spec, spot) => M.beginTriggered(spec, spot),
          encounterState: (spec) => ({ running: M.active?.def.id === spec, started: M.active?.def.id === spec && M.active.idx > 0 }),
          abandonEncounter: () => M.abandon(),
          overhear: (o) => A()?.dialogue?.overhear?.({ ...o, at: [o.at.x, o.at.y, o.at.z] }), // (audio's places are lists: handed an object, no overheard talk had a place)
          onDialogue: (t, cb) => A()?.dialogue?.on?.(t, cb as never),
        });
        randomEvents = R; if (FOOD_FILE) { x.g.loadFood(FOOD_FILE as never); x.g.shops.sale = (kind, item) => (kind === 'diner' && item === 'item.diner_meal' && dimTonight() ? 0.5 : 1); } if (NEXT_DAY) x.g.loadNextDay(NEXT_DAY as never, (r) => { const q = M.resolve(r); return q ? [q.x, q.z] : null; });
        console.info(`[triggers] ${R.loaded} of ${TRIGGER_FILES.length} trigger files loaded; ${triggered.size} side pieces now start by trigger only`);
        x.g.on('notice', (e: RandomEventNotice) => { if (e.kind === 'randomEvent') guard.run('random event', () => R.onNotice(e)); });
      };
      bindMissions();
      // breakable street props (gameplay request 23.6): a broken call box, payphone or hydrant disappears from the street
      x.g.on('propBroken', (e: { id: string }) => { furniture.setBroken(e.id, true); });
      // exteriors request 7: a call box in use flashes its globe (gameplay witness {kind:'calling', via:'callbox'})
      x.g.on('witness', (e: { kind?: string; via?: string; id?: string; duration?: number }) => { if (e.kind === 'calling' && e.via === 'callbox' && e.id) furniture.callboxCall(e.id, e.duration ?? 20); });
      // audio 21: a hydrant the player (or a script) opens or knocks over runs in the street's sound too
      x.g.on('geyser', (e: { at: number[]; on: boolean }) => { (audioGlue?.audio as unknown as { hydrant?(x: number, z: number, open: boolean): void } | undefined)?.hydrant?.(e.at[0], e.at[2], e.on); });
      // teaching layer (UI 3e4291cd): gameplay's first-need guesses and their completion
      const TEACH_VERB: Record<string, string> = { lock_on: 'lock', alt_talk: 'mouthOff' };
      x.g.on('teach', (e: { verb: string; text?: string }) => uiEvents.emit('teach', { verb: TEACH_VERB[e.verb] ?? e.verb, text: e.text }));
      // what the paper writes up (UI news/PlayerNews): a cop shot, engines called near him, a stall robbed, a hard crash
      x.g.on('copKilled', (e: { by?: string }) => { if (e.by === 'player') uiEvents.emit('deed', { kind: 'officer' }); });
      x.g.on('fire', (e: { kind: string; at?: number[] }) => { if (e.kind === 'engines' && (!e.at || Math.hypot(e.at[0] - player.pos.x, e.at[1] - player.pos.z) < 150)) uiEvents.emit('deed', { kind: 'fire' }); });
      x.g.on('notice', (e: { kind: string; speed?: number }) => { if (e.kind === 'vendorRobbed') uiEvents.emit('deed', { kind: 'shop_robbed' }); else if (e.kind === 'trafficCrash' && (e.speed ?? 0) > 9) uiEvents.emit('deed', { kind: 'crash' }); });
      x.g.on('taught', (e: { verb: string }) => uiEvents.emit('teach', { verb: TEACH_VERB[e.verb] ?? e.verb, done: true }));
      // witness lines (gameplay ba9d764e): `bark {pool: 'witness', line}` keys into the active objective's witness.lines
      x.g.on('bark', (e: { id?: string; pool?: string; line?: string; bark?: string; speaker?: string; text?: string }) => {
        if (e.bark === 'landlord' && e.speaker && e.text) { // audio 26: spoken at the ear (he is on the phone or across the desk); the caption stays gameplay's
          const A = audioGlue?.audio as unknown as { say?(sp: string, t: string, at: [number, number, number], o: { subtitle?: boolean }): Promise<void> } | undefined;
          void A?.say?.(e.speaker, e.text, [camera.position.x, camera.position.y, camera.position.z], { subtitle: false })?.catch(() => undefined); return;
        }
        if (e.pool === 'horse' && e.line && missions?.active) {
          // the horse quest's barks: keys into the mission's herd objective lines ([speakerId, text])
          const herd = missions.active.def.objectives.find((ob) => ob.herd?.lines)?.herd;
          const ln = herd?.lines?.[e.line];
          if (ln) {
            const [who, text] = ln, speaker = party.leads.get(who)?.displayName ?? who.replace(/^(char|npc)\./, '').split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
            const at: [number, number, number] = [body.object.position.x, body.object.position.y + 1.6, body.object.position.z];
            const A = audioGlue?.audio as unknown as { say?(sp: string, t: string, at: [number, number, number], o: { subtitle?: boolean }): Promise<void> } | undefined;
            if (A?.say) void A.say(who, text, at, { subtitle: false }).catch(() => undefined); // audio 20: renders are keyed by speaker id + text
            uiEvents.emit('subtitle', { speaker, text, channel: 'scene', seconds: Math.max(2, text.length / 14) });
          }
          return;
        }
        if (e.pool !== 'witness' || !e.line || !missions?.active) return;
        const a = missions.active, o = a.def.objectives[a.idx] as { target?: string; witness?: { lines?: Record<string, string | [string, string]>; name?: string } };
        const entry = o?.witness?.lines?.[e.line]; if (!entry) return;
        // narrative: [speakerId, text]; the witness (the chase target) speaks from his ped, everyone else from the lead
        const [who, text] = Array.isArray(entry) ? entry : [o.target ?? '', entry];
        const isWitness = who === o.target || who.startsWith('npc.');
        const speaker = isWitness ? (o.witness?.name ?? 'Witness') : (party.leads.get(who)?.displayName ?? who.replace(/^char\./, '').split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' '));
        const pp = isWitness && e.id ? (x.g as unknown as { port?: { ped(id: string): { x: number; y: number; z: number } | undefined } }).port?.ped(e.id) : undefined;
        const at: [number, number, number] = pp ? [pp.x, pp.y + 1.6, pp.z] : [body.object.position.x, body.object.position.y + 1.6, body.object.position.z];
        const A = audioGlue?.audio as unknown as { say?(sp: string, t: string, at: [number, number, number], o: { subtitle?: boolean }): Promise<void> } | undefined;
        if (A?.say) void A.say(who || speaker, text, at, { subtitle: false }).catch(() => undefined); // audio 20: by speaker id + text
        uiEvents.emit('subtitle', { speaker, text, channel: 'scene', seconds: Math.max(2, text.length / 14) });
      });
      // witnesses heading for a call box / payphone (UI host.witnesses): live until they file, are silenced or panic
      x.g.on('witness', (e: { kind: string; ped: string; to?: string; id?: string; x?: number; z?: number; via?: string }) => {
        if (e.kind === 'heading' && e.to && e.to !== 'unit') witnessList.set(e.ped, { state: 'heading', to: { kind: e.to as 'callbox' | 'payphone', x: e.x ?? 0, z: e.z ?? 0 } });
        else if (e.kind === 'calling') { const w = witnessList.get(e.ped); if (w) w.state = 'calling'; }
        else if (e.kind === 'silenced' || e.kind === 'panicked') witnessList.delete(e.ped);
      });
      x.g.on('reportFiled', () => { for (const [id, w] of witnessList) if (w.state === 'calling') witnessList.delete(id); });
      // outfit changes show on the lead (gameplay dcca29f4: `look` pieces; older sets by name)
      x.g.on('wear', (e: { lead: string; wardrobeSet?: string; look?: { garment: string; colour: string }[] }) => {
        if (e.lead !== party.activeId) return;
        const b = body as unknown as { setLook?(l: unknown): void; setWardrobe?(s: string): void };
        if (e.look?.length && b.setLook) b.setLook(e.look); else if (e.wardrobeSet) b.setWardrobe?.(e.wardrobeSet);
      });
      x.g.on('money', (e: { lead: string; delta: number }) => uiEvents.emit('money', { lead: e.lead as never, delta: e.delta / 100, cash: cashOf(e.lead, 0) }));
      x.g.on('notice', (e: { kind: string; vendor?: string; menu?: { kind: string; regular?: boolean; refuses?: boolean; open?: boolean; goods: { id: string; name: string; cents: number }[] } | null }) => { if (e.kind === 'vendorMenu' && e.vendor && e.menu) uiEvents.emit('vendorMenu', { vendor: e.vendor, kind: e.menu.kind, regular: e.menu.regular, refuses: e.menu.refuses, open: e.menu.open, goods: e.menu.goods }); });
      x.g.on('notice', (e: { kind: string; vendor?: string; by?: string }) => { if (e.kind === 'cartOverturned' && e.vendor) carts?.overturned(e.vendor, e.by ?? 'npc', player.pos); });
      // the phone (gameplay 01fb4e7a): a booth's 'Phone 10c' opens UI's dial; slips picked up at the desk or under the door
      x.g.on('notice', (e: { kind: string; where?: 'booth' | 'own'; how?: 'desk' | 'underDoor'; slips?: unknown[] }) => {
        if (e.kind === 'phoneOpen') { (x.g as unknown as { phoneOpen?(w: string, p?: string): void }).phoneOpen?.(e.where ?? 'booth', loc.crossing || undefined); uiRef.ui?.show('phone'); }
        if (e.kind === 'slips' && e.slips?.length) uiEvents.emit('slips', { slips: e.slips as never, how: e.how ?? 'desk' });
        if (e.kind === 'coinReturn') audioGlue?.audio.play('ui.coins'); // the coin clunk when a call rings out or a booth refuses
      });
      x.g.on('travel', (e: { mode: 'subway' | 'cab' }) => uiEvents.emit('travel', e));
      x.g.on('cab', (e: { kind: string }) => { const text = e.kind === 'called' ? 'A cab pulls over. Wait at the curb.' : e.kind === 'ready' ? 'Your cab is at the curb.' : e.kind === 'late' ? 'Your cab is stuck in traffic.' : e.kind === 'gaveUp' ? 'The cab drove off without you.' : null; if (text) uiEvents.emit('notify', { kind: 'toast', text }); });
      // the roadway's edge: a curb's height below the sidewalk
      x.g.atKerb = (px, pz) => player.pos.y - heightAt(px, pz) < 0.1;
      x.g.on('notice', (e: { kind: string; receipt?: unknown }) => { if (e.kind === 'receipt' && e.receipt) uiEvents.emit('receipt', e.receipt as never); });
      if (params.get('tune') === '1') void import('./gameplay/scene/TuningPanel').then((m) => m.mountTuningPanel(x.g, (text) => uiEvents.emit('notify', { kind: 'toast', text })));
      // death and arrest in free roam too (gameplay request 23.1): respawn, the hours pass, the bill or the custody desk
      type Spot = { x: number; z: number; heading?: number; name?: string };
      const respawnAt = (p: Spot, hours: number) => {
        player.crouched = false; (audioGlue?.audio as unknown as { hushLines?(): void } | undefined)?.hushLines?.(); // (he woke on his haunches, and the man who had beaten him talked on at the hospital door)
        if (driving?.driving) { if (driving.car) driving.tryExit(true); else driving.getOut(); } // whatever the car is still doing: a polite exit is refused above a walking pace, and he came round in the street still at the wheel
        // a place's point may lie in the roadway (both hospitals: a car hit him as he woke) or past the city's edge (the
        // Gramercy infirmary and station house): stand him on the nearest sidewalk (playtest)
        const at = sim?.sidewalkSpot(p.x, p.z) ?? sim?.sidewalkSpot(p.x, p.z, 400) ?? p;
        player.teleport(at.x, heightAt(at.x, at.z) + SIDEWALK_H, at.z, p.heading ?? player.heading); orbit.snap(player.pos, p.heading ?? player.heading);
        player.active = false; // as after a load: held until the street there has its colliders; he fell into the sidewalk and was stuck in it for good (playtest)
        if (hours > 0) advanceClock(hours * 60);
      };
      x.g.on('wasted', (e: { lead: string; hospital: Spot & { id?: string }; hoursLost: number; bill?: number; paid?: number; debt?: number; writtenOff?: number; lostCash?: number; ammoLost?: { id: string; qty: number }[]; checkpoint?: boolean; debtTotal?: number }) => {
        respawnAt(e.hospital, e.hoursLost);
        uiEvents.emit('wasted', { lead: e.lead as never, hospital: { id: e.hospital.id ?? 'hospital', name: e.hospital.name ?? 'Hospital' }, bill: e.bill ?? 0, paid: e.paid ?? 0, debt: e.debt ?? 0, writtenOff: e.writtenOff ?? 0, lostCash: e.lostCash, ammoLost: e.ammoLost, hoursLost: e.hoursLost, checkpoint: !!e.checkpoint, debtTotal: e.debtTotal });
      });
      x.g.on('arrested', (e: { lead: string; precinct: string; station: { id: string; name: string }; fine: number; cashTaken?: number; confiscated?: { id: string; qty: number }[]; priors?: number; kinds?: string[] }) => uiEvents.emit('arrested', { ...e, lead: e.lead as never }));
      x.g.on('released', (e: { lead: string; precinct: string; how: string; by?: string; cents: number; finePaid: number; hoursLost: number; propertyBack: boolean; at: Spot & { id: string; name: string } }) => {
        respawnAt(e.at, e.hoursLost);
        uiEvents.emit('released', e as never);
      });
      // police dispatch scanner (audio 14): audio voices gameplay's radio/police events; radio text uses audio's
      // place names (the rendered vocabulary); dispatch lines show as subtitles
      const bindDispatch = () => {
        if (!audioGlue) return;
        const A = audioGlue.audio as unknown as { bindGameplay?: (g: unknown) => void; placeName?: (x: number, z: number) => string; radioWaits?: (f: () => boolean) => void; on: (t: 'dispatch', cb: (e: { text: string; speaker: string; duration: number }) => void) => void };
        if (!A.bindGameplay || !A.placeName) return;
        A.bindGameplay(x.g); x.g.policeSys.placeName = (px, pz) => A.placeName!(px, pz);
        A.radioWaits?.(() => !!missions?.speaking);
        A.on('dispatch', (e) => uiEvents.emit('subtitle', { speaker: e.speaker, text: e.text, channel: 'ambient', seconds: e.duration }));
      };
      bindDispatch();
      // audio 13: gunfire through audio (travel time, canyon echoes) and to the sim (peds/vendors react)
      if (audioGlue) x.bindAudio(audioGlue.audio as never, () => insideKind !== null);
      const bindDoors = () => interiors ? x.g.bindDoors({ doorsForChunk: (i, j) => interiors!.doorsForChunk(i, j) as never, chunkSize: 200, open: (id) => {
        if (!interiors?.openDoor(id) || mode !== 'onfoot' || !player.active) return;
        // oversight 9.4: walk the lead through the opening (the stick takes over at once)
        const d = findDoor((i, j) => interiors!.doorsForChunk(i, j), id, player.pos.x, player.pos.z);
        const pts = d && !d.locked ? doorWalk(d, player.pos) : null;
        if (pts) player.guideTo(pts, 3);
      } }) /* gameplay's "Go in" (interiors db81bd5e) */ : setTimeout(bindDoors, 1000);
      bindDoors();
    }).catch((e) => console.warn('gameplay', e)));
  // the free camera is a developer tool (photo rig): its toggle and key hints only with ?debug=1 (oversight 2026-11-27)
  const devTools = params.get('debug') === '1';
  const skipTitle = params.get('title') === '0' || params.has('cam') || params.has('at');

  // ---------------------------------------------------------------- HUD, minimap, report
  const hud = new DebugHud(document.body);
  // ?hud=1 forces the debug HUD on (phone testing), ?hud=0 forces it off; default: on for desktop, off for touch.
  // Debug HUD is a developer overlay: off unless ?hud=1 (F3 / D-pad up toggles it in play).
  if (params.get('hud') !== '1') hud.toggle(false);

  // Viewport sync. The canvas fills #app via CSS; every frame we compare its real client size (and the
  // device pixel ratio) with what the renderer was last sized to, and resize on any change. Resize events
  // alone are not enough on iOS Safari: on rotation it can fire 'resize' with the pre-rotation
  // innerWidth and no follow-up event, leaving a portrait-width frame on a landscape screen (bug report
  // 2026-11-26, iPhone landscape: 3D covered the left ~45% only).
  const view = renderer.domElement; view.classList.add('t74-view');
  // a lost GPU context leaves a black world under a live DOM HUD with no page error (UI's period board 2026-12-10, iPhone
  // SwiftShader): say so in the load marks, the console and __T74.contextLost
  let contextLost: { at: number; restored?: number; reason?: string } | null = null;
  /** Graphics loss (oversight 9.3; iOS backgrounding, a driver reset, headless SwiftShader): the render loop stops
   *  drawing, the game autosaves when the player is in control, then UI is told (uiEvents 'graphicsLost' and
   *  ui.onGraphicsLost) and shows the "graphics were reset" card with a reload. WebGL gets 3 s to restore first; three's
   *  WebGL backend does not rebuild its GPU resources on a restore, so a restore still ends on the card (with the
   *  restored time noted), never a black or corrupt world. */
  let gpuDead = false, gpuLostSent = false;
  if (lossWired) return; lossWired = true; // lost already: reloading, or its card is up
  /** boot: up to the title, nothing started; opening: New Game or Continue pressed, no control yet; play: the player has had control */
  let lossStage: LossPhase = 'boot';
  const lossPhase = () => lossStage;
  const graphicsLostCbs: ((i: { reason?: string }) => void)[] = [];
  let lostAt = 0, lossHandled = false;
  const graphicsLost = (reason: string) => {
    if (gpuLostSent) return; gpuDead = true;
    if (!lossHandled) {
      lossHandled = true; lostAt = performance.now();
      if (applyLoss(lossPhase()) === 'reload') { loadReport.mark('graphics-lost: reloading on WebGL2'); location.reload(); return; }
      try { audioGlue?.audio.suspend(); } catch { /* the sound is not up yet */ }
    }
    // boot stopped before there was a UI to tell: show its card directly
    if (performance.now() - lostAt > 3000) { try { void ui; } catch { gpuLostSent = true; showLoss(reason); return; } }
    // a loss during boot can come before the UI exists (headless: 1.8 s): retry until it does
    let inControl = false;
    try { inControl = mode === 'onfoot' && player.active && ui.state === 'play'; void uiEvents; } catch { setTimeout(() => graphicsLost(reason), 500); return; }
    gpuLostSent = true;
    // UI 6feac1a7 owns the rest: its host.onGraphicsLost card autosaves at once and reloads into Continue
    const info = { reason };
    loadReport.mark(`graphics-lost-card${inControl ? ' (in play)' : ''}`);
    for (const cb of graphicsLostCbs) try { cb(info); } catch (e) { console.warn('onGraphicsLost', e); }
    (uiEvents as unknown as { emit(k: string, v: unknown): void }).emit('graphicsLost', info);
  };
  view.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();   // lets the browser restore the context
    contextLost = { at: performance.now() }; gpuDead = true; loadReport.mark('webgl-context-lost'); console.error('[T74] WebGL context lost: the world stops drawing');
    setTimeout(() => graphicsLost(contextLost?.restored ? 'webgl context lost (restored, resources gone)' : 'webgl context lost'), 3000);
  });
  view.addEventListener('webglcontextrestored', () => { if (contextLost) contextLost.restored = performance.now(); loadReport.mark('webgl-context-restored'); });
  const dev = (renderer as unknown as { backend?: { device?: { lost?: Promise<{ reason: string; message: string }> } } }).backend?.device;
  void dev?.lost?.then((i) => {
    contextLost = { at: performance.now(), reason: `${i.reason}: ${i.message}` }; gpuDead = true; loadReport.mark('webgpu-device-lost'); console.error('[T74] WebGPU device lost', i);
    graphicsLost(`webgpu device lost (${i.reason})`);
  });
  let lastW = 0, lastH = 0, lastDpr = 0, lastFov = -1;
  const viewBox = viewRect(view); // where the view is on screen (host.project)
  const onResize = (force = false) => {
    viewBox.invalidate();
    const w = view.clientWidth || window.innerWidth, h = view.clientHeight || window.innerHeight;
    const dpr = window.devicePixelRatio || 1, fov = settings.get('fov');
    if (!force && w === lastW && h === lastH && dpr === lastDpr && fov === lastFov) return;
    if (dpr !== lastDpr && lastDpr) renderer.setPixelRatio(Math.min(dpr, matchMedia('(pointer: coarse)').matches ? 1.5 : 2) * quality.pixelRatio);
    lastW = w; lastH = h; lastDpr = dpr; lastFov = fov;
    camera.aspect = w / h;
    // Keep the horizontal field of view sane on very wide phone screens (19.5:9 landscape).
    camera.fov = fov - (camera.aspect > 2 ? 8 : 0);
    camera.updateProjectionMatrix();
    // the rig frames against director.gameplay: it must see the real lens (it had three's default 50° at aspect 1, so the
    // first-second framing check aimed its edge probes ~25° in from the real frame edge and never saw the M1 corner)
    director.gameplay.aspect = camera.aspect; director.gameplay.fov = camera.fov; director.gameplay.updateProjectionMatrix();
    renderer.setSize(w, h, false); // CSS owns the element size; this sets the drawing buffer + viewport
    facadeUniforms.pixelAngle.value = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / Math.max(1, h * renderer.getPixelRatio());
  };
  // Setting a canvas's size empties it. Every change waits here for the start of the next frame, which draws at once: the
  // size observer reports after a frame's drawing and before the browser shows it, so a resize there showed the page's
  // background for one picture (playtest, 24 Dec: High, 2.3 s after control)
  let sizeWish: { force: boolean; pr?: number } | null = null;
  const wantSize = (force = false, pr?: number) => { sizeWish = { force: force || !!sizeWish?.force, pr: pr ?? sizeWish?.pr }; };
  const applySize = () => { const w = sizeWish; if (!w) return false; sizeWish = null; if (w.pr !== undefined && w.pr !== renderer.getPixelRatio()) renderer.setPixelRatio(w.pr); onResize(w.force); return true; };
  window.addEventListener('resize', () => wantSize());
  window.addEventListener('orientationchange', () => wantSize());
  window.visualViewport?.addEventListener('resize', () => wantSize());
  // The canvas's own layout size: fires on any change, whatever window events iOS does or doesn't send.
  new ResizeObserver(() => wantSize()).observe(view);
  onResize(true);
  const adaptiveOn = params.get('adaptive') === '1' || (params.get('adaptive') !== '0' && matchMedia('(pointer: coarse)').matches);
  const basePr = renderer.getPixelRatio();
  const adaptive = adaptiveOn ? new AdaptiveResolution(basePr, basePr * 0.8, Math.max(basePr, Math.min(window.devicePixelRatio || 1, 2)), (pr) => {
    wantSize(true, pr); // also refreshes the drawing buffer size and the window-LOD pixel angle
  }) : null;
  // Film-look post stack (bloom, halation, tonemap, 1974 grade, grain); ?post=0 renders raw.
  const postfx = params.get('post') === '0' ? null : new PostFX(renderer, scene, camera, quality, params.get('ultrapost') === '1');
  // HDR audit A/B (oversight 2026-12-17): ?lookgrade=0 turns the always-on period grade off (split-tone, rose mids, warm
  // lifted black, the p98~0.9 roll-off), leaving ACES + sRGB (with ?look=film)
  if (params.get('lookgrade') === '0') postUniforms.gradeAmount.value = 0;
  // the neutral HDR look (agx tone curve; Low waits, render/lookName.ts), or ?look=film | hdr-neutral (render/look.ts); switchable live: __T74.setLook
  /** an object's programs for the frame's own render context, built away from the frame */
  const compileInFrame = (o: THREE.Object3D): Promise<unknown> => { if (postfx) return postfx.compileForFrame(renderer, o, camera, scene); const v = o.visible; o.visible = true; try { return (renderer as unknown as { compileAsync(o: THREE.Object3D, c: THREE.Camera, s?: THREE.Scene): Promise<void> }).compileAsync(o, camera, scene).catch(() => undefined); } finally { o.visible = v; } };
  const setLook = (n: LookName) => { if (postfx) applyLook(n, postfx, atmosphere); };
  { const look = lookOf(params); if (look !== 'film') setLook(look); }
  // ?bench=1: on-device A/B of each cost suspect (see engine/debug/Bench.ts); results go into the perf report
  const benchFlags = { noPost: false, noDom: false, noResolve: false };
  let lastGpuMs: number | null = null;
  const domHide = document.createElement('style'); domHide.textContent = 'body > *:not(#app):not(.t74-bench) { visibility: hidden !important }';
  const prFixed = (v: number) => ({ apply: () => { wantSize(true, v); }, revert: () => { wantSize(true, adaptive?.scale ?? basePr); } });
  const hideMesh = (n: string) => ({ apply: () => { world.debugHide.add(n); }, revert: () => { world.clearDebugHide(); } });
  const hideObj = (o: THREE.Object3D) => ({ apply: () => { o.visible = false; }, revert: () => { o.visible = true; } });
  // ?bench=lamps: only the baseline and the lamp cases (streetlight round 2)
  // ?bench=ultra: only the baseline and the Ultra pass cases (a short run for the per-pass table)
  // UI's Settings > Graphics > Run benchmark (host.benchmark) builds one at runtime with the full case list
  const benchSel = params.get('bench');
  const makeBench = (sel: string | null) => { const benchKeep = (c: { name: string }) => sel === 'lamps' ? /baseline|lamp|street lights/.test(c.name) : sel === 'ultra' ? /baseline|ultra/.test(c.name) : true;
  return sel === '1' || sel === 'lamps' || sel === 'ultra' ? new Bench(([
    { name: 'baseline', apply: () => {}, revert: () => {} },
    { name: 'post stack off', apply: () => { benchFlags.noPost = true; }, revert: () => { benchFlags.noPost = false; } },
    { name: 'DOM overlays hidden', apply: () => { benchFlags.noDom = true; document.head.appendChild(domHide); }, revert: () => { benchFlags.noDom = false; domHide.remove(); } },
    { name: 'gpu timing reads off', apply: () => { benchFlags.noResolve = true; }, revert: () => { benchFlags.noResolve = false; } },
    { name: 'dpr 1.0', ...prFixed(1.0) },
    { name: 'dpr 2.0', ...prFixed(Math.min(2, window.devicePixelRatio || 1)) },
    { name: 'no props', ...hideMesh('props') },
    { name: 'no near buildings', ...hideMesh('buildings') },
    { name: 'no ground', ...hideMesh('ground') },
    { name: 'no far shells (lod1)', ...hideMesh('lod1') },
    { name: 'no skyline', ...hideObj(skyline) },
    { name: 'no street lights', ...hideObj(streetLights) },
    { name: 'no lamp field (shader)', apply: () => { lampUniforms.enabled.value = 0; }, revert: () => { lampUniforms.enabled.value = 1; } },
    { name: 'no lamp spots', ...hideObj(lampSpots.object) },
    { name: 'no trees + park dressing', ...hideObj(parks.root) },
    { name: 'no street furniture', ...hideObj(furniture.root) },
    { name: 'no crowd', apply: () => { if (crowd) crowd.object.visible = false; }, revert: () => { if (crowd) crowd.object.visible = true; } },
    { name: 'no parked cars', apply: () => { const t = parked as { object: THREE.Object3D } | null; if (t) t.object.visible = false; }, revert: () => { const t = parked as { object: THREE.Object3D } | null; if (t) t.object.visible = true; } },
    { name: 'no traffic', apply: () => { const t = traffic as { object: THREE.Object3D } | null; if (t) t.object.visible = false; }, revert: () => { const t = traffic as { object: THREE.Object3D } | null; if (t) t.object.visible = true; } },
    { name: 'sim paused', apply: () => { simPaused = true; }, revert: () => { simPaused = false; } },
    ...(postfx?.ultra ? [
      { name: 'no GTAO (ultra)', apply: () => postfx.setUltraPasses({ ao: false }), revert: () => postfx.setUltraPasses({ ao: true }) },
      { name: 'no TRAA, FXAA (ultra)', apply: () => postfx.setUltraPasses({ traa: false }), revert: () => postfx.setUltraPasses({ traa: true }) },
    ] : []),
    { name: 'baseline again', apply: () => {}, revert: () => {} },
  ] as BenchCase[]).filter(benchKeep)) : null; };
  let bench = makeBench(benchSel), benchFromUi = false;
  // per-pass GPU ms (timestamp queries labelled by render call); the bench keeps the baseline window's table
  const gpuPasses = trackGpu ? new GpuPasses(renderer, scene, () => camera) : null;
  let passesAtBaseline = '';
  const benchMeasure = (b: Bench) => { if (gpuPasses) b.onMeasure = (name, ph) => { if (name !== 'baseline') return; if (ph === 'start') gpuPasses.reset(); else passesAtBaseline = gpuPasses.text(); }; };
  if (bench) benchMeasure(bench);
  let benchScale = 1;
  const tierBench = { state: (tier.bench ? 'run' : 'off') as 'off' | 'run' | 'done' | 'aborted', samples: [] as number[], skip: 0, ms: NaN, ms1080: NaN, verdict: tier.verdict ?? null as string | null, note: '' };
  const applyVerdict = (v: string | null, why: string) => {
    if (v === 'high') autoq?.atLeast(ULTRA_RUNGS.high, why);
    else if (v === 'ultra-scaled') { benchScale = SCALED_RES; applyResCeiling(); }
  };
  const finishTierBench = () => {
    const px = renderer.domElement.width * renderer.domElement.height;
    if (tierBench.samples.length < 20) { tierBench.state = 'aborted'; tierBench.note = `only ${tierBench.samples.length} GPU samples (timestamps not resolving); stays Ultra, not cached`; loadReport.mark('tier-bench no samples'); return; }
    tierBench.ms = median(tierBench.samples); tierBench.ms1080 = to1080(tierBench.ms, px);
    const v = benchVerdict(tierBench.ms1080);
    tierBench.verdict = v; tierBench.state = 'done';
    saveVerdict(tierKey, v);
    applyVerdict(v, `benchmark ${tierBench.ms1080.toFixed(1)} ms @1080p`);
    loadReport.mark(`tier-bench ${v} ${tierBench.ms1080.toFixed(1)} ms`);
    console.info(`[tier] benchmark: median ${tierBench.ms.toFixed(2)} ms at ${renderer.domElement.width}x${renderer.domElement.height} = ${tierBench.ms1080.toFixed(2)} ms at 1080p (${tierBench.samples.length} frames) -> ${v}`);
  };
  const tierText = () => `tier: ${quality.name} (${tier.why})${tierBench.state === 'done' ? ` · benchmark ${tierBench.ms1080.toFixed(1)} ms @1080p -> ${tierBench.verdict}` : tierBench.state === 'run' ? ' · benchmark running' : tierBench.state === 'aborted' ? ` · benchmark ${tierBench.note}` : ''}${postfx?.ultra ? ` · ultra passes: ${postfx.ultraOn.ao ? 'GTAO' : 'no GTAO'}, ${postfx.ultraOn.traa ? 'TRAA' : 'FXAA'}` : ''}${tierRung ? ` · rung: ${tierRung}` : ''} · ${window.innerWidth}x${window.innerHeight} css px @ ${renderer.getPixelRatio().toFixed(2)}`;
  // Per-frame safety net. It only DETECTS a change; the resize itself runs as a separate task, never
  // inside the frame callback (resizing the WebGPU canvas mid-frame broke rendering).
  let resizeQueued = false;
  // perf baseline #5: the per-frame clientWidth read forced layout (17 ms of long tasks in the Low intro). Per frame it
  // now checks only the DPR (no layout); sizes come from the ResizeObserver and window events, plus a layout read
  // every 2 s outside the frame callback as the safety net for anything they miss.
  let sizeProbeT = 0;
  const checkSize = () => {
    const now = performance.now();
    if (!resizeQueued && now - sizeProbeT > 2000) { sizeProbeT = now; setTimeout(() => { if (view.clientWidth !== lastW || view.clientHeight !== lastH) wantSize(); }, 0); }
    if (resizeQueued || (window.devicePixelRatio || 1) === lastDpr) return; // sizes: the observer + window events + the 2 s probe
    resizeQueued = true; setTimeout(() => { resizeQueued = false; wantSize(); }, 0);
  };
  settings.subscribe((_s, k) => { if (k === 'fov') wantSize(true); });

  // ?time=HH:MM sets the clock (screenshot rig), ?timescale=0 freezes it; ?night= overrides window lighting.
  if (params.has('time')) setTime(params.get('time')!);
  if (params.has('timescale')) worldClock.scale = Number(params.get('timescale'));
  // ?weather=clear|overcast|rain: boards pin one preset on every tier (exteriors). It swaps the sky picture and the IBL;
  // the sun light and its glare are not weather-aware yet. A new game's mission weather still overrides it.
  const wq = params.get('weather'); if (wq === 'clear' || wq === 'overcast' || wq === 'rain') worldClock.weather = wq;
  let slowT = 0, airK = 1.2e-4, mistK = 0; const AIR = params.get('air') !== '0', WIND = params.get('wind') !== '0';
  const weatherMs = { sum: 0, frames: 0 }; let airNow: number | null = null; // the climate's dry air, eased from hour to hour
  climate.on = !wq && params.get('climate') !== '0'; if (climate.on) weather.history = wetAt; // the real summer of 1974, hour by hour (world/climate.ts), unless a board pins the weather
  const nightOverride = params.has('night') ? Number(params.get('night')) : null;
  if (params.has('lit')) facadeUniforms.litScale.value = Number(params.get('lit'));
  // ordered auto-quality (engine/AutoQuality.ts): cadence -> shadow distance -> bloom -> resolution (desktop), remembered
  const csmBaseFar = atmosphere.csm?.maxFar ?? 0, sunMapBase = atmosphere.sun.shadow.mapSize.x;
  let tierRung = '';
  let crowdShadows = true, crowdShadowsApplied: boolean | null = null;
  const autoqParam = params.get('autoq');
  const autoq = autoqParam === '0' ? null : new AutoQuality({
    cadence: (slow) => { if (atmosphere.csm) atmosphere.csm.maxAgeFrames = slow ? 90 : 30; atmosphere.envStepDeg = slow ? 6 : 2; },
    shadowDistance: (f, crowdSh) => {
      const c = atmosphere.csm as unknown as { maxFar: number; camera: unknown; updateFrustums(): void } | null;
      if (c && csmBaseFar) { c.maxFar = csmBaseFar * f; if (c.camera) c.updateFrustums(); }
      crowdShadows = crowdSh;
    },
    glow: (on) => postfx?.setGlow(on),
    resolution: (scale) => { if (!input.isTouch && !adaptive) wantSize(true, basePr * scale); },
    // Ultra rungs (plan section 6): GTAO full/lite/off and TRAA via PostFX (a rebuild only when a pass turns on or off);
    // shadow maps resize in place (mapSize is a uniform and the targets follow it), cascades re-render next frame
    ultra: (u) => {
      postfx?.setUltraPasses({ ao: u.ao !== 'off', traa: u.traa, aoSamples: u.ao === 'lite' ? 6 : 12 });
      const n = Math.round(sunMapBase * u.shadowMap), c = atmosphere.csm as unknown as { lights?: THREE.DirectionalLight[]; invalidate(): void } | null;
      if (atmosphere.sun.shadow.mapSize.x !== n) {
        atmosphere.sun.shadow.mapSize.set(n, n);
        for (const l of c?.lights ?? []) l.shadow.mapSize.set(n, n);
        c?.invalidate();
      }
      tierRung = u.ao === 'full' && u.traa && u.shadowMap === 1 ? '' : `GTAO ${u.ao}, ${u.traa ? 'TRAA' : 'FXAA'}, maps ${n}`;
    },
  }, { touch: coarse, key: autoqKey(), pinned: autoqParam && autoqParam !== '1' ? Number(autoqParam) : null, ultra: !!postfx?.ultra });
  // Settings > Graphics > resolution scale (desktop): the player's scale times the benchmark's (0.77 in the 11-14 ms band)
  // is the ceiling; AutoQuality's resolution rungs step below it. Phones keep AdaptiveResolution.
  function applyResCeiling() {
    const r = Math.max(0.5, Math.min(1, Number(settings.get('resolutionScale')) || 1)) * benchScale;
    if (autoq) autoq.setResBase(r); else if (!input.isTouch && !adaptive) wantSize(true, basePr * r);
  }
  applyVerdict(tier.verdict ?? null, 'cached benchmark');
  if (benchScale === 1 && Number(settings.get('resolutionScale') ?? 1) !== 1) applyResCeiling();
  settings.subscribe((_s, k) => { if (k === 'resolutionScale') applyResCeiling(); });
  const frames = new FrameStats();
  const clock = new THREE.Timer();
  /** nobody at the controls: he stands, and the ground still carries him */
  const HANDS_OFF = { move: { x: 0, y: 0 }, isHeld: () => false } as unknown as Input;
  let hudT = 0, frameCount = 0, drawnFrames = 0, syncT = 0, titleReady = false, titleWarmT0 = 0, titleWarmFrame = 0, titleViewDrawn = false, heldFrames = 0, heldW = 0, heldH = 0;
  const uiRef: { ui?: Awaited<ReturnType<typeof bootUi>> } = {};
  const debug = { heightAt,
    frameState: frameState.stats, builds, kept, shaderOutputs, get carts() { return carts; }, get ladders() { return ladders; }, get ladderMarks() { return ladderDebug; }, power, fineTextures: fineStats, nearStreet, backend, quality: quality.name, get tier() { return { name: quality.name, why: tier.why, facts, bench: { ...tierBench, samples: tierBench.samples.length }, rung: autoq ? autoq.levels[autoq.level].name : null, passes: gpuPasses?.text() ?? null }; }, seed: runSeed, setLook, get standInSeen() { return standInSeen; }, castReady, postfx, registerWarmup, frames, world, renderer, scene, camera, load: loadReport, physics, player, party, input, RAPIER, sim, get missions() { return missions; }, get shops() { return { doors: doorsOfShops(), spot: shopSpot }; }, get driving() { return driving; }, get interiors() { return interiors; }, get audio() { return audioGlue?.audio; }, get gameplay() { return gp; }, get elevators() { return elevators; }, get host() { return host; }, get orbit() { return orbit; }, get frameGuard() { return guard; }, get contextLost() { return contextLost; }, get randomEvents() { return randomEvents; }, get rest() { return { spot: restSpot, atHome: restAtHome, busy: restBusy, prompt: elevPrompt }; }, worldClock, loadTexture: (base: string, q: 'low' | 'medium' | 'high' | 'ultra' = quality.name as never) => loadTexture(renderer, base, { quality: q }), get uiEvents() { return uiEvents; }, get elevatorBanks() { return elevDebug; }, get body() { return body; }, get combatants() { return combatants; }, get gunFx() { return gunFx; }, get carLights() { return carLights; }, get groundItems() { return groundItems; }, storefronts, lampUniforms, lampSpots, shadowWarm, links, nodeBuilds, shadowDepthOnly: shadowDepthOnlyStats, parkedModelW: (vc: string, v: number) => parkedModelW?.(vc, v), windowsNear: (x: number, z: number, r: number) => world.windowsNear(x, z, r), get cutHold() { return cutHold; }, get fly() { return fly; }, get crowd() { return crowd; }, atmosphere, vbGuard, prof, get autoq() { return autoq; }, director, THREE, get saves() { return saves; },
    /** staging for picture boards (tools/gi/board.ts): the character factory and parked cars */
    get chars() { return chars; }, createStaticCar, surfaceAt,
    /** frames whose picture was drawn to the end: a rig waits for N more after moving the camera, then shoots */
    get drawnFrames() { return drawnFrames; },
    get mode() { return mode; }, setMode, companionLog, lines: lineLog, get screen() { return uiRef.ui?.state ?? 'loading'; }, get ui() { return uiRef.ui; },
    /** Resolves when every chunk the current view wants is resident and has been drawn once. */
    whenIdle: () => new Promise<void>((res) => { const t = () => (world.idle && frameCount > 3 && links.pending() === 0 && (mode === 'photo' || player.active || uiRef.ui?.state === 'title') ? requestAnimationFrame(() => requestAnimationFrame(() => res())) : setTimeout(t, 50)); t(); }),
    setCamera: (x: number, y: number, z: number, yawDeg: number, pitchDeg = 0) => { setMode('photo'); fly.set(x, y, z, THREE.MathUtils.degToRad(yawDeg), THREE.MathUtils.degToRad(pitchDeg)); },
  };
  Object.assign(debug, { weatherMs, wetU, climate, weather, worldClock, setTime, wetMap, rain, shelter, streetGlow, steam, atmosphere, storm, windblown, cloudSlide: cloudSlide.value }); // boards switch the hour and the weather in one page
  (window as unknown as { __T74: typeof debug }).__T74 = debug;
  Object.assign(debug, { still });
  // fixed-frame A/B boards: freeze the sim (agents hold their poses) and the film grain's per-frame pattern
  (debug as Record<string, unknown>).gi = gi; (debug as Record<string, unknown>).contact = contact; (debug as Record<string, unknown>).freeze = (on = true) => { simPaused = on; try { postfx?.setFilm({ grain: on ? 0 : 1 }); } catch { /* postfx not built yet */ } };
  // frame-loop errors caught per system (FrameGuard): a system that threw keeps the rest of the frame running, so the
  // report is where a tester sees it
  const guardText = () => {
    if (!guard.total) return 'frame errors: none';
    return `frame errors: ${guard.total}\n` + [...guard.errors].map(([n, e]) => `  ${n} ×${e.count} (first ${(e.first / 1000).toFixed(0)} s, last ${(e.last / 1000).toFixed(0)} s): ${e.message}`).join('\n');
  };
  const reportText = () => buildReport({
    renderer, backend, quality: quality.name, frames, world, device: input.activeDevice,
    view: `${camera.position.x.toFixed(0)},${camera.position.y.toFixed(0)},${camera.position.z.toFixed(0)} ${mode}`,
    extra: [prof.text(), autoq ? autoq.describe() : 'auto-quality off', adaptive ? adaptive.describe() : 'adaptive dpr off', tierText(), ...(bench ? [bench.text(), passesAtBaseline || gpuPasses?.text() || ''] : gpuPasses ? [gpuPasses.text()] : []), `props radius ${quality.propsRadius} m · lod0 ${quality.lod0Radius} m · lod1 ${quality.lod1Radius} m`, guardText()],
  });
  const report = mountReportButton(reportText);
  report.show(hud.visible);
  let benchPanel = false;
  // a pass draws its representatives in slices sized to ~12 ms of CPU a frame (9.3: one 205-class frame froze the card
  // for seconds on High), then one frame with all of them (cheap once linked; catches variants made on second sight)
  let warm: { set: ReturnType<typeof warmClasses>; frames: number; tag: string; done(): void; next: number; n: number; slices: number; group: THREE.Group; heldAt?: number; baseMs?: number; sinceBase: number } | null = null, warmedTitle = params.get('warm') === '0', warmedArrival = params.get('warm') === '0', warmPending = false, arrivalWarmed = warmedArrival;
  // a warm pass: providers fill a group (registerWarmup), then two frames draw every class representative
  // oversight 9.3: no warm pass draws on a visible frame after the title. A pass starts, and slices, only behind the
  // title or UI's veil (black, or its card); one caught in play waits for the next veil (the framework enforces it, so no
  // provider can regress it). UI's veil is the .t74-veil.on element (src/ui/index.ts).
  let veilEl: Element | null = null;
  let cardSound = false;
  const warmHidden = () => ui.state === 'title' || !!(veilEl ??= document.querySelector('.t74-veil'))?.classList.contains('on');
  // oversight 9.3.1: a provider aborted at the 6 s cap is not dropped: it runs again behind the next veil (its programs
  // already compiled stay compiled, so the rerun resumes where it stopped). Up to 3 reruns a provider. These do not
  // hold the arrival card (unlike lateWarmProviders).
  const resumeWarm = new Set<string>(), resumeCount = new Map<string, number>();
  let warmFrameEma = 0, renderBaseMs = 0;
  const idleWarm = params.get('idlewarm') === '1';
  const TITLE_WARM_MS = 4000;
  const startWarm = (tag: string, only?: Set<string>) => {
    warmPending = true; const pick = only ? new Set(only) : null; warmPassStarted();
    // PERF P0 (High, 2026-12-10): the group is hidden except on the frames that draw a slice. A pass waiting for the
    // veil (or providers still building) left it in the scene, drawn on every play frame (7-12k draw calls in play)
    const g = new THREE.Group(); g.name = 'warmup'; g.position.set(camera.position.x, -400, camera.position.z); g.visible = false; scene.add(g);
    const ac = new AbortController(), ids = [...warmProviders.keys()].filter((id) => !pick || pick.has(id)), pend = new Set(ids);
    loadReport.mark(`warm-${tag} start (${ids.join(', ') || 'no providers'})`);
    const ps = ids.map((id) => Promise.resolve().then(() => warmProviders.get(id)!(g, { signal: ac.signal, tag })).catch((e) => { console.warn('warm provider', id, e); }).finally(() => pend.delete(id)));
    const cap = new Promise<undefined>((r) => setTimeout(() => r(undefined), 6000));
    // a provider past the cap is disposed as soon as it does resolve (vehicles 4f631dbd: a late build never leaks)
    let capped = false;
    for (const p of ps) void p.then((d) => { if (capped) try { (d as (() => void) | undefined)?.(); } catch { /* provider's own */ } });
    void Promise.race([Promise.all(ps), cap]).then((ds) => {
      if (!ds) {
        capped = true;
        const again = [...pend].filter((id) => { const n = (resumeCount.get(id) ?? 0) + 1; resumeCount.set(id, n); return n <= 3; });
        for (const id of again) resumeWarm.add(id);
        loadReport.mark(`warm-${tag} capped at 6 s: ${[...pend].join(', ')} still working (aborted${again.length ? `; ${again.join(', ')} resume behind the next veil` : ''})`);
      }
      ac.abort(); // the pass is drawing now: a provider still busy stops (its continuation must not run on play frames)
      // the providers' own classes first: they are what play is sure to show (the player's car, near people, their hair),
      // and a slow device's card lifts after a few dozen classes. The people come before the rest of the group
      g.children.sort((a, b) => +/^character:|^characters/.test(b.name) - +/^character:|^characters/.test(a.name));
      // a late pass draws only what its providers added (the scene's own classes were drawn by the full passes)
      g.visible = true; // the class walk skips hidden subtrees
      const set = pick ? warmClasses(g as unknown as THREE.Scene) : warmClasses(scene, 400, g);
      // PERF 9.3.1: with the group shown, every provider instance in it drew (~10k draws on High), not just the slice's
      // representatives: an idle play slice cost a whole warm frame (CPU p95 73 -> 421 ms). Hide every renderable in the
      // group; apply() shows a slice's reps (restore() hides them again). A rep's renderable ancestors stay shown so the
      // rep is reachable (a handful of extra draws at most).
      {
        const R = (o: THREE.Object3D) => !!((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine || (o as THREE.Sprite).isSprite);
        g.traverse((o) => { if (o !== g && R(o)) o.visible = false; });
        const reps = new Set<THREE.Object3D>(); g.traverse((o) => { if (R(o)) reps.add(o); });
        for (const c of set.reps()) if (reps.has(c)) for (let a = c.parent; a && a !== g; a = a.parent) a.visible = true;
      }
      g.visible = false;
      warm = { set, group: g, frames: 1, next: 0, n: 4, slices: 0, sinceBase: 0, tag, done: () => { for (const d of ds ?? []) try { (d as (() => void) | undefined)?.(); } catch { /* provider's own */ } scene.remove(g); if (tag === 'arrival') arrivalWarmed = true; } };
      warmPending = false;
    });
  };
  // debug (perf probes): start a full class pass now and read the running pass's progress
  (debug as Record<string, unknown>).warmPass = { start: (tag = 'probe') => { if (!warm && !warmPending) startWarm(tag); }, state: () => warm && { tag: warm.tag, next: warm.next, count: warm.set.count, slices: warm.slices } };

  document.getElementById('loading')?.remove();
  if (params.get('sim') === '1') import('./sim/debug/SimDebugView').then((m) => m.attachSimDebug(scene, camera));

  // ---------------------------------------------------------------- UI (UI & Cinematics stream: one host, one update)
  // The UI reads the game only through this UiHost (src/shared/uiHost.ts). Gameplay, sim and narrative
  // replace the placeholder answers below as they merge (health, inventory, heat, objectives, shops...).
  const locator = new Locator(streets);
  let loc = { district: '', crossing: '' }, locT = 0, frozen = false;
  /** the goal is on another floor of this house: the line leads to the elevator first */
  let byLift: typeof objective = null;
  let objective: { text: string; target?: { x: number; z: number; label?: string }; mission?: string } | null = null;
  const uiEvents = new Emitter<UiEvents>();
  // gameplay fh24 / oversight P1: UI's Choices.ask keeps only the newest resolver, so a choice menu replaced by another
  // (or closed by a screen opening over it) never answers and its asker waits forever (the elevator stuck in 'choosing').
  // Every resolver here is a Promise's, so answering the superseded one with null is safe (a no-op if it was answered).
  /** Play as another lead: the one before gets out of his car (it waits for him) and stays where he is. `to`: the next
   *  scene's place; else wherever the new lead was. UI's lead picker and the missions' switch_to both come here. */
  const changeLead = (id: string, to: { x: number; z: number } | null): boolean => {
    if (!party.leads.has(id) || id === party.activeId) return false;
    driving?.leaveFor(party.activeId); storeActiveLead();
    if (!party.switchTo(id)) return false;
    driving?.backTo(id);
    const at = party.active.at; if (to) Object.assign(at, { x: to.x, z: to.z, y: heightAt(to.x, to.z) + SIDEWALK_H });
    player.teleport(at.x, at.y, at.z, at.heading); placeAt(); spawnLeadBody(); uiEvents.emit('lead', { id: id as never });
    return true;
  };
  /** the people of the missions' scenes (engine/CastStage.ts) */
  const inRoom = (room: string, s: { x: number; y: number; z: number }) => !HERO_CHILDREN[room] || HERO_CHILDREN[room] === room || shopRoomName(HERO_CHILDREN[room]) === room || interiors?.inside(s.x, s.y + 0.1, s.z)?.unit === room;
  /** what a scene's people may not stand in: gathered when the signal heads are up, else with the map's own poles */
  let sidewalkThings: { x: number; z: number; r: number }[] | null = null;
  const thingsOnSidewalk = () => { if (sidewalkThings) return sidewalkThings; const heads = signals as SignalHeads | null, list = [...furniture.obstacles(!heads, true), ...(heads?.obstacles() ?? [])]; if (heads) sidewalkThings = list; return list; };
  const street = streetSpots((x, y, z, dx, dy, dz, len) => physics.ray(x, y, z, dx, dy, dz, len, player.collider), thingsOnSidewalk);
  /** who sits in which scene car (seatInCar) */
  const carSeats = new Map<string, { car: string; seat: 'driver' | 'passenger' }>();
  const castStage = createCastStage({
    sits: () => !!chair.at, fights: (who) => combatants?.fights(who) ?? false,
    ready: () => !!chars,
    spawn: (who, signal) => (noTwin(who), who.startsWith('char.') ? castBody(who, 7, signal) : spawnStaged(partAt(who, 0) ? { seed: 7, hero: partAt(who, 0)! } : { seed: npcSeed(who, 7), archetype: who }, signal)) as unknown as Promise<StageBody>,
    bind: (who, ch) => castBodies.add(who, ch),
    // a room of a bigger building has only its own slots and doors: the street door of the Corwin is not on its 11th floor
    slots: (room, cell) => (interiors?.slots(HERO_CHILDREN[room] ?? room) ?? []).filter((s) => (cell ? interiors?.inside(s.x, s.y + 0.1, s.z)?.cell === cell : inRoom(room, s))) as never,
    cellSpot: (room, cell, near) => interiors?.cellSpot(HERO_CHILDREN[room] ?? room, cell, near) ?? null,
    streetDoors: (room) => (interiors?.streetDoors(HERO_CHILDREN[room] ?? room) ?? []).filter((s) => inRoom(room, s)),
    storyDoor: (x, z, m) => { let best: { x: number; y: number; z: number; yaw: number } | null = null, bd = m; for (const id of interiors?.liveIds() ?? []) if (id.startsWith('interior.')) for (const q of interiors!.streetDoors(id)) { const D = Math.hypot(q.out.x - x, q.out.z - z); if (D < bd) { bd = D; best = { x: q.out.x + q.into.x * 0.42, y: surfaceAt(q.out.x, q.out.z), z: q.out.z + q.into.z * 0.42, yaw: Math.atan2(-q.into.x, -q.into.z) }; } } return best; },
    clear: (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1; return physics.ray(a.x, a.y + 0.9, a.z, dx / L, 0, dz / L, L + 0.35, player.collider) === null && physics.ray(b.x, b.y + 1, b.z, 0, -1, 0, 1.4, player.collider) !== null; },
    // the room he is in, not `units` (every room of the building): Mr. Hollis was put in the lobby, not on eleven
    inside: (room) => !!insideWhere?.ids.includes(room), indoors: (x, y, z) => !!interiors?.inside(x, y, z),
    // an awning overhead, and the sky over that: outside. Two floors over each other, or a roof high up: a house, its rooms built or not
    sky: (q) => { const up = (y: number) => physics.ray(q.x, y, q.z, 0, 1, 0, 120, player.collider), h = up(q.y + 1); return h === null || (h < 7 && up(q.y + 1.4 + h) === null); },
    fight: () => { const a = missions?.active; return a?.def.objectives[a.idx]?.type === 'combat' && !!(gp?.g as unknown as { combatObjectiveState?(): { alive: number } | null } | undefined)?.combatObjectiveState?.()?.alive; },
    player: () => player.pos, road: (x, z) => heightAt(x, z),
    ground: (x, z, y0) => { const t = physics.ray(x, y0, z, 0, -1, 0, 80); return t === null ? null : y0 - t; },
    seat: (who) => { const q = carSeats.get(who), at = q ? driving?.scenePose(q.car, q.seat) : null; return at ? { at, clip: q!.seat === 'driver' ? 'drive' : 'sit' } : null; },
    street,
    phone: (x, z) => (gp?.g as unknown as { phones?: { nearest(x: number, z: number, r: number): { x: number; z: number } | null } } | undefined)?.phones?.nearest(x, z, 30) ?? null,
    benches: () => parks.benches, lamps: () => outdoorLamps, dark: () => lightsOnLevel > 0.5, crossing: (x, z) => !!sim?.nearestIntersections(x, z, 6, 1).length,
  });
  /** the man a mission has the player chasing, for gameplay's tackle */
  const tackling: { id: string | null; hit: boolean } = { id: null, hit: false };
  /** the player's part of a tackle, due in `t` game seconds */
  let tackleAct: { name: string; t: number; play(n: string): void } | null = null;
  let openChoice: ((id: string | null) => void) | null = null;
  uiEvents.on('choices', (e) => { const prev = openChoice; openChoice = e.resolve as (id: string | null) => void; if (prev && prev !== openChoice) prev(null); });
  const LEAD_STYLE: Record<string, { colour: string; tagline: string }> = {
    'char.teddy_arce': { colour: '#c79a3c', tagline: 'Night desk, Hotel Corwin' }, 'char.delphine_moore': { colour: '#b2302a', tagline: 'Eighth Avenue' }, 'char.nick_varelas': { colour: '#2e4a6b', tagline: 'Varelas & Co., furs' },
  };
  const restLine = (why: string) => {
    const r = (gp?.g as unknown as { restRefusal?(): { line: string; untilS: number | null } | null } | undefined)?.restRefusal?.();
    return r?.line ? (r.untilS ? `${r.line} Give it a few minutes.` : r.line) : CANT_REST[why] ?? 'Not now';
  };
  let floorWait: FloorWait | null = null; const roomSight = new RoomSight();
  /** seconds the player has been held for the street to be built */
  const placeAt = () => { const p = player.pos; player.active = false; orbit.snap(p, player.heading); mode = camHold ? 'photo' : 'onfoot'; }; // feet: characters e1bae97d resets foot locks on a root jump
  let cineActors: ReturnType<typeof charactersActors> | null = null;
  let cineRoomId = ''; const cineRoom = () => { const L = cineRoomId ? (interiors as unknown as { live?: Map<string, { group: THREE.Object3D }> } | null)?.live?.get(cineRoomId) : null; return L ? [L.group] : []; };
  let cineInterior = false; // a cutscene that names its interior streams interiors around its camera
  // cutscene set (UI 86ade5ac): ambient peds inside the scene's radius or the camera-to-subject corridor (1.5 m wide)
  // are not drawn while it plays; they stay in the sim and keep walking, so the street is alive behind the cast
  let cutSet: { cx: number; cz: number; r2: number; ax: number; az: number; bx: number; bz: number; marks: number[] | null; m2: number } | null = null;
  /** cinesim: the sim keeps running through cutscenes (?cinesim=0: frozen, as before); the last set sent to it */
  const cineSim = params.get('cinesim') !== '0', CINESIM_LENS_HALF = 1.5;
  let cineSimLast: { cx: number; cz: number; ax: number; az: number } | null = null;
  // UI 9bdfb2b0+ (oversight P1): in a populated interior the set hides people only round the cast's marks and in the lens's
  // corridor; seated, lying, booth and queue occupants (`settled`) only in the corridor or right on a mark
  const inCutSet = (x: number, z: number, settled = false) => {
    const c = cutSet!;
    const dx = c.bx - c.ax, dz = c.bz - c.az, L = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - c.ax) * dx + (z - c.az) * dz) / L));
    if ((x - c.ax - t * dx) ** 2 + (z - c.az - t * dz) ** 2 < 0.75 * 0.75) return true;
    if (!c.marks) return (x - c.cx) ** 2 + (z - c.cz) ** 2 < c.r2;
    const m2 = settled ? 1 : c.m2;
    for (let i = 0; i < c.marks.length; i += 2) if ((x - c.marks[i]) ** 2 + (z - c.marks[i + 1]) ** 2 < m2) return true;
    return false;
  };
  const settledPed = (p: { pose?: string; booth?: boolean }) => !!p.booth || p.pose === 'sit' || p.pose === 'lie' || p.pose === 'queue';
  // and its cars: held at the set's edge, those inside stopped and not drawn (UI/oversight: a live cab ran Teddy down in M32)
  const cutHold = sim ? createCutsceneTrafficHold(sim as never) : null;
  /** a story's brawl in the street stops the cars too: they drove through it at speed, and he was dead of a sedan with his man half beaten (M10, Sixth & 38th, twice) */
  const brawlHold = sim ? createCutsceneTrafficHold(sim as never) : null, BRAWL_M = 16; let brawlAt: { cx: number; cz: number; r2: number } | null = null;
  // shop keepers and greetings (narrative content/shops.json); a greeting is spoken once per visit (2 min)
  const HOMES = ((Object.values(import.meta.glob('/content/homes.json', { eager: true, import: 'default' }))[0] as { homes?: { lead: string; interior: string }[] } | undefined)?.homes ?? []).filter((h) => h.lead.startsWith('char.'));
  const SHOP_TEXT = new Map(((Object.values(import.meta.glob('/content/shops.json', { eager: true, import: 'default' }))[0] as { shops?: { id: string; keeper?: string; greeting?: string; greetings?: string[]; everywhere?: boolean; local?: LocalGoods[] }[] } | undefined)?.shops ?? []).map((x) => [x.id, x]));
  const greeter = new Greeter();
  // board 16 (UI, for engine batch 9): the shops' doors, located once the mission runtime's place resolver is up
  const SHOPS_JSON = (Object.values(import.meta.glob('/content/shops.json', { eager: true, import: 'default' }))[0] as { shops?: { id: string; biz?: string; at?: string; name?: string }[] } | undefined)?.shops ?? [];
  const BIZ_JSON = Object.values(import.meta.glob('/content/businesses.json', { eager: true, import: 'default' }))[0] as { businesses?: { id: string; name?: string; where?: string }[] } | { id: string; name?: string; where?: string }[] | undefined;
  let shopDoorList: ShopDoor[] | null = null, shopSpot: ShopDoor | null = null;
  const SHOP_NAME = new Map(SHOPS_JSON.map((s) => [s.id, s.name ?? (Array.isArray(BIZ_JSON) ? BIZ_JSON : BIZ_JSON?.businesses ?? []).find((b) => b.id === s.biz)?.name ?? '']).filter(([, n]) => n) as [string, string][]);
  const doorsOfShops = () => {
    if (shopDoorList || !missions) return shopDoorList ?? [];
    const r = shopDoors(onStreet(SHOPS_JSON, (room) => !!interiors?.unit(HERO_CHILDREN[room] ?? room)), Array.isArray(BIZ_JSON) ? BIZ_JSON : BIZ_JSON?.businesses ?? [], (ref) => missions!.resolve(ref));
    if (r.missing.length) console.warn('shops without a door (address did not resolve):', r.missing.join(', '));
    return (shopDoorList = r.doors);
  };
  const witnessList = new Map<string, { state: 'heading' | 'calling'; to: { kind: 'callbox' | 'payphone'; x: number; z: number } }>();
  /** a gun is up and aimed (the HUD's dot) */
  let aimedLast = false;
  const host: UiHost = {
    // story flags for cutscene branches (showIf) and anything else that reads narrative's state
    flag: (name: string) => (narrativeState.flags as Record<string, string | number | boolean | undefined>)[name],
    // film controls from the cinema (exposure, bloom/vignette/halation/grain multipliers, grade); DoF and flare not yet
    post: { set: (p) => postfx?.setFilm(p as never), reset: () => postfx?.resetFilm() },
    input, saves, streets, baseUrl: import.meta.env.BASE_URL, heroes: world.manifest.heroes,
    player: () => { const p = mode === 'onfoot' ? body.object.position : camera.position; return { x: p.x, y: p.y, z: p.z, yaw: mode === 'onfoot' ? orbit.yaw : fly.yaw, heading: mode === 'onfoot' ? player.heading : fly.yaw, speed: driving?.car ? driving.car.v.speed : mode === 'onfoot' ? Math.hypot(player.vel.x, player.vel.z) : 0, inVehicle: !!driving?.driving, lead: party.activeId }; },
    clock: () => ({ date: worldClock.date, minutes: worldClock.minutes, weather: worldClock.weather }),
    party: () => [...party.leads.values()].map((l) => ({ id: l.id, name: l.displayName, short: l.displayName, tagline: LEAD_STYLE[l.id]?.tagline ?? '', colour: LEAD_STYLE[l.id]?.colour ?? '#c79a3c', cash: cashOf(l.id, l.money), where: l.id === party.activeId ? loc.crossing : 'Elsewhere in the city', available: true })),
    health: () => gp?.health() ?? { hp: 100, max: 100, injuries: [], stamina: 1, staminaMax: 1, heatExhaustion: 0 },
    inventory: (lead = party.activeId) => { const l = party.leads.get(lead) ?? party.active; return { lead: l.id, cash: cashOf(l.id, l.money), savings: gp ? gp.g.inv.ensure(l.id).savings / 100 : 0, outfit: { name: 'Everyday clothes', hides: 'jacket', description: '' }, items: gp ? (gp.g.inv.of(l.id) as { items: { id: string; qty: number }[] }).items.map((it) => { const g = gp!.g as unknown as { reg: { items: Map<string, { name: string; kind: string; weapon?: string }>; weapon(id: string): { ammo?: string } }; displayName(id: string, f?: string): string; inv: { ensure(l: string): { equipped: string; loaded: Map<string, number> }; reserve(l: string, w: string): number }; pc?: { weapon?: string } }; const d = g.reg.items.get(it.id);
          // weapons (UI P0): which is in hand, its rounds, drawn or not. The active lead's hand is the live pc.weapon (what equip() changes)
          const w = d?.kind === 'weapon' ? d.weapon : undefined, L = g.inv.ensure(l.id), held = l.id === party.activeId ? (g.pc?.weapon ?? L.equipped) : L.equipped;
          let wd: { ammo?: string } | null = null; if (w) { try { wd = g.reg.weapon(w); } catch { wd = null; } }
          const weap = w ? { equipped: held === w, ammo: wd?.ammo ? { loaded: L.loaded.get(w) ?? 0, spare: g.inv.reserve(l.id, w) } : undefined, state: (held === w && w !== 'weapon.fists' ? 'visible' : 'hidden') as 'visible' | 'hidden' } : { state: 'hidden' as const };
          return { id: it.id, name: g.displayName(it.id, d?.name ?? it.id), qty: it.qty, kind: ((({ consumable: 'food', misc: 'tool', photo: 'paper', armor: 'clothing' }) as Record<string, string>)[d?.kind ?? 'misc'] ?? d?.kind ?? 'tool') as never, size: 'pocket' as const, usable: gp!.g.useRefusal(it.id) !== '', ...weap }; }) : [] }; },
    aiming: () => aimedLast,
    heat: () => gp?.heat() ?? { phase: 'none', cones: [], units: [] },
    cutsceneFlags: (f) => { cineFlags = new Set(f ?? []); },
    // mission cutscenes (UI): the runner's own conditions, locks and effects, and nobody on screen twice
    get dialogueState() { return missions ? () => missions!.dialogueState() : undefined; },
    choiceSet: async (ref) => (missions?.active ? missions.choiceSet(ref) : null),
    cutsceneCast: (ids) => castBodies.hide(ids),
    // a cutscene holds its first frame behind black until the world round its camera is drawn (UI, oversight P1)
    talkShot: () => !!orbit.shot,
    sceneReady: () => world.idle && links.pending() === 0 && builds.skipped === 0 && frameCount > 3 && !world.shellsNear(camera.position.x, camera.position.z, SCENE_M).length,
    // a scene's picture: the room it is in, its cars, props and people and the street round the lens, each drawn whole once (engine/firstPicture.ts), and the fronts that still show their plain shell
    viewMissing: (own) => {
      const seen = inView();
      const c = camera.position, inRoom = cineInterior && !!interiors?.inside(c.x, c.y, c.z); // in a closed room the blocks outside may take their time (M6 waited a minute and a half for them)
      return [...(world.idle || inRoom ? [] : ['blocks still loading']), ...(inRoom ? [] : world.shellsNear(c.x, c.z, Infinity, seen)),
        ...firstPicture.missing([...own, ...cineRoom(), ...cineProps.map((q) => (q as unknown as { object?: THREE.Object3D }).object)], !inRoom)];
    },
    viewDone: () => firstPicture.end(),
    drawnFrames: () => drawnFrames,
    /* what the build budget has put off counts too: its people were not in the picture yet, and M17's film opened on an empty office */
    pendingLinks: () => links.pending() + builds.skipped + 11 * world.shellsNear(camera.position.x, camera.position.z, SCENE_M).length, pendingCast: () => links.castPending(),
    cutsceneGround: (g) => { (sim as unknown as { setFilm?(g: unknown): void } | null)?.setFilm?.(g); carts?.film(g); steam.film(g); if (g) castStage.sweep(); /* whose own scene is over (Mr. Ostrow after the notice, between Vic and Mrs. Pruitt in M2's film) is gone behind the black */ },
    cutsceneSet: (st) => {
      // cinesim (oversight, UI 715368da): the sim runs through cutscenes; it's told the set once per shot (the corridor's camera
      // end jumping > 2 m in a frame, or a new anchor), so its clearing of marks and the lens happens on the cut, out of sight
      if (cineSim && sim) {
        if (!st) { if (cineSimLast) { sim.setCutscene(null); cineSimLast = null; } }
        else {
          const c = st.corridor[0], L = cineSimLast;
          if (!L || Math.hypot(c[0] - L.cx, c[2] - L.cz) > 2 || st.center.x !== L.ax || st.center.z !== L.az) {
            const r = st.markRadius ?? 3.5;
            sim.setCutscene({ anchor: { x: st.center.x, z: st.center.z }, marks: (st.marks ?? []).map((m) => ({ x: m.x, z: m.z, r })), lens: [{ ax: c[0], az: c[2], bx: st.corridor[1][0], bz: st.corridor[1][2], half: CINESIM_LENS_HALF }, ...(st.landing ? [{ ax: st.landing[0][0], az: st.landing[0][2], bx: st.landing[1][0], bz: st.landing[1][2], half: 3 }] : [])] });
          }
          cineSimLast = { cx: c[0], cz: c[2], ax: st.center.x, az: st.center.z };
        }
      }
      cutSet = st ? { cx: st.center.x, cz: st.center.z, r2: st.radius * st.radius, ax: st.corridor[0][0], az: st.corridor[0][2], bx: st.corridor[1][0], bz: st.corridor[1][2], marks: st.crowd === 'marks' && st.marks ? st.marks.flatMap((m) => [m.x, m.z]) : null, m2: (st.markRadius ?? 3.5) ** 2 } : null;
    },
    witnesses: () => {
      const marks = (gp?.g as unknown as { witnessMarks?(): ReturnType<NonNullable<UiHost['witnesses']>> } | undefined)?.witnessMarks?.();
      if (marks) return marks;
      const port = (gp?.g as unknown as { port?: { ped(id: string): { x: number; y: number; z: number } | undefined } } | undefined)?.port;
      const out = [];
      for (const [id, w] of witnessList) {
        const p = port?.ped(id); if (!p) continue;
        out.push({ id, x: p.x, y: p.y, z: p.z, state: w.state, to: { kind: w.to.kind, x: w.to.x, y: heightAt(w.to.x, w.to.z), z: w.to.z } });
      }
      return out;
    },
    // shops on gameplay (bc6518e): clothing store, pistol permit, garage (UI 31bcb94b); gameplay owns the rules
    get clothing() {
      const g = gp?.g as unknown as Record<string, (...a: unknown[]) => unknown> | undefined; if (!g?.clothingView) return undefined;
      return { view: (s: string) => g.clothingView(s), preview: (c: unknown) => g.previewLook(c), buy: (s: string, p: string, c: string) => g.buyPiece(s, p, c), wear: (c: unknown, o: unknown) => { g.wearLook(c, o); }, collect: (s: string) => { g.collectTailoring(s); } } as never;
    },
    get permit() {
      const g = gp?.g as unknown as Record<string, (...a: unknown[]) => unknown> | undefined; if (!g?.permitStatus) return undefined;
      return {
        status: () => { const r = g.permitStatus() as { status: 'none' | 'pending' | 'held' | 'refused'; day?: number }; return { status: r.status, day: r.day === undefined ? undefined : `day ${r.day}` }; },
        apply: () => { const r = g.applyForPermit() as string; return r === 'applied' || r === 'pending' || r === 'held' ? { ok: true } : { ok: false, text: refusal(r) }; },
      };
    },
    get custody() {
      const g = gp?.g as unknown as { custodyView(): unknown; release(how: string, by?: string): boolean } | undefined;
      return g ? { view: () => g.custodyView() as never, release: (how: string, by?: string) => g.release(how, by) } : undefined;
    },
    // Retry (request 20): gameplay's mid-objective save first (put the player back there), else the scripted checkpoint
    storyGap: () => missions?.storyGap() ?? null,
    deadTurns: () => (simReady ? deadTurnsOf(sim?.network as never) : null),
    skipToStory: () => { const g = missions?.storyGap(); if (g) { worldClock.date = g.date; worldClock.minutes = g.minutes; } },
    skipObjective: () => {
      if (!missions?.canSkip) return;
      (gp?.g as unknown as { retryCheckpoint?(): boolean } | undefined)?.retryCheckpoint?.();
      missions.skip();
    },
    retryCheckpoint: () => {
      const g = gp?.g as unknown as { retryFromMid?(): { objective: string; elapsed: number; player: { x: number; z: number; yaw?: number } } | null; retryCheckpoint?(): boolean } | undefined;
      if (!g) return;
      const m = g.retryFromMid?.() ?? null;
      if (m) player.teleport(m.player.x, heightAt(m.player.x, m.player.z) + SIDEWALK_H, m.player.z, m.player.yaw ?? player.heading);
      else g.retryCheckpoint?.();
      missions?.retry(m);
    },
    get garage() {
      const g = gp?.g as unknown as Record<string, (...a: unknown[]) => unknown> | undefined; if (!g?.carModsView) return undefined;
      const wrap = (r: unknown) => (r === true || r === 'installed' ? { ok: true } : { ok: false, text: refusal(typeof r === 'string' ? r : 'not_possible') });
      return { mods: (car: string) => g.carModsView(car) as never, install: (car: string, m: string) => wrap(g.installMod(car, m)), respray: (car: string, col: string, tier: 'quick' | 'quality') => wrap(g.respray(car, col, tier)), resprayPrice: g.resprayPrice ? (t: 'quick' | 'quality') => g.resprayPrice(t) as number : undefined };
    },
    stealth: () => (gp?.g as unknown as { stealthView?(): ReturnType<NonNullable<UiHost['stealth']>> } | undefined)?.stealthView?.() ?? null,
    objective: () => byLift ?? objective,
    missionMarkers: () => missions?.startMarkers() ?? [], // the map's stars: UI asked for them, and nobody answered
    location: () => loc,
    // a street vendor's cart (gameplay notice vendorMenu → UI VendorCart): buy and eat or pocket it on the spot
    // the 1974 phone (gameplay 01fb4e7a phoneHost): the booth's dial, the call, the channel read back, kept slips
    get phone() { return (gp?.g as unknown as { phoneHost?(): UiHost['phone'] } | undefined)?.phoneHost?.(); },
    // subway and cab (gameplay's travelOffer and travelGo, UI's Travel screen): what a cab can be told, the ride, and standing him up again where he comes out
    get travel() {
      const G = gp?.g; if (!G) return undefined;
      const places = () => {
        const out: { id: string; name: string; x: number; z: number; note?: string }[] = [], w = ui.model.waypoint, t = objective?.target; if (w) out.push({ id: 'mark', name: locator.intersection(w.x, w.z), x: w.x, z: w.z, note: 'The mark on your map' });
        if (t) out.push({ id: 'job', name: t.label ?? locator.intersection(t.x, t.z), x: t.x, z: t.z, note: 'The job' });
        for (const h of HOMES.filter((q) => q.lead === party.activeId)) { const e = interiors?.entrance(HERO_CHILDREN[h.interior] ?? h.interior); if (e) out.push({ id: h.interior, name: missions?.where(h.interior)?.name ?? locator.intersection(e.x, e.z), x: e.x, z: e.z, note: 'Your room' }); }
        for (const id of ['loc.grand_central', 'loc.hotel_pennsylvania', 'loc.herald_sq_store', 'W 42nd St & 8th Ave', 'E 23rd St & 5th Ave', 'W 23rd St & 8th Ave']) { const q = missions?.where(id); if (q) out.push({ id, name: q.name ?? id, x: q.x, z: q.z }); } return out;
      };
      return {
        offer: () => G.travelOffer(places(), loc.crossing || 'The street') as never,
        go: async (id: string) => {
          const want = ui.model.waypoint ?? objective?.target ?? undefined, r = G.travelGo(id, places(), want ? { x: want.x, z: want.z } : undefined); if (!r.ok) return r;
          const at = sim?.sidewalkSpot(r.x, r.z) ?? r; player.teleport(at.x, heightAt(at.x, at.z) + SIDEWALK_H, at.z, player.heading); placeAt(); orbit.snap(player.pos, player.heading);
          for (let i = 0; i < 150 && !player.active; i++) await new Promise((q) => setTimeout(q, 200)); return { ok: true }; // (the street's own 30 s of play let him go in the end)
        },
        cancel: () => G.travelCancel(),
      };
    },
    vendorBuy: (vendor, good) => !!(gp?.g as unknown as { buyFromVendor?(v: string, g: string): boolean } | undefined)?.buyFromVendor?.(vendor, good),
    shop: (id) => {
      const g = gp?.g as unknown as { reg: { shops: Map<string, { id: string; name: string; kind: string; stock: { item: string; qty: number; local?: string[] }[]; hours?: [string, string] }>; items: Map<string, { name: string; kind: string; food?: boolean }> }; shops: { price(s: string, i: string): number | null }; displayName(id: string, f?: string): string } | undefined;
      const d = g?.reg.shops.get(id); if (!g || !d) return null;
      const kindMap: Record<string, string> = { clothing: 'clothes', pharmacy: 'hardware' };
      const itemKind: Record<string, string> = { consumable: 'food', misc: 'tool', photo: 'paper', armor: 'clothing' };
      const sc = SHOP_TEXT.get(id), extra = d.stock.some((st) => st.local) ? localArea(sc?.local ?? [], player.pos.x, player.pos.z, (ref) => missions?.resolve(ref) ?? null)?.area : undefined; // (he stands at the counter: the neighborhood is his)
      const items = d.stock.filter((st) => !st.local || st.local.includes(extra ?? '')).map((st) => {
        const it = g.reg.items.get(st.item), price = g.shops.price(id, st.item);
        return it && price !== null ? { id: st.item, name: g.displayName(st.item, it.name), price: price / 100, kind: (it.kind === 'misc' && eaten(it.name, it.food) ? 'food' : itemKind[it.kind] ?? it.kind) as never, size: 'pocket' as const, stock: st.qty < 0 ? undefined : st.qty } : null;
      }).filter((x): x is NonNullable<typeof x> => !!x);
      const open = !d.hours || ((m: number, [a, b]: [string, string]) => { const t = (h: string) => { const [hh, mm] = h.split(':').map(Number); return hh * 60 + (mm || 0); }; return t(a) <= t(b) ? m >= t(a) && m < t(b) : m >= t(a) || m < t(b); })(worldClock.minutes, d.hours);
      const biz = SHOPS_JSON.find((q) => q.id === id)?.biz, known = open && biz && gp ? gp.g.greetedAt(biz) : null;
      const said = open ? greeter.draw(id, sc?.everywhere ? interiors?.inside(player.pos.x, player.pos.y + 1, player.pos.z)?.interiorId ?? id : id, known ? [known] : sc?.greetings ?? [sc?.greeting ?? ''], performance.now()) : null, greeting = said?.text ?? sc?.greeting ?? '';
      // the day's one special at the diners: the plate they sell by another name, and what the counter says of it
      { const s = d.kind === 'diner' && gp ? gp.g.regulars.special(worldClock.date, { heat: !!gp.g.clock.clock.heatwave, rain: worldClock.weather === 'rain', brownout: dimTonight() }) : null, it = s && items.find((q) => q.id === 'item.diner_meal'); if (it) Object.assign(it, { name: `Today: ${s.dish}`, note: s.say }); }
      if (greeting && said?.fresh) {
        const A = audioGlue?.audio as unknown as { say?(sp: string, t: string, at: [number, number, number], o: { subtitle?: boolean }): Promise<void> } | undefined;
        void A?.say?.(`${id}.keeper`, greeting, [body.object.position.x, body.object.position.y + 1.6, body.object.position.z], { subtitle: false })?.catch(() => undefined);
      }
      return { id, name: d.name, kind: (kindMap[d.kind] ?? d.kind) as never, keeper: sc?.keeper ?? '', greeting, items, open };
    },
    newspaper: () => (gp ? paperFor(worldClock, {
      pages: NEWS_JSON.pages as unknown as NewsPage[], nameOf: (id) => (Array.isArray(BIZ_JSON) ? BIZ_JSON : BIZ_JSON?.businesses ?? []).find((b) => b.id === id)?.name ?? 'The Daily Ticker',
      flag: (id) => !!(narrativeState.flags as Record<string, unknown>)[id], number: (day) => drawNumber(gp!.g.clock.clock.day + day, gp!.g.economy.numberSeed),
    }) : null),
    businesses: () => [], completion: () => [], achievements: () => [],
    stats: () => [{ group: 'Time', label: 'Play time', value: `${Math.floor(performance.now() / 60000)} min this session` }],
    act: (a) => {
      if (a.kind === 'switchLead') {
        return changeLead(a.lead, null) ? { ok: true } : { ok: false, text: 'Not available' };
      }
      if (a.kind === 'waypoint') return { ok: true };
      if ((a.kind === 'buy' || a.kind === 'sell') && gp) {
        const sh = (gp.g as unknown as { shops: { buy(l: string, s: string, i: string, q?: number): unknown; sell(l: string, s: string, i: string, q?: number): unknown } }).shops;
        // diners (gameplay): eat at the counter (eatAt), unless it's to go: then into the pockets
        const G = gp.g as unknown as { reg: { shops: Map<string, { kind: string }>; items: Map<string, { name: string; kind: string }> }; eatAt?(s: string, i: string): boolean };
        const itemDef = G.reg.items.get(a.item);
        if (a.kind === 'buy' && G.reg.shops.get(a.shop)?.kind === 'diner' && itemDef?.kind === 'consumable' && !/to go/i.test(itemDef.name) && G.eatAt) return G.eatAt(a.shop, a.item) ? { ok: true } : { ok: false, text: 'Not possible' };
        const r = a.kind === 'buy' ? sh.buy(party.activeId, a.shop, a.item, a.qty ?? 1) : sh.sell(party.activeId, a.shop, a.item, a.qty ?? 1);
        const ok = r === true || r === 'ok' || (typeof r === 'object' && r !== null && (r as { ok?: boolean }).ok !== false);
        return ok ? { ok: true } : { ok: false, text: refusal(typeof r === 'string' ? r : (r as { reason?: string } | null)?.reason) };
      }
      // beds and waits (gameplay request 24): gameplay's rules, run under a fade; its skip reaches the world clock (bindSkips)
      if ((a.kind === 'sleep' || a.kind === 'wait') && gp) {
        const G = gp.g, why = G.canSleep();
        if (why && (a.kind === 'sleep' || why !== 'notHome')) return { ok: false, text: restLine(why) };
        if (restBusy) return { ok: false, text: 'Not now' };
        const until = a.until, hours = hoursUntil(worldClock.minutes, until);
        restBusy = true; elevPrompt = null;
        void fadeThrough(() => {
          const r = a.kind === 'sleep' ? G.sleep(Number(until.split(':')[0])) : G.wait(hours);
          if (!r.ok) uiEvents.emit('notify', { kind: 'toast', text: CANT_REST[r.reason ?? ''] ?? 'Not now' });
        }).finally(() => { restBusy = false; });
        return { ok: true };
      }
      // the weapon wheel and Pockets (playtest: a gun could be won and never held; gauze could not be put on). `equip` names the item, null is bare hands
      if (a.kind === 'equip' && gp) { const w = a.item ? gp.g.reg.items.get(a.item)?.weapon : 'weapon.fists'; return w && gp.g.equip(w) ? { ok: true } : { ok: false, text: 'Not possible' }; }
      if (a.kind === 'use' && gp) { const why = gp.g.useRefusal(a.item); return why === null && gp.g.use(a.item) ? { ok: true } : { ok: false, text: why || 'Not possible' }; }
      if (a.kind === 'drop' && gp) return gp.g.drop(a.item);
      // the number (the slip beside the paper): a runner takes it, and it pays 600 to 1 when the day is over
      if (a.kind === 'betNumber' && gp) {
        const cents = Math.round(a.stake * 100), said = cents < 100 ? `${cents}¢` : `$${cents / 100}`;
        if (gp.g.economy.placeNumber(party.activeId, Number(a.digits), cents)) return { ok: true, text: `${said} on ${a.digits}. The number comes out at midnight.` };
        return { ok: false, text: gp.g.inv.ensure(party.activeId).money < cents ? "You don't have it on you" : `He won't take more than $${NUMBER_MAX_STAKE / 100} a day off you` };
      }
      return { ok: false, text: 'Not in the game yet' };
    },
    // gameplay 1ae804a9 (request 30, never a silent no): the bed's reason in the world's words, and when it will pass
    // Settings > Graphics (UI 1f805ef2): what is running, where AutoQuality stands, and the keys the engine honours
    graphics: () => {
      const L = autoq?.levels[autoq.level];
      return {
        tier: quality.name, auto: presetSetting === 'auto' && !params.get('quality'),
        autoStep: autoq && L ? { level: autoq.level, of: autoq.levels.length - 1, name: L.name } : undefined,
        width: renderer.domElement.width, height: renderer.domElement.height,
        scale: +(renderer.domElement.width / Math.max(1, Math.round(view.clientWidth * (window.devicePixelRatio || 1)))).toFixed(3),
        backend: backend === 'webgpu' ? 'webgpu' : 'webgl', adapter: facts?.info,
        // the tier is chosen at boot (shadow cascades and the post graph are built for it)
        restartToApply: String(settings.get('qualityPreset') ?? 'auto') !== presetSetting,
        applies: ['qualityPreset', ...(input.isTouch ? [] : ['resolutionScale'])],
      };
    },
    // Settings > Graphics > Run benchmark (UI's BenchPanel): the ?bench=1 run started at runtime; the bench measures in
    // play (world idle, player active) at whatever view the player holds, and UI draws its progress and the table
    benchmark: {
      start: () => {
        if (bench && !bench.done) return;
        bench = makeBench('1'); if (!bench) return;
        benchFromUi = true; benchPanel = false; passesAtBaseline = ''; benchMeasure(bench);
        loadReport.mark('benchmark started from Settings');
      },
      state: () => bench ? { running: !bench.done, done: bench.done, i: bench.index, n: bench.count, step: bench.step, report: bench.done ? reportText() : undefined, rows: bench.rows.map((r) => ({ name: r.name, p50: r.p50, p95: r.p95 })) } : { running: false, done: false, i: 0, n: 0 },
    },
    onGraphicsLost: (cb) => { graphicsLostCbs.push(cb); if (gpuLostSent && contextLost) cb({ reason: contextLost.reason ?? 'graphics lost' }); },
    sleepInfo: () => {
      const why = gp?.g.canSleep() ?? null, bed = restSpot?.kind === 'bed';
      const can = !why || (!bed && why === 'notHome');
      return { canSleep: can, reason: can ? undefined : restLine(why!), bed, restQuality: gp?.g.clock.clock.heatwave ? 'poor' : 'good', nextPinnedDate: ((d) => (d && d > worldClock.date ? d : undefined))(missions?.storyGap()?.date) }; // the next job's day, as on the card between jobs (the pinned date is only how far the calendar may run)
    },
    on: (k, cb) => uiEvents.on(k, cb),
    camera: director, scene,
    cutsceneInterior: async (id) => { cineInterior = !!id; cineRoomId = id ?? ''; if (id && interiors) await interiors.ensure(id); },
    indoors: (x, y, z) => { const q = interiors?.inside(x, y, z); return q ? `${q.interiorId}|${q.cell}` : null; },
    cameraRay: (o, d, max) => physics.world.castRay(new RAPIER.Ray({ x: o[0], y: o[1], z: o[2] }, { x: d[0], y: d[1], z: d[2] }), max, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, groups(G.PLAYER, G.WORLD))?.timeOfImpact ?? null,
    // cutscenes play the real cast through UI's adapter once the characters factory is up (capsule stand-ins before)
    get actors() { return chars ? (cineActors ??= charactersActors(chars as never, scene, { ground: cineGround, holdFood: (dish) => { const h = roomFood?.hold(dish) ?? null; h?.ready.catch(() => undefined); return h; } })) : undefined; },
    project: (x, y, z) => {
      const v = new THREE.Vector3(x, y, z).project(camera); if (v.z > 1) return null;
      const r = viewBox.get(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
    },
    // touch combat (UI TouchLayout reads it each frame): gameplay's verbs through UI's adapter once gameplay is up
    // + crouch (UI 3e4291cd): the Crouch button shows in a stealth context or while crouched; photo waits for a photo objective
    get touch() {
      if (!gp) return undefined;
      if (!touchHost) {
        const gameplayDoContext = (d: unknown) => (gp!.g as unknown as { doContextAction(d?: unknown): void }).doContextAction(d);
        const g = gp.g as unknown as { stealth?: { active?: boolean } };
        const base = gameplayTouch(gp.g as never, (x, y, z) => host.project!(x, y, z));
        // gameplay's own context, kept before Object.assign below replaces base.context with the engine-first one (calling
        // base.context() from inside the override recursed: no touch context button at all, board 17)
        // while people of the story talk with him: no "Say hello / Mouth off" to a passer-by over their words, no "Go in"; only what cannot wait
        const inScene = () => !!missions?.active?.busy, URGENT = new Set(['surrender', 'payOff', 'holdOn']);
        const gpContextOf = (): ReturnType<typeof base.context> => { const c = base.context(); return c && inScene() && !URGENT.has((c as { kind: string }).kind) ? null : c; };
        touchHost = Object.assign(base, {
          photoReady: () => !!gp?.g.photoReady(), takePhoto: () => { gp?.g.takePhoto(); },
          // the one touch context button: get out / get in the car (the engine's driving path), else gameplay's verb
          doContext: ((d: unknown) => {
            if (inScene() && !gpContextOf()) return;
            if (driving?.driving) { if (driving.useInCar() === 'exited') orbit.snap(player.pos, player.heading); return; }
            // a car nearby used to win the one touch button over gameplay's verb (a payphone by a parked car opened the
            // car door, board 17); gameplay's context ranks its own verbs (enterVehicle included) and goes first
            if (carPrompt && !elevPrompt && !gpContextOf()) { driving?.tryEnter(); return; }
            if (elevPrompt) { useElevOrRest(); return; }
            gameplayDoContext(d);
          }) as typeof base.doContext,
          // the touch context button and its label: the engine's use-slot prompt first (shop door, elevator, bed), else gameplay's
          context: (() => (elevPrompt && !driving?.driving && !inScene() ? { kind: 'use', label: shopSpot && elevPrompt !== 'Shop' ? 'Go in' : elevPrompt } : gpContextOf())) as typeof base.context,
          stealthy: () => !!g.stealth?.active || player.crouched,
          crouch: () => { player.crouched = !player.crouched; },
          crouched: () => player.crouched,
        });
      }
      return touchHost;
    },
    freezePlayer: (f) => { frozen = f; },
    placePlayer: (q) => { player.teleport(q.x, surfaceAt(q.x, q.z) + 0.02, q.z, q.heading); }, // (the lens follows below, `handOver`)
    playerVisible: (v) => { body.object.visible = v; },
    commit: (cue, data) => {
      // Phase 7's mission runtime takes these over; until then the objective cue sets the HUD line.
      const d = data as { text?: string } | undefined;
      if (cue === 'door.open') interiors?.openDoor((data as { id: string }).id); // a cutscene opens a room's door (held 8 s)
      if (cue === 'mission.objective' && d?.text) { objective = { text: d.text }; uiEvents.emit('objective', objective); }
      if (cue === 'audio:route_call') {
        const r = data as { voice?: string; text?: string; passenger?: string } | undefined;
        const A = audioGlue?.audio as unknown as { routeCall?(voice: string, text: string, passenger?: string): Promise<void> } | undefined;
        if (r?.voice && r.text) void A?.routeCall?.(r.voice, r.text, r.passenger ?? companionCast[0])?.catch(() => undefined);
      }
      // ENGINE_REQUESTS 25 (audio fae39b95): the HUD asks the moment a fare boards; same voice and passenger as routeCall
      if (cue === 'audio:route_preload') {
        const r = data as { voice?: string; passenger?: string } | undefined;
        const A = audioGlue?.audio as unknown as { preloadRoute?(voice: string, passenger?: string): Promise<void> } | undefined;
        if (r?.voice) void A?.preloadRoute?.(r.voice, r.passenger ?? companionCast[0])?.catch(() => undefined);
      }
    },
    prompts: () => (driving?.driving && !driving.car ? [] : driving?.driving ? [['vehicle', driving.hotwiring ? 'Hot-wire' : 'Get out'], ['jump', 'Handbrake'], ['map', 'Map']] as [ButtonAction, string][] : mode === 'onfoot' ? [...(elevPrompt ? [...(sitPrompt ? [['vehicle', sitPrompt] as [ButtonAction, string]] : []), ['use', elevPrompt] as [ButtonAction, string]].sort(useFirst) : [...(carPrompt ? [['vehicle', carPrompt] as [ButtonAction, string]] : []), ...(gpContext ? [['use', gpContext] as [ButtonAction, string]] : [])].sort(useFirst)), ['sprint', 'Sprint'], ['jump', 'Jump · climb'], ['map', 'Map'], ['inventory', 'Pockets']] : [['sprint', 'Fast'], ['rise', 'Up'], ['sink', 'Down'], ['photo', 'Back to player']].filter(() => devTools)) as [ButtonAction, string][],
    // a new game starts where narrative's opening does (spawns.json spawn.player_start: the Flatiron's north prow, facing uptown)
    cardSound: (on) => { cardSound = on; audioGlue?.audio.card(on); },
    newGame: () => {
      // how the leads feel about people when the story opens (narrative's relationship_seeds.json; every trust gate counts from these)
      narrativeState.relationships = { ...(RELATIONSHIP_SEEDS.seeds ?? {}), ...narrativeState.relationships };
      power.restore(); loadReport.mark('new-game'); if (lossStage === 'boot') lossStage = 'opening';
      // M1's named cast (its giver and escort) prebuilt behind the card (?prebuild=0 turns it off, for A/B card times)
      if (params.get('prebuild') !== '0') prebuildIds = openingCast(); // (standing already when he took a moment at the menu: titleCast)
      // gameplay's first-hour bot: a new game left the clock at the demo's 12:31, and M1 (dusk_on_broadway) needs 20:15-21:45
      // on 1974-06-21, clear: eight game-hours with nothing to do. The opening starts at the top of M1's window (?time= still wins).
      if (!params.get('time')) {
        const req = (M1_JSON as { requires?: { timeWindow?: string[]; dateRange?: string[]; weather?: string[] } }).requires;
        worldClock.date = req?.dateRange?.[0] ?? '1974-06-21';
        worldClock.weather = (req?.weather?.[0] ?? 'clear') as typeof worldClock.weather;
        setTime(req?.timeWindow?.[0] ?? '20:15'); holdClimate(worldClock, 90); // the opening's own sky, then the day's
      }
      // the prow's sidewalk: world.json's spawn, which spawns.json's player_start matches (oversight: the old resolve of
      // 'Broadway & 5th Ave & E 23rd St' put the lead 120 m up Broadway in the middle of the avenue)
      const s0 = spawn;
      const y = heightAt(s0.x, s0.z) + SIDEWALK_H; player.teleport(s0.x, y, s0.z, s0.heading); placeAt();
    },
    castReady,
    continueGame: async () => {
      prebuilt?.disposeAll(); prebuildIds = []; // a loaded save: the opening's prebuilt cast is nobody's
      loadReport.mark('continue'); if (lossStage === 'boot') lossStage = 'opening';
      const last = await saves.latest().catch(() => null);
      if (!last) { host.newGame!(); return true; }
      try { await saves.load(last.slot); mode = camHold ? 'photo' : 'onfoot'; return true; } catch { return false; }
    },
  };
  // Cutscene-scoped set dressing (UI request): placed while a scene plays, cleared at its end. Vehicles only for now
  // ({kind: 'vehicle' | 'sedan' | 'truck' | 'van' | <model id>, model?, at: [x, z] | {x, z}, heading (engine yaw, rad), state?: 'flat'}).
  // `state: 'flat'` passes through to vehicles' static car as `flat` once vehicles add it. Other kinds wait for interiors.
  type CineProp = { kind: string; model?: string; at: [number, number] | { x: number; z: number }; heading?: number; state?: string; variant?: number };
  const cineProps: { dispose(): void }[] = [];
  /** the darkest-painted of a model's first 64 variants (Bancroft: v13, maroon 0x4a1f22), for a cutscene's plain "sedan" */
  const darkVariant = (id: string) => {
    const spec = MODEL_BY_ID.get(id); if (!spec) return undefined;
    let best: number | undefined, bl = 1e9;
    for (let v = 0; v < 64; v++) { const c = variantOf(spec, v).paint; const l = 0.2126 * ((c >> 16) & 255) + 0.7152 * ((c >> 8) & 255) + 0.0722 * (c & 255); if (l < bl) { bl = l; best = v; } }
    return best;
  };
  const CINE_MODEL: Record<string, string> = { vehicle: 'bancroft', sedan: 'bancroft', car: 'bancroft', truck: 'walkin', delivery_truck: 'walkin', van: 'walkin', taxi: 'bancroft_cab', police: 'bancroft_patrol' };
  Object.assign(host, {
    /** UI's world-anchored prompt (label, alt verb, worldPos), on every device */
    // the engine's own use-slot prompts (a shop's door, an elevator, a bed or a wait spot) win over gameplay's: UI draws
    // whatever this returns, so a prompt held only here never reached the screen (board 16)
    useHold: () => (oneBtn.progress > 0 ? { progress: oneBtn.progress, main: '', alt: null } : gp?.g.useHold() ?? null), // (the ring round the key while it is held toward the second verb: nobody had handed it over)
    talkMark: () => { const w = missions?.wantsMark; return w && !talkHere ? { x: w.x, y: w.y + (w.kind === 'thing' ? -0.7 : 0), z: w.z } : null; }, // (over a head at 2.05 m; a telephone, a locker or a switch is lower)
    placeAt: (ref: string) => missions?.resolve(ref) ?? null,
    interactable: () => (ladders.climbing ? null : elevPrompt && !driving?.driving ? { verb: 'use', label: elevPrompt, keyAction: 'use', ...(talkHere && missions?.wantsMark ? { worldPos: [missions.wantsMark.x, missions.wantsMark.y + (missions.wantsMark.kind === 'thing' ? 0.7 : 1.3), missions.wantsMark.z] } : {}) } : (gp?.g as unknown as { nearestInteractable?(): unknown } | undefined)?.nearestInteractable?.() ?? null) as never,
    /** UI: the screening cutscene drives the Velvet Moon's screen (setPlaying(false) for the beam off, setSource for the film) */
    interiorScreen: (interiorId: string) => interiors?.screen(interiorId) ?? null,
    /** UI 5571aab5: has a side mission been finished (the screening plays its full version when the lost husband is) */
    sideComplete: (missionId: string) => narrativeState.missions[missionId] === 'done',
    /** guns on the ground and by bodies (GroundItems draws them), for the prompt's anchor */
    pickups: () => groundItems?.pickups() ?? [],
    /** UI's Pocketbook (gameplay 2cb4c6d3): the lead's book with narrative's triggers applied; silent (no toast) */
    notebook: (lead?: string) => (gp?.g as unknown as { notebook?(l?: string): never } | undefined)?.notebook?.(lead) ?? null,
    /** UI's Pocketbook: a mission's state (narrative state; 'unlocked'/'available' read as open) */
    missionState: (id: string) => {
      const v = (narrativeState.missions as Record<string, string | undefined>)[id];
      if (v === undefined) return missions && missions.status?.(id) === 'available' ? 'open' : undefined;
      if (v === 'unlocked' || v === 'available') return 'open';
      if (v.startsWith('done')) return 'done';
      return v as 'locked' | 'active' | 'failed';
    },
    /** UI: the weapon wheel slows the world (0.25 open, 1 on close) through gameplay 7142b3db's named time scales;
     *  a no-op until that gameplay merge lands */
    setTimeScale: (scale: number) => {
      const g = gp?.g as unknown as { setTimeScale?(s: number, k: string): void; clearTimeScale?(k: string): void } | undefined;
      if (scale < 1) g?.setTimeScale?.(scale, 'weaponWheel'); else g?.clearTimeScale?.('weaponWheel');
    },
    /** UI 08213f80: a cutscene line's rendered length (audio 0486db79 voiceDuration), undefined before a render exists */
    voiceDuration: (speakerId: string, text: string, emotion?: string) =>
      (audioGlue?.audio as unknown as { voiceDuration?(s: string, t: string, e?: string): number | undefined } | undefined)?.voiceDuration?.(speakerId, text, emotion),
    /** UI 08213f80: speak a cutscene line now with its render (or the placeholder voice), no subtitle (the cutscene draws
     *  its own). Audio's say() is positional, so the line is placed at the listener: the camera, which centres it. */
    voiceLine: (speakerId: string, text: string, emotion?: string) => {
      const A = audioGlue?.audio as unknown as { say?(sp: string, t: string, at: () => [number, number, number], o: { emotion?: string; subtitle?: boolean }): Promise<void> } | undefined;
      void A?.say?.(speakerId, text, () => [camera.position.x, camera.position.y, camera.position.z], { emotion, subtitle: false });
    },
    /** UI: a studio render of an item (the street's itemModel), transparent 512 px webp; angle is the turntable yaw */
    itemThumb: (itemId: string, angle = 0) => (hasItemModel(itemId) ? itemThumb(renderer, itemId, angle) : Promise.reject(new Error('no model'))), // no picture rather than a parcel in brown paper
    /** UI (HANDOFF_WIRING, queued with vehicles e046440): the real car for the Cars screen, lot and Switch */
    carThumb: (model: { id: string; paint?: number | null; variant?: number }, angle: 'side' | 'three-quarter') =>
      thumbQueue(() => renderThumbnailBlob(renderer, model.id, model.paint ?? null, angle, { variant: model.variant, quality: quality.name as never })), // the queue itemThumb uses
    cutsceneProps(list: CineProp[]) {
      for (const p of list) {
        const [x, z] = Array.isArray(p.at) ? p.at : [p.at.x, p.at.z];
        const model = p.model ?? CINE_MODEL[p.kind] ?? p.kind;
        try {
          // a cutscene's plain "sedan" is the dark car the boards call for (M32 s6c: "a dark sedan pulls up"), not
          // whatever variant 0 paints (Bancroft's is harvest gold, read as a cab at dusk)
          const variant = p.variant ?? (p.kind === 'sedan' ? darkVariant(model) : undefined);
          const c = createStaticCar(scene, model, { x, y: heightAt(x, z), z, yaw: p.heading ?? 0 }, { onGround: true, quality: quality.name, variant, ...(p.state === 'flat' ? { flat: [0, 1] } : p.state === 'wet' ? { wet: 1 } : p.state === 'headlights' ? { headlights: true } : {}) } as never);
          cineProps.push(c as unknown as { dispose(): void }); driving?.hideSceneCars(true); // the picture has its own
          if (p.state === 'headlights') cineBeams.push({ key: `cine-${cineProps.length}`, head: c.beam(), rear: null, dist2: 1, priority: 100 }); // the scene's own truck comes first for a real light
        } catch (e) { console.warn('[cinema] prop not supported yet', p.kind, (e as Error).message); }
      }
    },
    clearCutsceneProps() { for (const c of cineProps.splice(0)) c.dispose(); cineBeams.length = 0; driving?.hideSceneCars(false); },
  });
  const ui = await bootUi(host, { title: !skipTitle }); uiRef.ui = ui;
  if (skipTitle) releaseAfterTitle();
  // ---------------------------------------------------------------- mission runtime (Phase 7; engine/MissionGlue.ts)
  /** each lead's own wallet; a cost never takes it below nothing (inv.addMoney refuses negative amounts) */
  const payLead = (lead: string, cents: number, why = 'mission') => {
    if (!gp) { pendingPay.push([lead, cents]); return; }
    if (cents >= 0) gp.g.inv.addMoney(lead, cents, why); else gp.g.inv.spend(lead, Math.min(-cents, gp.g.inv.ensure(lead).money), why);
  };
  void afterTitle.then(() => {
    nightHold.on = () => { const d = missions?.active?.def as { timeOfDay?: string } | undefined; return d?.timeOfDay === 'night' || d?.timeOfDay === 'dusk'; };
    calendar.passes = (today) => dayPasses(DAYS_THAT_WAIT, today, (id) => missions?.standing(id) ?? 'done');
    if (params.get('story') === '0') return; // pictures: no mission starts (at 20:20 the first one's opening scene took the camera)
    missions = createMissions({
      streets, heroes: world.manifest.heroes, ui: uiEvents,
      player: () => ({ x: player.pos.x, z: player.pos.z, y: player.pos.y, lead: party.activeId, inCar: !!driving?.driving, speed: driving?.driving ? driving.car?.v.speed ?? 0 : 0, vehicleId: driving?.drivingId ?? null, interior: insideKind, where: insideWhere }),
      // mission cars (gameplay/narrative dr3: "Get in Delroy's cab"): the role's class parked at the nearest kerb spot;
      placeMissionVehicle: (role, x, z) => {
        // narrative's role table (class + exact model id, read by id so a models.ts reorder cannot swap cars); a role
        // missing from it, or a model id vehicles no longer has, falls back to a class car
        const r = VEHICLE_ROLES[role], model = r?.model && MODEL_BY_ID.has(r.model) ? r.model : undefined;
        return driving?.placeRole(role, r?.class ?? (/\.cab$|_cab$/.test(role) ? 'taxi' : 'sedan'), x, z, model, undefined, { variant: r?.variant, paint: r?.paint ? parseInt(r.paint.slice(1), 16) : undefined }) ?? null;
      },
      releaseMissionVehicle: (role) => driving?.releaseRole(role),
      missionVehicle: (role) => driving?.roleState(role) ?? null,
      // a scene's own parked car (M25): not to be taken, nor of the sim's; people of the scene in its seats; the player beside the driver, no controls
      sceneCar: (c) => { const r = c.role ? VEHICLE_ROLES[c.role] : undefined, model = c.model ?? r?.model, paint = c.paint ?? (r?.paint ? parseInt(r.paint.slice(1), 16) : undefined); return driving?.sceneCar(c.id, c.vclass ?? r?.class ?? 'sedan', c.x, c.z, { model: model && MODEL_BY_ID.has(model) ? model : undefined, yaw: c.yaw, paint, lights: c.lights }) ?? null; },
      sceneCarAt: (id) => { const m = driving?.scenePose(id, 'driver'); return m ? { x: m.elements[12], z: m.elements[14] } : null; },
      watchSpot: (x, z, m) => castStage.watchSpot(x, z, m),
      sceneCarGone: (id) => { for (const [w, q] of carSeats) if (q.car === id) carSeats.delete(w); if (driving?.riding(id)) { driving.getOut(); orbit.snap(player.pos, player.heading); } driving?.sceneCarGone(id); },
      seatInCar: (who, car, seat) => { if (car) carSeats.set(who, { car, seat: seat ?? 'driver' }); else carSeats.delete(who); },
      ride: (car) => { if (car) return driving?.ride(car) ?? false; const out = driving?.getOut(); if (out) orbit.snap(player.pos, player.heading); return !!out; },
      clock: () => ({ minutes: worldClock.minutes, date: worldClock.date, weather: worldClock.weather }), setClock: (c) => { worldClock.date = c.date; worldClock.minutes = c.minutes; },
      state: () => narrativeState as never,
      setObjective: (o) => { objective = o; },
      groundY: (x, z) => heightAt(x, z), sidewalk: (x, z) => sim?.sidewalkSpot(x, z, 12) ?? null,
      wayOnFoot: (f, t) => { const r = uiRef.ui?.model?.graph?.find(f.x, f.z, t.x, t.z, 'foot'); if (!r) return null; const out: { x: number; z: number }[] = []; for (let i = 0; i < r.pts.length; i += 2) out.push({ x: r.pts[i], z: r.pts[i + 1] }); return out; },
      // one wallet (gameplay request 16): mission pay goes to gameplay's inventory, which every shop/bribe spends
      money: () => gp?.g.inv.ensure(party.activeId).money ?? 0,
      payLead,
      // cartridges are counted by the round and handed over by the box ("box of 50"): the revolver of M7 came with one
      giveItem: (item) => { const g = gp?.g; if (!g?.reg.items.has(item)) return false; const d = g.reg.item(item); g.inv.give(party.activeId, item, d.kind === 'ammo' ? d.rounds ?? 1 : 1); return true; },
      setDate: (date) => { if (date > worldClock.date) worldClock.date = date; }, // never back
      eveFor: (id) => eveFor(DAYS_THAT_WAIT, id), backToEve: (eve) => { if (worldClock.date > eve) worldClock.date = eve; }, // (but for the day a job brought along)
      setWeather: (w) => { worldClock.weather = w; },
      scene: (mission, objective, script) => ui.missionScene(mission, objective, script),
      power: (zone, state, seconds) => power.set(zone, state, seconds), riding: () => elevators.busy, interval: (m, o) => interval.ask(`${m}#${o}`), walkApart, walkResume,
      marchDistance: () => marchGlue.distance(),
      stage: (people, at, room, cell) => castStage.stage(people, at, room, cell), staged: (who) => castStage.where(who), fightSpots: (r, who) => castStage.fightSpots(r, who), holdUpSpot: (id) => { const q = castStage.holdUpSpot(id, (at) => inFull((x, y, z, ax, ay, az, len) => physics.ray(x, y, z, ax, ay, az, len, player.collider), player.pos, at)); if (q) glance = { ...q, left: 2.5 }; return q; }, putBack: (at) => { if (driving?.driving) { if (driving.car) driving.tryExit(true); else driving.getOut(); } /* (Retry at the wheel left him where he had lost the truck, and the job's car stood a block away: M15) */ player.teleport(at.x, at.y + 0.05, at.z, player.heading); placeAt(); floorWait = { y: at.y, t: 0 }; }, inPicture: (at) => { if (castStage.inBooth(at)) return true; /* behind his window: the booth is solid, and nobody would ever have sold a token (M23) */ const ray = (x: number, y: number, z: number, ax: number, ay: number, az: number, len: number) => physics.ray(x, y, z, ax, ay, az, len, player.collider); return eyeToEye(ray, player.pos, at) && frameSide(ray, player.pos, at, orbit.yaw, [], orbit.shoulder).clear; }, cellSpot: (r, c) => interiors?.cellSpot(HERO_CHILDREN[r] ?? r, c) ?? null, deskSpot: (r) => castStage.deskSpot(r), deskAt: (r) => castStage.deskAt(r), markSpot: (r, what) => { const q = (interiors?.markers(HERO_CHILDREN[r] ?? r) ?? []).find((m) => m.type === what || (m as { name?: string }).name?.includes(what)); return q ? { x: q.x, y: q.y, z: q.z } : null; }, streetY: () => { const w = insideWhere?.ids[0]; return w ? interiors?.streetDoors(w)[0]?.y ?? 1e9 : 1e9; }, inDoorway: () => { const w = insideWhere?.ids[0]; return !!w && !!interiors && interiors.streetDoors(w).some((q) => Math.abs(q.y - player.pos.y) < 1.5 && Math.hypot(q.x - player.pos.x, q.z - player.pos.z) < 1.3); }, room: (id) => { const e = interiors?.entrance(HERO_CHILDREN[id] ?? id); return e ? { x: e.x, z: e.z, exact: true } : null; }, hasItem: (item) => (gp?.g?.inv.count(party.activeId, item) ?? 0) > 0,
      // M12: a monte game stands on Calloway's way and folds for her (sim/vendors.ts); with nobody to spare the shout alone
      atTable: () => atTable(),
      onTheWay: (event, _about, ahead) => { if (event !== 'monte_folds') return; const her = (sim as unknown as { agentStates?: readonly { id: string }[] } | null)?.agentStates?.[0]?.id ?? ''; const N = (sim as unknown as { vendorNotice?(n: unknown): void } | null); if (ahead !== undefined) { if (her) N?.vendorNotice?.({ kind: 'monteAhead', vendor: her, share: ahead }); } else N?.vendorNotice?.({ kind: 'monteScatter', vendor: '', from: her }); },
      agents: createMissionAgents(sim as never, (role) => VEHICLE_ROLES[role]?.class ?? 'sedan', (who, ped) => (gp?.g as unknown as { aliasCast?(id: string, actor: string | null): void } | undefined)?.aliasCast?.(who, ped === null ? null : `ped:${ped}`), {
        on: (ped) => { const g = gp?.g; if (!g) return; if (tackling.id) g.clearChaseTarget(tackling.id); tackling.id = ped === null ? null : `ped:${ped}`; tackling.hit = false; if (tackling.id) g.setChaseTarget(tackling.id, { lawful: true }); },
        hit: () => tackling.hit,
      }),
      saveSoon: () => saves.soon(),
      // the one way over the roofs a job has (M8). It is fetched as soon as it is asked for: by herself she reached the street door before it had come
      climb: (name) => { const id = 'interior.arden_roofs'; if (!interiors?.entrance(id)) return null; if (performance.now() > roofsAsked + 20_000) { roofsAsked = performance.now(); void interiors.ensure(id); } return interiors.traversal(id).find((t) => (t as { name?: string }).name === name) ?? null; },
      roomSlot: (room, slot) => { const q = (interiors?.slots(HERO_CHILDREN[room] ?? room) ?? []).find((s) => s.role === slot); return q ? { x: q.x, y: q.y, z: q.z } : null; },
      takeTo: async (room, slot) => {
        const fade = document.createElement('div'); fade.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:40;transition:opacity 0.5s';
        document.body.appendChild(fade); void fade.offsetWidth; fade.style.opacity = '1';
        const wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), hero = HERO_CHILDREN[room] ?? room;
        try {
          await wait(550); if (!interiors) return false; await interiors.ensure(hero);
          const q = interiors.slots(hero).find((s) => s.role === slot); if (!q) return false;
          player.teleport(q.x, q.y + 0.05, q.z, q.yaw + Math.PI); placeAt(); floorWait = { y: q.y, t: 0 };
          for (let t = 0; !player.active && t < 25_000; t += 100) await wait(100); // black until the floor under him is there
          return player.active;
        } finally { fade.style.opacity = '0'; setTimeout(() => fade.remove(), 700); }
      },
      // the picture goes dark, and he is there: the rest of a way nobody needs to see (the ice truck from W 33rd to the dock, M15)
      carryTo: async (x, z) => {
        const fade = document.createElement('div'); fade.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:40;transition:opacity 0.5s';
        document.body.appendChild(fade); void fade.offsetWidth; fade.style.opacity = '1'; const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
        try {
          await wait(550); if (driving?.driving) { if (driving.car) driving.tryExit(true); else driving.getOut(); }
          const at = player.pos, from = { x: at.x, z: at.z }; player.teleport(x, heightAt(x, z) + 0.2, z, player.heading); placeAt(); for (let t = 0; !player.active && t < 20_000; t += 100) await wait(100); // black until the street under him is there
          // a corner's mark is the middle of its crossing: on to the sidewalk (Delphine stood among the cars of Fifth Avenue, M12)
          { const q = player.active ? castStage.sidewalk(x, z, from) : null; if (q) { player.teleport(q.x, q.y + 0.05, q.z, player.heading); placeAt(); } }
          return player.active;
        } finally { fade.style.opacity = '0'; setTimeout(() => fade.remove(), 700); }
      },
      switchLead: async (lead, to, cut, room) => {
        const fade = document.createElement('div'); fade.style.cssText = `position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:40;transition:opacity ${cut === 'hard' ? 0 : 0.5}s`;
        document.body.appendChild(fade); void fade.offsetWidth; fade.style.opacity = '1';
        const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
        try {
          if (cut !== 'hard') await wait(550);
          const ok = changeLead(lead, to); if (ok) { castStage.sweep(); gp?.g.sweepBeaten(); }
          for (let t = 0; ok && !player.active && t < 20_000; t += 100) await wait(100); // black until the street under him is there
          // a place's mark is its door, in the line of the front: he was set down between the jambs, the camera in the wall behind him (M26 o6, the Corwin)
          if (ok && to && !room && player.active) { const p = player.pos, out = (q: { x: number; y: number; z: number }) => !castStage.somebodyAt(q) && !interiors?.inside(q.x, q.y + 0.1, q.z) && physics.ray(q.x, q.y + 1.8, q.z, 0, 1, 0, 60, player.collider) === null; const q = street.open({ x: p.x, y: p.y, z: p.z }, out); if (q) { player.teleport(q.x, q.y, q.z, party.active.at.heading); Object.assign(party.active.at, q); } }
          // the story has him in a room: at his own place there, once it is built (Nick was shown out on 30th Street a second after he had sat at his desk)
          if (ok && room) { let q: { x: number; y: number; z: number; yaw: number } | null = null; for (let t = 0; !(q = castStage.leadSpot(room, lead)) && t < 20_000; t += 100) await wait(100); /* (a slow machine takes its time to build a big room) */
            if (q) { player.teleport(q.x, q.y + 0.05, q.z, q.yaw); placeAt(); floorWait = { y: q.y, t: 0 }; for (let t = 0; !player.active && t < 10_000; t += 100) await wait(100); } else console.warn(`[mission] ${lead} has no place in ${room}: he stays at its door`); }
          return ok;
        } finally { fade.style.opacity = '0'; setTimeout(() => fade.remove(), 700); }
      },
      covered: () => !!uiRef.ui?.covered,
      wanted: () => { const g = gp?.g as unknown as { player?: { id: string }; policeSys?: { phase(id: string): string } } | undefined; const ph = g?.player && g.policeSys?.phase(g.player.id); return !!ph && ph !== 'none' && ph !== 'cooling'; },
      addMoney: (cents) => payLead(party.activeId, cents),
      waitTo: (t) => setTime(t),
      // who lies turns his ring, she her bracelet (narrative's `tell`, movement's habits): the player may see it, nothing points at it
      tell: (who) => {
        const habit = ({ 'char.nick_varelas': 'habit_ring', 'char.delphine_moore': 'habit_bracelet' } as Record<string, string>)[who]; if (!habit) return false;
        const ch = (who === party.activeId ? body : companions.find((q) => q.ch.object.name.startsWith(`character:${who}:`))?.ch ?? castStage.body(who)) as { animator?: { habit?(n: string): boolean } } | null;
        return ch?.animator?.habit?.(habit) ?? false;
      },
      audioPlay: (script, line) => audioGlue?.audio.dialogue?.play(script, line),
      voiceDuration: (sp, text) => (audioGlue?.audio as unknown as { voiceDuration?(s: string, t: string): number | undefined } | undefined)?.voiceDuration?.(sp, text),
      lineSettled: (e) => { lineLog.push({ t: +(performance.now() / 1000).toFixed(1), ...e }); if (lineLog.length > 200) lineLog.shift(); if (e.how === 'cap' || e.how === 'error') console.warn(`dialogue line ${e.script}#${e.line} ended by ${e.how} (voice never settled)`); },
      preloadDialogue: (ids) => { void (audioGlue?.audio as unknown as { preloadDialogue?(i: string[]): Promise<void> } | undefined)?.preloadDialogue?.(ids); },
      gameplay: () => (gp?.g ?? null) as never,
      // M1.7 witness: a walker 10-30 m from the lead (content: "about 15 m start"), nearest the place he flees from
      // (the lobby door); never one inside the catch distance (gameplay fh2: an elbow ped was caught at t=0).
      // Widens to 6-45 m, then to anyone beyond 3.5 m. Sim request stands: a scripted spawnPedAt for cast witnesses.
      witnessPed: (x, z, who) => {
        if (!sim) return null;
        // one with a name comes out of the door himself (Mr. Lefkowitz was whoever stood nearest, M1), and is drawn as himself (engine/CastPeds)
        if (who?.startsWith('char.') && sim.spawnPedAt) {
          // (gameplay finds him among the people of the street, and there he is only a picture later: asked again, the same man, not a new one every time)
          for (const [id, w] of ranOut) if (w === who && sim.peds.some((p) => p.id === id)) return `${id}`;
          const q = sim.sidewalkSpot(x, z, 12) ?? { x, z }, id = sim.spawnPedAt(q.x, q.z, { id: `witness:${who}`, castId: who }); if (id >= 0) { ranOut.set(id, who); return `${id}`; } }
        const lx = player.pos.x, lz = player.pos.z;
        const peds = (sim.peds as readonly { id: number; x: number; z: number; alive?: boolean; inVehicle?: unknown }[]).filter((p) => p.alive !== false && !p.inVehicle);
        for (const [lo, hi] of [[10, 30], [6, 45], [3.5, 60]] as const) {
          let best: string | null = null, bd = Infinity;
          for (const p of peds) {
            const dl = Math.hypot(p.x - lx, p.z - lz); if (dl < lo || dl > hi) continue;
            const df = (p.x - x) ** 2 + (p.z - z) ** 2; if (df < bd) { bd = df; best = `${p.id}`; }
          }
          if (best) return best;
        }
        return null;
      },
      interiorStealth: () => { const ins = interiors?.inside(player.pos.x, player.pos.y + 1, player.pos.z); return ins ? ((interiors as unknown as { stealth?(id: string): never }).stealth?.(ins.interiorId) ?? null) : null; },
      // escort/follow: the real cast character (characters factory) walks at the player's shoulder; the sim's
      // registry has no cast archetypes, so handOff would have sent a random walker
      companionStay: (castId, stay) => { const c = companions.find((q) => q.ch.object.name.startsWith(`character:${castId}:`)); if (stay) staying.add(castId); else staying.delete(castId); return c ? { x: c.ch.object.position.x, z: c.ch.object.position.z } : null; },
      companion: (castId) => {
        staying.delete(castId);
        companionCast.unshift(castId);
        if (!chars) return null;
        // staged build (spawnAsync); placed AT the follow slot when it lands (1.6 m off the right shoulder, the loop's own
        // formula), so they're in frame from their first frame
        const ac = new AbortController(); let c: { ch: Spawned; vx: number; vz: number; cast: CastHandle } | null = null;
        const rec: (typeof companionLog)[number] = { id: castId, asked: performance.now() }; companionLog.push(rec);
        // a named character must never silently fail to appear: loud if the build hasn't landed in 15 s
        const late = setTimeout(() => { if (!c && !ac.signal.aborted) console.error(`[characters] companion ${castId} not in the scene 15 s after it was asked for`); }, 15_000);
        castBody(castId, 11, ac.signal).then((ch) => {
          clearTimeout(late);
          if (ac.signal.aborted) { ch.object.removeFromParent(); ch.dispose(); return; }
          rec.shown = performance.now();
          // a Retry on the spot: the one it let go of may still be walking away in the picture, and there would be two of him
          noTwin(castId); castStage.joins(castId);
          const h = player.heading; ch.object.position.set(player.pos.x + Math.cos(h) * 1.6, player.pos.y, player.pos.z - Math.sin(h) * 1.6);
          c = { ch, vx: 0, vz: 0, cast: castBodies.add(castId, ch) }; companions.push(c);
        }).catch((e) => { clearTimeout(late); if ((e as Error)?.name !== 'AbortError') { rec.error = String((e as Error)?.message ?? e); console.error(`[characters] companion ${castId} failed to build`, e); } });
        // released (fail, abandon, finish): he walks off rather than popping out beside the lead (oversight: below the bar)
        return () => { castStage.parts(castId); companionCast.splice(companionCast.indexOf(castId), 1); ac.abort(); if (c) { companions.splice(companions.indexOf(c), 1); leaving.push({ ch: c.ch, t: 0, down: c.cast.down }); c.cast.release(); } };
      },
      spawnCast: (castId, x, y, z) => {
        if (!chars) return null;
        const ac = new AbortController(); let ch: Spawned | null = null, tick = 0, cast: CastHandle | null = null;
        castBody(castId, 7, ac.signal).then((c) => {
          if (ac.signal.aborted) { c.object.removeFromParent(); c.dispose(); return; }
          noTwin(castId); ch = c; waiting.add(c.object.position); c.object.position.set(x, y, z); cast = castBodies.add(castId, c);
          // he turns to the player who comes up to him (a body stands the way its heading says, 0 until told: Mayhew looked down the street)
          const toHim = () => Math.atan2(player.pos.x - x, player.pos.z - z); c.teleport(x, y, z, toHim()); let yaw = toHim();
          // the place on the map may lie on the house's front: half of Mayhew was in the glass beside the Corwin's door (M14). Once its walls are there, and before anybody
          // sees him close by, he stands clear of them
          let looks = 0; const clear = () => { const far = Math.hypot(player.pos.x - x, player.pos.z - z); if (looks >= 40 || far > 60 || far < 6 && looks) return; looks++;
            const q = street.open({ x, y, z }, (p) => !interiors?.inside(p.x, p.y + 0.1, p.z) && physics.ray(p.x, p.y + 1.8, p.z, 0, 1, 0, 60, player.collider) === null); if (q) { x = q.x; y = q.y; z = q.z; yaw = toHim(); c.teleport(x, y, z, yaw); } };
          tick = window.setInterval(() => { clear(); if (Math.hypot(player.pos.x - x, player.pos.z - z) < 12) yaw = toHim(); c.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: yaw, mode: 'walk' }); c.update(0.1); }, 100);
        }).catch((e) => { if ((e as Error)?.name !== 'AbortError') console.warn('[characters] cast', e); });
        // let go of, he walks off like a companion (Mayhew was gone from the Corwin's door with his last line still on the screen, M10)
        return Object.assign(() => { ac.abort(); clearInterval(tick); if (ch) waiting.delete(ch.object.position); if (ch) leaving.push({ ch, t: 0, down: cast?.down }); cast?.release(); }, { at: () => ({ x, y, z }) });
      },
    });
    // the objective before a scene gets it ready (UI prepareScene), so the cut has nothing left to load
    uiEvents.on('objective', () => { const a = missions?.active, n = a?.def.objectives[a.idx + 1]; if (a && n?.type === 'dialogue' && n.script) ui.prepareScene(a.def.id, n.id, n.script); });
    if (savedMission) missions.loaded(savedMission); // Continue can load the save before this exists
    loadReport.mark('missions');
  });
  if (!skipTitle) mode = 'photo';
  // title-screen camera: slow drift past the Flatiron at dusk
  const flat = world.manifest.heroes.find((h) => h.id === 'lm.flatiron') ?? { x: 0, z: 0 };
  let titleT = 0;
  let dimT = 0, dimNow = false;
  let simTold = false;
  // what the people in shops say (engine/ShopTalk.ts): heard lines are kept with the story, so in the save
  const barkFile = (n: string) => ((Object.values(import.meta.glob('/content/barks/{shops,service,passerby}.json', { eager: true, import: 'default' })) as { id: string; lines: Bark[] }[]).find((f) => f.id === `barks.${n}`)?.lines ?? []);
  let shopTalk: ShopTalk | null = null, shopTalkFor: unknown = null, shopT = 0, lookT = 0, look: Look = null, drove = -1e9, drivenHp = 1, streetLook = '';
  const looks = (): Look => {
    const g = gp?.g as unknown as { player?: { id: string }; policeSys?: { phase(id: string): string }; healthSys?: { state(id: string): { hp: number; max?: number; maxHp?: number } | undefined }; wardrobe?: { wearing(l: string): string }; reg?: { outfits: Map<string, { price: number }> } } | undefined;
    if (!g?.player) return null;
    const ph = g.policeSys?.phase(g.player.id), h = g.healthSys?.state(g.player.id);
    if (ph && ph !== 'none' && ph !== 'cooling') return 'wanted';
    if (h && h.hp < 0.55 * (h.maxHp ?? h.max ?? 100)) return 'bruised';
    if (performance.now() - drove < 120_000 && drivenHp < 0.7) return 'bad_driving';
    return (g.reg?.outfits.get(g.wardrobe?.wearing(party.activeId) ?? '')?.price ?? 0) >= 6000 ? 'sharp' : null;
  };
  /** Whoever the player is talking with is in the picture (oversight, 23 Dec: Bernard and Prentiss were heard and never seen). The lead turns to
   *  him and the camera comes round, gently, a little to one side so the lead is not in front of him; a hand on the camera, or walking, stops it. */
  const framed = { who: '', t: 0, k: 0, tight: 0, hid: 0, bad: [] as number[] }; let glance: { x: number; y: number; z: number; /** game seconds: a slow device got half a turn out of 2.5 s of the clock */ left: number } | null = null; // glance: something that has just begun, to turn him to
  /** On the telephone at the desk, or waiting there: nobody to turn to, and a pillar at his back put the lens in his neck. He stands to the desk,
   *  and the camera takes the side that has room. */
  const desk = { key: '', at: null as { x: number; y: number; z: number } | null };
  const atDesk = () => {
    const a = missions?.active, o = a?.def.objectives[a.idx], room = o && /\bdesk\b/i.test(o.text ?? '') && (o.type === 'wait' || (o.type === 'dialogue' && a!.busy)) ? missions!.roomWanted : null; if (!room) { desk.key = ''; return null; }
    const key = `${a!.def.id}#${a!.idx}`; if (desk.key !== key) { desk.key = key; desk.at = castStage.deskAt(room); }
    return desk.at && Math.hypot(desk.at.x - player.pos.x, desk.at.z - player.pos.z) < 4 ? desk.at : null;
  };
  const nearPoles = { x: 1e9, z: 1e9, list: [] as { x: number; z: number; r: number }[] };
  /** poles count too, though the lens may pass them: Tina stood behind the signal post for her whole scene (M17) */
  const aroundHim = (x: number, y: number, z: number, ax: number, ay: number, az: number, len: number) => {
    if (Math.hypot(player.pos.x - nearPoles.x, player.pos.z - nearPoles.z) > 2) Object.assign(nearPoles, { x: player.pos.x, z: player.pos.z, list: thingsOnSidewalk().filter((q) => Math.hypot(q.x - player.pos.x, q.z - player.pos.z) < 14) });
    const solid = physics.look(x, y, z, ax, ay, az, len, player.collider); // and a door leaf that stands open, which has no collider (Ma's dinner behind the kitchen door, M7)
    return firstPole(nearPoles.list, x, z, ax, az, interiors?.leafAt(x, y, z, ax, ay, az, solid ?? len) ?? solid, len);
  };
  /** A scene on a fixed telephone ("Answer the desk phone"): he steps up to it, takes the receiver, and has it at his ear until the scene is over. */
  type Caller = { act?(n: string): void; stopAct?(n: string): void; attachProp?(id: string | null, bone?: string, offset?: readonly number[], rot?: readonly number[]): unknown };
  const call = { key: '', at: null as { x: number; y: number; z: number } | null, t: 0, who: null as Caller | null };
  /** the telephone nearest to him in the rooms that are up, on his floor (interiors mark every one: 'payphone') */
  const phoneBy = (r: number) => {
    let best: { x: number; y: number; z: number } | null = null, bd = r;
    for (const L of (interiors as unknown as { live?: Map<string, { matrix: THREE.Matrix4; built: { markers?: { type: string; name?: string; x: number; y: number; z: number }[] } }> } | null)?.live?.values() ?? []) for (const m of L.built.markers ?? []) {
      if (!isTelephone(m)) continue; const v = new THREE.Vector3(m.x, m.y, m.z).applyMatrix4(L.matrix), d = Math.hypot(v.x - player.pos.x, v.z - player.pos.z); if (Math.abs(v.y - player.pos.y - 0.6) < 1.4 && d < bd) { bd = d; best = { x: v.x, y: v.y, z: v.z }; }
    }
    return best;
  };
  /** a payphone on the street, for somebody who stands on it (Nick's "phone booth, 36th & 7th", M20) */
  const boothBy = (r: number) => {
    if (insideWhere) return null; const q = (gp?.g as unknown as { phones?: { nearest(x: number, z: number, r: number): { x: number; z: number } | null } } | undefined)?.phones?.nearest(player.pos.x, player.pos.z, r) ?? null;
    return q ? { x: q.x, y: player.pos.y + 1.2, z: q.z } : null;
  };
  /** the givers who stand on the street (spawnCast) */
  const waiting = new Set<{ x: number; y: number; z: number }>();
  const onCall = (dt: number) => {
    const a = missions?.active, o = a?.def.objectives[a.idx], on = !!o && a!.busy && o.type === 'dialogue' && /\b(phone|call)\b/i.test(o.text ?? '') && onTheLine(missions!.scenePartner ? whereIs(missions!.scenePartner) : null, player.pos) && !driving?.driving && uiRef.ui?.state === 'play', key = on ? `${a!.def.id}#${a!.idx}` : '';
    if (key !== call.key) {
      if (call.who) { call.who.stopAct?.('phone'); call.who.attachProp?.(null, 'hand_r'); call.who = null; }
      call.key = key; call.t = 0; call.at = on ? phoneBy(6) ?? boothBy(6) : null; orbit.calling = !!call.at;
      if (call.at) { // up to it, on the side he comes from and can stand on: open floor at arm's length
        const q = call.at, from = Math.atan2(player.pos.x - q.x, player.pos.z - q.z); let to: { x: number; z: number } | null = null;
        for (const r of [0.6, 0.75, 0.95]) for (const k of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6]) {
          if (to) break; const x = q.x + Math.sin(from + k) * r, z = q.z + Math.cos(from + k) * r, down = physics.ray(x, player.pos.y + 1, z, 0, -1, 0, 1.6, player.collider), dx = x - player.pos.x, dz = z - player.pos.z, L = Math.hypot(dx, dz);
          if (down !== null && Math.abs(1 - down) < 0.12 && [0.25, -0.25].every((e) => { const g = physics.ray(x + e, player.pos.y + 1, z + e, 0, -1, 0, 1.6, player.collider); return g !== null && Math.abs(1 - g) < 0.12; }) && (L < 0.3 || physics.ray(player.pos.x, player.pos.y + 0.6, player.pos.z, dx / L, 0, dz / L, L, player.collider) === null)) to = { x, z };
        }
        if (to && Math.hypot(to.x - player.pos.x, to.z - player.pos.z) > 0.25) player.guideTo([to], 4);
      }
    }
    if (!call.at || call.who) return;
    if ((call.t += dt) > 0.3 && !player.guided || Math.hypot(call.at.x - player.pos.x, call.at.z - player.pos.z) < 2.2 /* a step away: it is in his hand from the first word, not from the second line (M22) */) { const w = body as unknown as Caller; call.who = w; w.act?.('phone'); w.attachProp?.('phone_handset', 'hand_r', RECEIVER.at, RECEIVER.turn); }
  };
  /** where somebody of the story stands, whoever has him: the stage, at the player's side, or the sim (a man who has just been caught) */
  const whereIs = (who: string): { x: number; y: number; z: number } | null => {
    const w = companions.find((c) => c.ch.object.name.startsWith(`character:${who}:`))?.ch.object.position ?? castStage.where(who); if (w) return w;
    const q = (gp?.g as unknown as { photoFind?(id: string): { pos: readonly number[] } | null } | undefined)?.photoFind?.(who)?.pos; return q ? { x: q[0], y: q[1], z: q[2] } : null;
  };
  const carTalked = { who: '', from: null as { x: number; y: number; z: number } | null, looks: false };
  /** the same from the car, standing: the camera shows who speaks */
  const frameFromCar = () => {
    if (carTalked.looks) { carTalked.looks = false; (body as unknown as { lookAt?(p: null): void }).lookAt?.(null); } // (set again below while the talk is on)
    const who = driving?.driving && uiRef.ui?.state === 'play' ? missions?.scenePartner ?? null : null, v = driving?.car?.v; if (!driving) return; if (!driving.driving) driving.lens(camera, 0, false); { const w = who && v ? whereIs(who) : null; driving.listens = !!w && Math.hypot(w.x - player.pos.x, w.z - player.pos.z) < 25; } if (!who || !v || v.speed > 1) { driving.talk = null; carTalked.who = ''; return; }
    const at = whereIs(who); if (!at || Math.hypot(at.x - player.pos.x, at.z - player.pos.z) > 25) { driving.talk = null; return; }
    if (carTalked.who !== who) { carTalked.who = who; carTalked.from = carTalk((x, y, z, ax, ay, az, len) => physics.ray(x, y, z, ax, ay, az, len), v.object.position, at); }
    // his own lines: his face at the wheel, turned to whom he speaks to
    const face = body as unknown as { jointWorld?(n: string): THREE.Vector3; lookAt?(p: THREE.Vector3 | null): void }; face.lookAt?.(new THREE.Vector3(at.x, at.y + 1.5, at.z)); carTalked.looks = true;
    const eye = missions?.speaker === party.activeId ? face.jointWorld?.('eye_l') : null, q = new THREE.Vector3(0, 0, -1).applyQuaternion(v.object.quaternion).setY(0).normalize();
    const me = eye ? driverTalk((x, y, z, ax, ay, az, len) => physics.ray(x, y, z, ax, ay, az, len, player.collider, v.body as RAPIER.RigidBody), eye, q, at) : null;
    driving.talk = me ? { from: me, to: { x: eye!.x, y: eye!.y - 1.42, z: eye!.z } } : carTalked.from ? { from: carTalked.from, to: { x: at.x, y: at.y, z: at.z } } : null;
  };
  /** whom he is to photograph, close enough for it: the camera steps aside, or the picture is of the lead's own back (M13: Brannock at Earl's stand, Ricky
   *  with Wurtz; both pictures counted as good and showed neither) */
  const toPhotograph = (): { x: number; y: number; z: number } | null => {
    const g = gp?.g as unknown as { photoReady?(): boolean } | undefined, a = missions?.active, o = a?.def.objectives[a.idx]; if (o?.type !== 'photo' || !g?.photoReady?.() || !/^(char|npc)\./.test(o.subject ?? '')) return null;
    const p = whereIs(o.subject!), q = o.with ? whereIs(o.with) : null; if (!p) return null; const at = q ? { x: (p.x + q.x) / 2, y: p.y, z: (p.z + q.z) / 2 } : p; return Math.hypot(at.x - player.pos.x, at.z - player.pos.z) < 22 ? at : null;
  };
  /** a talk on foot is cut like a film's: over the shoulder of who listens to the face of who speaks (engine/talkShot) */
  /** (ms) voices run by the real clock, and so do the cuts to them: on a slow machine the short last line was over before the picture had changed */
  let cutAt = performance.now();
  const edgeLook = createEdgeLook(), topView = createTopView();
  /** the people of the sweep (M8), from above; null: nobody */
  const sweptAt = () => { let n = 0, x = 0, z = 0; for (const q of (sim as unknown as { agentStates?: readonly { id: string; x: number; z: number }[] } | null)?.agentStates ?? []) if (/^sweep/.test(q.id)) { n++; x += q.x; z += q.z; } return n ? { x: x / n, y: heightAt(x / n, z / n) + 1, z: z / n } : null; };
  const fightCam = createFightCam();
  const cuts = createTalkCuts(), unseen = new Set<unknown>(); let unseenT = 0, /** s with his face to a wall; below 0: he has just turned */ walled = 0, /** s without a picture of him with the one he talks to */ lone = 0;
  const talkerFor = (who: string): Talker | null => who === '@lead' ? talkerOf(body, chair.at?.yaw) : who === '@ahead' ? { x: player.pos.x - Math.sin(player.heading) * 1.4, y: player.pos.y, z: player.pos.z - Math.cos(player.heading) * 1.4, head: 1.5 } : who === '@phone' ? (() => { const q = call.at ?? atDesk(); return q && { x: q.x, y: player.pos.y, z: q.z, head: 1.5, phone: true }; })() : castStage.talker(who) ?? (() => { const c = companions.find((q) => q.ch.object.name.startsWith(`character:${who}:`)); if (c) return talkerOf(c.ch); const p = whereIs(who); return p && { ...p, head: 1.6 }; })();
  const talkLight = createTalkLight(), speakerBody = (who: string) => (who === '@lead' ? body : castStage.bodies().find((b) => b.who === who)?.ch ?? companions.find((q) => q.ch.object.name.startsWith(`character:${who}:`))?.ch ?? null) as Parameters<typeof talkLight.update>[2];
  /** "Sit and eat with Mi-sook": he sits for that talk (staging's `lead_slot`), and stands again where he stood before it */
  const chair = { looks: false, look: new THREE.Vector3(), key: '', at: null as { x: number; y: number; z: number; yaw: number; seat: number } | null, from: null as { x: number; y: number; z: number } | null };
  // the people of the next film load while he walks to it, one after the other (oversight, 25 Dec: the real cure for black before a scene). Low keeps its own cutscene heads apart, for memory
  /** what somebody at his side says to the wrong way and to a stranger struck (engine/companionTalk) */
  let besideLeg = -1, besideIn = false; const besideTick = () => {
    if (!!insideWhere !== besideIn) { besideIn = !!insideWhere; if (besideIn) besideHim.stop(performance.now() / 1000); }
    const a = missions?.active, o = a?.def.objectives[a.idx], key = a && o ? `${a.def.id}#${o.id}` : '', E = COMPANIONS.lines?.[key], at = E?.speaker ? whereIs(E.speaker) : null, tgt = objective?.target; if (a && (a.leg ?? 0) !== besideLeg) { besideLeg = a.leg ?? 0; besideHim.turned(); }
    const far = at ? Math.hypot(at.x - player.pos.x, at.z - player.pos.z) : Infinity, s = besideHim.update(performance.now() / 1000, key, tgt ? Math.hypot(tgt.x - player.pos.x, tgt.z - player.pos.z) : null, { minutes: worldClock.minutes, far, quiet: far > 30 || !!a?.busy || !!missions?.speaking || !!gp?.g.inFight || uiRef.ui?.state !== 'play' || uiRef.ui.covered, chased: key === 'mission.the_address#o6b' && castStage.bodies().some((b) => /lonnie|crew/.test(b.who)) });
    if (s) void (missions as unknown as { host: { say(l: object, script: string): Promise<void> } }).host.say({ id: s.id, speaker: s.who, text: s.text, emotion: s.emotion }, 'companions').catch(() => undefined);
  };
  /** whom he walks with, and how far off: the walk's talk waits for him (MissionRuntime.together) */
  const walkApart = (m: number) => { const a = missions?.active, o = a?.def.objectives[a.idx] as { who?: string } | undefined, at = o?.who ? whereIs(o.who) : null; return !!insideWhere || !!gp?.g.inFight || (!!at && Math.hypot(at.x - player.pos.x, at.z - player.pos.z) > m); };
  const walkResume = async () => { const s = besideHim.resume(); if (s) await (missions as unknown as { host: { say(l: object, script: string): Promise<void> } }).host.say({ id: s.id, speaker: s.who, text: s.text, emotion: s.emotion }, 'companions').catch(() => undefined); };
  // "Press F to get out": the car stands where a step goes on on foot (a help card that nobody had ever asked for)
  /** the march of M28 as its steps want it (engine/marchGlue) */
  const marchGlue = createMarchGlue({ sim: () => simReady ? (sim as unknown as { march?: MarchSim }).march : undefined, place: (r) => { const q = missions?.where(r); return q ? { x: q.x, z: q.z } : null; }, who: (w) => whereIs(w), player: () => player.pos });
  const marchTick = (dt: number) => { const a = missions?.active, o = a?.def.objectives[a.idx]; marchGlue.update(dt, a && o ? `${a.def.id}#${o.id}` : '', o?.march);
    if (!simReady) return; /* (a loaded save asks for it before the streets are there) */ const M = (sim as unknown as { march?: { running: boolean; list: { p: Bearer & { alive: boolean }; row: number; col: number }[] } } | null)?.march, L = M?.running ? M.list.filter((q) => q.p.alive) : []; const two = L.filter((q) => q.row === 2 && (q.col === 2 || q.col === 4)).map((q) => bearer(q.p)); marchSigns.update(L.length ? held(L.map((q) => bearer(q.p)), two.length === 2 ? [two[0], two[1]] : null) : []); };
  const bearer = (q: Bearer): Bearer => ({ x: q.x, y: surfaceAt(q.x, q.z), z: q.z, yaw: q.yaw, carry: q.carry }), marchSigns = new MarchSigns(scene);
  const exitCard = () => { const T = gp?.g.teach as { need(v: string): void; did(v: string): void } | undefined, a = missions?.active, o = a?.def.objectives[a.idx], q = objective?.target; if (!T) return; if (!driving?.driving) { if (exitAsked) { exitAsked = false; T.did('exit'); } return; }
    if (driving.car && Math.abs(driving.car.v.speed) < 1 && o && q && !/^(drive|deliver|chase|race|evade|enter_vehicle|follow|escort)/.test(o.type) && Math.hypot(q.x - player.pos.x, q.z - player.pos.z) < 25) { exitAsked = true; T.need('exit'); } }; let exitAsked = false;
  // M8: three patrol cars on Eighth and the ten who walk to them, while she runs; the women's stools at Rita's are empty then (engine/sweep)
  /** when he got out of a car last */ let outAt = -1e9;
  let roofsAsked = -1e9;
  const m8At = () => { const a = missions?.active; return a?.def.id === 'mission.back_stairs' ? a.def.objectives[a.idx]?.id ?? '' : ''; }, sweeping = () => ['o4', 'o5'].includes(m8At()), swept = () => ['o5', 'o6'].includes(m8At());
  const M8_CARS = ['m08.car1', 'm08.car2', 'm08.car3'];
  const sweep = createSweep({ sim: sim as never, cars: () => { const c = { x: -881, z: -1306 }; /* Eighth & W 39th; the east curb, just uptown of it: seen from the street and from the roofs of W 39th */ if (!driving || Math.hypot(c.x - player.pos.x, c.z - player.pos.z) > 160) return null;
    const at = M8_CARS.map((id, i) => { if (!driving!.sceneCar(id, 'police', c.x + 11, c.z - 16 - i * 7.5, { model: 'bancroft_patrol', lights: ['beacon'] })) return null; const m = driving!.scenePose(id, 'driver'); return m ? { x: m.elements[12], z: m.elements[14] } : null; }).filter((q): q is { x: number; z: number } => !!q); return at.length ? at : null; }, carsGone: () => { for (const id of M8_CARS) driving?.sceneCarGone(id); } });
  let filmsFor = ''; const nextFilm = () => { const m = missions?.active, key = m ? `${m.def.id}#${m.idx}` : ''; if (key === filmsFor) return; filmsFor = key; if (!m || !chars || quality.name === 'low') return;
    void (async () => { for (const id of scenesAhead(SCENE_TRIGGERS, m.def.id, m.def.objectives, m.idx)) for (const c of await cutsceneCastIds(id)) { if (filmsFor !== key) return; if (c.startsWith('char.')) await chars!.preloadCine([c]).catch(() => undefined); } })(); };
  const sitLead = () => {
    const a = missions?.active, o = a?.def.objectives[a.idx], role = o && a!.busy && o.type === 'dialogue' && missions!.scenePartner && !driving?.driving && mode === 'onfoot' && uiRef.ui?.state !== 'cutscene' ? missions!.stagingNow?.lead_slot ?? (missions!.stagingNow?.people?.some((q) => /^bartender/.test(q.slot ?? '')) ? 'public_bar' : /^sit\b/i.test(o.text ?? '') && missions!.roomWanted ? interiors?.slots(missions!.roomWanted).find((q) => /_visitor$/.test(q.role))?.role /* "Sit down. Eat. Talk to Ma": he stood by the set place through the whole dinner (M7) */ : undefined) /* (with who keeps the bar he talks from a stool, not from among her bottles: M8, M11) */ : undefined, room = role ? missions!.roomWanted : null, key = role && room ? `${a!.def.id}#${a!.idx}` : meal.at ? 'meal' : '';
    const body3 = body as unknown as { setSeat?(m: THREE.Matrix4 | null, o?: { hip?: boolean; clip?: string }): void };
    if (key !== chair.key) {
      chair.key = key; if (chair.at) { body3.setSeat?.(null); const f = chair.from!; player.teleport(f.x, f.y, f.z, player.heading); }
      chair.at = key === 'meal' ? meal.at : key ? castStage.leadSeat(room!, role!, (q) => !sim || !([sim.peds, sim.occupants] as readonly (readonly { x: number; y: number; z: number }[])[]).some((l) => l.some((n) => Math.abs(n.y - q.y) < 1.4 && Math.hypot(n.x - q.x, n.z - q.z) < 0.45))) : null; chair.from = chair.at ? { x: player.pos.x, y: player.pos.y, z: player.pos.z } : null;
      if (chair.at) { const q = chair.at; body3.setSeat?.(new THREE.Matrix4().makeRotationY(q.yaw).setPosition(q.x, q.y + q.seat, q.z), { hip: true, clip: 'sit' }); }
    }
    // sitting, he can't turn to whom he talks with: his head does (he told the pot on the table about Carl's money, M7)
    { const by = missions?.speaker, to = missions?.listener, lead = party.activeId, w = !chair.at || key === 'meal' ? null : by && by !== lead ? by : to && /^(char|npc)\./.test(to) && to !== lead ? to : missions?.scenePartner ?? null, q = w ? talkerFor(w) : null;
      if (q) { (body as unknown as { lookAt?(p: THREE.Vector3 | null): void }).lookAt?.(chair.look.set(q.x, q.y + q.head, q.z)); chair.looks = true; } else if (chair.looks) { chair.looks = false; (body as unknown as { lookAt?(p: THREE.Vector3 | null): void }).lookAt?.(null); } }
    if (chair.at) player.teleport(chair.at.x, chair.at.y, chair.at.z, chair.at.yaw + Math.PI); // (a player's heading looks down -z, a seat's yaw down +z)
  };
  // sitting down to eat at a counter (engine/sitMeal; content/food.json `sit`): a free stool of a diner that is open, nothing else going on
  const OPEN_COUNTER = 'interior.perla_canton'; type Stool = { seat: MealSeat; shop: string; room: string; /** on the sidewalk, facing in */ out?: boolean } | null; const meal = new SitMeal(); let stool = null as Stool, mealAt = null as Stool, mealPlate = { x: 0, y: 0, z: 0, yaw: 0 }, mealRoll = 0, mealSide = 1; const mealFrom = { eye: new THREE.Vector3(), at: new THREE.Vector3(), fov: 50 };
  /** a point and a heading of the world in a room's own frame (food/RoomFood) */
  const inFrame = (room: string, x: number, y: number, z: number, yaw: number) => { const f = roomFrames.get(room); if (!f) return null; const dx = x - f.ox, dz = z - f.oz, sx = Math.sin(yaw), sz = Math.cos(yaw), u = sx * f.ux + sz * f.uz, n = sx * f.nx + sz * f.nz; return { x: dx * f.ux + dz * f.uz, y: y - f.oy, z: dx * f.nx + dz * f.nz, yaw: Math.atan2(-u, -n) }; };
  /** the lunch a mission waits for (M12: "Take a stool, Mercy's. Wait for 12:30"): coffee and pie, at the lead's own stool, gone in half a minute */
  const PIE = ['item.coffee', 'item.pie'] as const, lunchDue = () => { const a = missions?.active, o = a?.def.objectives[a.idx]; return !!a && !a.busy && o?.type === 'wait' && /\bstool\b/i.test(o.text ?? ''); }; let lunch = false, lunchDone = '', lunchPlate: FoodScene | null = null;
  const freeStool = (room: string, mk: readonly unknown[]): Stool => {
    if (!interiors || !gp) return null; const own = interiors.stools(room), set = interiors.slots(room).filter((s) => /_stool$/.test(s.role)); if (!own.length && !set.length) return null;
    const c = nearestCounter(mk as never, player.pos, 9), keyed = c?.shop && gp.g.reg.shops.get(c.shop)?.stock.some((q) => q.item === 'item.diner_meal') ? c.shop : null; if (keyed && !gp.g.shops.isOpen(keyed)) return null; const shop = keyed ?? `counter:${room}`; // (most lunch counters have no till of their own in shops.json: a plate costs the same there)
    if (lunchDue()) { const q = interiors.slots(room).find((w) => w.role === party.activeId.slice(5) && (w as { pose?: string }).pose === 'sit') as unknown as MealSeat | undefined; if (q) return Math.hypot(q.x - player.pos.x, q.z - player.pos.z) < 1.3 ? { seat: { x: q.x, y: q.y, z: q.z, yaw: q.yaw, seat: q.seat }, shop, room } : null; }
    const by = (s: { x: number; y: number; z: number }) => (p: { x: number; y: number; z: number }) => Math.abs(p.y - s.y) < 1.4 && Math.hypot(p.x - s.x, p.z - s.z) < 0.45;
    const s = stoolBy([...own, ...set] as never as (MealSeat & { pose?: string })[], player.pos, (q) => { const n = by(q), pl = plateAt(q as MealSeat), f = inFrame(room, pl.x, q.y, pl.z, q.yaw); return !!sim && ([sim.peds, sim.occupants] as readonly (readonly { x: number; y: number; z: number }[])[]).some((l) => l.some(n)) || castStage.bodies().some((b) => n(b.at)) || !!f && (FOOD_PLACES[room] ?? []).some((d) => Math.hypot(d.x - f.x, d.z - f.z) < 0.4); });
    return s ? { seat: { x: s.x, y: s.y, z: s.z, yaw: s.yaw, seat: s.seat }, shop, room, out: !interiors.inside(s.x, s.y + 0.5, s.z) } : null;
  };
  /** "You haven't touched your pie" (M11 o3): a whole slice before Tina in her booth, and Delphine's own in hers (M9 o4). Straight before the seat itself: measured by hand it
   *  stood on the small tables of the aisle */
  let pieOut = ''; const herPie = () => { const a = missions?.active, o = a?.def.objectives[a.idx]?.id ?? '', who = a?.def.id === 'mission.tax_day' && (o === 'o2' || o === 'o3') ? 'tina_mercado' : a?.def.id === 'mission.independence_day' && (o === 'o3' || o === 'o4') ? 'delphine_moore' : '';
    if (who === pieOut || !roomFood) return; const R = 'interior.royal_cafeteria', s = who ? interiors?.slots(R).find((q) => q.role === who) : undefined; if (who && !s) return; // (its room is not there yet)
    const at = s && inFrame(R, s.x + Math.sin(s.yaw) * 0.6, s.y, s.z + Math.cos(s.yaw) * 0.6, s.yaw); if (who && !at) return; pieOut = who; const c = at ? Math.cos(at.yaw) : 1, n = at ? Math.sin(at.yaw) : 0;
    roomFood.place(R, 'story', at ? [{ dish: 'pie', x: at.x, y: 0.75, z: at.z, yaw: at.yaw }, { dish: 'coffee', x: at.x + 0.23 * c, y: 0.75, z: at.z - 0.23 * n, yaw: at.yaw + 0.6 }] : null); };
  /** M7: Ma's roast on her table while he goes up and eats, the plates empty when he goes to look for Mayhew, and his under foil in both his hands: to the station house, where it
   *  stays on Kearney's desk. M12: the pie plate goes when she sits down beside him, a tuna for each comes (dlg.m12_calloway), and hers is untouched while Delphine looks on */
  const PLATE = 'plate_foil';
  const onTables = new Map<string, FoodScene>(), table = (key: string, s: FoodScene | null) => { const was = onTables.get(key) ?? null; if (was === s || !roomFood) return; if (was && (!s || s.room !== was.room || s.name !== was.name)) clear(roomFood, was); if (s) { serve(roomFood, s); onTables.set(key, s); } else onTables.delete(key); };
  let foil: ReturnType<RoomFood['hold']> | null = null, foilArms: unknown = null; const foilAt = new THREE.Matrix4(), foilTurn = new THREE.Quaternion(), foilPos = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
  const storyTables = () => {
    const a = missions?.active, id = a?.def.id, k = a?.idx ?? -1, o = a?.def.objectives[k]?.id ?? '', past = (step: string) => { const i = a!.def.objectives.findIndex((q) => q.id === step); return i >= 0 && k > i; }, yes = id === 'mission.yes', S = FOOD_SCENES;
    const down = yes && (past('o5') || (o === 'o5' && missions!.line === 'dlg.m07_kearney/l5')), has = yes && !down && (o === 'o4' || o === 'o5');
    table('ma', yes ? (o === 'o2' || o === 'o2b' || o === 'o3' ? S.m7.dinner : o === 'o4' ? S.m7.eaten : null) : null); table('desk', down ? S.m7.desk : null);
    table('mercy', id === 'mission.lunch_counter' ? (o === 'o1b' ? lunchPlate : o === 'o2' ? S.m12.tuna : o === 'o3' || o === 'o3b' || o === 'o4' ? S.m12.tunaHalf : null) : null);
    const free = has && mode === 'onfoot' && !driving?.driving && uiRef.ui?.state !== 'cutscene' && !gp?.g.inFight, hands = body as unknown as { act?(n: string): void; stopAct?(n: string): void; jointWorld?(n: string, out?: THREE.Vector3): THREE.Vector3 };
    if (free && !foil && roomFood) { foil = roomFood.hold(PLATE); foil.ready.catch(() => undefined); } if (!has && foil) { foil.dispose(); foil = null; }
    const arms = free ? body : null; if (arms !== foilArms) { (foilArms as typeof hands | null)?.stopAct?.('carry'); if (arms) hands.act?.('carry'); foilArms = arms; }
    if (!foil) return; if (free && camera.position.distanceTo(foilPos) < 0.7) { foilPos.set(player.pos.x, player.pos.y + 1, player.pos.z); foil.at(null); return; } /* (the lens is at his back and he is not drawn: a plate alone in the air) */ const l = free ? hands.jointWorld?.('middle_01_l') : null, r = free ? hands.jointWorld?.('middle_01_r') : null; if (!l || !r) { foil.at(null); return; }
    // between his knuckles (24 cm apart), the rim on his fingers, level
    const yaw = player.heading + Math.PI; foilPos.addVectors(l, r).multiplyScalar(0.5); foilPos.x += Math.sin(yaw) * 0.03; foilPos.z += Math.cos(yaw) * 0.03; foilPos.y += 0.01; foil.at(foilAt.compose(foilPos, foilTurn.setFromAxisAngle(UP, yaw), ONE)); };
  /** M8 o6: what the six left standing at Rita's bar when they were walked out, a glass before each stool */
  let glassesOut = false; const leftGlasses = () => { const on = swept(); if (on === glassesOut || !roomFood) return; const R = 'interior.arden_lobby', S = on ? (interiors?.slots(R) ?? []).filter((q) => q.role === 'public_bar').slice(0, 6) : []; if (on && !S.length) return; glassesOut = on;
    roomFood.place(R, 'sweep', on ? S.flatMap((q, i) => { const f = inFrame(R, q.x + Math.sin(q.yaw) * 0.42 + Math.cos(q.yaw) * 0.1 * (i % 2 ? 1 : -1), q.y, q.z + Math.cos(q.yaw) * 0.42 - Math.sin(q.yaw) * 0.1 * (i % 2 ? 1 : -1), q.yaw); return f ? [{ dish: i % 3 === 1 ? 'beer_short' : 'highball', x: f.x, y: 1.05, z: f.z, yaw: f.yaw + Math.PI }] : []; }) : null); };
  /** his pie a hand's breadth further in than food lays it: over his shoulder the mustard and the ketchup stood before it */
  const LUNCH = [FOOD_SCENES.m12.served, FOOD_SCENES.m12.half, FOOD_SCENES.m12.done].map((f): FoodScene => ({ ...f, places: f.places.map((q) => (q.z < 8.4 ? { ...q, x: q.x - 0.14 } : q)) }));
  const dishes = (n: 0 | 1 | 2 | null) => { if (lunch) { lunchPlate = n === null ? null : LUNCH[n]; return; } if (!mealAt || !roomFood) return; const p = inFrame(mealAt.room, mealPlate.x, mealPlate.y, mealPlate.z, mealPlate.yaw); if (!p) return;
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw), off = (a: number, b: number) => ({ x: p.x + a * c + b * s, y: p.y, z: p.z - a * s + b * c }); // (a to the eater's right, b toward him)
    roomFood.place(mealAt.room, 'meal', n === null ? null : [{ dish: (['eggs', 'eggs_half', 'eggs_end'] as const)[n], x: p.x, y: p.y, z: p.z, yaw: p.yaw }, { dish: 'setting', ...off(0, 0.03), yaw: p.yaw }, { dish: 'coffee', ...off(0.23, -0.12), yaw: p.yaw + 0.5 }]); };
  const sitDown = () => {
    const s = stool; if (!s || !gp) return; lunch = lunchDue(); const costs = gp.g.mealPrice(s.shop, lunch ? PIE : undefined); if (costs !== null && gp.g.inv.ensure(party.activeId).money < costs) { uiEvents.emit('notify', { kind: 'toast', text: `${lunch ? 'Coffee and pie' : 'A plate'} is $${(costs / 100).toFixed(2)}. ${refusal('no_money')}` }); return; } dishes(null); mealAt = s; const pl = plateAt(s.seat), down = physics.ray(pl.x, s.seat.y + 1.7, pl.z, 0, -1, 0, 1.2, player.collider); const top = down === null ? 1 : 1.7 - down, mark = interiors!.markers(s.room).filter((m) => /^perla_plate|_plate$/.test(m.name ?? '') && Math.hypot(m.x - pl.x, m.z - pl.z) < 0.4)[0]; mealPlate = { x: mark?.x ?? pl.x, y: mark?.y ?? s.seat.y + (Math.abs(top - 1) < 0.08 ? 1 : top), z: mark?.z ?? pl.z, yaw: s.seat.yaw }; // (a lunch counter's top is drawn at 1 m; its solid block ends 4 cm lower, and so did the plate)
    const F = (FOOD_FILE as { sit?: { biz?: string; lines?: string[] } } | undefined)?.sit, biz = SHOPS_JSON.find((q) => q.id === s.shop)?.biz ?? ''; mealRoll = Math.random();
    const own = F?.biz === biz ? cookLine(F?.lines ?? [], { roll: mealRoll, clouds: worldClock.weather === 'overcast', rain: worldClock.weather === 'rain' }) : null; meal.sit(s.seat, (biz ? gp.g.greetedAt(biz) : null) ?? own, lunch ? 4 : 1);
    mealFrom.eye.copy(director.gameplay.position); director.gameplay.getWorldDirection(mealFrom.at).multiplyScalar(3).add(mealFrom.eye); mealFrom.fov = (director.gameplay as THREE.PerspectiveCamera).fov;
    const near = (e: { x: number; y: number; z: number }) => !!sim && ([sim.peds, sim.occupants] as readonly (readonly { x: number; y: number; z: number }[])[]).some((l) => l.some((p) => Math.abs(p.y - s.seat.y) < 1.4 && Math.hypot(p.x - e.x, p.z - e.z) < 0.5)); // (whoever sits on that side is not to fill the picture)
    const open = [1, -1].map((k) => mealShot(s.seat, (a, b, L) => aroundHim(a.x, a.y, a.z, b.x, b.y, b.z, L) ?? L, k)).map((q) => q.open - (near(q.eye) ? 1 : 0)); mealSide = open[1] > open[0] + 0.1 ? -1 : 1;
  };
  /** the wait at the counter, for the mission: how far he is with it */
  const atTable = (): 'free' | 'eats' | 'done' | null => {
    const a = missions?.active, key = a ? `${a.def.id}#${a.idx}` : ''; if (meal.at && !(lunch && meal.done)) return 'eats'; if (lunch && meal.served) lunchDone = key; /* (up before the last bite is done too) */ if (lunchDone === key) return 'done';
    const R = missions?.roomWanted ?? null; return R && interiors?.slots(R).some((q) => q.role === party.activeId.slice(5)) ? 'free' : null; };
  const eatTick = (dt: number) => {
    if (lunch && !meal.at && !lunchDue()) { lunch = false; lunchDone = ''; lunchPlate = null; }
    // his plate is empty and she sits beside him: she begins, he need not get up for it
    if (meal.at && lunch && meal.done && !lunchDue() && missions?.wantsMark?.key) missions.talkNow();
    if (!meal.at) return; const mv = Math.hypot(input.move.x, input.move.y) > 0.3 || input.pressed('jump') || input.pressed('use') || input.pressed('crouch');
    // the talk over the empty plate is a film: he keeps his stool and the picture its place until it is over (for a moment the lens stood behind the wall, the house without its front: M12)
    const A = missions?.active, talks = lunch && meal.done && !!A && `${A.def.id}#${A.idx - 1}` === lunchDone && A.def.objectives[A.idx]?.type === 'dialogue'; if (talks && (A.busy || uiRef.ui?.state === 'cutscene')) return;
    const rush = !!driving?.driving || mode !== 'onfoot' || uiRef.ui?.state === 'cutscene' || !!missions?.active?.busy || !!gp?.g.inFight || (!insideWhere && !mealAt?.out);
    for (const e of meal.update(dt, mv, () => !!gp?.g.counterMeal(mealAt!.shop, lunch ? PIE : undefined), rush)) {
      if (e.kind === 'plate') dishes(0); else if (e.kind === 'stage') dishes(e.n); else if (e.kind === 'bite') gp?.g.mealBite(e.share, lunch ? PIE : undefined);
      else if (e.kind === 'line') { const A = audioGlue?.audio as unknown as { say?(sp: string, t: string, at: [number, number, number], o: { subtitle?: boolean }): Promise<void> } | undefined, q = mealPlate; void A?.say?.(`${mealAt!.shop}.keeper`, e.text, [q.x + Math.sin(q.yaw), q.y + 0.6, q.z + Math.cos(q.yaw)], { subtitle: true })?.catch(() => undefined); }
      else { orbit.shot = null; orbit.snap(player.pos, player.heading); } // (the plate stays where he left it, until he sits down again or the room goes)
    }
    if (!meal.at) return;
    // (he sits quietly: 'eat' was made for a frank on the walk and folded him over his plate; movement is asked for a fork and a cup)
    if (orbit.sinceLooked < 4 && meal.t > MEAL.settle) { orbit.shot = null; return; } // he looks about: the camera is his
    const s = (mealAt?.out ? mealShotOut : mealShot)(meal.at, (a, b, L) => aroundHim(a.x, a.y, a.z, b.x, b.y, b.z, L) ?? L, mealSide), k0 = Math.min(1, meal.t / MEAL.settle), k = k0 * k0 * (3 - 2 * k0), mix = (a: number, b: number) => a + (b - a) * k;
    orbit.shot = { eye: { x: mix(mealFrom.eye.x, s.eye.x), y: mix(mealFrom.eye.y, s.eye.y), z: mix(mealFrom.eye.z, s.eye.z) }, at: { x: mix(mealFrom.at.x, s.at.x), y: mix(mealFrom.at.y, s.at.y), z: mix(mealFrom.at.z, s.at.z) }, fov: mix(mealFrom.fov, s.fov) };
  };
  (debug as Record<string, unknown>).meal = (to?: number) => (to && meal.at ? (meal.t = to) : 0, { at: meal.at, t: meal.t, served: meal.served, stool, plate: mealPlate });
  /** whoever speaks sits in a booth: what is round him is one solid block, and the lens looks in at his window all the same (the token clerk, M23) */
  const throughWindow = (by: string | null) => {
    const at = by && by !== '@lead' ? castStage.where(by) : null; if (!at || !castStage.inBooth(at)) return aroundHim;
    return (x: number, y: number, z: number, ax: number, ay: number, az: number, len: number) => { const d = aroundHim(x, y, z, ax, ay, az, len); return d !== null && Math.hypot(x + ax * d - at.x, z + az * d - at.z) < 1.5 && Math.hypot(x - at.x, z - at.z) > 1.5 ? null : d; };
  };
  /** toe to toe between two coat racks no lens has room for either face (M14, Yiannis after the stick-up: the camera stood in his head): the lead takes a step back, once a talk */
  let watchT = 0, steppedBack = '', steppedAt = 0;
  const roomToTalk = (who: string) => {
    const a = missions?.active, key = a ? `${a.def.id}#${a.idx}` : '', q = whereIs(who), P = player.pos; if (!q || (steppedBack === key && performance.now() - steppedAt < 20_000) || chair.at || player.guided || Math.hypot(q.x - P.x, q.z - P.z) > 1.2) return; steppedBack = key; steppedAt = performance.now();
    const from = Math.atan2(P.x - q.x, P.z - q.z), others = castStage.bodies().filter((b) => b.who !== who);
    for (const m of [1.65, 1.5]) for (const k of [0, 0.3, -0.3, 0.6, -0.6, 1, -1]) {
      const x = q.x + Math.sin(from + k) * m, z = q.z + Math.cos(from + k) * m, dx = x - P.x, dz = z - P.z, L = Math.hypot(dx, dz) || 1, ox = (-dz / L) * 0.22, oz = (dx / L) * 0.22;
      const down = physics.ray(x, P.y + 1, z, 0, -1, 0, 1.6, player.collider); if (down === null || Math.abs(1 - down) > 0.12 || others.some((b) => Math.abs(b.at.y - P.y) < 1.5 && Math.hypot(b.at.x - x, b.at.z - z) < 0.6)) continue;
      if ([1, -1].every((e) => [0.4, 1.1].every((h) => physics.ray(P.x + ox * e, P.y + h, P.z + oz * e, dx / L, 0, dz / L, L + 0.3, player.collider) === null))) { player.guideTo([{ x, z }], 2.5); return; }
    }
  };
  /** which way somebody faces who belongs to the street (followed here, or caught: Teddy in M9's ambush), as bodies count it */
  const pedYaw = (at: { x: number; y: number; z: number }) => { let best: number | undefined, bd = 0.6; if (sim) for (const p of sim.peds) { const d = Math.hypot(p.x - at.x, p.z - at.z); if (d < bd && Math.abs(p.y - at.y) < 1.5) { bd = d; best = p.yaw + Math.PI; } } return best; };
  /** alone with his voice and his nose to a wall: a step round to where the room is, so that he can be looked in the face (Nick on Lisle's call, M22; Teddy at the dock, M18) */
  const toTheRoom = () => {
    const P = player.pos; let best = 0, bd = 0;
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, x = Math.sin(a), z = Math.cos(a), d = Math.min(...[0.5, 1.5].map((h) => physics.ray(P.x, P.y + h, P.z, x, 0, z, 4, player.collider) ?? 4)); if (d < 2.4) continue;
      const down = physics.ray(P.x + x * 0.6, P.y + 1, P.z + z * 0.6, 0, -1, 0, 1.6, player.collider); if (down === null || Math.abs(1 - down) > 0.12) continue;
      const turn = Math.abs(Math.atan2(Math.sin(a - player.heading - Math.PI), Math.cos(a - player.heading - Math.PI))), v = d - turn * 0.3; if (v > bd) { bd = v; best = a; } }
    if (bd) player.guideTo([{ x: P.x + Math.sin(best) * 0.6, z: P.z + Math.cos(best) * 0.6 }], 2);
  };
  const cutTalk = (dt: number) => {
    const lead = party.activeId, /* a voice on the telephone is nobody in the room (Carmen, M2: she kept the shot of his face away) */ at = missions?.scenePartner ? whereIs(missions.scenePartner) : null, /* (nor is he whose body stands somewhere else in the city while he calls: Lisle, M22) */ partner = at && Math.hypot(at.x - player.pos.x, at.z - player.pos.z) < 30 && Math.abs(at.y - player.pos.y) < 6 ? missions!.scenePartner : null, o = missions?.active?.def.objectives[missions.active.idx], /* alone on a telephone: his own face, all through the call (in M2 the desk phone was a picture of the desk) */ phone = !partner && !!missions?.active?.busy && !!missions.speaker && !!(call.at ?? atDesk()), /* nobody with him: he thinks aloud (M21, Teddy at the copier), stands at the thing the step is about (M27, Delphine at Wurtz's locker) or hears a voice from streets away (M26) or on a line with no telephone of ours at hand (M22, Lisle calls the office): his face, not his back */ solo = !phone && !partner && !call.at && !!missions?.active?.busy && o?.type === 'dialogue' && !!lead && !!missions.speaker && (!!o.beside || (!o.voice && (missions.speaker === lead ? !(glance && glance.left > 0) /* (unless it is about somebody he is looking at: M12) */ : !castStage.talker(missions.speaker) || /\b(phone|call|radio)\b/i.test(o.text ?? '')))), on = (phone || solo || (!!partner && !call.at && !o?.voice)) && !driving?.driving && uiRef.ui?.state === 'play' && mode === 'onfoot' && (Math.hypot(player.vel.x, player.vel.z) <= 0.6 || player.guided /* the game walks him to them, not his own hands: no first line without a cut (M18, Nick out of the dock door) */), me = (w: string | null | undefined) => (w && w === lead ? '@lead' : w ?? null);
    castStage.talk((on || (!!missions?.scenePartner && !!driving?.driving && uiRef.ui?.state === 'play')) && missions!.speaker && lead ? { by: missions!.speaker, to: missions!.listener === 'player' ? lead : missions!.listener, lead } : null);
    if (!on) { cuts.off(); orbit.shot = null; unseen.clear(); lone = 0; walled = Math.min(0, walled + dt); return; }
    if ((phone || solo) && player.guided) return; /* a voice from a telephone or a radio (M26: Delphine, streets away): his face who hears it */ const heard = (w: string | null) => { if (!w || w === '@lead' || castStage.talker(w)) return false; const q = whereIs(w); return !q || Math.hypot(q.x - player.pos.x, q.z - player.pos.z) > 25; };
    const said0 = me(missions!.speaker) ?? (cuts.who || null), by = phone || solo || heard(said0) ? '@lead' : said0, said = missions!.listener, there = said && said !== 'self' ? me(said) : null, to = phone ? '@phone' : (solo && !!o?.beside) || (by === '@lead' && (heard(said0) || heard(partner))) ? '@before' : solo || (by === '@lead' && lone > 0.5) ? '@ahead' : there && there !== by && (there === '@lead' || castStage.talker(there)) ? there : by === '@lead' ? partner : '@lead', about: unknown[] = [];
    const near = (q: { x: number; y: number; z: number }) => Math.abs(q.y - player.pos.y) < 2 && Math.hypot(q.x - player.pos.x, q.z - player.pos.z) < 9;
    const people = () => { about.length = 0; const out: { x: number; y: number; z: number; id: number; head?: number }[] = []; if (sim) for (const list of [sim.peds, sim.occupants] as readonly (readonly { x: number; y: number; z: number }[])[]) for (const p of list) if (near(p) && !castStage.takes(p.x, p.y, p.z)) { out.push({ x: p.x, y: p.y, z: p.z, id: about.length }); about.push(p); }
      let k = -1; for (const b of castStage.bodies()) if (b.who !== by && b.who !== to && near(b.at)) out.push({ x: b.at.x, y: b.at.y, z: b.at.z, id: k--, head: eyesOver(b.ch) }); for (const c of companions) { const n = c.ch.object.name; if (!(by && n.startsWith(`character:${by}:`)) && !(to && n.startsWith(`character:${to}:`))) { const q = c.ch.object.position; out.push({ x: q.x, y: q.y, z: q.z, id: k--, head: eyesOver(c.ch) }); } } return out; };
    const s0 = by && by !== '@lead' ? talkerFor(by) : null, l0 = s0 && to ? talkerFor(to) : null, away = s0 && l0 ? ahead({ ...s0, yaw: s0.yaw ?? castStage.bodies().find((b) => b.who === by)?.ch.object.rotation.y ?? pedYaw(s0) }, l0) : null;
    const was = cuts.shot, now = cuts.update(Math.max(dt, Math.min(2, (performance.now() - cutAt) / 1000)), orbit.sinceLooked, by, away ? '@ahead' : to, (w) => (w === '@ahead' && away ? away : w === '@before' ? before({ ...talkerOf(body), yaw: player.heading + Math.PI }) : talkerFor(w)), throughWindow(by), people); orbit.shot = now;
    // he watches somebody from afar and thinks aloud: his face, then what he sees, through his eyes (M18: "It's Nick Varelas, holding out an envelope", and there was only Delphine)
    const wt = missions!.stagingNow?.watch && missions!.listener === 'self' && by === '@lead' ? castStage.bodies().filter((b) => b.ch.object.visible && Math.hypot(b.at.x - player.pos.x, b.at.z - player.pos.z) < 25 && Math.abs(b.at.y - player.pos.y) < 2.5) : [];
    watchT = wt.length ? watchT + (performance.now() - cutAt) / 1000 : 0;
    if (wt.length && watchT > 3.4 && watchT < 8 && orbit.sinceLooked > 0.4) { const m = { x: 0, y: 0, z: 0 }; for (const b of wt) { m.x += b.at.x / wt.length; m.y += b.at.y / wt.length; m.z += b.at.z / wt.length; } const dx = m.x - player.pos.x, dz = m.z - player.pos.z, L = Math.hypot(dx, dz) || 1; orbit.shot = { eye: { x: player.pos.x + dx / L * 0.35, y: player.pos.y + 1.62, z: player.pos.z + dz / L * 0.35 }, at: { x: m.x, y: m.y + 1.05, z: m.z }, fov: Math.max(12, Math.min(34, 2 * Math.atan(1.5 / L) * 180 / Math.PI)) } as never; }
    // no picture of him and the other together (Brannock five metres behind his back, M18): then his face alone, as when he is by himself
    if (by !== '@lead') lone = 0; else if (!now && !phone && to !== '@ahead' && to !== '@before' && orbit.sinceLooked > 1) { lone += (performance.now() - cutAt) / 1000; if (lone > 0.5) cuts.off(); }
    if (now || phone || to !== '@ahead') walled = Math.min(0, walled); else if (orbit.sinceLooked > 1 && (walled += (performance.now() - cutAt) / 1000) > 0.4) { walled = -8; toTheRoom(); }
    cutAt = performance.now(); if (!now) { unseen.clear(); if (!phone && cuts.who && partner) roomToTalk(partner); return; } if (now !== was) { unseen.clear(); unseenT = 0; }
    if ((unseenT -= dt) <= 0) { unseenT = 0.2; const s = by ? talkerFor(by) : null, l1 = to && (to === '@lead' || to[0] !== '@') ? talkerFor(to) : null; /* a passer-by who waits for the light at Earl's elbow stood in every picture of the talk (M13) */ if (s) for (const p of people()) if (p.id >= 0 && (inTheWay(p, now.eye, s, 0.42) || Math.hypot(p.x - now.eye.x, p.z - now.eye.z) < 0.6 || ((sim!.peds as readonly unknown[]).includes(about[p.id]) && (Math.hypot(p.x - s.x, p.z - s.z) < 0.85 || (l1 && Math.hypot(p.x - l1.x, p.z - l1.z) < 0.85))))) unseen.add(about[p.id]); } // who walks through the picture
  };
  (debug as Record<string, unknown>).talkCut = () => ({ speaker: missions?.speaker ?? null, listener: missions?.listener ?? null, partner: missions?.scenePartner ?? null, on: cuts.who, shot: !!orbit.shot, looked: orbit.sinceLooked });
  /** on a ladder in a narrow shaft the lens has no room behind him (it stood in the bricks): from beside his feet, up at him and the way he climbs */
  const climbShot = () => {
    const p = player.renderPos(physics.alpha), nx = Math.sin(player.heading), nz = Math.cos(player.heading), clear = (y: number, dx: number, dz: number, m: number) => physics.ray(p.x, p.y + y, p.z, dx, 0, dz, m, player.collider) ?? m;
    const side = clear(0.6, nz, -nx, 1.2) >= clear(0.6, -nz, nx, 1.2) ? 1 : -1, back = Math.min(0.85, clear(0.6, nx, nz, 1.2) - 0.2), off = Math.min(0.75, clear(0.6, nz * side, -nx * side, 1.2) - 0.2);
    return { eye: { x: p.x + nx * back + nz * side * off, y: p.y + 0.35, z: p.z + nz * back - nx * side * off }, at: { x: p.x, y: p.y + 1.55, z: p.z }, fov: 72 };
  };
  /** she speaks to herself about somebody she is about to photograph: her eyes, and the view, go to him ("There's my new collector" over an empty wall, M12) */
  let regarded = ''; const regard = () => { const a = missions?.active, o = a?.def.objectives[a.idx], n = a?.def.objectives[a.idx + 1]; if (!a?.busy || o?.type !== 'dialogue' || n?.type !== 'photo' || !n.subject || missions!.scenePartner || mode !== 'onfoot') return;
    const key = `${a.def.id}#${a.idx}`, q = key === regarded ? null : whereIs(n.with ?? n.subject) ?? whereIs(n.subject); if (!q || Math.hypot(q.x - player.pos.x, q.z - player.pos.z) > 25) return; regarded = key; glance = { x: q.x, y: q.y, z: q.z, left: 14 }; };
  const frameSpeaker = (dt: number) => {
    regard();
    onCall(dt); sitLead(); frameFromCar(); cutTalk(dt); eatTick(dt); if (ladders.climbing) { /* in a shaft there is no room behind him for the lens */ if (physics.ray(player.pos.x, player.pos.y + 1.2, player.pos.z, Math.sin(player.heading), 0, Math.cos(player.heading), 1.7, player.collider) !== null) orbit.shot = climbShot(); return; }
    { const A = missions?.active, top = A?.roofs && (A.hops ?? 0) === 2 ? `${A.def.id}#${A.idx}` : null, v = mode === 'onfoot' && uiRef.ui?.state === 'play' ? topView.update(dt, orbit.sinceLooked, top, top ? sweptAt() : null, player.renderPos(physics.alpha)) : null; if (v) { const h = { x: player.pos.x, y: player.pos.y + 1.6, z: player.pos.z }, dx = v.eye.x - h.x, dy = v.eye.y - h.y, dz = v.eye.z - h.z, L = Math.hypot(dx, dy, dz); if (physics.ray(h.x, h.y, h.z, dx / L, dy / L, dz / L, L + 0.2, player.collider) === null) { orbit.shot = v; return; } } }
    const who = missions?.scenePartner, seen = who ? null : glance && (glance.left -= dt) > 0 ? glance : call.at ?? atDesk() ?? toPhotograph(); orbit.talking = false; if ((!who && !seen) || driving?.driving || uiRef.ui?.state !== 'play' || mode !== 'onfoot' || Math.hypot(player.vel.x, player.vel.z) > 0.6) return;
    const at = seen ?? whereIs(who!); if (!at) return;
    const dx = at.x - player.pos.x, dz = at.z - player.pos.z, L = Math.hypot(dx, dz); if (L < (at === call.at ? 0.2 : 0.5) || L > 25 || Math.abs(at.y - player.pos.y) > 3) return;
    const to = Math.atan2(-dx, -dz), turn = (from: number, want: number, rate: number) => { const d = Math.atan2(Math.sin(want - from), Math.cos(want - from)); return from + Math.max(-rate * dt, Math.min(rate * dt, d * Math.min(1, dt * 4))); };
    orbit.talking = L < (insideWhere ? 12 : 7); // (a talk in the street begins from 6.5 m)
    // (in a room across it too: Dwayne spoke from six metres off, and Teddy was a head behind a bolt of cloth)
    if (!chair.at) player.heading = turn(player.heading, to, 3); // (it stood behind that comment, on its line, and nobody turned to whom he talked with)
    // whoever speaks is straight behind the lead's back: round to him at once, not when the player has let go of the camera for two seconds (M13: Ricky's
    // whole first line came out of Delphine's coat)
    const covered = L > 1.5 && Math.abs(Math.atan2(Math.sin(to - orbit.yaw), Math.cos(to - orbit.yaw))) < 0.16;
    if (orbit.sinceLooked < (covered || at === call.at || at === desk.at && missions?.active?.def.objectives[missions.active.idx]?.type === 'wait' ? 0.4 : 2)) return; // (the wait at the desk is over in two seconds)
    // far enough round that a man at arm's length stands beside him in the picture and not behind him; on the side, and as far round, as there is
    // room for the lens (against the lobby wall it showed the sofa next to her)
    if (framed.who !== (who ?? 'glance')) { framed.bad.length = 0; framed.tight = framed.hid = 0; }
    // there, and the lens is still jammed (a pillar, a door the ray missed): that side is no good, the next one
    framed.tight = orbit.debug.arm < 1.3 && Math.abs(Math.atan2(Math.sin(to + framed.k - orbit.yaw), Math.cos(to + framed.k - orbit.yaw))) < 0.2 ? framed.tight + dt : 0;
    // there, and from where the lens really stands (a wall may have pushed it to his other shoulder) the lead covers the man: no good either (Bernard at
    // his table behind Teddy's hip, M21)
    if (!who || Math.abs(Math.atan2(Math.sin(to + framed.k - orbit.yaw), Math.cos(to + framed.k - orbit.yaw))) > 0.2) framed.hid = 0; else framed.hid = hides(camera.position, player.pos, at) ? framed.hid + dt : 0;
    if (framed.hid > 0.8 && framed.bad.length < 5) { framed.bad.push(framed.k); framed.hid = 0; framed.t = 0; }
    if (framed.tight > 0.6 && framed.bad.length < 5) { framed.bad.push(framed.k); framed.tight = 0; framed.t = 0; }
    if (framed.who !== (who ?? 'glance') || (framed.t -= dt) <= 0) {
      const best = at === call.at ? phoneSide(aroundHim, player.pos, at).k : frameSide(aroundHim, player.pos, at, orbit.yaw, framed.bad, orbit.shoulder).k;
      Object.assign(framed, { who: who ?? 'glance', t: framed.bad.length ? 1e9 : 2, k: best });
    }
    const off = Math.atan2(Math.sin(to + framed.k - orbit.yaw), Math.cos(to + framed.k - orbit.yaw)); if (Math.abs(off) > 0.05) orbit.yaw = turn(orbit.yaw, to + framed.k, 1.8); // (stopped 0.12 short, half of the turn was missing)
  };
  /** what he delivers is in his hands, and the man he follows with a rack pushes it (engine/Burden.ts) */
  /** rooms nobody walks into from the street */
  const PRIVATE_ROOM = new Set(['home', 'loft', 'office', 'tenement', 'rooftop', 'shaft', 'precinct']), roomKinds = new Map(((ROOMS_FILE as { interiors: { id: string; kind?: string }[] } | undefined)?.interiors ?? []).map((q) => [q.id, q.kind ?? '']));
  let burden: ReturnType<typeof createBurden> | null = null, loadingShown = false; /** a gun in his hand */ const clubGun = (w: string | null) => !!w && !/fists/.test(w) && !clubOf(w);
  const carryLoad = (dt: number) => {
    const a = missions?.active, L = a ? loadAt(a.def.objectives as never, a.idx) : { lead: null, other: null }, out = !!a && !insideWhere && mode === 'onfoot' && (uiRef.ui?.state === 'play' || uiRef.ui?.state === 'paused') && !driving?.driving;
    const has = gp?.g.storyLoad(out && L.lead ? (L.lead === 'rack' ? 'crate' : 'bag') : null) ?? false; if (!burden && !L.lead) return;
    burden ??= createBurden({ scene, rack: (v) => rackMesh(quality.name as never, v), ray: aroundHim, ground: surfaceAt, pushing: (ped) => { if (crowd) (crowd as unknown as { pusher: number | null }).pusher = ped; } });
    const id = L.other && out ? (sim as unknown as { agentStates?: readonly { agentId: number }[] } | null)?.agentStates?.[0]?.agentId ?? null : null, q = id === null ? undefined : sim?.peds.find((w) => w.id === id);
    burden.update(dt, L.lead, has ? { x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.heading + Math.PI, body: body as never } : null, q ? { ped: q.id, x: q.x, y: q.y, z: q.z, yaw: q.yaw + Math.PI } : null);
  };
  const roomTalk = new RoomTalk((ROOM_TALK ?? {}) as never); let roomVoice: { stop(): void } | null = null;
  /** ms: the last moment a fight was on. The people in a room have nothing to say about cruises for half a minute after it (sim) */
  let foughtAt = -1e9; const calm = () => performance.now() - foughtAt > 30_000;
  const overhear = (script: string, at: [number, number, number], radius: number) => (audioGlue?.audio as unknown as { dialogue?: { overhear?: Overhear } } | undefined)?.dialogue?.overhear?.({ script, at, radius, falloff: 'soft' }) ?? null;
  const afterTalk = new AfterTalk((AFTER_TALK ?? {}) as never); let afterBound: unknown = null;
  const KNOWN_IN = new Map(((FOOD_FILE as { regulars?: { places?: { biz: string }[] } } | undefined)?.regulars?.places ?? []).map((p) => [p.biz.replace(/^biz\./, 'interior.'), p.biz])); let knownRoom = '', knownLine: string | null = null;
  const talkShop = (dt: number) => {
    if (gp?.g.inFight) foughtAt = performance.now();
    if (sim && simReady && afterBound !== sim) { afterBound = sim; (sim as unknown as { on(k: string, f: (e: { act: string; cause: string; x: number; z: number }) => void): void }).on('pedReacts', (e) => { if (e.act !== 'tell') return;
      const s = afterTalk.told(e.cause, performance.now() / 1000, Math.hypot(e.x - player.pos.x, e.z - player.pos.z), !!missions?.active?.busy || !!missions?.speaking || !!call.at || !!gp?.g.inFight || uiRef.ui?.state !== 'play' || uiRef.ui.covered); if (s) overhear(s, [e.x, heightAt(e.x, e.z) + 1.7, e.z], 14); }); }
    if (driving?.driving) { drove = performance.now(); drivenHp = 1 - (driving.car?.v.damage ?? 0); }
    if ((lookT -= dt) <= 0) { lookT = 1; look = looks(); }
    // the street's remarks are the sim's, the shops' are ours: one look for both, and nobody talks over the story
    const q = !!missions?.speaking, key = `${look}|${q}`; if (key !== streetLook && sim) { streetLook = key; (sim as unknown as { setPlayerLook?(l: Look, quiet: boolean): void }).setPlayerLook?.(look, q); }
    if (driving?.driving) return;
    // what they say to each other, where narrative has written it (engine/RoomTalk.ts)
    { const b = missions?.active, q = roomTalk.update(dt, { rooms: insideWhere?.ids ?? [], minutes: worldClock.minutes, busy: !!b?.busy || !!missions?.speaking || !!call.at || !calm() || uiRef.ui?.state !== 'play' || uiRef.ui.covered, onJob: !!b, flag: (f) => !!(narrativeState.flags as Record<string, unknown>)[f], people: sim?.occupants ?? [], me: player.pos });
      if (q) { roomVoice?.stop(); roomVoice = null; } if (q && q !== 'stop') roomVoice = overhear(q.script, q.at, q.radius); }
    // a place with a room of its own (the Shamrock, Hanyang House): who is behind the counter knows him as he comes in
    { const id = insideWhere?.ids.find((q) => KNOWN_IN.has(q)) ?? ''; if (id !== knownRoom) { knownRoom = id; knownLine = id && gp ? gp.g.greetedAt(KNOWN_IN.get(id)!) : null; } }
    if (!sim?.occupants.length || !insideWhere || roomTalk.on) return;
    if (knownLine && !missions?.active?.busy && calm()) { const at = sim.occupants.filter((p) => isStaff(p.role) && Math.abs(p.y - player.pos.y) < 1.6).map((p) => ({ p, d: Math.hypot(p.x - player.pos.x, p.z - player.pos.z) })).sort((a, b) => a.d - b.d)[0]; if (at && at.d < 5) { const text = knownLine; knownLine = null; void (audioGlue?.audio as unknown as { say?(sp: string, t: string, at: [number, number, number], o: { subtitle?: boolean }): Promise<void> } | undefined)?.say?.(`npc.occupant.${at.p.role}`, text, [at.p.x, at.p.y + 1.6, at.p.z], { subtitle: false })?.catch(() => undefined); uiEvents.emit('subtitle', { speaker: speakerName(`npc.occupant.${at.p.role}`), text, channel: 'ambient' as never, seconds: Math.max(2, text.length / 14) }); return; } }
    if (!shopTalk || shopTalkFor !== narrativeState) { shopTalkFor = narrativeState; shopTalk = new ShopTalk(barkFile('shops'), barkFile('service'), barkFile('passerby'), ((narrativeState as { heard?: Record<string, string[]> }).heard ??= {})); }
    const a = missions?.active, o = a?.def.objectives[a.idx], l = shopTalk.update(dt, sim.occupants, player.pos, look, !!a && (o?.type === 'dialogue' || o?.type === 'combat' || o?.type === 'wait' || a.busy) || !calm()); // (a wait: the clerk's 'Room's nine dollars' was still up while the stick-up man had his gun on Teddy)
    if (!l) return;
    const A = audioGlue?.audio as unknown as { say?(sp: string, t: string, at: [number, number, number], o: { subtitle?: boolean; emotion?: string }): Promise<void> } | undefined;
    if (A?.say) void A.say(l.speaker, l.text, l.at, { subtitle: false, emotion: l.emotion }).catch(() => undefined);
    uiEvents.emit('subtitle', { speaker: speakerName(l.speaker), text: l.text, channel: 'ambient' as never, seconds: Math.max(2, l.text.length / 14) });
  };
  let lastRenderT = -1e9, holidaySet = false;
  const TITLE_RADIUS = 300; // m around the title camera's target
  let shaderWarm: Promise<void> | null = null, shadersReady = false;
  const simFwd = new THREE.Vector3();
  // in-view spawns stay beyond this (sim fe9ba45); traffic dithers in over 0.4 s (vehicles 028f6e3), so it can be close
  const simFade = 45;
  const oneBtn = new SharedButton(), useIsFirst = () => !!elevPrompt || !carFirst(gp?.g.contextAction()?.kind), useFirst = (a: [ButtonAction, string], b: [ButtonAction, string]) => (!input.sharesButton('use', 'vehicle') || !useIsFirst() ? 0 : a[0] === 'use' ? -1 : b[0] === 'use' ? 1 : 0);
  let useTaken = false;
  let gpContext: string | null = null, ctxT = 0, carPrompt: string | null = null, elevPrompt: string | null = null, /** beside "Shop", on the other key */ sitPrompt: string | null = null, /** at the door of a shut shop */ shutAt: string | null = null;
  // Elevators (stage 1: fade ride; src/engine/Elevators.ts). Banks are interiors' movers in the interior the
  // player is in; the fade and the floor dial are an engine overlay (the UI's HUD stays as it is).
  const elevFade = Object.assign(document.createElement('div'), { className: 't74-elevator-fade' });
  elevFade.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:40;display:flex;align-items:center;justify-content:center;font:600 42px/1 "T74 Heros", system-ui, sans-serif;color:#d8b46a;letter-spacing:.08em;transition:none';
  document.body.appendChild(elevFade);
  const interval = createInterval({ fade: (x) => { elevFade.style.opacity = String(x); }, gone: () => castStage.sweep() });
  const elevators = new Elevators({
    banks: () => {
      if (elevDebug.length) return elevDebug; // __T74.elevatorBanks: test banks for smoke runs
      if (!interiors) return [];
      const ins = interiors.inside(player.pos.x, player.pos.y + 1, player.pos.z);
      return ins ? elevatorBanks(interiors, ins.interiorId, (f) => !!(narrativeState.flags as Record<string, unknown>)[f]) : [];
    },
    player: () => player.pos,
    teleport: (x, y, z, h) => { player.teleport(x, y, z, h); orbit.snap(player.pos, arrivalYaw(aroundHim, player.pos, h)); }, // (he came out with the car's doors at his back, the lens in his neck: he was not in his own picture)
    floor: () => physics.ray(player.pos.x, player.pos.y + 0.9, player.pos.z, 0, -1, 0, 1.6, player.collider) !== null,
    freeze: (f) => { elevFrozen = f; },
    fade: (a) => { elevFade.style.opacity = String(a); },
    choose: (prompt, choices) => new Promise((resolve) => uiEvents.emit('choices', { prompt, choices, resolve })),
    indicator: (t) => { elevFade.textContent = t ?? ''; },
    dial: (st) => uiRef.ui?.elevator?.set(st), // UI's Design A half-moon dial over the fade (UI 08ec022)
    sound: (e) => {
      const a = audioGlue?.audio, at: [number, number, number] = [player.pos.x, player.pos.y + 1.5, player.pos.z];
      if (!a) return;
      a.play(`elevator.${e}`, at);
      // motor hum from the doors closing to the bell (audio 0e00dc5: loop + stop with a 0.25 s fade)
      if (e === 'doors') { elevHum?.stop(); elevHum = a.loop?.('elevator.ride', at) ?? null; } else if (e === 'ding') { elevHum?.stop(); elevHum = null; }
    },
  });
  // ladders (src/engine/Ladders.ts): the marks interiors give, the use button's slot, the stick's forward and back
  const ladders = new Ladders({
    marks: () => ladderDebug.length ? ladderDebug : [...(interiors?.ladders() ?? []), ...(escapes?.ladders ?? [])],
    player: () => ({ x: player.pos.x, y: player.pos.y, z: player.pos.z, heading: player.heading }),
    place: (x, y, z, h) => player.teleport(x, y, z, h),
    shoulder: () => (body as { shoulderHeight?: number }).shoulderHeight ?? 1.42,
    may: (k) => gp?.g.canMove(k) ?? { ok: true },
    hurt: () => gp ? Math.max(0, 1 - gp.g.locomotion().speedMul) * 1.6 : 0,
    climbed: (k, m) => { gp?.g.traversed(k, m); },
    landed: (h) => { gp?.g.landed(h); },
    look: () => (orbit.pitch < -0.35 ? -1 : orbit.pitch > 0.2 ? 1 : 0),
    room: (x, y, z, dx, dz, most) => physics.ray(x, y, z, dx, 0, dz, most, player.collider) ?? most,
  });
  const ladderDebug: LadderMark[] = [];
  let ladderSpot = false;
  let meleeHeld = 0, meleeHeavyDone = false, carSyncT = 0;
  let elevFrozen = false, elevT = 0, elevHum: { stop(): void } | null = null;
  // beds and waits (gameplay request 24): an interiors bed/wait marker within reach shares the elevator's use slot
  let restSpot: RestSpot | null = null, restAtHome = false, restBusy = false, talkHere = false;
  let switchAt = false;
  const useElevOrRest = () => { if (talkHere) { talkHere = false; elevPrompt = null; missions?.talkNow(); return; } if (shutAt) return; elevPrompt = null; if (switchAt) { switchAt = false; missions?.useDone(); } else if (ladderSpot) { ladderSpot = false; ladders.use(); } else if (stool && !shopSpot) { sitDown(); stool = null; } else if (shopSpot) uiRef.ui?.show('shop', { shop: shopSpot.id }); else if (restSpot) { if (!missions?.waitHere()) uiRef.ui?.show('sleep'); } else elevators.use(); };
  const elevDebug: ElevatorBank[] = [];
  let touchHost: ReturnType<typeof gameplayTouch> | undefined;

  // ---------------------------------------------------------------- loop
  // frame-loop isolation (oversight P0): another stream's throw is logged (throttled) and the frame still renders
  let releaseT = 2, simCalDate = '';
  const guard = new FrameGuard();
  renderer.setAnimationLoop((t) => {
    const cpu0 = performance.now(); prof.begin();
    clock.update(t);
    const rawDt = clock.getDelta(); loadReport.frame(rawDt * 1000); if (frameCount > 0) perfSamples.interval.push(rawDt * 1000);
    if (adaptive && !(bench && !bench.done) && frameCount > 0 && (ui.state === 'play' || titleReady) && world.idle) adaptive.update(rawDt * 1000, rawDt);
    if (autoq && !(bench && !bench.done) && frameCount > 0 && ui.state === 'play' && !ui.paused && !ui.hub.open && world.idle) autoq.update(rawDt * 1000, rawDt);
    const resized = applySize(); // such a frame is drawn, also behind a pause
    if (crowd && crowdShadows !== crowdShadowsApplied) { crowdShadowsApplied = crowdShadows; crowd.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = crowdShadows; }); }
    const dt = Math.min(rawDt, 0.1);
    // world time (gameplay 7142b3db: the weapon wheel's slow-mo, stackable via g.setTimeScale): physics, sim, bodies,
    // cars, crowd and horses run on it; UI, input, the camera's look response and gameplay's own update (it scales
    // itself) stay on real time
    const wdt = dt * Math.max(0, Math.min(1, (gp?.g as unknown as { timeScale?(): number } | undefined)?.timeScale?.() ?? 1));
    frames.push(dt * 1000);
    facadeUniforms.time.value += dt;
    input.poll(dt);
    if (ui.state === 'title') {
      titleT += dt;
      const a = -0.35 + titleT * 0.018, r = 150;
      fly.set(flat.x + Math.sin(a) * r, 26 + Math.sin(titleT * 0.05) * 4, flat.z - 40 - Math.cos(a) * r, 0, 0);
      director.gameplay.lookAt(flat.x, 34, flat.z);
      // Gate the title on the first view only (chunks around the Flatiron + compiled shaders); the rest of
      // the city keeps streaming behind the menu and play (engine adb6373: load bug 2026-11-26).
      const near = world.progressNear(flat.x, flat.z - 40, TITLE_RADIUS);
      ui.titleProgress(near.total ? (near.ready / near.total) * (shadersReady ? 1 : 0.92) : 0);
      if (!shaderWarm && near.ready > 0) {
        shaderWarm = (renderer as unknown as { compileAsync(s: THREE.Object3D, c: THREE.Camera): Promise<void> }).compileAsync(scene, camera)
          .catch(() => undefined).then(() => { shadersReady = true; loadReport.mark('shaders'); });
        setTimeout(() => { shadersReady = true; }, 8000); // never block the menu on a slow/failed warm-up
      }
      // perf baseline #5: once the first view is in, draw every mesh class once (all materials, shadow variants,
      // the real post context) behind the menu, so nothing compiles on first sight in play
      // the opening's cast is built while he reads the menu, after the lead: it held the card for 20 s after the click, and nothing about it waits for
      // the click (25 Dec). A save loaded instead lets it go (continueGame). ?titlecast=0
      if (!titleCast && titleReady && ui.state === 'title' && chars && castHeads && !(body instanceof StandInBody) && params.get('prebuild') !== '0' && params.get('titlecast') !== '0') { titleCast = true; loadReport.mark('title-cast start'); for (const id of openingCast()) prebuildCast(id); }
      if (near.ready === near.total && shadersReady && !warmedTitle && !warm && !warmPending) { warmedTitle = true; titleWarmFrame = drawnFrames; startWarm('title'); }
      // ...but a slow device must not sit at the title for it: after TITLE_WARM_MS the menu opens and the pass goes on
      // behind it (software GPU, 23 Dec: 192 classes held the menu for two minutes, 9.3.4's 41 for ten seconds)
      // (the city behind the menu comes first: no slices until everything in view is drawn)
      if (warm && !warmPending) titleWarmT0 ||= performance.now();
      if (warm && !warmPending && !titleViewDrawn && builds.skipped === 0 && links.pending() === 0 && drawnFrames > titleWarmFrame + 1) { titleViewDrawn = true; loadReport.mark('title-view-drawn'); }
      if (near.ready === near.total && shadersReady && warmedTitle && !warmPending && (!warm || (titleWarmT0 && performance.now() - titleWarmT0 > TITLE_WARM_MS)) && frameCount > 3 && !titleReady) { titleReady = true; loadReport.mark('title-ready'); releaseAfterTitle(); console.info('[T74 load]\n' + loadReport.text()); void saves.latest().then((l) => ui.titleReady(l ? l.label : null)); }
    }
    guard.run('ui', () => ui.update(dt));
    prof.mark('input+ui');
    // the menu was used before the title pass finished: arrival covers the same providers and classes, people first
    if (warm?.tag === 'title' && lossStage !== 'boot') { loadReport.mark(`warm-title cut at ${Math.min(warm.next, warm.set.count)}/${warm.set.count} classes`); warm.done(); warm = null; }
    // second warm pass on arrival (behind the UI veil): classes that stream in after the title (crowd, cast, traffic)
    if (!warmedArrival && (ui.state === 'cutscene' || ui.state === 'play') && warmHidden() && !warm && !warmPending) { warmedArrival = true; startWarm('arrival'); }
    // the player is reading the menu: warm the opening's classes now, and the card has that much less to do
    // (after the lead and the cast: its nine people took the processor from them, and the card waits for those two)
    else if (!warmedArrival && titleReady && ui.state === 'title' && leadCompiled && castIn() && castHeads && vehiclesWarmRegistered && gp && interiors && !warm && !warmPending) { warmedArrival = true; startWarm('arrival'); }
    // a late pass runs only behind the card (title state), never on a visible play or cutscene frame (PERF 7dd141c1:
    // 0 warm-late links in play); a provider registered in play waits for the next card
    else if (warmedArrival && lateWarmProviders.size && !warm && !warmPending && warmHidden() && params.get('warm') !== '0') startWarm('late', lateWarmProviders);
    else if (warmedArrival && resumeWarm.size && !warm && !warmPending && warmHidden() && params.get('warm') !== '0') { const ids = new Set(resumeWarm); resumeWarm.clear(); startWarm('resume', ids); }
    if (ui.state === 'cutscene') { loadReport.mark('cutscene'); guard.run('cutscene actors', () => cineActors?.update(dt)); }
    const playing = ui.state === 'play' && !ui.paused;
    { warmHidden(); const up = !!veilEl?.classList.contains('card');
      if (up !== cardSound && (up ? ui.state === 'title' : !document.querySelector('.t74-veil.on'))) { cardSound = up; (audioGlue?.audio as unknown as { card?(on: boolean): void } | undefined)?.card?.(up); } }
    if (ui.state === 'play' && lastUiState !== 'play' && lastUiState !== null) orbit.armLens(); // the view is ours again: check its framing
    // where the film will hand over: the lens of play is put there now, so that a last shot can land on it (a post stood in the first picture of the game); once more on the first frame of play, for a skipped scene sets him down only then
    if ((ui.state === 'cutscene' || lastUiState === 'cutscene') && mode === 'onfoot' && !driving?.driving && physics.readyAround(player.pos.x, player.pos.z, world.manifest.chunkSize)) {
      const key = `${player.pos.x.toFixed(1)},${player.pos.z.toFixed(1)},${player.heading.toFixed(1)}`; if (key !== handOver) { handOver = key; orbit.snap(player.pos, arrivalYaw(aroundHim, player.pos, player.heading, orbit.distance)); orbit.update(1 / 60, player.pos, { ...player.loco(), aiming: false }); }
    } else if (ui.state !== 'cutscene') handOver = '';
    if (ui.state !== lastUiState) loadReport.mark(`ui:${ui.state}`); // phase timeline (oversight: title → card → opening → control)
    if (audioGlue && !holidaySet) { holidaySet = true; audioGlue.audio.setHoliday(() => { const a = missions?.active; return a?.def.id !== 'mission.independence_day' ? null : ['o8b', 'o9', 'o10'].includes(a.def.objectives[a.idx]?.id) ? 'go' : 'hold'; }); } // M9: the first bang over the river falls with the first shot
    if ((ui.state === 'cutscene') !== (lastUiState === 'cutscene')) audioGlue?.scene(ui.state === 'cutscene');
    lastUiState = ui.state;
    // the stand-in capsule must never be on screen in play (castReady holds the card); report it once if it is
    if (!standInSeen && ui.state === 'play' && mode !== 'photo' && !skipTitle && body instanceof StandInBody && body.drawn && body.object.visible) { standInSeen = true; loadReport.mark('standin-in-play'); console.warn('[cast] the stand-in capsule was drawn in play'); }
    // a photo / board camera (?cam=, setCamera) never shows the stand-in capsule left at the spawn (oversight, prow_plaza
    // board: "a tall red capsule"); it comes back if the view returns to the player while the stand-in is still the body
    if (body instanceof StandInBody) {
      if (mode === 'photo' && body.object.visible) { body.object.visible = false; standInPhotoHidden = true; }
      else if (mode !== 'photo' && standInPhotoHidden) { body.object.visible = true; standInPhotoHidden = false; }
    } else standInPhotoHidden = false;
    // no data credit during play (user request): it lives on the title footer, the map screen and Credits › Data sources
    if (playing && input.pressed('perf')) { hud.toggle(); report.show(hud.visible); } // F9 (dev); the 'hud' key belongs to UI (hold to show the HUD)
    if (playing && devTools && input.pressed('photo')) setMode(mode === 'onfoot' ? 'photo' : 'onfoot');
    // in a fist fight the jump key is a step out of the blow's way, not a hop (GameplayGlue dodgeDir)
    const jumped = playing && input.pressed('jump'); if (jumped && !(mode === 'onfoot' && !driving?.driving && gp?.g.inFight && !clubGun((gp.g.pc as { weapon?: string }).weapon ?? null))) jumpLatch = true;
    if (playing && ((mode === 'onfoot' && player.active) || driving?.driving)) saves.tick(dt);
    if (frozen || elevFrozen) jumpLatch = false;
    if (playing) tickClock(dt); // the clock pauses in menus, the title and cutscenes
    atmosphere.bounceScale += ((insideKind ? 0 : 1) - atmosphere.bounceScale) * Math.min(1, dt * 4); // street bounce off indoors
    const light = atmosphere.update(); lightsOnLevel = light.lightsOn;
    if (gi) { gi.sunShade = blockShade.value; guard.run('baked light', () => gi.update(renderer, camera)); }
    groundSkyView.value = 1 - 0.5 * Math.max(light.blueHour, light.night); // the street floor sees a strip of the dusk / night sky
    { const s = Math.min(1, 1.4 / Math.max(0.01, renderer.toneMappingExposure)); setVehicleEnvironmentIntensity(1 - 0.88 * light.lightsOn, s + (1 - s) * light.lightsOn); } // vehicles: 1 by day … 0.12 at night
    atmosphere.updateEnvironment(renderer);
    // weather: one state for the streets, the rain, the sound and the clothes (world/weather.ts). Dry: a few compares
    const wt0 = performance.now();
    if (playing || ui.state === 'cutscene' || frameCount === 0) {
      const sky = updateClimate(worldClock, missions?.active?.def.requires?.weather); if (sky && sky.kind === 'rain') weather.intensity = sky.rain;
      updateWeather(dt);
    }
    guard.run('weather', () => {
      const wet = weather.enabled ? weather.wet : 0, fog = scene.fog as THREE.Fog;
      wetU.wet.value = wet; wetU.rain.value = weather.enabled ? weather.rain : 0;
      const sky = climate.now; if (storm.pinned || !sky && stormy(worldClock.date)) weather.intensity = 1; else if (!sky && weather.intensity === 1) weather.intensity = 0.7;
      { const gentle = !!settings.get('reduceFlashing'); updateStorm(weather.enabled ? dt : 0, worldClock.date, wetU.rain.value as number, gentle, sky ? sky.thunder : null); lightning.update(camera.position, !insideKind, gentle); }
      rainOutside += ((insideKind ? 0 : 1) - rainOutside) * Math.min(1, dt * 6);
      if (atmosphere.hdri?.mesh.visible) (wetU.sky.value as THREE.Color).copy(atmosphere.hdri.horizon); else (wetU.sky.value as THREE.Color).copy(fog.color);
      if (storm.flash > 0) { const c = wetU.sky.value as THREE.Color, f = storm.flash * 0.8; c.r += 0.78 * f; c.g += 0.86 * f; c.b += f; } // drops, steam and the street's own sheen catch it
      if (wet > 0) { wetU.time.value = (wetU.time.value + dt) % 600; }
      wetMap.update(camera.position.x, camera.position.z, frameCount < 2); // the dry ground reads it too
      updateWetSurfaces(wet);
      world.ground.update(world.root, scene, wet, atmosphere.overcast, frameCount < 2, (o) => compileInFrame(o));
      if (wet > 0 && frameCount > 1) shelter.update(renderer, camera.position, (x, z, r) => world.stamp(x, z, r));
      // audio 28: what is over the player's head while it rains, three times a second
      if (audioGlue && (coverT -= dt) <= 0) { coverT = 0.33; if (!(weather.rain > 0.02) || insideKind || driving?.driving) audioGlue.cover({ amount: 0, kind: 'canvas' }); else if (!coverBusy) { coverBusy = true; const y = player.pos.y; shelter.canopyTops(renderer, player.pos.x, player.pos.z).then((t) => audioGlue.cover(coverOf(t ?? [], y)), () => undefined).finally(() => { coverBusy = false; }); } }
      if (wet > 0 && wetU.ssr.value > 0) streetGlow.update(dt, camera, storefronts.list, lightsOnLevel, light.lightsOn);
      rain.update(rainOutside, wetU.sky.value as THREE.Color, 0.8);
      if (steam.enabled && rainOutside > 0.5) {
        steamCars.length = 0; const throwing = quality.name !== 'low' && wet > 0.35; if ((steam.stats.inView || throwing) && sim && simReady) for (const v of sim.vehicles) if (Math.abs(v.x - camera.position.x) < 130 && Math.abs(v.z - camera.position.z) < 130) steamCars.push(v);
        if (steam.stats.inView || throwing) for (const c of driving?.cars ?? []) { const b = c.v.body.translation(), l = c.v.body.linvel(), speed = Math.hypot(l.x, l.z); if (speed > 1.5 && Math.abs(b.x - camera.position.x) < 60 && Math.abs(b.z - camera.position.z) < 60) steamCars.push({ x: b.x, y: b.y, z: b.z, yaw: Math.atan2(-l.x, -l.z), speed }); }
        if (throwing || spray.object.visible) spray.update(dt, camera.position, steamCars, wet, wetU.sky.value as THREE.Color, light.lightsOn);
        camera.updateMatrixWorld();
        steam.update(dt, camera, { minutes: worldClock.minutes, wet, rain: wetU.rain.value as number, wind: rain.wind.value as THREE.Vector2, lampsOn: light.lightsOn, sun: atmosphere.sun, sunDir: atmosphere.lightDir, sky: wetU.sky.value as THREE.Color, fog, signs: storefronts.list, cars: steamCars, sunBlocked });
      } else { steam.hide(); spray.object.visible = false; }
      { const w = rain.wind.value as THREE.Vector2; setHairWind(w.x, w.y, insideKind || params.get('wind') === '0' ? 0 : params.has('wind') ? Number(params.get('wind')) : windiness(worldClock.date, wetU.rain.value as number, storm.strength)); }
      if (WIND) windblown.update(dt, camera.position, rain.wind.value as THREE.Vector2, params.has('wind') ? Number(params.get('wind')) : windiness(worldClock.date, wetU.rain.value as number, storm.strength), wet, !insideKind);
      // the hour's own numbers, five times a second (0 frozen clock: every frame, for boards)
      const slow = (slowT -= dt) <= 0 || worldClock.scale === 0; if (slow) { slowT = 0.2;
      const hot = params.has('hot') ? Number(params.get('hot')) : sky ? heatOf(sky.high) : hotDay(worldClock.date);
      heat.k.value = heatAt(hot, worldClock.minutes, wet, atmosphere.overcast) * (insideKind ? 0 : 1); if (heat.k.value > 0) { heat.ground.value = heightAt(camera.position.x, camera.position.z); }
      if (AIR) updateGroundFog(params.has('fog') ? Number(params.get('fog')) : dawnFogAt(worldClock.date, worldClock.minutes, wetU.rain.value as number), camera.position, 0.2);
      const dryAir = sky && !params.has('hot') ? airAt(worldClock.date, worldClock.minutes) : null; airNow = dryAir === null ? null : airNow === null || worldClock.scale === 0 ? dryAir : airNow + (dryAir - airNow) * (0.2 / 15);
      airK = hazeAt(worldClock.minutes, wet, wetU.rain.value as number, hot, airNow); mistK = mistAt(wet, wetU.rain.value as number, atmosphere.state.sunElevation); }
      if (heat.k.value > 0) heat.time.value = (heat.time.value + dt) % 3600;
      if (AIR) updateHaze(camera.matrixWorldInverse, fog, airK, mistK, heightAt(camera.position.x, camera.position.z), atmosphere.sunDir, atmosphere.state.sunElevation, wetU.rain.value as number, atmosphere.overcast, camera.position.y, atmosphere.hdri);
      // the day's clouds change only by night, when every set shows the same picture
      if (sky) clouds = cloudPin ?? sky.clouds; // (HdriSky fades from one to the next)
      else if (!clouds || atmosphere.state.sunElevation < -17) clouds = cloudPin ?? cloudsFor(worldClock.date);
      else if (!cloudPin && atmosphere.overcast > 0.995 && wetU.rain.value as number > 0.3) clouds = 'broken'; // rain breaks up into cumulus, whatever the day began with (nobody sees the change under the deck)
      { const e = Math.min(1, Math.max(0, (1.5 - atmosphere.state.sunElevation) / 5)); streetLightUniforms.dark.value = 0.12 + 0.88 * Math.max(e, atmosphere.overcast); }
      if (atmosphere.hdri) atmosphere.hdri.clouds = clouds;
      updateCloudShade(atmosphere.sun, atmosphere.lightDir, clouds, 1 - atmosphere.overcast, dt, rain.wind.value as THREE.Vector2, camera.position); { const c = cloudCover(clouds, atmosphere.overcast); atmosphere.cloudCover = worldClock.scale === 0 ? c : atmosphere.cloudCover + (c - atmosphere.cloudCover) * Math.min(1, dt / 12); } // baked lighting reads it
    });
    weatherMs.sum += performance.now() - wt0; weatherMs.frames++; // tools/weather/cpu.ts
    facadeUniforms.night.value = nightOverride ?? light.night;
    facadeUniforms.minutes.value = worldClock.minutes; updateTower(worldClock.minutes, dt);
    parks.update(dt, camera.position, camera);
    if (furniture.setTime(worldClock.minutes)) tellWalkers(); // the flower market comes and goes
    furniture.update(dt, camera.position);
    storefronts.update(dt, camera.position, lightsOnLevel);
    setStreetLightsOn(light.lightsOn);
    guard.run('lamp spots', () => lampSpots.update(dt, camera.position, light.lightsOn));
    updateStreetLightShadows(streetLights, camera.position, dt);
    // in a street without power the eyes open slowly, by a stop and a half at the most (PowerGrid.adapted)
    { const P = mode === 'onfoot' ? player.pos : camera.position; guard.run('power', () => power.update(playing && !frozen ? dt : 0, P.x, P.z)); }
    const eye = gi && adaptOn() ? gi.adaptation(camera, !insideKind && ui.state !== 'cutscene', dt) : 1 + (insideKind ? 0 : 0.4 * blockShade.value); // without the baked light's own adaptation the eye still opens slowly in a cloud's shadow (half a stop)
    atmosphere.eye = adaptMode() === '2' ? eye : 1;
    renderer.toneMappingExposure = light.exposure * expMul * eye * 2 ** (1.5 * power.adapted * light.lightsOn) * (1 - 0.62 * storm.strength * (1 - light.night)); // a thunderhead takes most of the day's light; the eye makes up for half of it
    { const f = mode === 'onfoot' ? body.object.position : camera.position; atmosphere.followFocus(f.x, f.y, f.z); }
    postUniforms.bloomStrength.value = 0.12 + 0.38 * light.lightsOn;
    postfx?.setTimeOfDay(light.night, light.blueHour, atmosphere.overcast);
    prof.mark('atmosphere+env');

    // physics colliders stream around the player; the player waits until the ground under it exists
    // collider builds in slices (perf baseline #5, remeasure 2026-12-10): 4 ms a frame in play and in a car (the car
    // parks player.active, which had it pumping 24 ms a frame for the whole drive), 8 ms while a spawn waits on them.
    // While it waits, the readyAround gate holds the player, so sync builds nothing at once (nowR 0): no 110 ms task
    const spawnWait = !player.active && !driving?.driving;
    // brownout nights (mission/activities.ts isDimNight): the signals go dark, every crossing an all-way stop. A mission's own
    // brownout is the mission's: nothing is touched while one is running
    if ((dimT -= dt) <= 0) {
      dimT = 1; if (!simTold && sim?.network) { simTold = true; power.tell(); } // (a loaded save switched the zone before the lanes were here)
      const dim = dimTonight();
      if (dim !== dimNow && sim && (!missions?.active || missions.active.def.kind === 'side')) { dimNow = dim; sim.setSignalsDark(dim); power.tell(); }
    }
    if ((syncT -= dt) <= 0) { physics.sync(player.pos.x, player.pos.z, world.manifest.chunkSize, spawnWait ? 0 : 40); syncT = 0.2; }
    physics.pump(spawnWait ? 8 : 4);
    // put back on an upstairs floor: held until that floor is built (at most 20 s of play; then he goes to the street door, never through the building)
    if (floorWait && !player.active) {
      const P = player.pos, how = waitForFloor(floorWait, dt, physics.ray(P.x, floorWait.y + 0.9, P.z, 0, -1, 0, 1.6, player.collider) !== null);
      if (how === 'never' || (how === 'there' && roomSight.drawn(dt, drawnFrames, links.pending()))) floorWait = null;
      if (how === 'never') { console.warn('[retry] no floor where the step began; to its street door'); const r = missions?.roomWanted, d = r ? missions!.where(r) : null, q = d && Math.hypot(d.x - P.x, d.z - P.z) < 150 ? d : P; player.teleport(q.x, heightAt(q.x, q.z) + SIDEWALK_H, q.z, player.heading); placeAt(); }
    } else floorWait = null;
    if (playing && ui.state === 'play' && mode === 'onfoot' && !insideKind && !elevFrozen && !floorWait && !cover.on) cityEdgeFrame(wdt);
    if (driving) driving.held = cover.on;
    if (cover.frame(player.pos, ui.state)) { nearStreet.end(); nearStreet.begin(); if (!driving?.driving) player.active = false; }
    if (cover.on) cover.progress(nearStreet.progress());
    // carried there in a car: nothing holds him, only the picture waits
    if (cover.on && driving?.driving && ((physics.readyAround(player.pos.x, player.pos.z, world.manifest.chunkSize) && nearStreet.done()) || (streetWait += dt) > 30)) { nearMark('after a jump'); nearStreet.end(); cover.lift(); streetWait = 0; }
    if (!player.active && !floorWait) {
      // in play the street is also drawn first (a load, a respawn, a fast trip); in a car it streams in ahead as ever
      const solid = physics.readyAround(player.pos.x, player.pos.z, world.manifest.chunkSize), wait = ui.state === 'play' && !driving?.driving;
      // a save made indoors stands on the room's floor, which comes after the street's: released early he fell through to the ground below
      // (playtest: Continue in the Corwin). 4 s of game time at most (a save made in mid-air has no floor)
      if (landY !== null && interiors && ui.state === 'play' && performance.now() - roomAsked > 30_000) { const id = roomBack ?? (landWaitS(landY, surfaceAt(player.pos.x, player.pos.z)) > 4 ? missions?.roomWanted : null); if (id) { roomAsked = performance.now(); void interiors.ensure(id); } }
      const landMost = landY === null ? 0 : landWaitS(landY, surfaceAt(player.pos.x, player.pos.z)), landed = landY === null || physics.ray(player.pos.x, landY + 0.9, player.pos.z, 0, -1, 0, 1.4, player.collider) !== null || (solid && ui.state === 'play' /* (behind the title no room is built: he was let go there and lifted to the street, M32) */ && (landT += waitStep(dt)) > landMost);
      // (the street is asked last: its yes counts once, asked again it starts over)
      const ready = solid && landed && (!wait || nearStreet.done()) && (!wait || landY === null || !interiors?.inside(player.pos.x, player.pos.y, player.pos.z) || roomSight.drawn(dt, drawnFrames, links.pending())); if (ready && wait) nearMark(cover.on ? 'after a jump' : 'before control');
      // a chunk that never comes (a lost download) may not hold him for ever; only play counts, not a title on a slow line
      if (ui.state === 'play' && !driving?.driving) streetWait += waitStep(dt); // (in pictures: a slow machine builds Penn Station for longer than half a minute)
      const lost = !ready && streetWait > 30; if (lost) console.warn('[player] the street did not load in 30 s; let go without it');
      if (ready || lost) {
        // saved under the street, with no floor there (a save from when he could sink into it): on top of it, or he is stuck in the ground for good
        const g = player.pos, sunk = landY !== null && landT > landMost && !interiors?.inside(g.x, g.y, g.z) && g.y < surfaceAt(g.x, g.z) - 0.4; if (sunk) { player.teleport(g.x, surfaceAt(g.x, g.z) + 0.02, g.z, player.heading); orbit.snap(player.pos, player.heading); }
        player.active = true; letGoAt = performance.now(); landY = null; nearStreet.end(); cover.lift();
        // feet up to knee-deep in the floor (an old save, a teleport to the terrain's height): the controller lifts him 2 mm a step, so put him on it
        const P = player.pos, d = physics.ray(P.x, P.y + 1, P.z, 0, -1, 0, 1, player.collider), up = d === null ? 0 : 1 - d; if (up > 0.02 && up < 0.5) player.teleport(P.x, P.y + up, P.z, player.heading);
      }
    } else if (!cover.on) streetWait = 0;
    if (player.active) roomSight.reset();
    if (cover.on && player.active && !driving?.driving) cover.lift(); // let go by someone else: never left in the dark
    if (player.active && ui.state === 'play') { lossStage = 'play'; loadReport.mark('playable'); crowd?.beginPlay?.(); } // first frame with control (after any intro cutscene)
    // a film before that shows the street too: the rest of its people come while it runs (24 bodies were lent to everybody in the opening: rows of doubles)
    else if (ui.state === 'cutscene' && ui.cinema.playing && !ui.cinema.holding) crowd?.beginPlay?.();

    if (!playing && ui.state !== 'title' && ui.state !== 'cutscene') {
      // paused: world frozen, camera holds
    } else if (mode === 'onfoot') {
      const inCar = !!driving?.driving;
      if (tackleAct && (tackleAct.t -= wdt) <= 0) { const a = tackleAct; tackleAct = null; a.play(a.name); }
      player.people = (gp?.g as unknown as { inTheWay?(): { x: number; z: number }[] } | undefined)?.inTheWay?.() ?? []; // the men of a fight are not air
      { const by: { x: number; z: number }[] = castStage.standing(player.pos, 4); for (const q of waiting) if (Math.abs(q.y - player.pos.y) < 1.5 && Math.hypot(q.x - player.pos.x, q.z - player.pos.z) < 4) by.push(q); /* who waits for him on the street as well: Teddy talked with Mayhew from inside him (M14) */ if (by.length) player.people = [...player.people, ...by]; } // nor are the people of a scene: Delphine stood in Tina for a whole talk (M17)
      guard.run('vendor carts', () => carts?.sync(player.pos));
      physics.update(wdt, (h) => { if (!frozen && !elevFrozen && !inCar && !chair.at && !ladders.climbing) player.fixedUpdate(h, ui.state === 'play' ? input : HANDS_OFF, orbit.yaw, jumpLatch); jumpLatch = false; driving?.fixed(h); }); // (keys held on the title or under the loading card walked him 10 m off his mark, unseen)
      guard.run('vendor carts', () => carts?.update(wdt));
      const wasUp = ladders.climbing;
      if (wasUp && inCar) ladders.off();
      if (ladders.climbing) { const P = ladders.update(frozen ? 0 : wdt, frozen ? 0 : input.move.y, input.isHeld('sprint'), !frozen && input.pressed('jump')); (body as Partial<ArmedBody>).setClimb?.(P); }
      else if (wasUp) (body as Partial<ArmedBody>).setClimb?.(null);
      const rp = player.renderPos(physics.alpha);
      if (!inCar) { body.object.position.set(rp.x, rp.y, rp.z); body.setLocomotion(bodyLoco()); }
      guard.run('vehicles', () => driving?.update(wdt, light.night, director.gameplay as THREE.PerspectiveCamera));
      guard.run('player body', () => body.update(wdt));
      // combat input on foot (contract §3): aim/fire/reload/melee/cover/lock; aiming turns the body with the camera
      let aimingNow = false; aimedLast = false;
      if (gp && playing && !frozen && !elevFrozen && !inCar && !ladders.climbing) {
        // melee: a tap throws a light hit on release; holding 0.35 s throws one heavy (the finisher's slam)
        let melee: boolean | 'heavy' = false;
        // unarmed, the fire button punches as in GTA V on PC (gameplay's first-hour bot: M1's stick-up is Teddy's first fight,
        // and a left click did nothing): it drives the same tap / hold as V
        const curW = (gp.g.pc as { weapon?: string } | undefined)?.weapon ?? null;
        const unarmed = !curW || /fists/.test(curW);
        const fistFire = unarmed && input.isHeld('fire') && !input.isHeld('aim');
        if (input.isHeld('melee') || fistFire) { meleeHeld += dt; if (meleeHeld >= 0.35 && !meleeHeavyDone) { melee = 'heavy'; meleeHeavyDone = true; } }
        else { if (meleeHeld > 0 && !meleeHeavyDone) melee = true; meleeHeld = 0; meleeHeavyDone = false; }
        if (input.pressed('crouch')) player.crouched = !player.crouched;
        aimingNow = gp.combat({ aim: input.isHeld('aim'), fire: input.isHeld('fire') && !fistFire, reload: input.pressed('reload'), melee, cover: input.pressed('cover'), lock: input.pressed('lock') && (input.isHeld('aim') || !input.sharesButton('lookBehind', 'lock')), move: [input.move.x, input.move.y], dt, camYaw: orbit.yaw, dodge: jumped && (unarmed || !clubGun(curW)) && gp.g.inFight });
        // cover-to-cover dash: run along the ground to the target at sprint pace; a wall in the way cancels it
        const D = gp.dash;
        if (D) {
          const dx = D.x - player.pos.x, dz = D.z - player.pos.z, d = Math.hypot(dx, dz), step = Math.min(d, 6.5 * dt);
          if (d < 0.6) gp.dashArrived();
          else if (physics.ray(player.pos.x, player.pos.y + 0.9, player.pos.z, dx / d, 0, dz / d, step + 0.3, player.collider) !== null) gp.dash = null;
          else { const h = Math.atan2(-dx, -dz), nx = player.pos.x + dx / d * step, nz = player.pos.z + dz / d * step; player.teleport(nx, heightAt(nx, nz) + SIDEWALK_H, nz, h); }
        }
        aimedLast = aimingNow; if (aimingNow) player.heading = orbit.yaw;
      }
      // the body shows it (characters f6cd2ec): the gun gameplay has equipped in hand, upper-body aim with the
      // camera pitch (positive up, as the orbit's), reload and melee clips; shots recoil via gameplay's 'shot'
      {
        const ch = body as Partial<ArmedBody>;
        if (ch.setHeldWeapon && gp && !inCar) {
          const w = ladders.climbing ? null : (gp.g.pc as { weapon?: string } | undefined)?.weapon ?? null; // both hands on the rungs
          if (w !== heldWeapon) { heldWeapon = w; ch.setHeldWeapon(w && !/fists/.test(w) ? w : null); (body as unknown as { holdClub?(k: string | null): void }).holdClub?.(clubOf(w)); }
          const gunOut = clubGun(heldWeapon), aims = aimingNow && gunOut; ch.setAim!(aims, aims ? orbit.pitch : 0); // without a gun the button is his guard (GameplayGlue aimOrGuard)
          if (playing && !frozen && !elevFrozen && !ladders.climbing) {
            (body as unknown as { setGuard?(on: boolean): void }).setGuard?.((!!gp.g.inFight || aimingNow) && !missions?.active?.busy && !gunOut);
            loadingShown = showReload(ch as never, gp.g.currentGun(), loadingShown);
          }
        }
      }
      if (!inCar) {
        orbit.lookBehind = input.isHeld('lookBehind') && !(input.isHeld('aim') && input.sharesButton('lookBehind', 'lock'));
        if (input.pressed('shoulderSwap')) orbit.swapShoulder();
        if (!aimingNow && !orbit.talking && !ladders.climbing) orbit.pitch += edgeLook.update(dt, orbit.sinceLooked, player.pos, orbit.yaw, missions?.active?.roofs, orbit.pitch); // down into the shaft before he leaps
        lensCars.begin(); // the street's cars stop the lens; indoors none is near enough to matter
        if (insideKind === null && sim && simReady) { lensCars.add(sim.vehicles, rp.x, rp.z); lensCars.add(parkedList, rp.x, rp.z, driving?.takenParked.size ? (c) => driving!.takenParked.has((c as unknown as { id: number }).id) : undefined); }
        orbit.update(dt, rp, { ...player.loco(), aiming: aimingNow, ladder: ladders.climbing });
      }
      // the one context button: in a car → get out; next to a car → get in; else gameplay's context
      // car actions fire on the press; gameplay's context runs every frame (tap = main verb, 0.45 s hold = alternate)
      if (playing) {
        elevators.update(dt); { const a = missions?.active; interval.update(dt, a ? `${a.def.id}#${a.def.objectives[a.idx]?.id}` : ''); }
        // elevator doors are indoors: they win over a car seen through a wall (refresh 5 Hz, not gated on gameplay)
        if ((elevT -= dt) <= 0) {
          elevT = 0.2; nextFilm(); besideTick(); exitCard(); sweep.update(0.2, sweeping()); const talkOn = !inCar && !!missions?.scenePartner; gp?.g.setStory({ talking: talkOn }); if (gp) { const o = missions?.active?.def.objectives[missions.active.idx]; gp.g.noTravel = companions.length > 0 || !!missions?.active?.busy || /^(follow|escort|chase|race|protect)$/.test(o?.type ?? ''); } elevPrompt = !inCar && !ladders.climbing ? elevators.prompt() : null; restSpot = null; ladderSpot = false;
          if (gp) { const on = !!missions?.active; if (gp.g.clock.inMission !== on) { gp.g.clock.inMission = on; gp.g.setStory({ inMission: on }); }
            if (storyAct !== narrativeState.act) gp.g.setStory({ act: storyAct = narrativeState.act }); } // no sleeping through a job
          const ins = interiors && !inCar ? interiors.inside(player.pos.x, player.pos.y + 1, player.pos.z) : null;
          { let way: { x: number; z: number; label: string } | null = null; if (ins && interiors && objective?.target) {
              const room = missions?.roomWanted ?? null, here = !!room && (HERO_CHILDREN[room] ?? room) === ins.interiorId, ys = here ? (interiors.slots(ins.interiorId) ?? []).filter((s) => inRoom(room!, s)).map((s) => s.y).sort((a, b) => a - b) : [];
              const y = here ? ys[ys.length >> 1] : heightAt(player.pos.x, player.pos.z) + SIDEWALK_H; if (y !== undefined) way = wayByElevator(elevatorBanks(interiors, ins.interiorId, (f) => !!(narrativeState.flags as Record<string, unknown>)[f]), player.pos, y); }
            if (!way) byLift = null; else if (!byLift || byLift.text !== objective!.text || byLift.target!.x !== way.x || byLift.target!.z !== way.z) byLift = { ...objective!, target: way }; }
          const mk = ins ? interiors!.markers(ins.interiorId) : [];
          // a thing of the room the job wants him to use (M19: the main switch), and the foot of a ladder
          { const w = missions?.useWanted, m = w ? mk.find((q) => q.name === w.marker) : undefined, P = player.pos; switchAt = !!m && Math.hypot(m.x - P.x, m.z - P.z) < 1.4 && Math.abs(m.y - 1.2 - P.y) < 1.2;
            if (switchAt) elevPrompt = w!.label; else if (!elevPrompt && !inCar && !ladders.climbing && (elevPrompt = ladders.prompt())) ladderSpot = true; }
          const home = isHome(ins, party.activeId, HOMES);
          if (home !== restAtHome) { restAtHome = home; gp?.g.setContext({ atHome: home }); }
          if (!elevPrompt && ins && !restBusy) { restSpot = nearestRest(mk, player.pos, home); if (restSpot?.kind === 'wait' && (missions?.active || missions?.waitsHere())) restSpot = null; /* nobody waits an hour in the middle of a job; the chair by the Arden's door took E from the door (M23) */ if (restSpot) elevPrompt = restSpot.kind === 'bed' ? 'Sleep' : 'Wait'; }
          // a shop's door on foot, out of a job's way (board 16): "Go in" opens its counter (shops.json, all 11)
          // inside: interiors' keyed counter (96a3dd62) at 2 m opens it ("Shop"); outside, the door from the address
          const mayShop = !gp?.g.inFight && (!missions || missions.mayShop());
          const eatIn = ins?.interiorId ?? (interiors?.slots(OPEN_COUNTER).some((q) => Math.hypot(q.x - player.pos.x, q.z - player.pos.z) < 6) ? OPEN_COUNTER : null); // (the counter that is open to the avenue: its stools stand outside)
          stool = !meal.at && !talkOn && eatIn && !inCar && mayShop && (!elevPrompt || restSpot?.kind === 'wait') && (gp?.g.searchView().phase ?? 'none') === 'none' ? freeStool(eatIn, mk) : null; const plate = stool ? gp?.g.mealPrice(stool.shop) ?? null : null; sitPrompt = null; if (stool) { elevPrompt = lunchDue() ? 'Sit down · coffee and pie' : `Sit down and eat${plate ? ` · $${(plate / 100).toFixed(2)}` : ''}`; restSpot = null; }
          // at a stool by the counter both are offered: a coffee over it, or a plate sitting down (he wanted a 20-cent coffee and got a plate for $1.75). By thumb there is one button: the stool he stands at, else the counter
          const ctr = (!elevPrompt || (stool && !input.isTouch)) && !inCar && mayShop && ins ? nearestCounter(mk as never, player.pos, stool || /^(diner|coffee_shop)$/.test(ins.kind) ? 3.5 : COUNTER_REACH) : null;
          if (ctr && stool) { sitPrompt = elevPrompt; elevPrompt = null; } shutAt = !elevPrompt && !inCar && !ins ? interiors?.shutHere(player.pos) ?? null : null;
          shopSpot = ctr?.shop ? { id: ctr.shop, name: SHOP_NAME.get(ctr.shop) ?? ctr.name ?? 'Counter', x: ctr.x, z: ctr.z } : !elevPrompt && !inCar && !ins && mayShop && gp?.g.contextAction()?.kind !== 'door' /* the door he stands at, not a counter up to 14 m off */ ? nearestDoor(doorsOfShops(), player.pos.x, player.pos.z) : null;
          if (shutAt && !shopSpot) elevPrompt = closedSign(shutAt); else shutAt = null;
          if (shopSpot) elevPrompt = ctr ? 'Shop' : `Go in · ${shopSpot.name.replace(/ \(.*\)$/, '')}`;
          if (talkOn || ladders.climbing || meal.at) { stool = null; elevPrompt = sitPrompt = shutAt = null; restSpot = null; shopSpot = null; ladderSpot = false; switchAt = false; } // nothing to press while he is spoken to
          // whom the job sends him to is before him: that first, whatever else can be done here (Mrs. Pruitt stood three metres off for half a minute, and nothing said so)
          { const w = missions?.wantsMark; talkHere = !!w?.key && w.d < 4.5 && !inCar && !talkOn && !ladders.climbing && !meal.at; if (talkHere) { elevPrompt = w!.label; stool = null; sitPrompt = shutAt = null; restSpot = null; shopSpot = null; ladderSpot = false; switchAt = false; } }
        }
        if (elevPrompt) carPrompt = null;
      }
      if (playing && !frozen && !elevFrozen && !ladders.climbing) {
        // one button of a controller for two offers: the first at a tap, the other held (input/sharedButton.ts). Before, only the first could be had
        const two = !inCar && input.sharesButton('use', 'vehicle') && (elevPrompt ? !!sitPrompt : !!carPrompt && !!gpContext), took = two ? oneBtn.update(input.isHeld('use'), input.pressed('use'), dt) : (oneBtn.drop(), oneBtn.update(input.isHeld('use'), false, dt)), lead1 = useIsFirst() ? 'use' : 'vehicle';
        const goUse = two ? took !== null && (took === 'tap') === (lead1 === 'use') : input.pressed('use'), goCar = two ? took !== null && (took === 'tap') === (lead1 === 'vehicle') : input.pressed('vehicle');
        if (inCar) { if (goCar /* (read once: a press asked for twice is gone the second time, and nobody got out of a car) */ && driving!.useInCar() === 'exited') { outAt = performance.now(); carPrompt = null; /* a second press is no wish to get in again */ orbit.snap(player.pos, player.heading); } }
        else if (elevPrompt && goUse) useElevOrRest();
        else if (sitPrompt && goCar) { sitPrompt = elevPrompt = null; sitDown(); stool = shopSpot = null; }
        else if (carPrompt && goCar) driving!.tryEnter();
        // F (car) and E (interact) are separate, so a car nearby no longer swallows E; on a controller one button serves both
        // a tap faster than a frame (key down and up between two frames: gameplay's bot, a quick finger at low fps) is
        // only in the latched `pressed`, never in isHeld: count it as one held frame so the tap reaches the context
        if (ladderSpot || ladders.climbing) useTaken = true; else if (!input.isHeld('use')) useTaken = false; // the press that starts up a ladder is not one for cover as well (M8)
        if (gp && !inCar && !elevPrompt && !useTaken && !(carPrompt && input.isTouch)) guard.run('gameplay use', () => { if (!two) gp!.g.useButton(!oneBtn.spent && (input.isHeld('use') || input.pressed('use')), dt); else { gp!.g.useButton(false, 0); if (goUse) gp!.g.doContextAction(null); } });
      }
      if (gp && playing && !frozen) {
        gp.g.setUnseen(ui.covered || elevators.busy || isBlack() || !!cutSet || !!meal.at);
        guard.run('gameplay', () => gp!.update(dt, { minutes: worldClock.minutes, raining: worldClock.weather === 'rain', sprinting: player.mode === 'sprint', device: input.isTouch ? 'touch' : input.activeDevice === 'kbm' ? 'mouse' : 'pad', inCar }));
        if ((ctxT -= dt) <= 0) { ctxT = 0.2; gp!.g.startingOut(!!missions?.beginner()); gpContext = guard.run('gameplay context', () => gp!.context()) ?? null; carPrompt = driving && !driving.driving && !missions?.scenePartner && !gp!.g.atGrips && performance.now() - outAt > 1200 ? driving.nearestCar()?.label ?? null : null; }
      }
    } else if (ui.state === 'title') {
      physics.update(dt, () => { jumpLatch = false; });
    } else {
      physics.update(dt, () => { jumpLatch = false; });
      fly.update(dt);
      // the lead stays where it was left (it would otherwise sit at the origin until the first on-foot frame)
      body.object.position.set(player.pos.x, player.pos.y, player.pos.z); body.object.rotation.y = player.heading + faceOffset();
      // ...standing at idle, not in the bind A-pose (vehicles' board shots via setCamera; any camera-only mode)
      if (!driving?.driving) { body.setLocomotion({ ...bodyLoco(), velocity: [0, 0, 0], grounded: true }); guard.run('player body', () => body.update(dt)); }
    }
    input.endFrame();
    prof.mark('player+physics+gameplay');
    director.update(dt);
    // a cutscene streams the world around its camera (the scene may be away from where the player stands)
    fringe?.update(camera.position);
    escapes?.update(body.object.position.x, body.object.position.z, dt, () => world.heroes!.standing());
    if (airShot) world.heroes?.fullIn(airShot.view(ui.state === 'cutscene', camera, heightAt(camera.position.x, camera.position.z), dt));
    world.update(mode === 'onfoot' && ui.state !== 'cutscene' ? body.object.position : camera.position, camera);
    // drop chunk vertex arrays three.js keeps after upload (World.releaseUploaded; ~250 MB at minute 1 on Low)
    if ((releaseT -= dt) <= 0) { releaseT = 1; const A = (renderer as unknown as { _attributes?: { has(a: object): boolean; update(a: object, type: number): void; delete(a: object): unknown } })._attributes;
      // hidden lods and unread attributes: uploaded here (AttributeType VERTEX 1 / INDEX 2), so their CPU copies go too
      if (A && !world.gpu) world.gpu = { upload: (a, index) => A.update(a, index ? 2 : 1), destroy: (a) => { A.delete(a); } };
      if (A && !gpuDead) guard.run('world release', () => world.releaseUploaded((a) => A.has(a))); }
    prof.mark('world streaming');
    if (sim && simReady && !simPaused && (playing || ui.state === 'title' || (cineSim && ui.state === 'cutscene'))) {
      const f = mode === 'onfoot' ? body.object.position : camera.position;
      sim.setClock(worldClock.minutes); sim.setWeather(worldClock.weather); (sim as unknown as { setRain?(x: number): void }).setRain?.(weather.rain); // 0..1, eased
      sim.setCameraHeight(camera.position.y); // multi-storey heroes: occupants on the camera's floor
      if (worldClock.date !== simCalDate) { simCalDate = worldClock.date; const d = new Date(worldClock.date + 'T12:00:00Z'); sim.setCalendar(Math.max(0, Math.round((d.getTime() - Date.UTC(1974, 5, 21, 12)) / 864e5)), d.getUTCDay()); } // day count since the story's first day, weekday (paydays, weekends)
      camera.getWorldDirection(simFwd); sim.setView(camera.position.x, camera.position.z, simFwd.x, simFwd.z, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect)), simFade);
      { const alive = !driving?.driving && !insideWhere && (gp?.g as unknown as { combatObjectiveState?(): { alive: number } | null } | undefined)?.combatObjectiveState?.()?.alive;
        brawlAt = alive ? (brawlAt && Math.hypot(brawlAt.cx - player.pos.x, brawlAt.cz - player.pos.z) < BRAWL_M / 2 ? brawlAt : { cx: player.pos.x, cz: player.pos.z, r2: BRAWL_M ** 2 }) : null; brawlHold?.update(brawlAt, dt); }
      // blows in the roadway: drivers stop well short of it. They braked for him alone, half a metre wide, and one ran him down in the brawl at Sixth & 38th (M10)
      simActors[0].radius = !driving?.driving && (gp?.g as unknown as { combatObjectiveState?(): { alive: number } | null } | undefined)?.combatObjectiveState?.()?.alive ? 1.2 : 0.4; // (over 1.2 the sim takes him for a car)
      const a = simActors[0]; a.x = player.pos.x; a.z = player.pos.z; a.vx = player.vel.x; a.vz = player.vel.z;
      const carActor = driving?.actor();
      sim.setExternalActors(ui.state === 'cutscene' ? [] : carActor ? [carActor] : mode === 'onfoot' ? simActors : []); // in a cutscene the lead's body is the cast's
      guard.run('sim', () => sim!.update(wdt, f));
    }
    prof.mark('sim');
    if (horseViews && sim && simReady) syncHorses(wdt);
    if (pigeons && sim && simReady) guard.run('pigeons', () => pigeons.sync(sim!.wildlife, wdt, camera.position));
    if (traffic && sim && simReady) {
      setGroundLightLevel(light.lightsOn);
      const seenCars = cutHold?.hidden.size ? sim.vehicles.filter((v) => !cutHold.hidden.has(v.id)) : sim.vehicles; // a car a cutscene hides lights nothing either (M1's opening had red pools on an empty crossing)
      if (carLights) updateCarLights(carLights, driving?.cars.map((c) => c.v) ?? [], camera.position, cineBeams.concat(traffic.lightCandidates(seenCars, camera.position)));
      prof.mark('traffic: car lights');
      guard.run('cutscene hold', () => cutHold?.update(cutSet, dt));
      guard.run('traffic', () => traffic!.setInstances(cutHold?.hidden.size ? sim!.vehicles.filter((v) => !cutHold.hidden.has(v.id)) : sim!.vehicles, camera.position, carLights ?? undefined));
    }
    prof.mark('traffic');
    if (interiors && (playing || ui.state === 'title' || ui.state === 'cutscene')) {
      // a cutscene builds the interiors around its camera (a scene inside the Corwin plays wherever the player stands)
      // only for a scene that names its interior (the layout's `interior`): outdoors that would build interiors in view
      const camIn = ui.state === 'cutscene' && cineInterior;
      const f = mode === 'onfoot' && !camIn ? player.pos : camera.position;
      guard.run('interiors', () => interiors!.update(dt, f, worldClock, camera));
      guard.run('food', () => { herPie(); storyTables(); leftGlasses(); roomFood?.update(dt, camera.position); });
      if (roomPeople) { const who = cuts.shot ? speakerBody(cuts.who) as { object?: THREE.Object3D; appearance?: { skin?: { tone?: string } } } | null : null; roomPeople.speaker = who?.object ? { of: who.object, lift: (l) => { liftSpeaker(l as never, skinOf(who.appearance?.skin?.tone), renderer.toneMappingExposure); } } : null; }
      FRONT.now = ui.state === 'cutscene' ? FRONT.scene : FRONT.play;
      if (ROOM_PEOPLE.on) guard.run('room people', () => (roomPeople ??= new RoomPeople(scene, (x, y, z, q) => interiors!.lightAt(x, y, z, q as never), personLight, (x, y, z) => interiors!.roomRound(x, y, z) as never)).update(camera, dt, performance.now() / 1000));   // ?roomlight: people take the room's own light
      interiors.colliders(physics.world);
      if ((insideT -= dt) <= 0) {
        insideT = 0.2;
        const ins = interiors.inside(f.x, f.y, f.z), k = ins?.kind ?? null, key = ins ? `${k}|${ins.interiorId}|${/^interior\./.test(ins.cell) ? ins.cell : ''}` : null;
        insideWhere = ins ? { ids: [ins.interiorId, ins.unit, ins.cell, ...(shopRoomName(ins.interiorId) ? [shopRoomName(ins.interiorId)!] : [])], units: unitsByBuild.get(ins.interiorId) ?? [] } : undefined;
        if (gp) { const P = /subway_platform$/.test(ins?.cell ?? '') ? '' : ins?.cell === 'interior.penn_ind_platform' ? 'eighth' : null; gp.g.onPlatform = P === null ? null : { line: P }; if (gp.g.pc.indoors !== (mode === 'onfoot' && k !== null)) gp.g.setContext({ indoors: mode === 'onfoot' && k !== null }); } // nobody hails a cab from a platform
        // a room anybody may walk into, on the street's level: the police look into it (gameplay police.ts `inside`)
        if (gp) {
          const pub = mode === 'onfoot' && !!ins && !PRIVATE_ROOM.has(ins.kind) && !PRIVATE_ROOM.has(roomKinds.get(ins.cell) ?? roomKinds.get(ins.unit) ?? ''), D = pub ? interiors.streetDoors(ins!.interiorId).filter((q) => Math.abs(q.y - player.pos.y) < 1.2).sort((a, b) => Math.hypot(a.x - player.pos.x, a.z - player.pos.z) - Math.hypot(b.x - player.pos.x, b.z - player.pos.z))[0] : undefined;
          const far = D ? physics.ray(D.x + D.into.x * 0.6, D.y + 0.9, D.z + D.into.z * 0.6, D.into.x, 0, D.into.z, 4.5, player.collider) ?? 4.5 : 0;
          gp.g.publicRoom = D ? { key: ins!.interiorId, y: D.y, door: [D.out.x, D.out.z], in: [D.x + D.into.x * 0.5, D.z + D.into.z * 0.5], middle: [D.x + D.into.x * (0.6 + Math.max(0, far - 0.8)), D.z + D.into.z * (0.6 + Math.max(0, far - 0.8))] } : null;
          if (gp.g.pc.indoorsPublic !== !!D) gp.g.setContext({ indoorsPublic: !!D });
        }
        if (key !== insideKey) { insideKey = key; insideKind = k; audioGlue?.interior(k, ins?.roomVolume, ins && /^interior\./.test(ins.cell) ? ins.cell : ins?.interiorId); } // audio 18: id per hero; a child room (Velvet Moon auditorium, Corwin basement) is its cell
      }
    }
    prof.mark('interiors');
    if (carBack && driving && sim && simReady && playing && player.active && !missions?.active?.busy) { const c = carBack; carBack = null; guard.run('car back', () => { driving!.restoreCar(c); }); }
    if (missions && playing && !frozen) guard.run('missions', () => {
      missions!.update(dt); const w = missions!.roomWanted, unit = w ? HERO_CHILDREN[w] ?? w : null; if (interiors) { interiors.openFor = unit; interiors.openRoom = missions!.cellWanted ?? w; } if (gp?.g) gp.g.doorHeldOpen = unit;
      frameSpeaker(dt);
      { const g = gp?.g, yaw = g && !orbit.shot && !missions?.scenePartner && uiRef.ui?.state === 'play' ? fightCam.update(dt, { yaw: orbit.yaw, looked: orbit.sinceLooked, me: player.pos, foes: g.fightFoes(), busy: !!driving?.driving || input.isHeld('aim'), side: (f, bad) => fightSide(aroundHim, player.pos, f, orbit.yaw, bad, orbit.shoulder),
        shown: (f) => { const c = camera.position, dx = f.x - c.x, dy = f.y + 1.3 - c.y, dz = f.z - c.z, D = Math.hypot(dx, dy, dz) || 1; return !hides(c, player.pos, f) && aroundHim(c.x, c.y, c.z, dx / D, dy / D, dz / D, Math.max(0.1, D - 0.5)) === null; } }) : null; if (yaw !== null && yaw !== undefined) orbit.yaw = yaw; }
    });
    if (playing && !frozen && (shopT += dt) >= 0.25) { const t = shopT; shopT = 0; guard.run('shop talk', () => talkShop(t)); }
    // sim b4ed07d3 (gameplay ask): no delivery truck stops within 40 m of a live mission marker; sent on change, twice a second
    if (missions && sim && (keepClearT -= dt) <= 0) {
      keepClearT = 0.5;
      const pts = missions.keepClearPoints(), key = pts.map((q) => `${q.x.toFixed(0)},${q.z.toFixed(0)}`).join(';');
      if (key !== keepClearKey) { keepClearKey = key; sim.setKeepClear(pts); }
    }
    if (randomEvents && playing && !frozen && !meal.at && (randomT += dt) >= 1) { const t = randomT; randomT = 0; guard.run('random events', () => randomEvents!.update(t)); }
    castBodies.update(); if (playing) guard.run('cast stage', () => castStage.update(dt));
    for (const c of companions) guard.run('companions', () => {
      if (c.cast.down) { c.ch.update(dt); return; } // killed: he lies where he fell
      // 1.6 m off the player's right shoulder, matching the player's pace (engine/companionFollow.ts)
      const o = c.ch.object.position, h = player.heading;
      const f = { x: o.x, z: o.z, vx: c.vx, vz: c.vz, slotH: c.slotH };
      const waits = staying.size > 0 && [...staying].some((w) => c.ch.object.name.startsWith(`character:${w}:`)); // the player has left the way: he does not run after him (mission/MissionRuntime astray)
      const st = waits ? (f.vx = f.vz = 0, { d: 0, run: false }) : followStep(f, { x: player.pos.x, z: player.pos.z, heading: h, vx: player.vel.x, vz: player.vel.z }, dt);
      c.vx = f.vx; c.vz = f.vz; c.slotH = f.slotH; o.x = f.x; o.z = f.z; o.y = heightAt(o.x, o.z) + SIDEWALK_H;
      const v = Math.hypot(c.vx, c.vz);
      c.ch.setLocomotion({ velocity: [c.vx, 0, c.vz], grounded: true, heading: v > 0.2 ? Math.atan2(c.vx, c.vz) : waits || missions?.scenePartner && c.ch.object.name.startsWith(`character:${missions.scenePartner}:`) ? Math.atan2(player.pos.x - o.x, player.pos.z - o.z) : h + Math.PI, // (he looks at whom he is talking to)
        mode: st.run ? 'run' : 'walk' });
      c.ch.update(dt);
    });
    for (let i = leaving.length - 1; i >= 0; i--) guard.run('companions', () => {
      const c = leaving[i], o = c.ch.object.position; c.t += dt;
      if (c.dx === undefined) { const ax = o.x - player.pos.x, az = o.z - player.pos.z, base = Math.atan2(ax, az);
        // away from the lead, but along the front of the house and not into it (a giver stands with his back to his door)
        const way = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.6, -2.6].map((k) => base + k).find((a) => physics.ray(o.x, o.y + 0.9, o.z, Math.sin(a), 0, Math.cos(a), 12, player.collider) === null) ?? base; c.dx = Math.sin(way); c.dz = Math.cos(way); }
      const sp = c.down ? 0 : 1.4; o.x += c.dx! * sp * dt; o.z += c.dz! * sp * dt; o.y = heightAt(o.x, o.z) + SIDEWALK_H;
      if (!c.down) c.ch.setLocomotion({ velocity: [c.dx! * sp, 0, c.dz! * sp], grounded: true, heading: Math.atan2(c.dx!, c.dz!), mode: 'walk' }); c.ch.update(dt);
      const far = Math.hypot(o.x - player.pos.x, o.z - player.pos.z) > 25;
      const v = leaveV.set(o.x, o.y + 1, o.z).project(camera), inView = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      if ((far && !inView) || c.t > 30) { c.ch.object.removeFromParent(); c.ch.dispose(); leaving.splice(i, 1); }
    });
    if (signals && sim) guard.run('signals', () => { sigBuf = sim!.signalStates(sigBuf); signals!.update(dt, sigBuf, camera.position); });
    // street cars to gameplay (cover, ballistics, carjack targets): traffic within 45 m, parked within 70 m, 2 Hz
    if (gp && sim && simReady && (carSyncT -= dt) <= 0) {
      carSyncT = 0.5;
      const P = player.pos, near: { id: string; x: number; y: number; z: number; yaw: number; vclass: string }[] = [];
      for (const v of sim.vehicles) if (Math.abs(v.x - P.x) < 45 && Math.abs(v.z - P.z) < 45) near.push({ id: `traffic:${v.id}`, x: v.x, y: v.y, z: v.z, yaw: v.yaw, vclass: v.vclass });
      for (const c of parkedList) if (Math.abs(c.x - P.x) < 70 && Math.abs(c.z - P.z) < 70 && !driving?.takenParked.has(c.id)) near.push({ id: `parked:${c.id}`, x: c.x, y: c.y, z: c.z, yaw: c.yaw, vclass: c.vclass });
      // the physics cars (owned, stolen, parked by the player): `veh:<id>`, so bullets reach Vehicle.applyHit. Not the one
      // being driven: the player's own rounds start inside it
      for (const o of driving?.cars ?? []) {
        if (o === driving?.car) continue;
        const q = o.v.object.position; if (Math.abs(q.x - P.x) > 60 || Math.abs(q.z - P.z) > 60) continue;
        vehEuler.setFromQuaternion(o.v.object.quaternion, 'YXZ');
        near.push({ id: `veh:${o.v.id}`, x: q.x, y: q.y, z: q.z, yaw: vehEuler.y, vclass: (o.v as unknown as { asset?: { spec?: { cls?: string } } }).asset?.spec?.cls ?? 'sedan' });
      }
      gp.syncCars(near);
    }
    if (parked && sim && simReady) {
      const f = mode === 'onfoot' ? player.pos : camera.position, quarter = Math.floor(worldClock.minutes / 15);
      if (Math.hypot(f.x - parkedAt.x, f.z - parkedAt.z) > 100 || quarter !== parkedAt.q) {
        Object.assign(parkedAt, { x: f.x, z: f.z, q: quarter });
        const R = quality.name === 'low' ? 160 : 260;
        // sim af371c54 kerb vectors: the drawn model's own width sits W/2 + 0.25 m off the kerb line (the id keeps the slot)
        parkedList = sim.parkedCars(f.x, f.z, R).map((c) => {
          const W = parkedModelW?.(c.vclass as string, c.variant), d = W && Number.isFinite(c.kerbOff) ? Math.max(-1, Math.min(1, c.kerbOff - (W / 2 + 0.25))) : 0;
          const x = c.x + (c.kerbX ?? 0) * d, z = c.z + (c.kerbZ ?? 0) * d;
          return { id: parkedId(c.x, c.z), vclass: c.vclass as string, variant: c.variant, x, y: heightAt(x, z), z, yaw: c.yaw, lights: 0 };
        });
      }
      guard.run('parked', () => parked!.setInstances((driving?.takenParked.size ? parkedList.filter((c) => !driving!.takenParked.has(c.id)) : parkedList) as never, camera.position));
    }
    if (!combatants && chars && gp) combatants = createCombatantBodies({ factory: chars as never, scene, gameplay: gp.g as never, playerPos: () => body.object.position, ground: surfaceAt });
    if (!beatPosts && gp && missions) {
      beatPosts = true; // gameplay's beat posts (four fixed posts, five avenue beats), corners resolved by the mission places
      try { const placed = (gp.g as unknown as { registerBeatPosts?(r: (c: string) => { x: number; z: number } | null | undefined): unknown[] }).registerBeatPosts?.((c) => missions!.resolve(c)); console.info('[police] beat posts', placed?.length ?? 0); } catch (e) { console.warn('[police] beat posts', e); }
    }
    prof.mark('missions+companions+parked');
    guard.run('combatants', () => combatants?.update(dt));
    // the mission's named man out on the street is drawn as himself (engine/CastPeds.ts), not as a passer-by
    if (!castPeds && chars && sim && simReady) castPeds = createCastPeds({ build: (who, signal) => castBody(who, 11, signal), player: () => player.pos, elsewhere: (who) => castStage.where(who) !== null });
    // hours have gone by behind the dark (the next job, a night's sleep, a wait at the desk): nobody of a scene that is over still stands there (M1's tenant stood in Mr. Ostrow the evening after, M2)
    { const t = Date.parse(`${worldClock.date}T00:00:00Z`) / 6e4 + worldClock.minutes; if (clockWas !== null && Math.abs(t - clockWas) >= 45) { castStage.sweep(); for (const c of leaving.splice(0)) { c.ch.object.removeFromParent(); c.ch.dispose(); } } clockWas = t; }
    if (ranOut.size && sim) for (const [id, who] of ranOut) if (castStage.where(who) !== null) { ranOut.delete(id); sim.despawnPedById?.(id); }
    if (castPeds && sim) guard.run('cast peds', () => castPeds!.update(dt, sim!.peds, cutSet ? (p) => inCutSet(p.x, p.z) : undefined));
    if (!gunFx && gp) { gunFx = createGunplayFx({ lights: fxLights, scene, camera: () => camera, gameplay: gp.g as never, quality: quality.name, ground: surfaceAt, daylight: () => 1 - lightsOnLevel }); const fx = gunFx; registerWarmup('gunplay-fx', (g) => fx.warmup(g)); }
    guard.run('march', () => marchTick(dt));
    guard.run('gun fx', () => gunFx?.update(dt));
    guard.run('face light', () => ui.cinema.lightFaces(fxLights, renderer.toneMappingExposure)); // cutscenes light faces with the idle pool
    guard.run('talk light', () => talkLight.update(dt, insideWhere && ROOM_PEOPLE.on ? null : cuts.shot, cuts.shot ? speakerBody(cuts.who) : null, fxLights, scene, renderer.toneMappingExposure, insideWhere ? (e) => { const q = personLight(); return interiors!.lightAt(e[0], e[1], e[2], q as never) ? roomSource(q as never, e) : null; } : null)); // and so does a talk in play
    if (!groundItems && gp) groundItems = createGroundItems({ scene, gameplay: gp.g as never, ground: surfaceAt, camera: () => camera });
    guard.run('ground items', () => groundItems?.update());
    guard.run('burden', () => carryLoad(playing ? dt : 0));
    if (gp && mode === 'onfoot' && (body as unknown as { setCover?: unknown }).setCover) applyCover(body as never, (gp.g as unknown as { coverState(): GameplayCover | null }).coverState());
    if (crowd && sim && simReady) guard.run('crowd', () => { (crowd as { setCamera?(c: THREE.Camera): void }).setCamera?.(camera); (crowd as { hour?: number }).hour = (worldClock.minutes / 60) % 24; { const hid = combatants?.hiddenPeds, own = castPeds?.hiddenPeds; crowdFeed.length = 0; for (const a of sim.occupants) if (!castStage.takes(a.x, a.y, a.z) && !(swept() && a.role === 'public_bar' && a.interior === 'interior.arden_lobby') && !(chair.at && Math.abs(chair.at.y - a.y) < 1.2 && Math.hypot(chair.at.x - a.x, chair.at.z - a.z) < 0.6)) crowdFeed.push(a as never); for (const a of sim.peds) if (!own?.has(a.id)) crowdFeed.push(a); /* occupants first: the renderer's per-LOD overflow drops the tail, so a burst sheds street walkers (sim ee4a8492) */ const all = crowdFeed; crowdDrawn = cutSet || hid?.size || unseen.size ? all.filter((p) => !unseen.has(p) && !(cutSet && inCutSet(p.x, p.z, settledPed(p as { pose?: string; booth?: boolean }))) && !hid?.has(p.id as number)) : all; crowd!.setAgents(crowdDrawn as typeof sim.peds); } crowd!.update?.(wdt, camera); }); // the director's camera renders play and cutscenes
    // the sky each car and person hides from the ground under them (the bake holds only what stands still); ?contact=0
    if (contact) guard.run('contact shade', () => {
      const D = VEHICLE_DIMS, car = (c: Mover, k: string) => { const [l, w] = D[k] ?? D.sedan; if (w > 1) contact!.car(c, l, w); };
      contact!.begin(camera);
      for (const x of contact!.staged) if (x.vclass) car(x, x.vclass); else contact!.person(x);
      if (driving) for (const o of driving.cars) { const q = o.v.object; car({ x: q.position.x, y: q.position.y, z: q.position.z, yaw: Math.atan2(2 * (q.quaternion.w * q.quaternion.y + q.quaternion.x * q.quaternion.z), 1 - 2 * (q.quaternion.x ** 2 + q.quaternion.y ** 2)) }, o.vclass); }
      if (traffic && sim && simReady) for (const v of sim.vehicles) if (!cutHold?.hidden.has(v.id)) car(v, v.vclass);
      if (parked && !driving?.takenParked.size) for (const c of parkedList) car(c, c.vclass); else if (parked) for (const c of parkedList) if (!driving!.takenParked.has(c.id)) car(c, c.vclass);
      if (crowd) for (const p of crowdDrawn /* whom a film hides has no shade either: a black patch lay on the crossing at the end of the opening */ as unknown as (Mover & { pose?: string; alive?: boolean; inVehicle?: unknown })[]) if (!p.pose && !p.inVehicle && p.alive !== false) contact!.person(p, (p as unknown as { id: number }).id);
      for (const c of companions) contact!.person(c.ch.object.position, -c.ch.object.id);
      if (body.object.visible && !driving?.car) contact!.person(body.object.position, -body.object.id);
      contact!.end();
    });
    prof.mark('combat bodies+fx+crowd');
    checkSize(); // no layout read per frame: DPR only, plus a 2 s off-frame size probe
    // A menu over the game (pause hub, shop, any modal) holds the last frame instead of re-rendering the
    // city behind it: same picture, a fraction of the GPU and battery (and the canvas keeps its last
    // presented frame). Render again on any resize, which clears the drawing buffer.
    const hold = ui.hub.open || (ui.state === 'play' && ui.paused) || (ui.state === 'cutscene' && ui.cinema.paused);
    guard.run('audio', () => audioGlue?.update(dt, camera, worldClock, hold, player.pos));
    prof.mark('audio');
    const vw = view.width, vh = view.height;
    // Battery on phones (engine): the title drift renders at 24 fps on touch devices.
    const capTitle = ui.state === 'title' && input.isTouch && frameCount > 3 && t - lastRenderT < 1000 / 24;
    if (!gpuDead && (!capTitle || resized) && (resized || !hold || heldFrames < 2 || vw !== heldW || vh !== heldH)) { guard.run('render', () => {
      // class warm-up frames (render/warmup.ts): one representative per mesh class drawn for real, then restored
      // oversight 9.3.1: a pass held in play (no veil) is not dropped: after 5 s held it draws one class at a time on
      // frames with headroom (every 4th frame), until the veil returns or it completes.
      // The reps draw 400 m under the camera, so an idle slice costs time, never a visible change
      // "headroom": under 14 ms, or (a slow device where no frame is) no slower than this session's typical frame, so
      // a slice never lands on a hitch frame (an EMA of the frame time)
      warmFrameEma = warmFrameEma ? warmFrameEma * 0.95 + rawDt * 50 : rawDt * 1000;
      // 9.3.2 (PERF gate): idle play slices are opt-in (?idlewarm=1). Even one class can link a new pipeline on a play
      // frame, so by default a held pass waits for the next veil (its group stays hidden meanwhile)
      const idleSlice = idleWarm && !!warm && warm.frames > 0 && !warmHidden() && warm.heldAt !== undefined && t - warm.heldAt > 5000 && (rawDt * 1000 < 14 || rawDt * 1000 <= warmFrameEma * 1.05) && frameCount % 4 === 0 && warm.next < warm.set.count;
      // the slice cost baseline is measured in the pass's own scene (PERF, 01036f2d Low: the title-frame baseline was far
      // cheaper than the arrival scene with the 9.4 heroes, so every slice read as expensive: 243 classes in 207 slices):
      // a plain frame (group hidden) before the first slice and after every 8th
      const baseFrame = !!warm && warm.frames > 0 && warmHidden() && warm.next < warm.set.count && (warm.baseMs === undefined || warm.sinceBase >= 8);
      const w = warm && warm.frames > 0 && !baseFrame && (titleViewDrawn || warm.tag !== 'title') && (warmHidden() || idleSlice) ? warm : null, slice = !!w && w.next < w.set.count, linksBefore = links.pending(), r0 = performance.now();
      if (w && idleSlice) w.n = 1;
      if (w) { w.group.visible = true; builds.watch = new Set(slice ? w.set.apply(w.next, w.next + w.n) : w.set.apply()); } else builds.watch = null;
      // PERF's rule (9.3): no warm slice on a visible play frame; a pass that does is named in the load report once.
      // A pass held with no veil goes on in idle slices (above) instead of being dropped (9.3.1)
      if (warm && warm.frames > 0 && !w && !baseFrame) {
        if (warm.heldAt === undefined) { warm.heldAt = t; loadReport.mark(`warm-${warm.tag} held at slice ${warm.slices}: waiting for the veil${idleWarm ? ' (idle slices after 5 s)' : ''}`); }
        // every class drawn in idle slices: finish here (the closing all-classes frame is only drawn behind a veil)
        else if (warm.next >= warm.set.count) { loadReport.mark(`warm-${warm.tag} ${warm.set.count} classes in ${warm.slices} slices (finished in idle play slices)`); warm.done(); warm = null; }
      } else if (warm && w && !idleSlice) warm.heldAt = undefined;
      const draw = () => {
        // the lens within a hand of him (a small room, a wall behind): an arm filled the picture. He is left out of that frame
        const hide = lensClose && !orbit.shot && mode === 'onfoot' && uiRef.ui?.state === 'play' && body.object.visible; if (hide) body.object.visible = false;
        // nor anybody of the street who stands in the lens (a passer-by's hair filled M1's walk up Broadway)
        const inLens: THREE.Object3D[] = []; if (mode === 'onfoot' && uiRef.ui?.state === 'play' && crowd) for (const c of crowd.object.children) if (c.visible && c.name.startsWith('character:') && Math.abs(c.position.y + 1 - camera.position.y) < 1.3 && Math.hypot(c.position.x - camera.position.x, c.position.z - camera.position.z) < 0.8) { c.visible = false; inLens.push(c); }
        if (postfx && !benchFlags.noPost) postfx.render(); else renderer.render(scene, camera); if (hide) body.object.visible = true; for (const c of inLens) c.visible = true;
      };
      leadRoot = body.object;
      // in play the builds get 4 ms, or 15 % of a frame that is long anyway: a slow machine must not wait in frames
      const unseenFrame = !!uiRef.ui?.cinema.holding; links.hurry = unseenFrame; links.syncMs = frameBudget(rawDt * 1000, warmHidden()); // a scene still behind black: nobody sees a long frame, everybody waits for the end of it
      try { shadowWarm.begin(); builds.frame(unseenFrame ? 500 : warmHidden() ? Math.max(12, renderBaseMs) : nearStreet.catchingUp ? Math.min(1500, Math.max(8, rawDt * 500)) : Math.min(300, Math.max(4, rawDt * 150)), () => frameState.draw(() => { if (linkMode !== 'hidden' || w || warmHidden()) links.run(draw); else draw(); })); drawnFrames++; }
      finally {
        shadowWarm.end();
        if (w) {
          w.set.restore(); w.group.visible = false;
          if (slice) {
            // sized by what the slice ADDS to a normal frame's render (a slow device's baseline is not the slice's cost:
            // SwiftShader renders take ~1 s, which held every slice at one class, ~200 slices on Low after vehicles 9adfd983)
            const ms = performance.now() - r0 - (w.baseMs ?? renderBaseMs); w.sinceBase++;
            // the slice is done once nothing of it was put off and its links are in and drawn. Moving on earlier left programs
            // linked but never drawn: their first draw (when the driver really compiles) came later, many at once
            if (!builds.watchedSkipped && linksBefore === 0 && links.pending() === 0) { w.next += w.n; w.slices++; w.n = ms < 12 ? Math.min(w.n * 2, 64) : ms > 24 ? Math.max(1, w.n >> 1) : w.n; }
          } else if (links.pending() > 0 || builds.watchedSkipped > 0) { /* the pass counts as drawn once its links are in (they run off the main thread) */ }
          else if (--w.frames === 0) { loadReport.mark(`warm-${w.tag} ${w.set.count} classes in ${w.slices} slices (${links.stats.started} links off the main thread)`); w.done(); warm = null; }
        } else {
          const ms = performance.now() - r0;
          if (baseFrame && warm) { warm.baseMs = warm.baseMs === undefined ? ms : warm.baseMs * 0.5 + ms * 0.5; warm.sinceBase = 0; }
          else renderBaseMs = renderBaseMs ? renderBaseMs * 0.9 + ms * 0.1 : ms;
        }
      }
    }); lastRenderT = t; }
    heldFrames = hold ? heldFrames + 1 : 0; heldW = vw; heldH = vh;
    prof.mark('render submit'); prof.end();
    if (frameCount === 0) loadReport.mark('first-frame');
    loadReport.frameCpu(performance.now() - cpu0); perfSamples.cpu.push(performance.now() - cpu0);
    if (bench && frameCount > 0 && (ui.state === 'play' || mode === 'photo') && world.idle && (player.active || mode === 'photo')) bench.update(dt, rawDt * 1000, performance.now() - cpu0, lastGpuMs);
    if (bench?.done && !benchPanel && !benchFromUi) { benchPanel = true; bench.showPanel(reportText()); } // UI draws its own panel
    // title benchmark (engine/tier.ts): GPU ms of the real title frame with the full Ultra pass list, every 2nd frame
    // once the title is settled; 60 samples, median at 1080p -> keep Ultra, Ultra at 0.77, or step down to High's passes
    if (tierBench.state === 'run') {
      if (ui.state !== 'title') { tierBench.state = 'aborted'; tierBench.note = 'left the title before it finished (not cached; re-runs next start)'; loadReport.mark('tier-bench aborted'); }
      else if (titleReady && world.idle && !warm && !warmPending && frameCount % 2 === 0) {
        if (++tierBench.skip > 30) void renderer.resolveTimestampsAsync().then((ms) => { if (typeof ms === 'number' && ms > 0 && tierBench.state === 'run') tierBench.samples.push(ms); }).catch(() => undefined);
        if (tierBench.samples.length >= 60 || tierBench.skip > 600) finishTierBench();
      }
    }
    if (trackGpu && !benchFlags.noResolve && frameCount % 6 === 0) {
      const be = renderer.backend as unknown as { trackTimestamp?: boolean };
      perfSamples.gpuAvailable = !!be.trackTimestamp;
      if (be.trackTimestamp) void renderer.resolveTimestampsAsync().then((ms) => { gpuPasses?.collect(); if (typeof ms === 'number' && ms > 0) { perfSamples.gpu.push(ms); lastGpuMs = ms; } }).catch(() => undefined);
    }
    frameCount++;

    const p = mode === 'onfoot' ? body.object.position : camera.position;
    if ((locT -= dt) <= 0) { locT = 0.5; loc = { district: locator.district(p.x, p.z), crossing: locator.intersection(p.x, p.z) }; streetLabel = loc.crossing; }
    if ((hudT -= dt) <= 0) {
      hudT = 0.25;
      const s = frames.summary();
      const info = renderer.info.render;
      const [lon, lat] = unproject(p.x, p.z);
      hud.set(
        `TENDERLOIN '74  phase 2  [${backend.toUpperCase()} | ${quality.name}]\n` +
        `frame ${s.avg.toFixed(2)} ms avg  ${s.p95.toFixed(2)} p95  (${s.fps.toFixed(0)} fps)\n` +
        `draws ${info.drawCalls}  tris ${(info.triangles / 1000).toFixed(0)}k\n` +
        `chunks lod0 ${world.stats.lod0}  lod1 ${world.stats.lod1}  loading ${world.stats.loading}  phys ${physics.stats.chunksWithColliders}\n` +
        `pos ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}  ${lat.toFixed(5)}, ${lon.toFixed(5)}\n` +
        `${mode}${mode === 'onfoot' ? `  ${player.mode} ${Math.hypot(player.vel.x, player.vel.z).toFixed(1)} m/s ${player.grounded ? 'grounded' : 'air'}${player.climbing ? ' climbing' : ''}${player.active ? '' : ' (waiting for ground)'}` : ''}  ${party.active.displayName}\n` +
        (gp ? `gameplay ${gp.lastMs.toFixed(2)} ms  hp ${gp.g.hud()?.hp.toFixed(0) ?? '-'}  ctx ${gpContext ?? '-'}\n` : '') + (sim ? `sim ${simReady ? `${sim.vehicles.length} cars ${sim.peds.length} peds ${sim.lastUpdateMs.toFixed(2)} ms` : 'loading'}\n` : '') +
        `near ${loc.crossing}  ui ${ui.state}  hud ${ui.hud.cost.frame.toFixed(2)} ms  minimap ${ui.hud.minimap.cost.draw.toFixed(2)} ms\n` +
        `input ${input.activeDevice}${input.pad.connected ? ` (${input.pad.id.slice(0, 40)})` : ''}`,
      );
    }
  });
}

main().catch((e) => {
  console.error(e);
  const el = document.getElementById('loading');
  if (el) el.textContent = `Failed to start: ${(e as Error).message}`;
});
