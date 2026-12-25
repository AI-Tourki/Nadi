-- DEVELOPMENT AND TEST ONLY. `supabase db reset` runs this locally; `supabase db push` does not send it
-- unless someone passes --include-seed. Never do that against a hosted project.
--
-- Books only: accounts, clubs and conversations are created by the tests themselves.
-- صلاة القلق has no reading order here because we have no confirmed chapter list for it. It is the example
-- of a book whose sections a reader or host still has to describe.

insert into public.books (id, title_ar, title_en, author_ar, author_en) values
  ('00000000-0000-4000-8000-000000000001', 'مزرعة الحيوان', 'Animal Farm', 'جورج أورويل', 'George Orwell'),
  ('00000000-0000-4000-8000-000000000002', 'سيد الخواتم', 'The Lord of the Rings', 'ج. ر. ر. تولكين', 'J. R. R. Tolkien'),
  ('00000000-0000-4000-8000-000000000003', 'صلاة القلق', null, 'محمد سمير ندا', null);

insert into public.book_sections (book_id, position, label_ar, label_en)
select id, 0, 'قبل البدء', 'Before you start' from public.books;

-- Animal Farm has ten numbered chapters without titles.
insert into public.book_sections (book_id, position, label_ar, label_en)
select '00000000-0000-4000-8000-000000000001', n, 'الفصل ' || n, 'Chapter ' || n from generate_series(1, 10) n;

-- The Lord of the Rings is divided into six books.
insert into public.book_sections (book_id, position, label_ar, label_en)
select '00000000-0000-4000-8000-000000000002', n, 'الكتاب ' || n, 'Book ' || n from generate_series(1, 6) n;
