-- Limits that count every character. The earlier checks measure the text without its outer spaces, so someone calling the database
-- directly could store a one-letter club name followed by millions of spaces, and slow or break every page and search that shows it.
-- Our own forms trim first, so nothing that was accepted from them is refused now.

alter table public.profiles
  add constraint profiles_display_name_length check (char_length(display_name) <= 60),
  add constraint profiles_preferred_languages_length check (cardinality(preferred_languages) <= 2);
alter table public.clubs
  add constraint clubs_name_length check (char_length(name) <= 80),
  add constraint clubs_rules_length check (char_length(rules) <= 1000);
alter table public.threads
  add constraint threads_title_length check (char_length(title) <= 120),
  add constraint threads_body_length check (char_length(body) <= 10000);
alter table public.replies
  add constraint replies_body_length check (char_length(body) <= 5000);
alter table public.shelf_entries
  add constraint shelf_entries_current_label_length check (char_length(current_label) <= 120);
alter table public.journal_entries
  add constraint journal_entries_body_length check (char_length(body) <= 10000),
  add constraint journal_entries_section_label_ar_length check (char_length(section_label_ar) <= 120),
  add constraint journal_entries_section_label_en_length check (char_length(section_label_en) <= 120);

-- A small file can still open as a huge picture and stop a phone. Read the size from the picture itself, after the three bytes that
-- start every one, and take no more than our server makes: 600 by 900.
alter table private.cover_pictures
  add constraint cover_pictures_dimensions check (
    substring(picture from 24 for 3) = '\x9d012a'::bytea
    and (get_byte(picture, 26) + get_byte(picture, 27) * 256) & 16383 between 1 and 600
    and (get_byte(picture, 28) + get_byte(picture, 29) * 256) & 16383 between 1 and 900);
