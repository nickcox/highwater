-- Apply after simple.sql and compaction.sql. OpenCode adds a synthetic continuation.
UPDATE part SET data = json_set(data, '$.auto', json('true')) WHERE id = 'prt_marker';
INSERT INTO message VALUES
('msg_continue', 'ses_synthetic', 57, 57, '{"role":"user","time":{"created":57}}');
INSERT INTO part VALUES
('prt_continue', 'msg_continue', 'ses_synthetic', 57, 57, '{"type":"text","text":"Continue","synthetic":true}');
UPDATE message SET data = json_set(data, '$.parentID', 'msg_continue') WHERE id = 'msg_after';
