# 🎄 Amigo Secreto de Natal

Site estático (HTML/CSS/JS puro) no GitHub Pages, com Firestore (Firebase) como banco.

## Como funciona
- Um link só pra todo mundo. A pessoa toca no próprio nome, confirma e revela o amigo secreto.
- Ao revelar, o nome fica **travado pra todo mundo** (coleção `escolhas`).
- O par (coleção `pares`) só pode ser lido nos **10 minutos** depois da escolha. Ninguém lista os pares, nem altera ou apaga escolhas (regras em `firebase/firestore.rules`).
- O aparelho guarda só quem a pessoa é e se já viu (nunca o sorteado).
- Pra liberar um nome escolhido por engano: apague o documento em `escolhas/<nome>` no Firebase Console.

## Configurar
1. Preencha `FIREBASE` (projectId e apiKey da config web) e `PARTICIPANTES` em `js/config.js`.
2. Publique `firebase/firestore.rules` em Firestore → Regras (mesma lista de participantes).
3. Copie `pares.exemplo.json` para `pares.json`, preencha `{ "QuemDá": "QuemRecebe" }` e rode `node scripts/semear-pares.mjs`.
   **`pares.json` está no `.gitignore`. Nunca commite esse arquivo.**

## Estrutura
- `index.html`, `css/style.css`
- `js/app.js` — telas e fluxo
- `js/banco.js` — Firestore via REST
- `js/config.js` — Firebase + participantes
- `js/animacoes.js` — neve, presente abrindo, confete (`aoCarregar`, `antesDeRevelar`, `aoRevelar`)
- `assets/fotos/grupo.jpg` e `fotos.json` (`{ "padrao": "grupo.jpg", "pessoas": { "Nome": "arquivo.jpg" } }`)
- `firebase/firestore.rules`, `scripts/semear-pares.mjs`

## Testar localmente
`python3 -m http.server 8000` e abra `http://localhost:8000/`.
