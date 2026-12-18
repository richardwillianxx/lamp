-- Versão da sessão: aumentar invalida todos os logins da conta (sair de todos os aparelhos, troca de senha).
ALTER TABLE users ADD COLUMN session_version INT NOT NULL DEFAULT 0;

-- Índices para as consultas mais usadas (agenda por período e lista de atrasados).
CREATE INDEX activities_user_kind_idx ON activities (user_id, kind);
CREATE INDEX activities_user_event_date_idx ON activities (user_id, event_date) WHERE kind = 'event';
CREATE INDEX activity_logs_day_idx ON activity_logs (day);
CREATE INDEX activity_logs_late_idx ON activity_logs (activity_id) WHERE status = 'late';
