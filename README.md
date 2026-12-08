# 🎄 Amigo Secreto de Natal

Site estático (HTML/CSS/JS puro) para revelar o amigo secreto por link pessoal, hospedado no GitHub Pages.

## Como funciona
- Cada pessoa recebe um link `…/#<id>.<dados>.<chave>`. Tudo depois do `#` fica só no navegador (não vai pro servidor).
- O resultado vai criptografado com AES-GCM; não existe nome sorteado em texto puro no repositório.
- O nome aparece **uma vez por navegador** (trava em `localStorage`). Aba anônima, outro navegador ou limpar dados permite ver de novo.

## Gerar os links (local)
1. Copie `pares.exemplo.json` para `pares.json` e preencha `{ "QuemDá": "QuemRecebe" }`.
2. `node scripts/gerar-links.mjs` → cria `links.txt`.
3. **`pares.json` e `links.txt` estão no `.gitignore`. Nunca commite esses arquivos.**

Opções: `--pares arquivo.json`, `--saida arquivo.txt`, `--url https://…`.

## Estrutura
- `index.html`, `css/style.css`
- `js/app.js` — fluxo de revelação
- `js/crypto.js` — criptografia (usada também pelo script)
- `js/animacoes.js` — ganchos para animações natalinas (`aoCarregar`, `aoRevelar`)
- `assets/fotos/grupo.jpg` — foto padrão
- `assets/fotos/fotos.json` — `{ "padrao": "grupo.jpg", "pessoas": { "Nome": "arquivo.jpg" } }` (a chave é quem abre o link)
- `scripts/gerar-links.mjs` — gera os links

## Testar localmente
`python3 -m http.server 8000` e abra `http://localhost:8000/` (WebCrypto exige https ou localhost).
