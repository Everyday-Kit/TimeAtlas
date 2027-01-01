import type { EventRow } from "../domain/events-model";

type Pair = readonly [string, string];
export type Education = {
  what: Pair;
  value: Pair;
  how: Pair;
  caution: Pair;
};
const entry = (what: Pair, value: Pair, how: Pair, caution: Pair): Education =>
  ({ what, value, how, caution });
const localSky: Pair = ["Visibility depends on your location, horizon, cloud cover and light pollution.", "实际能否看到取决于所在地、地平线遮挡、云量和光污染。"];
const phases: Record<string, Education> = {
  newMoon: entry(
    ["The Moon lies roughly in the Sun's direction. Its sunlit side faces mostly away from Earth.", "月球大致位于太阳方向，朝向地球的一面基本没有被太阳照亮。"],
    ["There is usually no Moon to see, but a darker night is good for faint stars and the Milky Way.", "通常看不到新月，但夜空较暗，适合观赏暗弱星星和银河。"],
    ["Choose a dark site after twilight; check when the Moon is below the horizon.", "选择远离灯光的地点，在天黑后、月球位于地平线下时观星。"],
    ["Do not search for the Moon near the Sun with binoculars or a telescope.", "不要用双筒望远镜或天文望远镜在太阳附近寻找月球。"]),
  firstQuarter: entry(
    ["We see about half of the Moon's disk illuminated as it waxes toward full.", "月球正在由新月变成满月，我们看到的月面约有一半是亮的。"],
    ["Shadows near the light-dark boundary reveal craters and mountains particularly well.", "明暗交界附近的阴影让环形山和山脉更容易辨认。"],
    ["Look during the afternoon or evening. Start with the naked eye; binoculars reveal more detail.", "下午或傍晚寻找月球，肉眼即可观察，双筒望远镜能看见更多细节。"], localSky),
  fullMoon: entry(
    ["The Moon is roughly opposite the Sun and its Earth-facing disk appears almost fully lit.", "月球大致位于太阳的相反方向，朝向地球的月面几乎全部被照亮。"],
    ["A bright Moon is easy to see and photograph, but its light hides faint stars.", "满月明亮，容易欣赏和拍摄，但月光会掩盖暗弱星星。"],
    ["Look around sunset as it rises, or during the night. No telescope is necessary.", "可在日落前后寻找升起的月球，或在夜间欣赏，不需要望远镜。"], localSky),
  lastQuarter: entry(
    ["The Moon is waning toward new Moon; about half of its visible disk is illuminated.", "月球正由满月走向新月，能看到约一半的亮面。"],
    ["The light-dark boundary is useful for seeing lunar terrain from a different lighting angle.", "明暗交界能以不同的光照角度呈现月面地形。"],
    ["Look in the second half of the night or the morning, with eyes or binoculars.", "在后半夜或清晨寻找月球，用肉眼或双筒望远镜观测。"], localSky),
};
const superFull = entry(
  ["A full Moon occurs relatively close to Earth. TimeAtlas uses a center-to-center distance of at most 360,000 km at full Moon.", "满月时月球距离地球相对较近。TimeAtlas 采用满月时地月中心距离不超过 36 万公里的定义。"],
  ["It can look slightly larger and brighter than a more distant full Moon, but the difference is often hard to notice unaided.", "它比距离较远的满月看起来略大、略亮，但肉眼通常不容易察觉差别。"],
  ["Enjoy it around moonrise or during the night; compare photos taken at the same focal length.", "可在月升时或夜间欣赏；想比较大小，可使用相同焦距拍摄不同满月。"],
  ["Supermoon has no universal official cutoff; the Moon near the horizon can also appear larger because of an optical illusion.", "超级月亮没有统一的官方距离标准；地平线附近的月亮还可能因视觉错觉显得更大。"]);
const solar: Record<string, Pair> = {
  total: ["The Moon can completely cover the Sun for observers in a narrow path.", "在狭窄的全食带内，月球可以完全遮住太阳。"],
  annular: ["The Moon appears too small to cover the entire Sun, leaving a bright ring.", "月球的视直径不足以遮住整个太阳，留下明亮的光环。"],
  hybrid: ["Along different portions of its central path, the same eclipse appears total or annular.", "同一次日食在中心食带的不同区段可呈现日全食或日环食。"],
  partial: ["The Moon covers only part of the Sun's visible disk.", "月球只遮住太阳视圆面的一部分。"],
};
const lunar: Record<string, Pair> = {
  total: ["The entire Moon enters Earth's darkest shadow and may turn reddish.", "整个月球进入地球最暗的本影，可能呈现红铜色。"],
  partial: ["Only part of the Moon enters Earth's darkest shadow.", "只有部分月面进入地球的本影。"],
  penumbral: ["The Moon passes through Earth's lighter outer shadow. Its dimming may be very subtle.", "月球经过地球较淡的半影，月面变暗可能非常轻微。"],
};
const seasons: Record<string, Pair> = {
  mar_equinox: ["The Sun crosses the celestial equator northward; spring begins astronomically in the Northern Hemisphere and autumn in the Southern Hemisphere.", "太阳向北越过天球赤道，北半球进入天文学意义上的春季，南半球进入秋季。"],
  sep_equinox: ["The Sun crosses the celestial equator southward; autumn begins astronomically in the Northern Hemisphere and spring in the Southern Hemisphere.", "太阳向南越过天球赤道，北半球进入天文学意义上的秋季，南半球进入春季。"],
  jun_solstice: ["The Sun reaches its northernmost annual position relative to the celestial equator.", "太阳到达一年中相对天球赤道最偏北的位置。"],
  dec_solstice: ["The Sun reaches its southernmost annual position relative to the celestial equator.", "太阳到达一年中相对天球赤道最偏南的位置。"],
};
export function education(e: EventRow): Education {
  switch (e.type) {
    case "phase": return e.subtype === "fullMoon" && (e.distance ?? Infinity) <= 360000 ? superFull : phases[e.subtype] ?? phases.fullMoon!;
    case "solar": return entry(
      solar[e.subtype] ?? solar.partial!,
      ["An eclipse changes the appearance of the daytime sky, but the global maximum is not the same as your local maximum.", "日食会改变白昼天空的景象，但全球食甚并不等于你所在地的食甚。"],
      ["Check local circumstances first. Use a safe indirect projection method or properly certified eclipse viewers.", "先查看当地可见性。使用安全的间接投影法，或符合标准的日食观测镜。"],
      ["Never look directly at the Sun without proper protection. Use ISO 12312-2 solar viewers throughout; ordinary sunglasses are unsafe. Never use unfiltered binoculars or telescopes, and never use this app to decide when to remove protection.", "严禁无防护直视太阳。全程使用符合 ISO 12312-2 的日食观测镜，普通太阳镜无效。严禁用未装专用太阳滤镜的望远镜观日，也不要依据本应用判断何时摘除防护。"]);
    case "lunar": return entry(
      lunar[e.subtype] ?? lunar.partial!,
      e.subtype === "penumbral" ? ["This is often barely noticeable; do not expect a dramatic red Moon.", "这种月食往往很难察觉，不要期待明显的红月亮。"] : ["You can watch the shadow move across the Moon over time.", "可以观察地球阴影逐渐经过月面的过程。"],
      ["Look at the Moon during the local eclipse while it is above the horizon. Naked-eye viewing is safe; binoculars are optional.", "在当地月食发生且月球位于地平线上方时观测。肉眼观赏是安全的，也可使用双筒望远镜。"], localSky);
    case "elongation": return entry(
      e.east ? ["An inner planet reaches its greatest apparent angular separation east of the Sun in this cycle.", "内行星在本轮周期中达到太阳以东的最大视角距。"] : ["An inner planet reaches its greatest apparent angular separation west of the Sun in this cycle.", "内行星在本轮周期中达到太阳以西的最大视角距。"],
      ["This often makes Mercury or Venus easier to find against twilight, though local geometry matters.", "这通常是寻找水星或金星的较好机会，但仍取决于当地天空中的位置。"],
      e.east ? ["After sunset, look toward the western sky on clear evenings near the event.", "事件前后几天，日落后在西方天空寻找行星。"] : ["Before sunrise, look toward the eastern sky on clear mornings near the event.", "事件前后几天，日出前在东方天空寻找行星。"],
      ["Never aim binoculars or a telescope near the Sun. Greatest separation does not guarantee a high altitude.", "不要将望远镜指向太阳附近。最大角距不代表行星一定处于较高的地平高度。"]);
    case "opposition": return entry(
      ["An outer planet appears roughly opposite the Sun in Earth's sky.", "从地球看，外行星大致位于太阳的相反方向。"],
      ["It is usually visible for much of the night and near a favorable observing period.", "它通常在夜间较长时间可见，处于较适合观测的时期。"],
      ["Check the planet's local position after dark. Bright planets are visible unaided; Uranus and Neptune generally need optical aid and a finder chart.", "天黑后查询行星位置。明亮行星可用肉眼观察；天王星和海王星一般需要光学设备和寻星图。"], localSky);
    case "conjunction": return entry(
      ["Two planets appear close together in our line of sight even though their actual distances from each other remain enormous.", "两颗行星在地球的视线中看起来很接近，但它们实际仍相距遥远。"],
      ["The pairing makes an appealing sight and can help you recognize both planets.", "两颗行星同框的景象适合欣赏，也能帮助辨认它们。"],
      ["Check their local altitude and twilight conditions; look near the listed date when both are above the horizon and away from the Sun.", "查看当地高度和晨昏条件，在日期前后、两颗行星均在地平线上方且远离太阳时寻找。"], localSky);
    case "meteor": return entry(
      ["Earth passes through debris left by a comet or asteroid; small particles enter the atmosphere and briefly glow.", "地球穿过彗星或小行星留下的尘埃带，微小颗粒进入大气后短暂发光。"],
      ["You may see several shooting stars over time, not a continuous shower. The number varies widely.", "一段时间内可能看到多颗流星，而不是持续不断的流星雨；实际数量差异很大。"],
      ["Choose a dark, open site, let your eyes adapt, and watch a broad area of sky without binoculars. Check the radiant and Moon conditions.", "选择黑暗开阔的地点，让眼睛适应黑暗，用肉眼观察大片天空，并关注辐射点和月光条件。"],
      ["The listed date is a typical peak date, not an exact annual forecast or a guaranteed meteor count.", "所列日期是典型高峰日，不是当年的精确高峰预测，也不保证流星数量。"]);
    case "season": return entry(
      seasons[e.subtype] ?? seasons.mar_equinox!,
      ["This marks a seasonal turning point rather than a sudden visual spectacle.", "它标记季节变化的节点，并不是瞬间出现的天文奇观。"],
      ["Compare daylight duration and sunrise or sunset direction over several weeks.", "连续几周比较白昼长度和日出、日落方位的变化。"],
      ["Day and night are not exactly equal at an equinox everywhere; local daylight also depends on latitude and refraction.", "分点时并非各地昼夜都严格等长；当地日照还受纬度及大气折射影响。"]);
  }
}
