import tokyoMuseum from '../curation/assets/tokyo-museum.png';
import sensojiTemple from '../curation/assets/sensoji-temple.png';
import osakaCastle from '../curation/assets/osaka-castle.png';
import meijiShrine from '../curation/assets/meiji-shrine.png';
import disneyCastle from './assets/tokyo-disneyland-castle.jpg';
import disneyEvening from './assets/tokyo-disneyland-evening.jpg';
import disneySide from './assets/tokyo-disneyland-side.jpg';
import disneyGarden from './assets/tokyo-disneyland-garden.jpg';
import tokyoSkytree from './assets/tokyo-skytree.jpeg';

export type CuratedLocation = {
  slug: string;
  name: string;
  city: string;
  country: string;
  category: string;
  address: string;
  description: string;
  image: string;
  photos: string[];
  latitude: number | null;
  longitude: number | null;
  rating?: string;
  reviews?: string;
};

export const curatedLocations: CuratedLocation[] = [
  {
    slug: 'tokyo-disneyland', name: 'Токійський Діснейленд', city: 'Tokyo', country: 'Японія',
    category: 'Унікальні місця', address: '1-1 Maihama, Urayasu, Chiba, Японія',
    description: 'Токійський Діснейленд — тематичний парк неподалік від Токіо. Тут можна прогулятися казковими вулицями, побачити замок Попелюшки та відвідати атракціони.\n\nПарк великий, тож перед поїздкою варто обрати найцікавіші зони й перевірити актуальні години роботи на офіційному сайті.',
    image: disneyCastle, photos: [disneyEvening, disneySide, disneyGarden], latitude: 35.6328, longitude: 139.8805,
    rating: '4,6', reviews: '801',
  },
  {
    slug: 'tokyo-national-museum', name: 'Токійський національний музей', city: 'Tokyo', country: 'Японія',
    category: 'Культурні об’єкти та пам’ятки', address: 'Парк Уено, Токіо',
    description: 'Музей у парку Уено знайомить з мистецтвом та історією Японії. Знайдіть час на постійні експозиції та прогулянку парком.',
    image: tokyoMuseum, photos: [], latitude: null, longitude: null, rating: '4,5', reviews: '426',
  },
  {
    slug: 'sensoji-temple', name: 'Буддійський храм Сенсо-дзі', city: 'Tokyo', country: 'Японія',
    category: 'Культурні об’єкти та пам’ятки', address: 'Асакуса, Токіо',
    description: 'Сенсо-дзі — храмовий комплекс в Асакусі. Дорогою до храму можна відчути атмосферу старого Токіо.',
    image: sensojiTemple, photos: [], latitude: null, longitude: null, rating: '4,6', reviews: '510',
  },
  {
    slug: 'tokyo-skytree', name: 'Токійська телевежа Skytree', city: 'Tokyo', country: 'Японія',
    category: 'Культурні об’єкти та пам’ятки', address: 'Суміда, Токіо',
    description: 'Tokyo Skytree — оглядова вежа з краєвидами міста. Поруч можна прогулятися вздовж річки Суміда.',
    image: tokyoSkytree, photos: [], latitude: null, longitude: null,
  },
  {
    slug: 'osaka-castle', name: 'Замок Осака', city: 'Osaka', country: 'Японія',
    category: 'Культурні об’єкти та пам’ятки', address: 'Тюо, Осака',
    description: 'Історичний замок і парк навколо нього — одна з найвідоміших прогулянкових локацій Осаки.',
    image: osakaCastle, photos: [], latitude: null, longitude: null, rating: '4,4', reviews: '389',
  },
  {
    slug: 'meiji-shrine', name: 'Храм Мейдзі', city: 'Tokyo', country: 'Японія',
    category: 'Культурні об’єкти та пам’ятки', address: 'Сібуя, Токіо',
    description: 'Храм Мейдзі розташований серед зелені в центрі Токіо. Тут приємно перепочити від міського ритму.',
    image: meijiShrine, photos: [], latitude: null, longitude: null, rating: '4,7', reviews: '692',
  },
];

export function getCuratedLocation(slug: string) {
  return curatedLocations.find((location) => location.slug === slug);
}
