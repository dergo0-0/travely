const spellings: Record<string, string[]> = {
  Kyiv: ['Київ', 'Киев', 'Kiev', 'Kiyiv', 'Kyïv', 'Kyjiv', 'Kyyiv'],
  Lviv: ['Львів', 'Львов', 'Lvov', 'Lwow'],
  Odesa: ['Одеса', 'Одесса', 'Odessa'],
  Tokyo: ['Токіо', 'Токио', 'Tokio'],
  Osaka: ['Осака'],
  London: ['Лондон'], Paris: ['Париж'], Rome: ['Рим'],
  'New York': ['Нью-Йорк', 'Нью Йорк', 'New-York'],
  Berlin: ['Берлін', 'Берлин'], Warsaw: ['Варшава'], Prague: ['Прага'],
  Vienna: ['Відень', 'Вена', 'Wien'], Munich: ['Мюнхен', 'München', 'Munchen'],
  Krakow: ['Краків', 'Краков', 'Cracow', 'Kraków'],
  Kharkiv: ['Харків', 'Харьков', 'Kharkov'],
  Dnipro: ['Дніпро', 'Днепр', 'Dnepr'],
  Zaporizhzhia: ['Запоріжжя', 'Запорожье', 'Zaporozhye'],
};

const lookupKey = (value: string) => value.toLocaleLowerCase('uk').normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-zа-яіїєґ]/g, '');
const aliases = new Map(Object.entries(spellings).flatMap(([english, variants]) => [english, ...variants].map((variant) => [lookupKey(variant), english])));
const cyrillic: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie',
  ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l',
  м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u',
  ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '',
  ю: 'iu', я: 'ia', ы: 'y', э: 'e', ё: 'io', ъ: '',
};

export function canonicalCity(value: string): string {
  const city = value.trim().replace(/\s+/g, ' ');
  if (!city) return '';
  const known = aliases.get(lookupKey(city));
  if (known) return known;
  const latin = [...city.toLocaleLowerCase('uk')].map((char) => cyrillic[char] ?? char).join('').normalize('NFKD').replace(/\p{M}/gu, '');
  return latin.split(/([ -])/).map((part) => part ? part[0].toUpperCase() + part.slice(1) : part).join('');
}
