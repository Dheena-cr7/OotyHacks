CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TEMP TABLE raw(lat float,lon float,brightness text,scan text,track text,dt text,tm text,sat text,confidence text,version text,t31 text,frp text,daynight text);
COPY raw FROM '/tmp/detections.csv' WITH (FORMAT csv, HEADER);
CREATE TABLE detections(stamp text NOT NULL, geom geometry(Point,4326) NOT NULL);
INSERT INTO detections SELECT dt||'T'||left(tm,2)||':'||right(tm,2)||'Z',ST_SetSRID(ST_MakePoint(lon,lat),4326) FROM raw;
CREATE INDEX detections_gix ON detections USING gist(geom);
