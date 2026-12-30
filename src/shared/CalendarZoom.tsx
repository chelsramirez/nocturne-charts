import { norm360 } from "../core";

const NG_SIGN_NAMES = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];

function ngSignIndex(lon: number): number {
  const x = norm360(lon);
  let signIdx = Math.floor(x / 30) % 12;
  const d = x % 30;
  let deg = Math.floor(d);
  let min = Math.round((d - deg) * 60);
  if (min === 60) { min = 0; deg += 1; }
  if (deg >= 30) { signIdx = (signIdx + 1) % 12; }
  return signIdx;
}

export { ngSignIndex, NG_SIGN_NAMES };
