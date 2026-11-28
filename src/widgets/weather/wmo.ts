/** WMO weather code → emoji icon + short label. */
const MAP: Record<number, [string, string]> = {
  0:  ["☀️", "Clear"],
  1:  ["🌤", "Mainly clear"],
  2:  ["⛅", "Partly cloudy"],
  3:  ["☁️", "Overcast"],
  45: ["🌫", "Foggy"],
  48: ["🌫", "Icy fog"],
  51: ["🌦", "Light drizzle"],
  53: ["🌦", "Drizzle"],
  55: ["🌧", "Heavy drizzle"],
  61: ["🌧", "Light rain"],
  63: ["🌧", "Rain"],
  65: ["🌧", "Heavy rain"],
  71: ["❄️", "Light snow"],
  73: ["❄️", "Snow"],
  75: ["❄️", "Heavy snow"],
  80: ["🌦", "Showers"],
  81: ["🌧", "Rain showers"],
  82: ["⛈", "Heavy showers"],
  95: ["⛈", "Thunderstorm"],
  96: ["⛈", "T-storm + hail"],
  99: ["⛈", "T-storm + hail"],
};

export function wmoIcon(code: number): string {
  return (MAP[code] ?? MAP[0])[0];
}
export function wmoLabel(code: number): string {
  return (MAP[code] ?? MAP[0])[1];
}
