DROP TABLE IF EXISTS tokens;
CREATE TABLE tokens ( id integer primary key asc,
                     user_id integer not null,
                     expiration integer not null,
                     token text not null );


DROP TABLE IF EXISTS users;
CREATE TABLE users ( id integer primary key asc,
                     email text not null,
                     email_verified boolean default false,
                     pwhash text not null,
                     allowed boolean default false );



