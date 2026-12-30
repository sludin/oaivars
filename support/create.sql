
DROP TABLE IF EXISTS vars;
CREATE TABLE vars (
       id integer PRIMARY KEY,
       type integer NOT NULL,
       dataset TEXT NOT NULL,
       heading TEXT NOT NULL,
       name TEXT NOT NULL,
       label TEXT NOT NULL
);

DROP TABLE IF EXISTS vals;
CREATE TABLE vals (
       var_id integer NOT NULL,
       ord integer NUL NULL,
       value TEXT NOT NULL,
       n integer NOT NULL,
       percent real NOT NULL,
       cumulative_n real NOT NULL,
       cumulative_p real NOT NULL
);

DROP TABLE IF EXISTS nums;
CREATE TABLE nums (
       var_id integer PRIMARY KEY,
       n integer NOT NULL,
       min real NOT NULL,
       max real NOT NULL,
       mean real NOT NULL,
       stddev real NOT NULL
);

DROP TABLE IF EXISTS dates;
CREATE TABLE dates (
       var_id integer PRIMARY KEY,
       n integer NOT NULL,
       min TEXT NOT NULL,
       max TEXT NOT NULL,
       mean TEXT NOT NULL
);

DROP TABLE IF EXISTS categories;
CREATE TABLE categories (
       var_id integer NOT NULL,
       ord integer NUL NULL,
       cat TEXT NOT NULL,
       subcat TEXT NOT NULL
);




