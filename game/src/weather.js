// Sprout Hollow — weather.
// One job: decide the weather for a day, deterministically from the day
// number, so the forecast the HUD shows is always the weather that
// arrives. Rain waters every bed for free; a heatwave dries the soil
// and withers thirsty crops; cloud slows drying.

export const WEATHER = {
  sunny: { key: 'sunny', name: 'Sunny', icon: '☀️', drink: 30, blurb: 'Crops drink 30 moisture.' },
  cloudy: { key: 'cloudy', name: 'Cloudy', icon: '⛅', drink: 15, blurb: 'Slow drying — crops drink 15.' },
  rain: { key: 'rain', name: 'Rain', icon: '🌧️', drink: 0, blurb: 'Rain soaks every bed to 100.' },
  heatwave: { key: 'heatwave', name: 'Heatwave', icon: '🔥', drink: 60, blurb: 'Soil dries fast — thirsty crops wither.' },
};

function hashDay(day) {
  // Small deterministic hash of the day number, 0..99.
  let h = (day * 2654435761) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  return h % 100;
}

export function weatherFor(day) {
  // Day 1 is sunny and Day 2 brings rain, so the first forecast the
  // player ever sees is a reason to plan. After that the hash decides.
  if (day === 1) return WEATHER.sunny;
  if (day === 2) return WEATHER.rain;
  const r = hashDay(day);
  if (r < 22) return WEATHER.rain;
  if (r < 45) return WEATHER.cloudy;
  if (r > 92) return WEATHER.heatwave;
  return WEATHER.sunny;
}

export function forecastFor(day) {
  return { today: weatherFor(day), tomorrow: weatherFor(day + 1) };
}
