import godaGhat1600 from './goda-ghat-1600.webp';
import godaGhat800 from './goda-ghat-800.webp';
import trimbakeshwar1600 from './trimbakeshwar-temple-1600.webp';
import trimbakeshwar800 from './trimbakeshwar-temple-800.webp';
import kumbhNashik1600 from './kumbh-nashik-1600.webp';
import kumbhNashik800 from './kumbh-nashik-800.webp';
import sadhus1600 from './sadhus-1600.webp';
import sadhus800 from './sadhus-800.webp';
import diyaRiver1600 from './diya-river-1600.webp';
import diyaRiver800 from './diya-river-800.webp';

export const slides = [
  {
    id: 'goda-ghat',
    src1600: godaGhat1600,
    src800: godaGhat800,
    width: 1600,
    height: 1067,
    focal: '50% 55%',
    credit: '',
    alt: 'Twilight view of Godavari Ghat (Ramkund) in Nashik with illuminated temple pavilions, water fountain, and devotees seated along the steps',
    title: {
      en: 'The Godavari Ghat',
      mr: 'गोदावरीचा घाट',
    },
    sub: {
      en: 'Where faith meets the water',
      mr: 'जिथे श्रद्धा पाण्याला भेटते',
    },
  },
  {
    id: 'trimbakeshwar-temple',
    src1600: trimbakeshwar1600,
    src800: trimbakeshwar800,
    width: 1536,
    height: 1024,
    focal: '56% 44%',
    credit: '',
    alt: 'Ancient black-stone Trimbakeshwar Jyotirlinga temple framed by misty green Brahmagiri hills during monsoon',
    title: {
      en: 'Trimbakeshwar',
      mr: 'त्र्यंबकेश्वर',
    },
    sub: {
      en: 'Source of the Godavari, one of the twelve Jyotirlingas',
      mr: 'गोदावरीचे उगमस्थान, बारा ज्योतिर्लिंगांपैकी एक',
    },
  },
  {
    id: 'kumbh-nashik',
    src1600: kumbhNashik1600,
    src800: kumbhNashik800,
    width: 1600,
    height: 854,
    focal: '50% 52%',
    credit: '',
    alt: 'Panoramic daytime view of Ramkund ghats in Nashik filled with lakhs of pilgrims gathering for the sacred bath during Kumbh Mela',
    title: {
      en: 'Kumbh Mela, Nashik',
      mr: 'नाशिक कुंभमेळा',
    },
    sub: {
      en: 'Lakhs of pilgrims, one sacred bath',
      mr: 'लाखो भाविक, एक पवित्र स्नान',
    },
  },
  {
    id: 'sadhus',
    src1600: sadhus1600,
    src800: sadhus800,
    width: 1600,
    height: 1067,
    focal: '50% 34%',
    credit: '',
    alt: 'Naga sadhus celebrating in splashing river water during Shahi Snan, holding matted hair and a silver trishul aloft',
    title: {
      en: 'Sadhus and Saints',
      mr: 'साधू आणि संत',
    },
    sub: {
      en: 'A tradition carried across generations',
      mr: 'पिढ्यानपिढ्या चालत आलेली परंपरा',
    },
  },
  {
    id: 'diya-river',
    src1600: diyaRiver1600,
    src800: diyaRiver800,
    width: 1024,
    height: 680,
    focal: '50% 58%',
    credit: '',
    alt: 'Glowing leaf-bowl earthen lamps with marigold petals floating gently on the dark river water at night',
    title: {
      en: 'Deepdaan',
      mr: 'दीपदान',
    },
    sub: {
      en: 'Lamps afloat on the river',
      mr: 'नदीवर तेवणारे दिवे',
    },
  },
];

export default slides;
