import assert from "node:assert/strict";
// Explicit, permanent tokens and city-centre coordinates; not airport/office locations.
// The six reviewed city subjects intentionally use the original y=85 skyline baseline.
// Outline, interior decoration and solid silhouettes remain separate. Windows are
// not sky openings; the central Charminar arch is a deliberate through-opening.
const entries = [
  ["INPNQ","IN-MH","Maharashtra","马哈拉施特拉邦","浦那","Pune",18.520,73.855,"Poona","Shaniwar Wada","星期六宫",
    "M65 85V58H76V47H91V42H106V47H121V58H137V50H146V34H158V28H202V34H214V50H223V58H239V47H254V42H269V47H284V58H295V85Z",
    "M65 63H137M223 63H295M146 40H214M146 50H214M166 85V69Q180 55 194 69V85M83 71H102M258 71H277",
    [[180,45],[90,55],[265,75]],[[180,18],[130,40]]],
  ["INHYD","IN-TG","Telangana","特伦甘纳邦","海得拉巴","Hyderabad",17.384,78.456,"","Charminar","查米纳塔",
    "M106 85V39H102V32H109V24Q116 11 123 24V32H130V39H126V85Z M234 85V39H230V32H237V24Q244 11 251 24V32H258V39H254V85Z M126 85V45H234V85H197V73Q180 49 163 73V85Z M143 45V28H139V22H146V16Q152 6 158 16V22H165V28H161V45Z M199 45V28H195V22H202V16Q208 6 214 16V22H221V28H217V45Z",
    "M106 49H126M106 62H126M234 49H254M234 62H254M126 52H234M172 45V36H188V45",
    [[180,55],[116,55],[244,70],[152,32]],[[180,78],[90,38],[180,22]]],
  ["INBLR","IN-KA","Karnataka","卡纳塔克邦","班加罗尔","Bengaluru",12.972,77.594,"Bangalore","Vidhana Soudha","维达纳议会大厦",
    "M48 85V64H66V52H84V64H125V55H146V43H153V35Q180 9 207 35V43H214V55H235V64H276V52H294V64H312V85Z M74 52V46Q75 35 84 31Q93 35 94 46V52Z M266 52V46Q267 35 276 31Q285 35 286 46V52Z",
    "M48 72H312M146 43H214M153 35H207M180 23V15M140 85V65M154 85V65M168 85V65M192 85V65M206 85V65M220 85V65M76 77H114M246 77H284",
    [[180,39],[100,69],[280,44]],[[130,40],[225,38],[56,48]]],
  ["INMAA","IN-TN","Tamil Nadu","泰米尔纳德邦","金奈","Chennai",13.088,80.278,"Madras|晨奈","Chennai Central Station","金奈中央车站",
    "M47 85V61L77 48L107 61V68H133V58H157V35H151L180 10L209 35H203V58H227V68H253V61L283 48L313 61V85Z",
    "M47 68H133M227 68H313M157 42H203M157 57H203M170 85V71Q180 59 190 71V85M173 47Q180 36 187 47Q180 58 173 47Z M64 75H91M269 75H296",
    [[180,31],[180,61],[77,60],[283,65]],[[138,42],[222,41],[32,62]]],
  ["INCCU","IN-WB","West Bengal","西孟加拉邦","加尔各答","Kolkata",22.563,88.363,"Calcutta","Victoria Memorial","维多利亚纪念堂",
    "M54 85V68H72V56H88V48Q100 30 112 48V56H128V68H140V48H151V42Q151 24 180 15Q209 24 209 42V48H220V68H232V56H248V48Q260 30 272 48V56H288V68H306V85Z",
    "M54 74H306M151 42H209M140 48H220M180 15V7M177 10H183M156 85V62M168 85V62M192 85V62M204 85V62M82 62H118M242 62H278",
    [[180,34],[100,50],[260,60],[140,77]],[[125,45],[235,45],[180,3]]],
  ["INGGN","IN-HR","Haryana","哈里亚纳邦","古尔冈","Gurugram",28.4601,77.02635,"Gurgaon|古尔格拉姆","DLF Cyber City Skyline","DLF 网络城天际线",
    "M43 85V59L77 49V85Z M87 85V40L126 33V85Z M137 85V45H148V22L179 10L211 22V85Z M222 85V36L261 45V85Z M272 85V53L315 62V85Z",
    "M50 67L71 61M50 74L71 68M95 49L118 45M95 60L118 56M95 71L118 67M148 29L179 18L211 29M179 18V85M148 45L179 34L211 45M148 60L179 49L211 60M148 74L179 63L211 74M230 51L253 57M230 65L253 71M280 66L307 72",
    [[165,38],[110,62],[240,70],[292,74]],[[132,25],[216,25],[267,40]]],
];
export function indiaPack(artwork, reserved, unique, tombstones) {
  const areas=[], rows=[], art={};
  for (const [code, iso, region, regionZh, zh, en, lat, lon, alias, subject, subjectZh, silhouette, detailPath] of entries) {
    assert(/^IN[A-Z]{3}$/.test(code) && !reserved.has(code) && !unique.has(code) && !tombstones.includes(code), code);
    assert(lat>=8 && lat<=37 && lon>=68 && lon<=98 && zh && en && subject && subjectZh, code);
    unique.add(code);
    const area=areas.length;
    areas.push([iso,region,regionZh]);
    rows.push([code,area,"",0,zh,en,Math.round(lat*1e4),Math.round(lon*1e4),alias]);
    const id="in-"+code.slice(2).toLowerCase();
    art[iso]=[id,subject,subjectZh];
    artwork[id]={path:"M8 85H352"+silhouette,maskPath:silhouette,detailPath,outline:true,sky:{stars:[[32,17],[75,12],[125,16],[248,12],[292,20],[329,14]]}};
  }
  assert.equal(new Set(areas.map(a=>a[0])).size,6);
  return {areas,kinds:["city"],rows,art};
}
