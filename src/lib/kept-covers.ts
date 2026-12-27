import type { Locale } from '@/i18n/routing'

/** `abroad` names the publisher for readers of the other language, when it is the only cover they can see. */
type Edition = { src: string; credit: string; abroad?: string }
type Known = { names: [title: string, author: string][]; covers: Partial<Record<Locale, Edition>> }

// shortcut: a hand-kept list matched by title and author, move it to the database when someone other than a developer has to add to it.
// Publishers have not licensed these images. To take one down, delete its line and its file.
export const keptCovers: Known[] = [
  {
    names: [['Animal Farm', 'George Orwell'], ['مزرعة الحيوان', 'جورج أورويل']],
    covers: {
      ar: { src: '/art/covers/animal-farm-ar.webp', credit: 'المركز الثقافي العربي، 2014' },
      en: { src: '/art/covers/animal-farm-en.webp', credit: 'Secker & Warburg, 1945' },
    },
  },
  {
    names: [['The Lord of the Rings', 'J. R. R. Tolkien'], ['سيد الخواتم', 'ج. ر. ر. تولكين']],
    covers: {
      ar: { src: '/art/covers/lord-of-the-rings-ar.webp', credit: 'نهضة مصر، 2009، الجزء الأول' },
      en: { src: '/art/covers/lord-of-the-rings-en.webp', credit: 'HarperCollins' },
    },
  },
  {
    names: [['صلاة القلق', 'محمد سمير ندا']],
    covers: { ar: { src: '/art/covers/prayer-of-anxiety-ar.webp', credit: 'مسكيلياني، 2024', abroad: 'Masciliana, 2024' } },
  },
  {
    names: [['Men in the Sun', 'Ghassan Kanafani'], ['رجال في الشمس', 'غسان كنفاني']],
    covers: {
      ar: { src: '/art/covers/men-in-the-sun-ar.webp', credit: 'دار الطليعة، 1963' },
      en: { src: '/art/covers/men-in-the-sun-en.webp', credit: 'Lynne Rienner, 1998' },
    },
  },
  {
    names: [['Season of Migration to the North', 'Tayeb Salih'], ['موسم الهجرة إلى الشمال', 'الطيب صالح']],
    covers: {
      ar: { src: '/art/covers/season-of-migration-ar.webp', credit: 'دار الجيل، 1999' },
      en: { src: '/art/covers/season-of-migration-en.webp', credit: 'New York Review Books, 2009' },
    },
  },
  {
    names: [['The Thief and the Dogs', 'Naguib Mahfouz'], ['اللص والكلاب', 'نجيب محفوظ']],
    covers: {
      ar: { src: '/art/covers/thief-and-dogs-ar.webp', credit: 'دار الشروق، 2019' },
      en: { src: '/art/covers/thief-and-dogs-en.webp', credit: 'Vintage' },
    },
  },
  {
    names: [['The Bamboo Stalk', 'Saud Alsanousi'], ['ساق البامبو', 'سعود السنعوسي']],
    covers: {
      ar: { src: '/art/covers/bamboo-stalk-ar.webp', credit: 'الدار العربية للعلوم ناشرون، 2012' },
      en: { src: '/art/covers/bamboo-stalk-en.webp', credit: 'Bloomsbury Qatar Foundation, 2015' },
    },
  },
  {
    names: [['Celestial Bodies', 'Jokha Alharthi'], ['سيدات القمر', 'جوخة الحارثي']],
    covers: {
      ar: { src: '/art/covers/celestial-bodies-ar.webp', credit: 'دار الآداب، 2010' },
      en: { src: '/art/covers/celestial-bodies-en.webp', credit: 'Catapult, 2019' },
    },
  },
  {
    names: [['Granada: The Complete Trilogy', 'Radwa Ashour'], ['ثلاثية غرناطة', 'رضوى عاشور']],
    covers: {
      ar: { src: '/art/covers/granada-ar.webp', credit: 'دار الشروق، 2014' },
      en: { src: '/art/covers/granada-en.webp', credit: 'Hoopoe, 2024' },
    },
  },
  {
    names: [['Azazeel', 'Youssef Ziedan'], ['عزازيل', 'يوسف زيدان']],
    covers: {
      ar: { src: '/art/covers/azazeel-ar.webp', credit: 'دار الشروق، 2008' },
      en: { src: '/art/covers/azazeel-en.webp', credit: 'Atlantic Books, 2013' },
    },
  },
  {
    names: [['Frankenstein in Baghdad', 'Ahmed Saadawi'], ['فرانكشتاين في بغداد', 'أحمد سعداوي']],
    covers: {
      ar: { src: '/art/covers/frankenstein-in-baghdad-ar.webp', credit: 'منشورات الجمل' },
      en: { src: '/art/covers/frankenstein-in-baghdad-en.webp', credit: 'Penguin Books, 2018' },
    },
  },
  {
    names: [['Ibn Arabi’s Small Death', 'Mohammed Hasan Alwan'], ['موت صغير', 'محمد حسن علوان']],
    covers: {
      ar: { src: '/art/covers/small-death-ar.webp', credit: 'دار الساقي، 2016' },
      en: { src: '/art/covers/small-death-en.webp', credit: 'University of Texas Press, 2022' },
    },
  },
  {
    names: [['The Days', 'Taha Hussein'], ['الأيام', 'طه حسين']],
    covers: {
      ar: { src: '/art/covers/the-days-ar.webp', credit: 'دار الكرمة، 2025، الجزء الأول' },
      en: { src: '/art/covers/the-days-en.webp', credit: 'American University in Cairo Press, 2001' },
    },
  },
  {
    names: [['Kalila and Dimna', 'Ibn al-Muqaffa'], ['كليلة ودمنة', 'عبد الله بن المقفع']],
    covers: {
      ar: { src: '/art/covers/kalila-and-dimna-ar.webp', credit: 'مؤسسة هنداوي، 2014', abroad: 'Hindawi Foundation, 2014' },
    },
  },
  {
    names: [['Nineteen Eighty-Four', 'George Orwell'], ['1984', 'جورج أورويل']],
    covers: {
      ar: { src: '/art/covers/1984-ar.webp', credit: 'دار الساقي، 2021' },
      en: { src: '/art/covers/1984-en.webp', credit: 'Signet Classics' },
    },
  },
  {
    names: [['The Little Prince', 'Antoine de Saint-Exupéry'], ['الأمير الصغير', 'أنطوان دو سانت إكزوبيري']],
    covers: {
      ar: { src: '/art/covers/little-prince-ar.webp', credit: 'عصير الكتب، 2021' },
      en: { src: '/art/covers/little-prince-en.webp', credit: 'Reynal & Hitchcock, 1943' },
    },
  },
  {
    names: [['The Alchemist', 'Paulo Coelho'], ['الخيميائي', 'باولو كويلو']],
    covers: {
      ar: { src: '/art/covers/alchemist-ar.webp', credit: 'شركة المطبوعات للتوزيع والنشر' },
      en: { src: '/art/covers/alchemist-en.webp', credit: 'HarperOne, 2016' },
    },
  },
  {
    names: [['The Old Man and the Sea', 'Ernest Hemingway'], ['الشيخ والبحر', 'إرنست همنغواي']],
    covers: {
      ar: { src: '/art/covers/old-man-and-the-sea-ar.webp', credit: 'المركز الثقافي العربي، 2016' },
      en: { src: '/art/covers/old-man-and-the-sea-en.webp', credit: 'Scribner, 2022' },
    },
  },
  {
    names: [['Pride and Prejudice', 'Jane Austen'], ['كبرياء وهوى', 'جين أوستن']],
    covers: {
      ar: { src: '/art/covers/pride-and-prejudice-ar.webp', credit: 'آفاق للنشر والتوزيع، 2022' },
      en: { src: '/art/covers/pride-and-prejudice-en.webp', credit: 'Penguin Young Readers, 2024' },
    },
  },
  {
    names: [['Crime and Punishment', 'Fyodor Dostoevsky'], ['الجريمة والعقاب', 'فيودور دوستويفسكي']],
    covers: {
      ar: { src: '/art/covers/crime-and-punishment-ar.webp', credit: 'واحة الكتب، الكتاب الأول' },
      en: { src: '/art/covers/crime-and-punishment-en.webp', credit: 'Penguin Classics' },
    },
  },
]
