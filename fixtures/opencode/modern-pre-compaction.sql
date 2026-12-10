-- Replace the end of modern.sql with a new prompt compacted before its first reply.
DELETE FROM session_message WHERE session_id = 'ses_modern' AND seq >= 4;
INSERT INTO session_message VALUES
('msg_idle_first', 'ses_modern', 'idle', 4, 95, 95, '{"outcome":"succeeded","time":{"created":95}}'),
('msg_new', 'ses_modern', 'user', 5, 100, 100, '{"text":"Next request\nSecond line","time":{"created":100}}'),
('msg_checkpoint', 'ses_modern', 'compaction', 6, 101, 102, '{"status":"completed","reason":"auto","summary":"Synthetic modern summary","recent":"Next request\nSecond line","tokens":{"input":12,"output":3,"reasoning":0},"cost":0.1,"time":{"created":101}}'),
('msg_reply', 'ses_modern', 'assistant', 7, 103, 105, '{"model":{"providerID":"openai","id":"gpt-4.1"},"finish":"stop","time":{"created":103,"completed":105},"content":[]}');
