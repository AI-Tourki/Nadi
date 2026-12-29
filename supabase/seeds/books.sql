-- The books NADI starts with: real titles and authors, no people and no activity. The owner chose them on 2026-12-27.
-- `supabase db reset` loads this locally. `supabase db push` does not send it, and must not: the hosted site gets it once, by hand.
-- Safe to run again: it adds what is missing and changes nothing else. The covers are in src/lib/kept-covers.ts, matched by title and author.

insert into public.books (id, title_ar, title_en, author_ar, author_en, created_at) values
  ('00000000-0000-4000-8000-000000000001', 'مزرعة الحيوان', 'Animal Farm', 'جورج أورويل', 'George Orwell', now() - interval '1 seconds'),
  ('00000000-0000-4000-8000-000000000002', 'سيد الخواتم', 'The Lord of the Rings', 'ج. ر. ر. تولكين', 'J. R. R. Tolkien', now() - interval '2 seconds'),
  ('00000000-0000-4000-8000-000000000003', 'صلاة القلق', null, 'محمد سمير ندا', null, now() - interval '3 seconds'),
  ('00000000-0000-4000-8000-000000000004', 'رجال في الشمس', 'Men in the Sun', 'غسان كنفاني', 'Ghassan Kanafani', now() - interval '4 seconds'),
  ('00000000-0000-4000-8000-000000000005', 'موسم الهجرة إلى الشمال', 'Season of Migration to the North', 'الطيب صالح', 'Tayeb Salih', now() - interval '5 seconds'),
  ('00000000-0000-4000-8000-000000000006', 'اللص والكلاب', 'The Thief and the Dogs', 'نجيب محفوظ', 'Naguib Mahfouz', now() - interval '6 seconds'),
  ('00000000-0000-4000-8000-000000000007', 'ساق البامبو', 'The Bamboo Stalk', 'سعود السنعوسي', 'Saud Alsanousi', now() - interval '7 seconds'),
  ('00000000-0000-4000-8000-000000000008', 'سيدات القمر', 'Celestial Bodies', 'جوخة الحارثي', 'Jokha Alharthi', now() - interval '8 seconds'),
  ('00000000-0000-4000-8000-000000000009', 'ثلاثية غرناطة', 'Granada: The Complete Trilogy', 'رضوى عاشور', 'Radwa Ashour', now() - interval '9 seconds'),
  ('00000000-0000-4000-8000-000000000010', 'عزازيل', 'Azazeel', 'يوسف زيدان', 'Youssef Ziedan', now() - interval '10 seconds'),
  ('00000000-0000-4000-8000-000000000011', 'فرانكشتاين في بغداد', 'Frankenstein in Baghdad', 'أحمد سعداوي', 'Ahmed Saadawi', now() - interval '11 seconds'),
  ('00000000-0000-4000-8000-000000000012', 'موت صغير', 'Ibn Arabi’s Small Death', 'محمد حسن علوان', 'Mohammed Hasan Alwan', now() - interval '12 seconds'),
  ('00000000-0000-4000-8000-000000000013', 'الأيام', 'The Days', 'طه حسين', 'Taha Hussein', now() - interval '13 seconds'),
  ('00000000-0000-4000-8000-000000000014', 'كليلة ودمنة', 'Kalila and Dimna', 'عبد الله بن المقفع', 'Ibn al-Muqaffa', now() - interval '14 seconds'),
  ('00000000-0000-4000-8000-000000000015', '1984', 'Nineteen Eighty-Four', 'جورج أورويل', 'George Orwell', now() - interval '15 seconds'),
  ('00000000-0000-4000-8000-000000000016', 'الأمير الصغير', 'The Little Prince', 'أنطوان دو سانت إكزوبيري', 'Antoine de Saint-Exupéry', now() - interval '16 seconds'),
  ('00000000-0000-4000-8000-000000000017', 'الخيميائي', 'The Alchemist', 'باولو كويلو', 'Paulo Coelho', now() - interval '17 seconds'),
  ('00000000-0000-4000-8000-000000000018', 'الشيخ والبحر', 'The Old Man and the Sea', 'إرنست همنغواي', 'Ernest Hemingway', now() - interval '18 seconds'),
  ('00000000-0000-4000-8000-000000000019', 'كبرياء وهوى', 'Pride and Prejudice', 'جين أوستن', 'Jane Austen', now() - interval '19 seconds'),
  ('00000000-0000-4000-8000-000000000020', 'الجريمة والعقاب', 'Crime and Punishment', 'فيودور دوستويفسكي', 'Fyodor Dostoevsky', now() - interval '20 seconds')
on conflict (id) do nothing;

-- Where each book is divided, checked on 2026-12-27 against published contents pages and study guides. A wrong division would show spoilers,
-- so a book whose division is not certain, or not numbered in print, has none, and readers name their place in their own words:
-- صلاة القلق (the end is uncertain), سيدات القمر (chapters without numbers), كليلة ودمنة (differs between editions) and الشيخ والبحر (undivided).
-- Numbers, not names: chapter names in رجال في الشمس, عزازيل and فرانكشتاين في بغداد give the story away.
with divided (book, n, ar, en, reveals) as (
  -- Numbered straight through.
  select b.book, n, b.ar || ' ' || n, b.en || ' ' || n, false
  from (values
    (1, 10, 'الفصل', 'Chapter'), (2, 6, 'الكتاب', 'Book'), (4, 7, 'الفصل', 'Chapter'), (5, 10, 'الفصل', 'Chapter'), (6, 18, 'الفصل', 'Chapter'),
    (7, 5, 'الجزء', 'Part'), (10, 30, 'الرق', 'Scroll'), (11, 19, 'الفصل', 'Chapter'), (12, 12, 'السفر', 'Part'), (16, 27, 'الفصل', 'Chapter'),
    (19, 61, 'الفصل', 'Chapter')
  ) b (book, total, ar, en), generate_series(1, b.total) n
  union all
  -- Chapters that start again in each part.
  select b.book, (row_number() over (partition by b.book order by p.part, n))::integer,
    'الجزء ' || p.part || '، الفصل ' || n, 'Part ' || p.part || ', chapter ' || n, false
  from (values (13, array[20, 20, 20]), (15, array[8, 10, 6]), (20, array[7, 7, 6, 6, 5, 8])) b (book, chapters),
    unnest(b.chapters) with ordinality p (total, part), generate_series(1, p.total) n
  union all
  select * from (values
    (7, 6, 'الفصل الأخير', 'Last chapter', false),
    (9, 1, 'غرناطة', 'Granada', false), (9, 2, 'مريمة', 'Maryama', false), (9, 3, 'الرحيل', 'The Departure', true),
    (17, 1, 'التمهيد', 'Prologue', false), (17, 2, 'الجزء 1', 'Part 1', false), (17, 3, 'الجزء 2', 'Part 2', false), (17, 4, 'الخاتمة', 'Epilogue', false),
    (20, 40, 'الخاتمة، الفصل 1', 'Epilogue, chapter 1', false), (20, 41, 'الخاتمة، الفصل 2', 'Epilogue, chapter 2', false)
  ) named (book, n, ar, en, reveals)
  union all
  select book, 0, 'قبل البدء', 'Before you start', false from generate_series(1, 20) book
)
insert into public.book_sections (book_id, position, label_ar, label_en, label_reveals_plot)
select b.id, d.n, d.ar, d.en, d.reveals
from divided d join public.books b on b.id = ('00000000-0000-4000-8000-' || lpad(d.book::text, 12, '0'))::uuid
where not exists (select 1 from public.book_sections s where s.book_id = b.id);
