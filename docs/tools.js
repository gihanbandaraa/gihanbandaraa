const zones = {
  colombo: "Asia/Colombo", london: "Europe/London", tokyo: "Asia/Tokyo",
  dubai: "Asia/Dubai", newyork: "America/New_York", utc: "UTC"
};

function clock(zone) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: zones[zone.toLowerCase()] ?? zone,
    dateStyle: "short", timeStyle: "short"
  });
}

function convertTime(input) {
  const [time, from, to, extra] = input.split(/\s+/);
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) || !from || !to || extra) {
    throw Error("Use time HH:MM FROM TO with city aliases or IANA zones.");
  }
  const source = clock(from);
  const destination = clock(to);
  const date = source.format(new Date()).slice(0, 10);
  const target = Date.parse(date + "T" + time + "Z");
  const offsets = new Set();
  for (const hours of [-24, 0, 24]) {
    const sample = target + hours * 3600000;
    offsets.add(Date.parse(source.format(sample).replace(" ", "T") + "Z") - sample);
  }
  const matches = [...offsets].map(offset => target - offset)
    .filter(instant => source.format(instant) === date + " " + time);
  if (!matches.length) throw Error("That local time is skipped by a clock change.");
  return matches.map(instant => destination.format(instant) + " " + to).join("\n");
}

function timestamp(input) {
  if (!input) return String(Math.floor(Date.now() / 1000));
  if (!/^-?\d+$/.test(input)) throw Error("Enter Unix seconds or milliseconds.");
  const value = Number(input);
  const date = new Date(input.replace("-", "").length > 10 ? value : value * 1000);
  if (!Number.isFinite(date.getTime())) throw Error("Timestamp outside the supported range.");
  return date.toISOString();
}

function compare(input) {
  const parts = input.split(/\r?\n---\r?\n/);
  if (parts.length !== 2) throw Error("Separate the two texts with --- on its own line.");
  const [before, after] = parts.map(text => text.split(/\r?\n/));
  const changes = [];
  for (let i = 0; i < Math.max(before.length, after.length); i++) {
    if (before[i] === after[i]) continue;
    if (i < before.length) changes.push("- " + (i + 1) + "  " + before[i]);
    if (i < after.length) changes.push("+ " + (i + 1) + "  " + after[i]);
  }
  return changes.join("\n") || "Identical text";
}

function testPattern(input) {
  const match = input.match(/^\/(.+)\/([dgimsuvy]*)\s+([\s\S]+)$/);
  if (!match) throw Error("Use regex /pattern/flags text");
  return new Promise((resolve, reject) => {
    const worker = new Worker("regex.js");
    const timer = setTimeout(() => finish(reject, Error("Pattern timed out.")), 1500);
    function finish(callback, result) {
      clearTimeout(timer);
      worker.terminate();
      callback(result);
    }
    worker.onmessage = ({ data }) => data.error
      ? finish(reject, Error(data.error))
      : finish(resolve, data.output);
    worker.onerror = () => finish(reject, Error("Cannot start regex worker. Open the hosted app."));
    worker.postMessage(match.slice(1));
  });
}

export const tools = {
  json: ["Format JSON", 'json format {"status":"ok","count":3}', input => {
    if (!/^format\s+/.test(input)) throw Error("Use json format followed by JSON.");
    return JSON.stringify(JSON.parse(input.slice(6)), null, 2);
  }],
  time: ["Convert time", "time 18:30 Colombo London", convertTime],
  uuid: ["Generate UUID", "uuid", () => crypto.randomUUID()],
  timestamp: ["Unix time", "timestamp 1700000000", timestamp],
  diff: ["Compare lines", "diff hello\n---\nhello world", compare],
  regex: ["Test a pattern", "regex /[a-z]+/gi Hello world", testPattern],
  help: ["Usage guide", "help", () => Object.values(tools).map(([description, example]) =>
    description + "\n  " + example).join("\n\n") +
    "\n\nTime uses today's date in the source zone. Use IANA names or " +
    Object.keys(zones).join(", ") + ".\nBare timestamp returns the current Unix time.\nclear clears the screen and history."]
};
