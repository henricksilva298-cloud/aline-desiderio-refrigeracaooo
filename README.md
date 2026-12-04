# Aline & Desidério Refrigeração — Sistema (Vercel)

## Como publicar
1. Suba esta pasta para um repositório no GitHub (ou use `vercel` na pasta).
2. Na Vercel: Add New > Project > importe o repositório.
3. Aba **Storage** do projeto > Create/Connect > **Upstash Redis** (Marketplace). Isso cria sozinho as variáveis KV_REST_API_URL e KV_REST_API_TOKEN.
4. (Recomendado) Em Settings > Environment Variables, crie `SESSION_SECRET` com um texto longo e aleatório.
5. Faça o Deploy (ou Redeploy depois de conectar o banco).

Login: Aline@gmail.com / Aline1225 (verificado no servidor; para trocar, defina `ADMIN_HASH` = sha256 de "email-minusculo:senha").
Os dados ficam no Redis e permanecem após atualizar ou republicar.
