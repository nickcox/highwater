-- Apply after simple.sql. The second prompt arrives before the first prompt's last call.
INSERT INTO message VALUES
('msg_queued', 'ses_synthetic', 27, 27, '{"role":"user","time":{"created":27}}'),
('msg_reply_a', 'ses_synthetic', 40, 45, '{"role":"assistant","parentID":"msg_queued","providerID":"openai","modelID":"gpt-4.1","time":{"created":40,"completed":45},"finish":"stop"}'),
('msg_reply_b', 'ses_synthetic', 50, 55, '{"role":"assistant","parentID":"msg_queued","providerID":"openai","modelID":"gpt-4.1","time":{"created":50,"completed":55},"finish":"stop"}');
INSERT INTO part VALUES
('prt_queued', 'msg_queued', 'ses_synthetic', 27, 27, '{"type":"text","text":"Synthetic follow-up"}'),
('prt_reply_a', 'msg_reply_a', 'ses_synthetic', 45, 45, '{"type":"step-finish","reason":"stop","cost":0.1,"tokens":{"input":140,"output":20,"reasoning":0,"cache":{"read":20,"write":0}}}'),
('prt_reply_b', 'msg_reply_b', 'ses_synthetic', 55, 55, '{"type":"step-finish","reason":"stop","cost":0.1,"tokens":{"input":150,"output":10,"reasoning":0,"cache":{"read":20,"write":0}}}');
