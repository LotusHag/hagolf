// How a day and a score are said on screen, for the game and the screen around it.
import { dateOf, weekdayOf } from "./engine.js";

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const dateWords = d => { const [, m, dd] = dateOf(d).split("-"); return `${DOW[weekdayOf(d)]} ${+dd} ${MON[m - 1]}`; };
export const scoreWord = (s, par) => s === 11 ? "10+" : s === 1 ? "Ace" : ({ "-3": "Albatross", "-2": "Eagle", "-1": "Birdie", "0": "Par", "1": "Bogey", "2": "Double" })[s - par] || `+${s - par}`;
