CREATE TABLE mutation_guard (ok INTEGER NOT NULL CHECK(ok=1));
CREATE TRIGGER profile_validate_insert BEFORE INSERT ON talent_profiles BEGIN
 SELECT CASE WHEN NEW.gender NOT IN ('male','female') OR NEW.status NOT IN ('draft','pending','published','rejected') OR (NEW.height_cm IS NOT NULL AND NEW.height_cm NOT BETWEEN 30 AND 250) OR (NEW.weight_kg IS NOT NULL AND NEW.weight_kg NOT BETWEEN 2 AND 350) THEN RAISE(ABORT,'invalid profile') END;
END;
CREATE TRIGGER profile_validate_update BEFORE UPDATE ON talent_profiles BEGIN
 SELECT CASE WHEN NEW.gender NOT IN ('male','female') OR NEW.status NOT IN ('draft','pending','published','rejected') OR (NEW.height_cm IS NOT NULL AND NEW.height_cm NOT BETWEEN 30 AND 250) OR (NEW.weight_kg IS NOT NULL AND NEW.weight_kg NOT BETWEEN 2 AND 350) THEN RAISE(ABORT,'invalid profile') END;
END;
CREATE TRIGGER asset_quota BEFORE INSERT ON portfolio_assets BEGIN
 SELECT CASE WHEN (SELECT COUNT(*) FROM portfolio_assets WHERE profile_id=NEW.profile_id)>=12 THEN RAISE(ABORT,'asset quota') END;
END;
CREATE TRIGGER asset_changed AFTER INSERT ON portfolio_assets BEGIN
 UPDATE talent_profiles SET status='draft',version=version+1,updated_at=NEW.created_at WHERE id=NEW.profile_id;
END;
CREATE TRIGGER asset_deleted AFTER DELETE ON portfolio_assets BEGIN
 UPDATE talent_profiles SET status='draft',version=version+1 WHERE id=OLD.profile_id;
END;
INSERT INTO cities(id,name) VALUES ('riyadh','الرياض'),('jeddah','جدة'),('dammam','الدمام'),('makkah','مكة المكرمة'),('madinah','المدينة المنورة'),('khobar','الخبر'),('taif','الطائف'),('abha','أبها');
INSERT INTO specialties(id,name) VALUES ('model','مودل'),('acting','تمثيل'),('casting','كاست'),('photography','تصوير'),('advertising','إعلانات'),('creative','مجالات إبداعية');
INSERT INTO tags(id,name,kind) VALUES ('swimming','سباحة','hobby'),('horse-riding','فروسية','hobby'),('football','كرة قدم','hobby'),('dance','رقص','skill'),('voice','أداء صوتي','skill'),('presentation','تقديم','skill'),('music','موسيقى','hobby');
