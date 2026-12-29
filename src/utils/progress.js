import { percentText } from './expense'

// How far a value is towards its target, for a progress bar and the text beside it.
//   bar:  0 to 100. Over the target the bar stays full.
//   text: the real percent, also over 100: "104%". ">99%" just before the target.
// null when a number is missing, so a failed number is never drawn as 0.
export function progressTo(value, target) {
  if (value == null || !Number.isFinite(Number(value)) || !(target > 0)) return null
  const percent = (Number(value) / target) * 100
  return {
    bar: Math.min(100, Math.max(0, percent)),
    text: percent <= 0 ? '0%' : percentText(percent),
  }
}
