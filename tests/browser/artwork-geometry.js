// Exercise the real card mask and icons, isolated from text and card opacity.
// Probe coordinates are hand-picked from the outlines, never from maskPath.
async ({ points, pack }) => {
  const scale = 3,
    width = 360 * scale,
    height = 155 * scale;
  const surface = document.createElement("canvas");
  surface.width = width;
  surface.height = height;
  const ctx = surface.getContext("2d", { willReadFrequently: true });
  const stats = {
    solids: 0,
    sky: 0,
    originalLeaks: 0,
    drawings: 0,
    centers: 0,
    hidden: 0,
    visible: 0,
  };
  const source = document.querySelector("#cards .atlas-outline");
  const sun = source.querySelector(".atlas-day-art"),
    moon = source.querySelector(".atlas-sky-moon");
  const xml = new XMLSerializer();
  const raster = async (s) => {
    const image = new Image();
    image.src =
      "data:image/svg+xml," + encodeURIComponent(xml.serializeToString(s));
    await image.decode();
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0);
    return ctx.getImageData(0, 0, width, height).data;
  };
  const alpha = (data, x, y) =>
    data[
      4 * (Math.floor((y + 50) * scale) * width + Math.floor(x * scale)) + 3
    ];
  const element = (name) => document.createElementNS(source.namespaceURI, name);
  const rect = element("rect");
  for (const [key, val] of Object.entries({
    width: 360,
    height: 155,
    y: -50,
    fill: "white",
  }))
    rect.setAttribute(key, val);
  const sweep = element("g");
  // Include the full common sky band and deliberately below-horizon icons.
  for (const body of [sun, moon]) {
      const start = 24, end = 336;
      for (const y of [-30, 13, 35.5, 60, 85, 95]) {
        for (let i = 0; i <= 10; i++) {
          const icon = body.cloneNode(true);
          icon.style.opacity = "1";
          icon.setAttribute(
            "transform",
            `translate(${start + ((end - start) * i) / 10} ${y})`,
          );
          if (body === moon)
            icon
              .querySelector("path")
              .setAttribute("transform", `rotate(${(i % 4) * 90})`);
          sweep.append(icon);
        }
      }
  }
  const svg = source.cloneNode(true);
  svg.setAttribute("width", width);
  svg.setAttribute("height", height);
  svg.setAttribute("viewBox", "0 -50 360 155");
  svg.replaceChildren(sweep);
  const reference = await raster(svg);
  const lit = [];
  for (let i = 3; i < reference.length; i += 4)
    if (reference[i] >= 220) lit.push(i);
  if (!lit.length) throw Error("Empty synthetic sky");
  for (const card of document.querySelectorAll("#cards .atlas-outline")) {
    const s = card.cloneNode(true);
    const d = s
      .querySelector(".atlas-outline-buildings path")
      .getAttribute("d");
    const id = Object.keys(points).find((key) => pack[key].path === d);
    const mask = s.querySelector("mask"),
      fill = mask.querySelector('path[fill="black"]');
    const layer = s.querySelector("[mask]");
    const celestial = layer.querySelector(".atlas-celestial-layer");
    const horizon = s.querySelector("clipPath");
    if (celestial.getAttribute("clip-path") !== "url(#" + horizon.id + ")" ||
        Number(horizon.querySelector("rect").getAttribute("height")) !== 135)
      throw Error("Wrong horizon " + id);
    if (
      !id ||
      fill?.getAttribute("d") !== pack[id].maskPath ||
      layer.getAttribute("mask") !== "url(#" + mask.id + ")"
    )
      throw Error("Wrong mask " + id);
    s.setAttribute("width", width);
    s.setAttribute("height", height);
    s.setAttribute("viewBox", "0 -50 360 155");
    s.querySelector(".atlas-outline-buildings").remove();
    layer.replaceChildren(rect);
    const [solids, holes] = points[id],
      sky = [...holes, [18, 12], [337, 76]];
    const check = (data) => [
      ...solids.filter(([x, y]) => alpha(data, x, y) > 10),
      ...sky.filter(([x, y]) => alpha(data, x, y) < 245),
    ];
    const result = check(await raster(s));
    if (result.length)
      throw Error(id + " failed probes " + JSON.stringify(result));
    stats.solids += solids.length;
    stats.sky += sky.length;
    fill.remove();
    const leaks = check(await raster(s));
    if (!leaks.length && id !== "town-Wieliczka")
      throw Error("Insensitive probes " + id);
    stats.originalLeaks += leaks.length;
    mask.querySelector("rect").after(fill);
    if (id === "CN-TJ") {
      fill.setAttribute("d", "M84 86Q180 4 276 86Z");
      if (!check(await raster(s)).some(([x, y]) => x === 180 && y === 69))
        throw Error("Bridge opening not protected");
      fill.setAttribute("d", pack[id].maskPath);
    }
    // Independent Canvas paint of the authored silhouettes. At fully
    // covered/clear pixels check SVG compositing against unmasked icons.
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(0, 50);
    ctx.clearRect(0, -50, 360, 155);
    ctx.lineJoin = ctx.lineCap = "round";
    for (const key of ["maskPath", "path", "detailPath"]) {
      const path = new Path2D(pack[id][key]);
      if (key === "maskPath") ctx.fill(path);
      ctx.lineWidth = key === "maskPath" ? 1.65 : 2.5;
      ctx.stroke(path);
    }
    // The horizon is a separate clip, combined with the foreground only
    // for the dynamic icons. The uniform-mask probes above remain unchanged.
    ctx.fillRect(0, 85, 360, 20);
    ctx.restore();
    const oracle = ctx.getImageData(0, 0, width, height).data;
    celestial.replaceChildren(sweep);
    layer.replaceChildren(celestial);
    const pixels = await raster(s);
    for (const i of lit) {
      // Leave one device pixel for antialiasing and engine-specific joins.
      const neighbors = [i, i - 4, i + 4, i - width * 4, i + width * 4];
      if (neighbors.every((n) => oracle[n] === 255)) {
        if (pixels[i] > 10) throw Error(id + " leaked at " + i);
        stats.hidden++;
      } else if (neighbors.every((n) => oracle[n] === 0)) {
        if (Math.abs(pixels[i] - reference[i]) > 10)
          throw Error(id + " overmasked at " + i);
        stats.visible++;
      }
    }
    stats.centers += sweep.childElementCount;
    stats.drawings++;
  }
  return stats;
};
