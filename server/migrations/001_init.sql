CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  theme         TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('light','dark','system')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE categories (
  id       SERIAL PRIMARY KEY,
  user_id  INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name     TEXT NOT NULL,
  color    TEXT NOT NULL,
  icon     TEXT NOT NULL DEFAULT '•',
  position INT NOT NULL DEFAULT 0
);

-- kind = 'routine': repete nos dias da semana em weekdays (0 = segunda ... 6 = domingo)
-- kind = 'event'  : acontece uma vez, na data em event_date
CREATE TABLE activities (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INT REFERENCES categories(id) ON DELETE SET NULL,
  title       TEXT NOT NULL,
  start_time  TIME NOT NULL,
  end_time    TIME,
  kind        TEXT NOT NULL CHECK (kind IN ('routine','event')),
  weekdays    SMALLINT[] NOT NULL DEFAULT '{}',
  event_date  DATE,
  position    INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (kind <> 'event' OR event_date IS NOT NULL)
);
CREATE INDEX activities_user_idx ON activities(user_id);

-- status de cada ocorrência num dia: 'done' (feito) ou 'late' (atrasado)
CREATE TABLE activity_logs (
  activity_id INT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  day         DATE NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('done','late')),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (activity_id, day)
);
