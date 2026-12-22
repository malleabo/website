-- Per-day counters: requests per visitor, and micro-dollars spent (key = 'spend').
create table usage (
  day text not null,
  key text not null,
  n integer not null,
  primary key (day, key)
) without rowid;
