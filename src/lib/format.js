const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre',
];

// Posts from 2021 stored the date as text, for example "31 de mayo de 2021 3:31 p. m."
export const parseLegacyDate = (text) => {
  const match = /(\d{1,2}) de ([a-z]+) de (\d{4})\D+(\d{1,2}):(\d{2})\s*([ap])?/i.exec(text || '');
  if (!match) return 0;
  const [, day, monthName, year, hour, minute, half] = match;
  const month = MONTHS.indexOf(monthName.toLowerCase().replace('septiembre', 'setiembre'));
  if (month === -1) return 0;
  let hours = Number(hour);
  if (half) hours = (hours % 12) + (half.toLowerCase() === 'p' ? 12 : 0);
  return new Date(Number(year), month, Number(day), hours, Number(minute)).getTime();
};

export const formatDate = (time) => {
  if (!time) return '';
  const isThisYear = new Date(time).getFullYear() === new Date().getFullYear();
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: isThisYear ? undefined : 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(time);
};

export const pluralize = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`;
