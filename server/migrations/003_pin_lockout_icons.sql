-- Bloqueio temporário da conta depois de muitos PINs errados.
ALTER TABLE users ADD COLUMN failed_attempts INT NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN locked_until TIMESTAMPTZ;

-- Categorias passam a usar nomes de ícones (biblioteca de ícones) no lugar de emojis.
UPDATE categories SET icon = CASE icon
  WHEN '✝' THEN 'cross' WHEN '📖' THEN 'book' WHEN '💼' THEN 'briefcase' WHEN '🍽' THEN 'meal'
  WHEN '🎻' THEN 'music' WHEN '🏋' THEN 'barbell' WHEN '🚀' THEN 'rocket' WHEN '☾' THEN 'moon'
  ELSE icon END;
ALTER TABLE categories ALTER COLUMN icon SET DEFAULT 'tag';
