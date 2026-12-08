USE bus_tracker;

ALTER TABLE stops
  ADD UNIQUE KEY uq_stops_org_name (organization_id, name);
