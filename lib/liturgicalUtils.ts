
import { LiturgicalColor, LiturgicalDay } from '../types';

/**
 * Calculates Easter Sunday for a given year using the Meeus/Jones/Butcher algorithm.
 */
export const getEaster = (year: number): Date => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
};

export const getAdventStart = (year: number): Date => {
  const dec25 = new Date(year, 11, 25);
  const dec25Day = dec25.getDay();
  // Advent starts 4 Sundays before Christmas
  const diff = dec25Day === 0 ? 28 : 21 + dec25Day;
  const advent = new Date(year, 11, 25);
  advent.setDate(dec25.getDate() - diff);
  return advent;
};

export const getLiturgicalDay = (date: Date): LiturgicalDay => {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  const time = new Date(year, month, day).getTime();
  
  // Important Dates
  const adventStart = getAdventStart(year);
  const christmas = new Date(year, 11, 25);
  const thisYearEpiphany = new Date(year, 0, 6);
  
  // 1. Advent (대림절)
  if (time >= adventStart.getTime() && time < christmas.getTime()) {
    const diffDays = Math.floor((time - adventStart.getTime()) / (24 * 60 * 60 * 1000));
    const weeks = Math.floor(diffDays / 7) + 1;
    return { date, name: `대림절 ${weeks}번째 주일`, season: "대림절 (Advent)", color: LiturgicalColor.PURPLE };
  }

  // 2. Christmastide (성탄절기: 12/25 ~ 1/5)
  const isLateDec = month === 11 && day >= 25;
  const isEarlyJan = month === 0 && day < 6;

  if (isLateDec || isEarlyJan) {
    if (month === 11 && day === 25) {
      return { date, name: "성탄절 (Christmas Day)", season: "성탄절", color: LiturgicalColor.WHITE };
    }
    
    // Find the Christmas Day of the current cycle
    const currentCycleChristmas = isEarlyJan ? new Date(year - 1, 11, 25) : christmas;
    const diffDays = Math.floor((time - currentCycleChristmas.getTime()) / (24 * 60 * 60 * 1000));
    
    // Sundays after Christmas
    if (date.getDay() === 0) {
      const weeks = Math.floor((diffDays - 1) / 7) + 1;
      return { date, name: `성탄절 후 ${weeks}번째 주일`, season: "성탄절기 (Christmastide)", color: LiturgicalColor.WHITE };
    }
    return { date, name: "성탄절기 평일", season: "성탄절기", color: LiturgicalColor.WHITE };
  }

  // 3. Epiphany & Ordinary Time 1 (주현절 및 주현 후)
  const easter = getEaster(year);
  const ashWednesday = new Date(easter);
  ashWednesday.setDate(easter.getDate() - 46);

  if (time >= thisYearEpiphany.getTime() && time < ashWednesday.getTime()) {
    if (month === 0 && day === 6) return { date, name: "주현절 (Epiphany)", season: "주현절", color: LiturgicalColor.WHITE };
    
    // Baptism of the Lord (1st Sunday after Epiphany)
    const baptism = new Date(thisYearEpiphany);
    while(baptism.getDay() !== 0) baptism.setDate(baptism.getDate() + 1);
    if (time === baptism.getTime()) return { date, name: "주의 세례 주일", season: "주현 후", color: LiturgicalColor.WHITE };
    
    if (date.getDay() === 0) {
      const diffDays = Math.floor((time - baptism.getTime()) / (24 * 60 * 60 * 1000));
      const weeks = Math.floor(diffDays / 7) + 1;
      return { date, name: `주현 후 ${weeks}번째 주일`, season: "주현 후 (After Epiphany)", color: LiturgicalColor.GREEN };
    }
    return { date, name: "주현 후 평일", season: "주현 후", color: LiturgicalColor.GREEN };
  }

  // 4. Lent (사순절)
  if (time >= ashWednesday.getTime() && time < easter.getTime()) {
    const palmSunday = new Date(easter);
    palmSunday.setDate(easter.getDate() - 7);
    
    if (time >= palmSunday.getTime()) {
      if (time === palmSunday.getTime()) return { date, name: "종려주일 (Palm Sunday)", season: "고난주간", color: LiturgicalColor.PURPLE };
      return { date, name: "고난주간", season: "고난주간", color: LiturgicalColor.PURPLE };
    }

    const diffDays = Math.floor((time - ashWednesday.getTime()) / (24 * 60 * 60 * 1000));
    const weeks = Math.floor(diffDays / 7) + 1;
    return { date, name: `사순절 ${weeks}번째 주일`, season: "사순절 (Lent)", color: LiturgicalColor.PURPLE };
  }

  // 5. Eastertide (부활절기)
  const pentecost = new Date(easter);
  pentecost.setDate(easter.getDate() + 49);

  if (time >= easter.getTime() && time < pentecost.getTime()) {
    if (time === easter.getTime()) return { date, name: "부활주일 (Easter Sunday)", season: "부활절", color: LiturgicalColor.WHITE };
    const diffDays = Math.floor((time - easter.getTime()) / (24 * 60 * 60 * 1000));
    const weeks = Math.floor(diffDays / 7) + 1;
    return { date, name: `부활 후 ${weeks}번째 주일`, season: "부활절기 (Eastertide)", color: LiturgicalColor.WHITE };
  }

  // 6. Pentecost & Ordinary Time 2 (성령강림절 및 후)
  if (time === pentecost.getTime()) return { date, name: "성령강림주일 (Pentecost)", season: "성령강림절", color: LiturgicalColor.RED };

  const trinitySunday = new Date(pentecost);
  trinitySunday.setDate(pentecost.getDate() + 7);
  if (time === trinitySunday.getTime()) return { date, name: "삼위일체주일 (Trinity Sunday)", season: "성령강림 후", color: LiturgicalColor.WHITE };

  const reformationSunday = new Date(year, 9, 31);
  while(reformationSunday.getDay() !== 0) reformationSunday.setDate(reformationSunday.getDate() - 1);
  if (time === reformationSunday.getTime()) return { date, name: "종교개혁기념주일", season: "성령강림 후", color: LiturgicalColor.RED };

  if (date.getDay() === 0) {
    const diffDays = Math.floor((time - pentecost.getTime()) / (24 * 60 * 60 * 1000));
    const weeks = Math.floor(diffDays / 7);
    return { date, name: `성령강림 후 ${weeks}번째 주일`, season: "성령강림 후 (Ordinary Time)", color: LiturgicalColor.GREEN };
  }

  return { date, name: "성령강림 후 평일", season: "성령강림 후", color: LiturgicalColor.GREEN };
};

export const getDateFromWeek = (year: number, month: number, week: number): Date => {
  const firstDayOfMonth = new Date(year, month - 1, 1);
  let firstSunday = new Date(firstDayOfMonth);
  while (firstSunday.getDay() !== 0) {
    firstSunday.setDate(firstSunday.getDate() + 1);
  }
  const targetSunday = new Date(firstSunday);
  targetSunday.setDate(firstSunday.getDate() + (week - 1) * 7);
  if (targetSunday.getMonth() !== month - 1) {
    const lastDay = new Date(year, month, 0);
    while(lastDay.getDay() !== 0) lastDay.setDate(lastDay.getDate() - 1);
    return lastDay;
  }
  return targetSunday;
};
