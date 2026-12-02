# Feira das Profissões 2026 · EEEP Paulo VI

Site estático (Tailwind via CDN) com galeria de fotos e vídeos salva no **Supabase**.

## Estrutura
```
index.html               site completo (design original)
js/supabase-config.js    URL e chave publishable do Supabase
js/supabase-midias.js    liga a galeria ao banco (login, envio, exclusão)
supabase/setup.sql       rodar no SQL Editor (pode rodar de novo sem problema)
teste-supabase.html      diagnóstico (pode apagar depois)
```

## Configuração do Supabase (uma vez)
1. SQL Editor → cole `supabase/setup.sql` → **Run**.
2. Authentication → Users → **Add user** (e-mail + senha), com *Auto Confirm User*.
3. Authentication → Sign In / Providers → Email → desative **Allow new users to sign up**.

## Como usar
- Qualquer visitante vê a galeria.
- Clique em **+ Adicionar Vídeo/Foto**, entre com a conta do professor, escolha área, título e arquivo (ou link do YouTube).
- Logado, aparece a lixeira nos itens; em "Sair da conta" você encerra a sessão.
- Fotos grandes são reduzidas para 1600 px. Arquivos: até 50 MB; vídeos maiores, use link do YouTube.
- As fotos e vídeos de exemplo (`DEFAULT_VIDEOS` / `DEFAULT_FOTOS` no `index.html`) continuam aparecendo depois dos enviados.

## GitHub Pages
Envie estes arquivos para o repositório e ative Settings → Pages → `main` / `(root)`.
