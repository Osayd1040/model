ALTER TABLE talent_profiles ADD COLUMN availability TEXT NOT NULL DEFAULT 'busy' CHECK(availability IN ('available','busy'));
ALTER TABLE talent_profiles ADD COLUMN avatar_asset_id TEXT REFERENCES portfolio_assets(id) ON DELETE SET NULL;
ALTER TABLE talent_profiles ADD COLUMN view_count INTEGER NOT NULL DEFAULT 0 CHECK(view_count >= 0);
CREATE TABLE profile_visit_days (
  profile_id TEXT NOT NULL REFERENCES talent_profiles(id) ON DELETE CASCADE,
  visitor_hash TEXT NOT NULL,
  day INTEGER NOT NULL,
  PRIMARY KEY(profile_id,visitor_hash,day)
);
CREATE INDEX visits_expiry ON profile_visit_days(day);
