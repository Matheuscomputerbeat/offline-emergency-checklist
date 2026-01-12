# Offline Emergency Checklist 🧰📱 (HTML/CSS/JS + PWA)

Um app **offline-first** para ajudar famílias a montarem e manterem um kit de emergência (itens essenciais, água, remédios, documentos etc.).  
Funciona no navegador e pode ser “instalado” no celular via PWA.

## ✅ O que demonstra
- HTML5 semântico e acessível
- CSS3 responsivo (grid/flex) + design simples
- JavaScript (módulos), `localStorage`, filtros e export/import
- PWA: `manifest.json` + `service worker` para offline

## ▶️ Como rodar
Como PWA precisa de **servidor** (por causa do service worker). Você pode usar qualquer servidor simples.

### Opção 1 — Python
```bash
python -m http.server 5173
```

### Opção 2 — Node
```bash
npx serve .
```

Abra: `http://localhost:5173`

## 🗃️ Estrutura
- `index.html` — layout semântico
- `styles.css` — estilos
- `app.js` — lógica do checklist
- `sw.js` — cache offline
- `manifest.json` — configuração PWA

## 🔒 Observações
- Tudo é salvo localmente no dispositivo (não envia nada pra internet).
