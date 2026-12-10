-- Moves the built staging tables into public in one transaction
-- CREATE SCHEMA fails while old exists
-- That aborts the whole swap

-- Give up rather than queue behind API reads
SET lock_timeout = '5s';

BEGIN;
CREATE SCHEMA old;
-- public moves out first
-- staging's index and sequence names would clash with public's
ALTER TABLE public.all_bounds_new SET SCHEMA old;
ALTER TABLE public.all_bounds_new_simp SET SCHEMA old;
ALTER TABLE public.all_intersections_new_simp SET SCHEMA old;
ALTER TABLE staging.all_bounds_new SET SCHEMA public;
ALTER TABLE staging.all_bounds_new_simp SET SCHEMA public;
ALTER TABLE staging.all_intersections_new_simp SET SCHEMA public;
COMMIT;
