// Places to stand, and real photographs taken from (nearly) the same spots.
// yaw: degrees, 0 = north, positive = turning left. fov is vertical for the whole 4:3 frame of the photo;
// crop is how much of that frame, from the top, is kept (the rest is the photographer's dashboard).
export interface Photo { src: string; ar: number; crop: number; by: string; license: string; href: string; date: string }
export interface View { id: string; name: string; he: string; x: number; z: number; y?: number; yaw: number; pitch: number; fov?: number; photo?: Photo }
const M = (id: string, src: string, date = 'June 2026'): Photo => ({ src: `/raanana/street/photos/${src}.webp`, ar: 4 / 3, crop: 952 / 1536, by: 'nadavs23 on Mapillary', license: 'CC BY-SA 4.0', href: `https://www.mapillary.com/app/?pKey=${id}`, date });
export const VIEWS: View[] = [
  { id: 'ahuza', name: 'Ahuza, by the square', he: 'רחוב אחוזה', x: 69.3, z: 269.6, y: 1.4, yaw: -110, pitch: -3.6, fov: 54, photo: M('2018214728903270', 'ahuza-2') },
  { id: 'yad', name: 'Yad LaBanim', he: 'בית יד לבנים', x: 62.9, z: 314.2, y: 1.6, yaw: 158, pitch: 11.5, fov: 54, photo: { src: '/raanana/street/photos/yad-front.webp', ar: 1920 / 1183, crop: 1, by: 'Zeev Stein, Wikimedia Commons', license: 'CC BY-SA 4.0', href: 'https://commons.wikimedia.org/wiki/File:AvneyMoreshet-a69d33ff-Yad_Labanim_House_-_Raanana.jpg', date: 'November 2025' } },
  { id: 'corner', name: 'Ahuza and Ben Gurion', he: 'אחוזה פינת בן גוריון', x: 100.3, z: 277.6, y: 1.4, yaw: -111, pitch: -3, fov: 54, photo: M('1898351194196294', 'ben-gurion') },
  { id: 'west', name: 'Ahuza, at Opsterland', he: 'אחוזה פינת אופסטרלנד', x: 4, z: 252.4, y: 1.4, yaw: -111, pitch: -3.2, fov: 54, photo: M('2163038324268397', 'ahuza-1') },
  { id: 'box', name: 'The box office', he: 'הקופה', x: 62.7, z: 308.5, y: 1.4, yaw: 119, pitch: 3, fov: 54, photo: M('939804672395793', 'yad-side') },
  { id: 'shvil', name: 'Moshe Dayan 14–24, the lane', he: 'משה דיין 14–24', x: -740, z: 351.8, y: 1.5, yaw: -16.5, pitch: 1.5, fov: 54, photo: M('2800320063500340', 'shvil', 'October 2025') },
  { id: 'bilu', name: 'Bilu and Moshe Dayan', he: 'ביל"ו פינת משה דיין', x: -751.6, z: 363.2, y: 1.4, yaw: -107, pitch: -1, fov: 54, photo: M('1876936510107955', 'bilu', 'November 2026') },
  { id: 'bilu-east', name: 'Bilu, towards Sokolov', he: 'ביל"ו לכיוון סוקולוב', x: -448.5, z: 442.8, y: 1.45, yaw: -96, pitch: 0, fov: 54, photo: M('1077441021303564', 'bilu-east', 'August 2026') },
  { id: 'ahuza-palms', name: 'Ahuza, the palms by Moshe Dayan', he: 'אחוזה, הדקלים', x: -454.7, z: 127.8, y: 1.45, yaw: -98, pitch: 0, fov: 54, photo: M('1028528976282630', 'ahuza-palms', 'May 2026') },
  { id: 'terraces', name: 'Bilu 47 and 49', he: 'ביל"ו 47, 49', x: -742.9, z: 360.4, y: 1.9, yaw: 165, pitch: 4, fov: 54.2, photo: { ...M('542895438825287', 'terraces', 'March 2025'), ar: 1.5, crop: 1, by: 'trigSkarim on Mapillary' } },
  { id: 'dayan', name: 'Moshe Dayan', he: 'משה דיין', x: -698, z: 323.1, y: 1.5, yaw: 172, pitch: 2.4, fov: 56.9, photo: M('1215777794096147', 'dayan', 'February 2026') },
  { id: 'dayan-north', name: 'Moshe Dayan, north end', he: 'משה דיין צפון', x: -682, z: 270.8, y: 1.5, yaw: -21, pitch: .8, fov: 51.8, photo: M('1204251731934211', 'dayan-north', 'December 2026') },
  { id: 'dayan-south', name: 'Moshe Dayan, the ficus end', he: 'משה דיין דרום', x: -752.2, z: 517.7, yaw: 165, pitch: 4 },
  { id: 'herzl', name: 'Herzl, by 66', he: 'הרצל, ליד 66', x: -282.4, z: 720.1, y: 1.45, yaw: -18, pitch: 6.7, fov: 54, photo: { ...M('1690860405720531', 'herzl', 'December 2026'), crop: 2400 / 3072 } },
  { id: 'school', name: 'Bilu school', he: 'בית ספר ביל"ו', x: -343.8, z: 472.2, y: 1.45, yaw: -107.3, pitch: -4, fov: 54, photo: { ...M('1111501908529142', 'bilu-school', 'November 2026'), crop: 2028 / 3072 } },
  { id: 'harsinai', name: 'Har Sinai 11', he: 'הר סיני 11', x: -126.4, z: 116.5, y: 1.8, yaw: 74, pitch: 12, fov: 55.4, photo: { src: '/raanana/street/photos/har-sinai.webp', ar: 1.6, crop: 1, by: 'trigSkarim on Mapillary', license: 'CC BY-SA 4.0', href: 'https://www.mapillary.com/app/?pKey=961098552850693', date: 'March 2025' } },
  { id: 'shivtei', name: 'Shivtei Yisrael', he: 'שבטי ישראל', x: -97.5, z: 19.9, y: 1.95, yaw: 97, pitch: 5, fov: 39.7, photo: { src: '/raanana/street/photos/shivtei.webp', ar: 1.6, crop: 1, by: 'trigSkarim on Mapillary', license: 'CC BY-SA 4.0', href: 'https://www.mapillary.com/app/?pKey=1343437876779066', date: 'March 2025' } },
  { id: 'birkat', name: 'Birkat Yitzchak', he: 'ברכת יצחק', x: -180.7, z: -898.8, y: 1.95, yaw: -100.7, pitch: 8, fov: 60.5, photo: { src: '/raanana/street/photos/birkat.webp', ar: 1.6, crop: 1, by: 'trigSkarim on Mapillary', license: 'CC BY-SA 4.0', href: 'https://www.mapillary.com/app/?pKey=1717723939091181', date: 'March 2025' } },
  { id: 'lior', name: 'Heichal Li-Or', he: 'היכל לי-אור', x: -105.7, z: -1371.9, y: 1.57, yaw: -23.9, pitch: 3.7, fov: 17.6, photo: { ...M('1008626338986624', 'lior', 'December 2026'), ar: 1.6, crop: 1 } },
  { id: 'mizrachi', name: 'HaPoel HaMizrachi', he: 'הפועל המזרחי', x: 172.4, z: 446.05, y: 1.61, yaw: 72.3, pitch: -13.2, fov: 88, photo: { ...M('1741270796504001', 'mizrachi', 'August 2025'), crop: .8, by: 'jaffstar on Mapillary' } },
  { id: 'yafe', name: 'Eliezer Yafe', he: 'אליעזר יפה', x: 435.2, z: 195.2, y: 1.45, yaw: -189.4, pitch: -.7, fov: 54, photo: M('1476156240648156', 'yafe', 'December 2026') },
  { id: 'arlo', name: 'Arlozorov 7', he: 'ארלוזורוב 7, פא"י', x: 766.3, z: 549.1, y: 1.4, yaw: -16.2, pitch: 11.1, fov: 35, photo: { ...M('1351923403369825', 'arlozorov', 'February 2026'), ar: 1.6, crop: 1 } },
  { id: 'safra', name: 'Achvat Re’im, Safra', he: 'אחוות רעים, ספרא', x: -2072.1, z: -849.8, y: 2.07, yaw: -90.0, pitch: 10.0, fov: 52.1, photo: { src: '/raanana/street/photos/safra.webp', ar: 1.6, crop: 1, by: 'trigSkarim on Mapillary', license: 'CC BY-SA 4.0', href: 'https://www.mapillary.com/app/?pKey=2688379664688387', date: 'February 2025' } },
  { id: 'klr', name: 'Ahuza 198', he: 'אחוזה 198', x: -427.4, z: 122.6, y: 1.5, yaw: 59.8, pitch: 7, fov: 16.9, photo: { ...M('1358389246408720', 'klr', 'December 2026'), ar: 1.6, crop: 1 } },
  { id: 'moriah', name: 'Moriah', he: 'מוריה', x: -377.8, z: 138.2, y: 2.05, yaw: 3.5, pitch: 0, fov: 25.6, photo: { src: '/raanana/street/photos/moriah.webp', ar: 1.6, crop: 1, by: 'trigSkarim on Mapillary', license: 'CC BY-SA 4.0', href: 'https://www.mapillary.com/app/?pKey=1013106567598976', date: 'May 2025' } },
  { id: 'lechu', name: 'Lechu Neranena', he: 'לכו נרננה', x: -120.4, z: 310.5, y: 2.13, yaw: -137, pitch: 6, fov: 44.2, photo: { src: '/raanana/street/photos/lechu.webp', ar: 1.6, crop: 1, by: 'trigSkarim on Mapillary', license: 'CC BY-SA 4.0', href: 'https://www.mapillary.com/app/?pKey=1945505242645642', date: 'March 2025' } },
  { id: 'etzion', name: 'Etzion 5', he: 'עציון 5', x: -1090.6, z: -154.5, y: 2.25, yaw: 79.1, pitch: 5, fov: 55.4, photo: { src: '/raanana/street/photos/etzion.webp', ar: 1.6, crop: 1, by: 'trigSkarim on Mapillary', license: 'CC BY-SA 4.0', href: 'https://www.mapillary.com/app/?pKey=515023834948342', date: 'February 2025' } },
  { id: 'gdud', name: 'HaGdud HaIvri', he: 'הגדוד העברי', x: -450.3, z: -115.4, y: 1.5, yaw: -13, pitch: -.4, fov: 54, photo: M('1912728993060371', 'gdud', 'December 2026') },
  { id: 'borochov', name: 'Borochov', he: 'בורוכוב', x: 661.9, z: -189.5, y: 1.5, yaw: 172, pitch: 2, fov: 53.5, photo: M('1037617245528570', 'borochov', 'July 2026') },
  { id: 'villas', name: 'Yesod HaMa’ala', he: 'יסוד המעלה', x: -2079, z: 762, yaw: -14, pitch: 3 },
  { id: 'flats', name: 'Busel', he: 'בוסל', x: -2596, z: 1577, yaw: -21, pitch: 6 },
  { id: 'keren', name: 'Keren HaYesod', he: 'קרן היסוד', x: -9, z: 226, yaw: 14, pitch: 4 },
];
