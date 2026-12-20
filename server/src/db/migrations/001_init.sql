CREATE TABLE IF NOT EXISTS mapping (
  examine TEXT,
  id INTEGER PRIMARY KEY,
  members BOOLEAN NOT NULL DEFAULT FALSE,
  lowalch BIGINT,
  item_limit INTEGER,
  value BIGINT,
  highalch BIGINT,
  icon TEXT,
  name TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW ()
);

CREATE INDEX IF NOT EXISTS idx_mapping_name ON mapping (name);

CREATE TABLE IF NOT EXISTS latest (
  id INTEGER PRIMARY KEY REFERENCES mapping (id) ON DELETE CASCADE,
  high BIGINT,
  high_time BIGINT,
  low BIGINT,
  low_time BIGINT,
  volume BIGINT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW ()
);

CREATE TABLE IF NOT EXISTS timeseries (
  id INTEGER NOT NULL REFERENCES mapping (id) ON DELETE CASCADE,
  timestep TEXT NOT NULL,
  timestamp BIGINT NOT NULL,
  avg_high_price BIGINT,
  avg_low_price BIGINT,
  high_price_volume BIGINT,
  low_price_volume BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW (),
  PRIMARY KEY (id, timestep, timestamp)
);

CREATE INDEX IF NOT EXISTS idx_timeseries_id_timestep_timestamp_desc ON timeseries (id, timestep, timestamp DESC);

ALTER TABLE timeseries ADD CONSTRAINT timeseries_timestep_check CHECK (timestep IN ('5m', '1h', '6h', '24h'));

CREATE TABLE IF NOT EXISTS history (
  id INTEGER NOT NULL REFERENCES mapping (id) ON DELETE CASCADE,
  price BIGINT NOT NULL,
  volume BIGINT,
  timestamp BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW (),
  PRIMARY KEY (id, timestamp)
);