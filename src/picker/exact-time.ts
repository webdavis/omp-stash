const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function exactTimeOf(time: Date | undefined, now: Date): string {
  if (time === undefined) return "";
  const clock = `${twoDigits(time.getHours())}:${twoDigits(time.getMinutes())}`;
  if (time.toDateString() === now.toDateString()) return `today ${clock}`;
  return `${MONTHS[time.getMonth()]} ${time.getDate()} ${clock}`;
}

function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}
